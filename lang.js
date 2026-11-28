// Language (owner 11/28: "include a language selection in the settings for all the languages you can find and have it change the entire app,
// default english, english always at the top"; "do the google way for now for the github version but when you do the weekly updates for
// windows and apk make sure to do the fully offline").
// WEBSITE ONLY: Google page translation. What the user types is never translated (inputs aren't sent; saved titles, remembered names and
// suggestions are marked translate="no"); PDFs print from their own window in English. Every translated view shows that the English text
// is the legal version. The Windows and phone apps get an offline translator at the Sunday release instead (never this).

const LANGS = [["en", "English"],
  ["af", "Afrikaans"], ["sq", "Albanian · Shqip"], ["am", "Amharic · አማርኛ"], ["ar", "Arabic · العربية"], ["hy", "Armenian · Հայերեն"], ["as", "Assamese"],
  ["ay", "Aymara"], ["az", "Azerbaijani · Azərbaycan"], ["bm", "Bambara"], ["eu", "Basque · Euskara"], ["be", "Belarusian · Беларуская"], ["bn", "Bengali · বাংলা"],
  ["bho", "Bhojpuri"], ["bs", "Bosnian · Bosanski"], ["bg", "Bulgarian · Български"], ["my", "Burmese · မြန်မာ"], ["yue", "Cantonese · 粵語"], ["ca", "Catalan · Català"],
  ["ceb", "Cebuano"], ["ny", "Chichewa"], ["zh-CN", "Chinese (Simplified) · 简体中文"], ["zh-TW", "Chinese (Traditional) · 繁體中文"], ["co", "Corsican"],
  ["hr", "Croatian · Hrvatski"], ["cs", "Czech · Čeština"], ["da", "Danish · Dansk"], ["dv", "Dhivehi"], ["doi", "Dogri"], ["nl", "Dutch · Nederlands"],
  ["dz", "Dzongkha"], ["eo", "Esperanto"], ["et", "Estonian · Eesti"], ["ee", "Ewe"], ["fil", "Filipino / Tagalog"], ["fi", "Finnish · Suomi"], ["fr", "French · Français"],
  ["fy", "Frisian"], ["ff", "Fulani"], ["gl", "Galician · Galego"], ["lg", "Ganda"], ["ka", "Georgian · ქართული"], ["de", "German · Deutsch"], ["el", "Greek · Ελληνικά"],
  ["gn", "Guarani"], ["gu", "Gujarati · ગુજરાતી"], ["ht", "Haitian Creole · Kreyòl ayisyen"], ["ha", "Hausa"], ["haw", "Hawaiian"], ["iw", "Hebrew · עברית"],
  ["hi", "Hindi · हिन्दी"], ["hmn", "Hmong"], ["hu", "Hungarian · Magyar"], ["is", "Icelandic · Íslenska"], ["ig", "Igbo"], ["ilo", "Ilocano"],
  ["id", "Indonesian · Bahasa Indonesia"], ["ga", "Irish · Gaeilge"], ["it", "Italian · Italiano"], ["ja", "Japanese · 日本語"], ["jw", "Javanese"], ["kn", "Kannada · ಕನ್ನಡ"],
  ["kk", "Kazakh · Қазақ"], ["km", "Khmer · ខ្មែរ"], ["rw", "Kinyarwanda"], ["gom", "Konkani"], ["ko", "Korean · 한국어"], ["kri", "Krio"], ["ku", "Kurdish (Kurmanji)"],
  ["ckb", "Kurdish (Sorani) · کوردی"], ["ky", "Kyrgyz · Кыргызча"], ["lo", "Lao · ລາວ"], ["la", "Latin"], ["lv", "Latvian · Latviešu"], ["ln", "Lingala"],
  ["lt", "Lithuanian · Lietuvių"], ["lb", "Luxembourgish"], ["mk", "Macedonian · Македонски"], ["mai", "Maithili"], ["mg", "Malagasy"], ["ms", "Malay · Bahasa Melayu"],
  ["ml", "Malayalam · മലയാളം"], ["mt", "Maltese · Malti"], ["mi", "Maori · Te Reo Māori"], ["mr", "Marathi · मराठी"], ["mni-Mtei", "Meiteilon (Manipuri)"], ["lus", "Mizo"],
  ["mn", "Mongolian · Монгол"], ["ne", "Nepali · नेपाली"], ["nso", "Northern Sotho"], ["no", "Norwegian · Norsk"], ["or", "Odia (Oriya)"], ["om", "Oromo"],
  ["ps", "Pashto · پښتو"], ["fa", "Persian · فارسی"], ["pl", "Polish · Polski"], ["pt", "Portuguese · Português"], ["pa", "Punjabi · ਪੰਜਾਬੀ"], ["qu", "Quechua"],
  ["ro", "Romanian · Română"], ["ru", "Russian · Русский"], ["sm", "Samoan"], ["sa", "Sanskrit"], ["gd", "Scots Gaelic"], ["sr", "Serbian · Српски"], ["st", "Sesotho"],
  ["sn", "Shona"], ["sd", "Sindhi"], ["si", "Sinhala · සිංහල"], ["sk", "Slovak · Slovenčina"], ["sl", "Slovenian · Slovenščina"], ["so", "Somali · Soomaali"],
  ["es", "Spanish · Español"], ["su", "Sundanese"], ["sw", "Swahili · Kiswahili"], ["sv", "Swedish · Svenska"], ["tg", "Tajik · Тоҷикӣ"], ["ta", "Tamil · தமிழ்"],
  ["tt", "Tatar"], ["te", "Telugu · తెలుగు"], ["th", "Thai · ไทย"], ["ti", "Tigrinya · ትግርኛ"], ["ts", "Tsonga"], ["tr", "Turkish · Türkçe"], ["tk", "Turkmen"],
  ["ak", "Twi (Akan)"], ["uk", "Ukrainian · Українська"], ["ur", "Urdu · اردو"], ["ug", "Uyghur"], ["uz", "Uzbek · Oʻzbek"], ["vi", "Vietnamese · Tiếng Việt"],
  ["cy", "Welsh · Cymraeg"], ["xh", "Xhosa"], ["yi", "Yiddish · ייִדיש"], ["yo", "Yoruba"], ["zu", "Zulu · isiZulu"]];
const RTL = ["ar", "iw", "fa", "ur", "yi", "ps", "sd", "ug", "dv", "ckb"];
const myLang = () => LS.get("odex.lang", "en");

function setLang(code) {
  LS.set("odex.lang", code);
  const host = location.hostname, past = "expires=Thu, 01 Jan 1970 00:00:00 GMT";
  for (const d of ["", "; domain=" + host, "; domain=." + host]) document.cookie = `googtrans=; path=/${d}; ${past}`;
  if (code !== "en") { document.cookie = `googtrans=/en/${code}; path=/`; document.cookie = `googtrans=/en/${code}; path=/; domain=${host}`; }
  location.reload();
}
// Settings panel (website only)
function langPanel() {
  if (!window.SITE_MORE) return "";   // website only
  return panel(`<div class="sb">Language</div><div class="muted f12">Changes the whole app. Machine translation by Google: the screen text is sent to Google to translate (needs internet). What you type in forms is not translated and stays on this device. The English text is the legal version of every rule.</div>` +
    `<select id="langsel" class="langsel notranslate" translate="no" style="margin-top:8px;width:100%;padding:10px;border-radius:10px;background:var(--surface,#222);color:var(--text,#fff);border:1px solid #666;font-size:15px">` +
    LANGS.map(([c, n]) => `<option value="${c}"${c === myLang() ? " selected" : ""}>${esc(n)}</option>`).join("") + `</select>`);
}
function wireLangPanel() { const s = document.getElementById("langsel"); if (s) s.onchange = () => setLang(s.value); }

// start the translator for a non-English choice
(function () {
  const code = myLang();
  if (!window.SITE_MORE || code === "en") return;   // website only (odex-site.js)
  if (!document.cookie.includes("googtrans=/en/" + code)) document.cookie = `googtrans=/en/${code}; path=/`;
  if (RTL.includes(code)) document.documentElement.dir = "rtl";
  const bar = document.createElement("div"); bar.id = "odexLangBar";
  bar.innerHTML = `Machine translation by Google · <span class="notranslate" translate="no">Machine translation. The English text is the legal version.</span> <a href="#settings">Language</a>`;
  document.body.appendChild(bar);
  window.odexGT = () => { try { new google.translate.TranslateElement({ pageLanguage: "en", autoDisplay: false }, "odexGTel"); } catch (e) { console.warn("translate", e); } };
  const el = document.createElement("div"); el.id = "odexGTel"; el.style.display = "none"; document.body.appendChild(el);
  const s = document.createElement("script"); s.src = "https://translate.google.com/translate_a/element.js?cb=odexGT";
  s.onerror = () => { bar.innerHTML = `<span class="notranslate" translate="no">Translation needs internet: showing English.</span>`; };
  document.head.appendChild(s);
})();
