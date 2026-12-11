// Masaüstü penceresi. Oyun mantığı içermez; yalnızca derlenmiş `dist/` klasörünü açar.
const { app, BrowserWindow, Menu } = require('electron');
const path = require('node:path');

// Kayıtların güncellemeler arasında korunması için klasör adı sabittir: DEĞİŞTİRME.
app.setPath('userData', path.join(app.getPath('appData'), 'SlayTheWords'));

function createWindow() {
  const window = new BrowserWindow({
    width: 1280,
    height: 760,
    minWidth: 960,
    minHeight: 600,
    show: false,
    title: 'SLAY THE WORDS!',
    backgroundColor: '#15110f',
    autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });

  window.once('ready-to-show', () => {
    window.maximize();
    window.show();
  });
  // Oyun dışına gezinme ve yeni pencere yok.
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  window.webContents.on('will-navigate', (event) => event.preventDefault());
  window.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || input.key !== 'F11') return;
    event.preventDefault();
    window.setFullScreen(!window.isFullScreen());
  });

  void window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

// İkinci açılış yeni pencere yerine açık olanı öne getirir (kayıt çakışmasın).
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows();
    if (!window) return;
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  void app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
}
