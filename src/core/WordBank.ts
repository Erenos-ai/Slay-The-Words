import type { Lang } from './Types';

const TR = `
ağ ay at ev el su ok iz uç aş
kod veri ağaç dağ yağ bağ çağ sağ taş kaş yaş baş kuş düş diş iş güz gül göl yol kol sol tel pil fil dil mil nal bal dal şal hal
ışık ırmak kapı masa kale kule köprü çatı duvar bahçe çiçek yaprak deniz dalga rüzgar bulut yağmur güneş yıldız gece sabah akşam
oyun savaş kalkan kılıç zırh miğfer asker ordu bayrak zafer tuzak hedef siper nöbet alarm sinyal şifre anahtar kilit ekran tuş fare
robot lazer roket uydu gemi liman tren uçak pilot motor çark vida teker köşe şehir sokak cadde meydan pazar çarşı fırın ocak
kedi köpek aslan kaplan kartal şahin serçe karga balık yılan tavşan sincap kirpi geyik ceylan kurbağa böcek arı karınca örümcek
elma armut kiraz çilek üzüm incir ceviz fındık badem şeftali kayısı portakal limon karpuz kavun
kitap kalem defter sayfa satır harf hece cümle masal destan şiir roman öykü yazar okur sözlük
ağıl boğaz doğa eğim eğri uğur yoğurt soğan soğuk sığınak yığın tuğla buğday çığlık çağrı değer değirmen düğüm düğme öğle öğüt
şeker şişe şimşek şelale şapka şaka şart eşya eşik aşama aşı kaşık beşik döşeme ışın taşıt koşu yarış karışım yankı
çelik çember çerçeve çizgi çivi çorap çukur çubuk kaçış seçim süreç ölçü güç hiç saç ağaçkakan
jeton jeneratör garaj bagaj plaj mesaj ajan projektör jilet jüri
bilgi sistem dosya klasör bellek işlemci sunucu istemci yazılım donanım ağırlık derleyici döngü dizi nesne sınıf modül işlev değişken
saldırı savunma sızıntı virüs solucan korsan kalkanlar güvenlik denetim koruma onarım yükleme indirme bağlantı kesinti arıza
karanlık aydınlık parıltı gölge sessizlik gürültü fısıltı patlama sarsıntı çarpışma dönüşüm yörünge gezegen göktaşı kuyruklu
mühendis kütüphane üniversite yolculuk arkadaşlık özgürlük cesaret kahraman efsane yüzyıl başlangıç sonsuzluk labirent pusula harita
şövalye büyücü canavar ejderha hazine mağara orman vadi tepe ova çöl buzul volkan ada kıyı koy burun
ilginç ıssız ılık ıslak ıspanak incelik izlenim imza ikilem ipucu
vaha vazo vakit jargon fırtına filiz felaket fener hafıza hayal huzur hırsız
karanfil menekşe zambak papatya lavanta fesleğen sarmaşık çınar kestane zeytin yosun sazlık bataklık uçurum şahika yamaç
kervan seyyah tüccar demirci okçu süvari piyade komutan muhafız hükümdar vezir elçi casus avcı çoban balıkçı marangoz
mızrak hançer balta yay topuz sancak zincir kanca makara körük örs kazan testi kandil meşale kıvılcım köz duman
sandık anahtarlık yüzük kolye bilezik taç taht saray burç hisar mahzen dehliz geçit tünel avlu kuyu değirmenci
fısıldamak yankılanmak parıldamak savrulmak kükremek sürünmek tırmanmak
pençe kanat boynuz kuyruk iskelet hayalet gulyabani zebani peri cüce dev
alacakaranlık gökkuşağı yanardağ takımyıldız kasırga hortum tipi sağanak ayaz kırağı
müzakere stratejist kuşatmacı kalelerin savaşçı savaşçılar muharebe mücadele direniş yenilgi galibiyet kahramanlık
hükümdarlık imparatorluk medeniyet uygarlık gelenek görenek hatıra özlem umutsuzluk kararlılık yalnızlık kalabalık
haberci gözcü nöbetçi kılavuz rehber yolcu gezgin kaşif bilge kahin simyacı otacı hekim yazman katip
kütüphaneci parşömen mürekkep kitabe yazıt tılsım muska büyülü lanetli kutsal kadim gizemli ürpertici
görkemli yıkılmış unutulmuş mühürlü paslanmış çatlamış tozlanmış aydınlatan karartan sarsılmaz yenilmez ölümsüz korkusuz
saldırganlık dayanıklılık çeviklik keskinlik soğukkanlılık sabırsızlık dikkatsizlik tedirginlik
çağlayan yağışlı doğrulama bağışıklık güçlendirme şifreleme çözümleme eşleştirme yapılandırma sürdürülebilir
`;

const EN = `
ink pen map key axe bow orb gem fog ash oak elm owl fox bat rat cat dog sun sky sea ice
rune word page book tome seal wand ward fire wind rain snow leaf root vine moss iron gold salt coin lamp bell
tower quill spell sword shield armor arrow blade crown guard flame frost storm stone river ocean cloud night dream ghost
dragon scribe knight wizard castle forest valley desert island bridge temple shadow mirror candle anchor beacon banner
parchment alphabet grimoire sentence chapter library scholar apprentice sorcerer guardian fortress dungeon treasure
phoenix griffin basilisk serpent monster goblin giant spirit oracle prophet monk ranger rogue bard druid
silver copper bronze crystal marble granite timber ember cinder smoke thunder lightning comet meteor planet
journey quest legend fable story poem riddle secret cipher symbol letter vowel margin ribbon scroll
whisper silence echo shimmer glimmer sparkle twilight midnight dawn dusk autumn winter spring summer
battle siege ambush victory defeat courage honor valor mercy wisdom memory courtyard lantern compass
quiver jester joker quartz zephyr jigsaw wyvern vortex jungle puzzle frozen blizzard exquisite
spear dagger halberd crossbow gauntlet helmet rampart bastion citadel barracks outpost garrison catapult
herald sentinel warden vanguard marauder invader mercenary champion commander general captain soldier infantry
specter wraith phantom skeleton gargoyle minotaur chimera hydra leviathan behemoth colossus warlock sorcery
manuscript inscription calligraphy encyclopedia bookkeeper librarian archivist chronicler cartographer alchemist
astronomer mathematician philosopher storyteller illuminator parchments typewriter punctuation vocabulary
enchantment incantation conjuration invocation protection resilience endurance precision swiftness vengeance
tournament stronghold battlement drawbridge watchtower underground labyrinth catacomb sanctuary monastery
nightmare moonlight sunlight starlight thunderstorm whirlwind avalanche earthquake wilderness mountainous
treacherous mysterious forgotten relentless unyielding fearless immortal ancient cursed sacred hallowed
adventure discovery knowledge fortitude judgement salvation redemption conquest rebellion alliance covenant
heartbeat afterglow bloodline firestorm frostbite gravestone ironclad longsword moonstone shipwreck windswept
`;

const parse = (raw: string): readonly string[] =>
  [...new Set(raw.split(/\s+/).filter((w) => w.length > 1))];

export const WORDS: Record<Lang, readonly string[]> = { tr: parse(TR), en: parse(EN) };
