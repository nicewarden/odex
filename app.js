// ODEX web screens (owner 11/27: "make it match the app exactly"). Each screen below is the browser copy of the phone screen named in
// its comment (app/src/main/java/com/odex/app/ui/*.kt): same tabs, rows, options, wording, icons and colours. Used by the phone's web
// view, the Windows app and the website. All text is escaped before it goes into the page.
"use strict";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const jsq = s => esc(JSON.stringify(s ?? ""));
const ICONS = {search:"e8b6",place:"e55f",chevron_right:"e5cc",delete:"e872",science:"ea4b",electric_bolt:"ec1c",description:"e873",close:"e5cd",warning:"e002",monitor_heart:"eaa2",gavel:"e90e",expand_more:"e5cf",expand_less:"e5ce",calculate:"ea5f",bookmark:"e866",settings:"e8b8",print:"e8ad",info:"e88e",history:"e889",engineering:"ea3d",edit:"e3c9",checklist:"e6b1",assignment:"e85d",arrow_drop_down:"e5c5",arrow_back:"e5c4",add:"e145",workspace_premium:"e7af",wind_power:"ec0c",verified:"ef76",thermostat:"f076",shield:"e9e0",report_problem:"e8b2",question_answer:"e8af",open_in_new:"e89e",note_add:"e89c",menu_book:"ea19",map:"e55b",location_on:"e0c8",local_police:"ef56",local_hospital:"e548",local_fire_department:"ef55",library_books:"e02f",landscape:"e3f7",keyboard_arrow_up:"e316",ios_share:"e6b8",height:"ea16",hearing:"e023",health_and_safety:"e1d5",groups:"f233",format_indent_increase:"e23e",folder_open:"e2c8",filter_list:"e152",fact_check:"f0c5",clear:"e14c",check_circle:"e86c",bookmark_border:"e867",apps:"e5c3",air:"efd8",download:"f090",desktop_windows:"e30c",android:"e859",check:"e5ca",radio_button_checked:"e837",radio_button_unchecked:"e836",check_box:"e834",check_box_outline_blank:"e835",my_location:"e55c",content_copy:"e14d",photo_camera:"e412",add_photo_alternate:"e43e",draw:"e746",person:"e7fd",smartphone:"e32c",devices:"e1b1",computer:"e30a",wifi_tethering:"e1e2",account_tree:"e97a",forest:"ea99",medical_services:"f109",badge:"ea67",picture_as_pdf:"e415"};
const ic = (n, cls = "") => `<i class="mi ${cls}">&#x${ICONS[n] || "e5cc"};</i>`;

// click handlers: on(fn) gives an onclick attribute value; cleared on every screen change
const A = { f: {}, n: 0, run(k, ev) { const f = A.f[k]; if (f) f(ev); } };
const on = f => { const k = ++A.n; A.f[k] = f; return `A.run(${k},event)`; };
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
let ME = { owner: false };
const main = () => $("#main");

async function api(path, body) {
  const r = await fetch(path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (r.status === 401) { showLogin(); throw new Error("Sign in"); }
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}
const C = {};
const cached = async (k, path) => C[k] || (C[k] = await api(path));

function showLogin() { $("#login").classList.remove("hidden"); $("#app").classList.add("hidden"); $("#pin").focus(); }
$("#login-form").addEventListener("submit", async e => {
  e.preventDefault();
  const r = await fetch("/api/login", { method: "POST", body: JSON.stringify({ pin: $("#pin").value.trim() }) });
  const j = await r.json();
  if (!r.ok) { $("#login-msg").textContent = j.error || "Wrong PIN"; return; }
  start();
});

// ======================= building blocks (ui/Theme.kt, ui/Screens.kt) =======================
const panel = (inner, click, cls = "") => `<div class="panel ${click ? "click" : ""} ${cls}" ${click ? `onclick="${on(click)}"` : ""}>${inner}</div>`;
// a row whose title is the user's own text (saved form names): never sent for translation
const listRowU = (t, s, icon, click) => listRow(t, s, icon, click).replace('<div class="t">', '<div class="t notranslate" translate="no">');
const listRow = (t, s, icon, click) => `<div class="listrow" onclick="${on(click)}">${icon ? `<div class="ico">${ic(icon)}</div>` : ""}<div class="txt"><div class="t">${esc(t)}</div>${s ? `<div class="s">${esc(s)}</div>` : ""}</div>${ic("chevron_right", "chev")}</div>`;
const label = t => `<div class="label">${esc(t)}</div>`;
const titleBlock = (t, s) => `<div><div class="title">${esc(t)}</div>${s ? `<div class="title-sub">${esc(s)}</div>` : ""}</div>`;
const backRow = (t, trailing = "") => `<div class="backrow"><button class="icon-btn arc" title="Back" onclick="history.back()">${ic("arrow_back")}</button><div class="t">${esc(t)}</div>${trailing}${viewSwitch()}</div>`;
// Mobile / Desktop switch (owner 11/27: "a switch at the top for mobile or desktop view ... just incase the detection doesnt work well")
const VIEW = () => LS.get("odex.view", "auto");
function applyView() { const v = VIEW(); document.documentElement.classList.toggle("vm-mobile", v === "mobile"); document.documentElement.classList.toggle("vm-desktop", v === "desktop"); }
applyView();
const viewSwitch = () => `<img class="inno vs-inno" src="inno.jpg" alt="inno">${window.modeSwitch ? modeSwitch() : ""}<div class="vswitch" title="Screen layout">${[["auto", "devices", "Auto"], ["mobile", "smartphone", "Mobile"], ["desktop", "computer", "Desktop"]].map(([k, i, l]) =>
  `<button class="${VIEW() === k ? "on" : ""}" title="${l} view" onclick="LS.set('odex.view','${k}');applyView();document.querySelectorAll('.vswitch button').forEach(b=>b.classList.toggle('on',b.title.startsWith('${l}')))">${ic(i, "s18")}<span>${l}</span></button>`).join("")}</div>`;
const chip = (l, click, cls = "") => `<button class="achip ${cls}" ${click ? `onclick="${on(click)}"` : ""}>${esc(l)}</button>`;
const pills = (items, sel, pick, cls = "") => `<div class="chips ${cls}">${items.map(([v, l]) => `<button class="fchip${v === sel ? " on" : ""}" onclick="${on(() => pick(v))}">${esc(l)}</button>`).join("")}</div>`;
// ---------- your role and industry (owner 11/28: "include intuitive filters for owner, owners rep, epc, gc, and subs for all parts of the app
// ... for all industries"): chosen once, kept, and used by Certifications, Forms, the Safety page and the chemical lists ----------
const ROLES = ["Owner", "Owner's rep", "EPC", "GC", "Subcontractor"];
const INDUSTRIES = ["Construction", "General industry", "Utilities & power", "Solar, wind & BESS", "Oil & gas", "Maritime", "Mining", "Transportation & hazmat",
  "Healthcare", "Environmental & remediation", "Fire & life safety", "Telecom", "Government"];
// 11/29 (owner): "get rid of the role because the trades cover that": no role filter any more (an old saved role is cleared)
if (LS.get("odex.role", "")) LS.set("odex.role", "");
// 11/29 (owner): "in the industry create a solar option and put all of the solar owner's rep roles and GC and EPC ... and subcontractor":
// the role row now lives only under Solar; elsewhere the trades cover it
const SOLAR_IND = "Solar, wind & BESS";
const myRole = () => LS.get("odex.ind", "") === SOLAR_IND ? LS.get("odex.solarRole", "") : "", myInd = () => LS.get("odex.ind", "");
const SOLAR_ROLE_JOBS = {
 "Owner": [
  "Solar development manager",
  "Land and right-of-way agent",
  "Renewable permitting manager",
  "Interconnection manager",
  "Solar asset manager",
  "Solar O&M manager",
  "Plant manager",
  "High voltage manager (substations)",
  "SCADA engineer (renewables)",
  "Solar performance engineer",
  "NERC compliance manager",
  "Renewable procurement manager",
  "Environmental manager",
  "Safety manager",
  "Utility vegetation manager",
  "Solar O&M technician",
  "BESS technician",
  "Solar module cleaning technician",
  "Vegetation management technician (solar)",
  "Site security officer"
 ],
 "Owner's rep": [
  "Solar owner's representative",
  "Owner's representative",
  "High voltage manager (substations)",
  "Electrical owner's representative",
  "Civil owner's representative",
  "Mechanical owner's representative",
  "Independent engineer (renewables)",
  "Commissioning agent",
  "Renewable QA/QC inspector",
  "Utility construction inspector",
  "Environmental compliance monitor",
  "Stormwater inspector",
  "Biological monitor",
  "Archaeological monitor",
  "Geotechnical engineer",
  "Project controls specialist",
  "Document controller (construction)",
  "Drone pilot",
  "Thermographer",
  "Interconnection manager",
  "Safety manager"
 ],
 "EPC": [
  "Solar project director",
  "Solar project manager",
  "Solar construction manager",
  "BESS project manager",
  "Project manager",
  "Solar site superintendent",
  "Electrical superintendent",
  "Mechanical superintendent (solar)",
  "Civil superintendent",
  "Substation construction coordinator",
  "Electrical engineer (solar design)",
  "Civil engineer (renewables)",
  "Structural engineer (racking)",
  "Substation field engineer",
  "Field engineer",
  "Solar commissioning manager",
  "Electrical commissioning manager",
  "QA/QC manager",
  "Safety manager",
  "Environmental manager",
  "Project scheduler",
  "Project controls specialist",
  "Document controller (construction)",
  "Renewable procurement manager",
  "Construction logistics coordinator",
  "Construction equipment manager",
  "Survey party chief"
 ],
 "GC": [
  "Solar site superintendent",
  "Construction superintendent",
  "Civil superintendent",
  "Mechanical superintendent (solar)",
  "Electrical superintendent",
  "Foreman",
  "Field engineer",
  "Safety manager",
  "QA/QC manager",
  "Project scheduler",
  "Construction logistics coordinator",
  "Construction equipment manager",
  "Survey party chief",
  "Surveyor",
  "Site security officer"
 ],
 "Subcontractor": [
  "Pile driver operator",
  "Pile load test technician",
  "Tracker installer",
  "Solar module installer",
  "Solar installer",
  "Electrician",
  "Medium voltage cable splicer",
  "Cable splicer",
  "Electrical lineworker",
  "Substation technician",
  "Relay technician",
  "Electrical testing technician",
  "Solar commissioning technician",
  "Inverter technician",
  "BESS technician",
  "SCADA and fiber technician",
  "Fiber optic splicer",
  "Horizontal directional drill operator",
  "Heavy equipment operator",
  "Excavator operator",
  "Grader operator",
  "Crane operator",
  "Rigger",
  "Ironworker",
  "Millwright",
  "Concrete finisher",
  "Construction laborer",
  "Fence erector",
  "Erosion control technician",
  "Landscaper",
  "Geotechnical driller",
  "Water truck driver",
  "Truck driver",
  "Equipment mechanic (field)",
  "Surveyor",
  "Drone pilot",
  "Thermographer",
  "Rope access technician",
  "Solar module cleaning technician",
  "Vegetation management technician (solar)"
 ]
};
const filterRow = (label, items, sel, pick) => `<div class="muted f12" style="padding-left:4px">${label}</div>` + pills(items, sel, pick);
async function roleHelp() {
  const M = await certMeta();
  dialog("Who does what", ROLES.map(r => `<div class="b" style="margin-top:8px">${esc(r)}</div><div class="f13">${esc(M.roleHelp[r])}</div>`).join("") +
    `<div class="muted f12" style="margin-top:10px">Based on OSHA's multi-employer citation policy (CPL 02-00-124), the host-employer rules and EPA's permit "operator". Contracts can move duties around; yours decide.</div>`, [["OK", null]]);
}
function roleIndBar(redraw) {
  const r = myRole();
  return filterRow("Industry", [["", "All"], ...INDUSTRIES.map(x => [x, x === SOLAR_IND ? "Solar (wind & BESS)" : x])], myInd(), v => { LS.set("odex.ind", v); sessionStorage.setItem("odexChemInd", ""); redraw(); }) +
    (myInd() === SOLAR_IND ? filterRow(`Solar role · <span class="arc" style="cursor:pointer" onclick="${on(roleHelp)}">who does what?</span>`, [["", "All"], ...ROLES.map(x => [x, x])], r, v => { LS.set("odex.solarRole", v); redraw(); }) +
      (r ? `<div class="chips wrap">${(SOLAR_ROLE_JOBS[r] || []).map(t => chip(t, () => go("trade", t))).join("")}</div>` : "") : "");
}
// a form fits the chosen role / industry (tags "role:..." / "ind:..." from tools/trades.py; built-in forms carry none and always fit)
const forRoleInd = e => { const t = e.trades || [], r = myRole(), i = myInd();
  return (!r || !t.some(x => x.startsWith("role:")) || t.includes("role:" + r)) && (!i || !t.some(x => x.startsWith("ind:")) || t.includes("ind:*") || t.includes("ind:" + i)); };
const charged = (l, click, grow = false, dis = false) => `<button class="btn charged${grow ? " grow" : ""}" ${dis ? "disabled" : ""} onclick="${on(click)}">${esc(l)}</button>`;
const tonal = (l, click) => `<button class="btn tonal" onclick="${on(click)}">${esc(l)}</button>`;
const textBtn = (l, click, cls = "") => `<button class="btn text ${cls}" onclick="${on(click)}">${l}</button>`;
const srcLink = (l, u) => u ? `<a class="srclink" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${ic("open_in_new", "s16")} ${esc(l)} ↗</a>` : "";
const disclaimer = () => `<div class="disclaimer">Reference only, not legal advice. Verify against the current eCFR / OSHA before relying on it.</div>`;
const sw = (onv, click) => `<div class="switch${onv ? " on" : ""}" onclick="${on(click)}"></div>`;
const cbx = (onv, click) => `<span class="cb${onv ? " on" : ""}" onclick="${on(click)}">${ic(onv ? "check_box" : "check_box_outline_blank")}</span>`;
const resultRow = (k, v, strong) => `<div class="resultrow"><span class="k">${esc(k)}</span><span class="v${strong ? " strong" : ""}">${esc(v)}</span></div>`;
function tf(o) {   // OutlinedTextField: {id, label, value, icon, lines, type, cls}
  const lead = o.icon ? `<span class="lead">${ic(o.icon)}</span>` : "";
  const input = o.lines > 1 ? `<textarea id="${o.id}" rows="${o.lines}" placeholder=" ">${esc(o.value)}</textarea>` : `<input id="${o.id}" type="${o.type || "text"}" value="${esc(o.value)}" placeholder=" " autocomplete="off" ${o.inputmode ? `inputmode="${o.inputmode}"` : ""}>`;
  return `<label class="tf${o.icon ? " icon" : ""} ${o.cls || ""}">${lead}${input}<span class="lab">${esc(o.label)}</span></label>`;
}
const marked = (text, marks) => {
  if (!marks || !marks.length) return esc(text);
  let out = "", at = 0;
  for (const [s, e, lv] of marks) { if (s < at) continue; out += esc(text.slice(at, s)) + `<mark class="${lv ? "w" : "q"}">${esc(text.slice(s, e))}</mark>`; at = e; }
  return out + esc(text.slice(at));
};
function legalAlert(n) {
  if (!n) return "";
  return `<div class="legal" onclick="${on(() => dialog(n.title, `<ol class="f14">${n.steps.map(s => `<li style="margin:4px 0">${esc(s)}</li>`).join("")}</ol>`, [["OK", null]]))}">${ic("info", "s16")} ${esc(n.short)}</div>`;
}
function verifyBanner(notes) {
  if (!notes || !notes.length) return "";
  return `<div class="verify"><div class="row arc b">${ic("warning")}&nbsp; May be out of date: verify</div>${notes.slice(0, 4).map(n => { const [t, u] = n.split(" | ");
    return `<div class="f13">${esc(t)}</div>${u && u.startsWith("https://") ? srcLink("Read the Federal Register notice", u) : ""}`; }).join("")}${notes.length > 4 ? `<div class="muted f12">+${notes.length - 4} more proposed changes (More → Federal Register rules)</div>` : ""}</div>`;
}
const SEC_RE = /(\d{1,4}\.\d+[a-z]?(?:-\d+)?)/;
const refChips = refs => (refs || []).length ? `<div class="chips">${refs.map(r => chip("§ " + r, () => go("section", (r.match(SEC_RE) || [r])[0]))).join("")}</div>` : "";
// AlertDialog
function dialog(title, body, buttons) {
  const bg = document.createElement("div"); bg.className = "dialog-bg";
  bg.innerHTML = `<div class="dialog"><h2>${esc(title)}</h2><div class="f14" style="color:var(--muted)">${body}</div><div class="actions"></div></div>`;
  const act = bg.querySelector(".actions");
  buttons.forEach(([l, f, cls]) => { const b = document.createElement("button"); b.className = "btn text " + (cls || ""); b.textContent = l; b.onclick = () => { bg.remove(); f && f(); }; act.appendChild(b); });
  bg.onclick = e => { if (e.target === bg) bg.remove(); };
  document.body.appendChild(bg);
  return bg;
}

// ---------- bookmarks and recents (Store on the phone; this browser here) ----------
const Saved = {
  marks: () => LS.get("odex.marks", []), recents: () => LS.get("odex.recent", []),
  is: (k, key) => Saved.marks().some(m => m.kind === k && m.key === key),
  toggle(item) { const m = Saved.marks().filter(x => !(x.kind === item.kind && x.key === item.key)); if (m.length === Saved.marks().length) m.unshift(item); LS.set("odex.marks", m.slice(0, 200)); },
  addRecent(item) { LS.set("odex.recent", [item, ...Saved.recents().filter(x => !(x.kind === item.kind && x.key === item.key))].slice(0, 50)); },
  clear() { LS.set("odex.recent", []); },
};
function bookmarkBtn(item) {
  const isOn = Saved.is(item.kind, item.key);
  return `<button class="icon-btn arc" title="${isOn ? "Remove bookmark" : "Bookmark"}" onclick="${on(ev => { Saved.toggle(item); const b = ev.currentTarget, now = Saved.is(item.kind, item.key); b.innerHTML = ic(now ? "bookmark" : "bookmark_border"); })}">${ic(isOn ? "bookmark" : "bookmark_border")}</button>`;
}

// ======================= navigation (MainActivity.kt) =======================
const TABS = [["ask", "Search", "search"], ["forms", "Forms", "description"], ["safety", "Safety", "health_and_safety"], ["law", "Law", "gavel"], ["more", "More", "apps"]];
let TAB = sessionStorage.getItem("odexTab") || "safety";
function go(v, arg) { const h = arg !== undefined && arg !== "" ? `${v}/${encodeURIComponent(arg)}` : v; if (location.hash.slice(1) === h) route(); else location.hash = h; }
const SCROLL = {};
let CUR = "";
// routes: screen, top bar title (null = the screen has its own back row), gap between items, first-time tip
const ROUTES = {
  ask: { f: askScreen, t: () => "", home: 1, tip: "ask" }, browse: { f: browseScreen, t: () => "Browse", home: 1, tip: "browse", gap: 6 },
  // Forms tab (owner 11/27: "change the browse tab to a forms tab with all forms ... filterable"): every form, trade filter, search, categories
  forms: { f: () => window.formsMenu(main(), sessionStorage.getItem("odexFormsQ") || "", v => sessionStorage.setItem("odexFormsQ", v), false), t: () => "Forms", home: 1, gap: 8 },
  safety: { f: safetyScreen, t: () => "Safety", home: 1, tip: "safety" }, law: { f: lawScreen, t: () => "Law", home: 1, tip: "law" }, more: { f: moreScreen, t: () => "More", home: 1, tip: "more" },
  part: { f: partScreen, t: null, gap: 4 }, section: { f: sectionScreen, t: null, tip: "section", gap: 6 }, act: { f: actScreen, t: null, gap: 6 }, card: { f: cardScreen, t: null },
  cert: { f: certScreen, t: null }, std: { f: stdScreen, t: null }, chem: { f: chemScreen, t: null, tip: "chem" }, fr: { f: frScreen, t: null, gap: 6 }, settings: { f: settingsScreen, t: null },
  certs: { f: certsScreen, t: () => "Certifications", gap: 6 }, limits: { f: limitsScreen, t: () => "Exposure limits", gap: 6 }, saved: { f: savedScreen, t: () => "Saved", gap: 6 },
  library: { f: () => window.formsLibraryScreen(), t: () => "My forms" }, resources: { f: resourcesScreen, t: () => "Resources" }, tools: { f: toolsScreen, t: () => "Calculators", gap: 10 },
  nfpa70e: { f: nfpaScreen, t: () => "NFPA 70E" }, formlist: { f: a => window.formsHome(a), t: a => window.entryTitle(a) || "Forms" }, formscat: { f: a => window.formsCatScreen(a), t: a => CAT_TITLE[a] || a, gap: 6 },
  charts: { f: chartsScreen, t: a => a === "exposure" ? "Exposure charts" : "Field charts" }, standards: { f: standardsScreen, t: () => "Standards", gap: 6 },
  sources: { f: aboutSources, t: () => "Sources & copyright" }, map: { f: mapScreen, t: () => "Map" }, export: { f: exportScreen, t: () => "Export library", gap: 6 },
  form: { f: a => window.formEdit(a), t: a => window.formTitle(a), tip: "form", gap: 10 },
};
async function route() {
  const [v0, ...rest] = (location.hash.slice(1) || "safety").split("/");
  const extra = (window.SITE_VIEWS || {})[v0];
  const r = ROUTES[v0] || (extra ? { f: extra.f || extra, t: extra.t || (() => extra.title || ""), } : ROUTES.ask);
  const v = ROUTES[v0] || extra ? v0 : "ask";
  const arg = decodeURIComponent(rest.join("/"));
  if (CUR) SCROLL[CUR] = $("#scroll").scrollTop;
  CUR = location.hash.slice(1) || "safety";
  if (r.home) { TAB = v; sessionStorage.setItem("odexTab", v); }
  A.f = {}; A.n = 0;
  document.querySelector(".fab")?.remove(); closeMenu();
  drawNav(r.home ? v : "");
  const title = r.t ? await r.t(arg) : null;
  drawTop(title, !r.home);
  const m = main(); m.className = r.gap ? "gap" + r.gap : ""; m.innerHTML = `<div class="progress"></div>`;
  const cur0 = CUR; try { await r.f(arg); if (window.afterRoute && CUR === cur0) afterRoute(v, m); } catch (err) { console.error(err); m.innerHTML = `<div class="verify"><div class="arc b">Couldn't open this</div><div class="f13">${esc(err.message)}</div></div>`; }
  $("#scroll").scrollTop = SCROLL[CUR] || 0;
  showTip(v === "form" ? (window.formTip ? window.formTip(arg) : "form") : r.tip);
}
window.addEventListener("hashchange", route);
// build number under the logo (owner 12/02: "just put what build number it is below the odex logo, just the number"): the website's
// commit count (web/build.gradle.kts adds it), or the app's own build number in the Windows / Android app
const verHtml = () => { const m = document.querySelector('meta[name="odex-build"]'), n = (m && +m.content) || (!ME.site && ME.code) || 0;
  return n ? `<div class="ver" translate="no">${esc(String(n))}</div>` : ""; };
const logoHtml = style => `<div class="logo-wrap" style="${style || ""}"><div class="logo-btn" onclick="openMenu(event)" title="Menu"><img src="logo.png" alt="Menu"></div>${verHtml()}</div>`;
function drawNav(sel) {
  const item = ([k, l, icn]) => `<div class="nav-item${k === sel ? " on" : ""}" onclick="go('${k}')"><div class="pill">${ic(icn)}</div><div>${l}</div></div>`;
  $("#navbar").innerHTML = TABS.map(item).join("");
  $("#rail").innerHTML = logoHtml() + TABS.map(item).join("");
}
// TopAppBar: back arrow (not on a home tab), the ODEX logo (the menu), the page title. Pages with their own back row hide it.
function drawTop(title, back) {
  const t = $("#topbar");
  if (title === null) { t.classList.add("hidden"); return; }
  t.classList.remove("hidden");
  t.innerHTML = (back ? `<button class="icon-btn" title="Back" onclick="history.back()">${ic("arrow_back")}</button>` : "") +
    logoHtml(back ? "margin-left:0" : "") + `<div class="title">${esc(title)}</div>` + viewSwitch();
}
function openMenu(ev) {
  closeMenu();
  const r = ev.currentTarget.getBoundingClientRect();
  const s = document.createElement("div"); s.className = "scrim"; s.onclick = closeMenu;
  const m = document.createElement("div"); m.className = "menu"; m.style.left = r.left + "px"; m.style.top = (r.bottom + 4) + "px";
  // 12/03 (owner): "add the nobel gas, chemical and element chart to the tools menu too" -> the logo menu (his pick); "limits:chem" opens that tab
  m.innerHTML = [["Saved", "bookmark", "saved"], ["Chemicals", "science", "limits:chem"], ["Elements", "apps", "limits:el"], ["Noble gases", "air", "noble"],
    ["Calculators", "calculate", "tools"], ["Settings & logs", "settings", "settings"]]
    .map(([l, i, g]) => `<div class="mitem" onclick="closeMenu();menuGo('${g}')">${ic(i)}${l}</div>`).join("");
  document.body.append(s, m);
}
function menuGo(g) { const [r, tab] = g.split(":"); if (tab) sessionStorage.setItem("odexLim", tab); go(r); }
function closeMenu() { document.querySelectorAll(".menu,.scrim").forEach(e => e.remove()); }

// first-time tips (TipBubble.kt / Tips.kt): once per screen; "Turn off tips" hides them all
async function showTip(key) {
  document.getElementById("tip")?.remove();
  if (!key || LS.get("odex.tipsOff", false) || LS.get("odex.tip." + key, false)) return;
  const home = await cached("home", "/api/home");
  const t = home.tips[key]; if (!t) return;
  const b = document.createElement("div"); b.id = "tip";
  b.innerHTML = `<div class="arc b f15">💡 ${esc(t.t)}</div><div class="f14">${esc(t.x)}</div><div class="row"><button class="btn text muted" id="tipOff">Turn off tips</button><span class="grow"></span><button class="btn filled" id="tipOk">Got it</button></div>`;
  document.body.appendChild(b);
  $("#tipOk").onclick = () => { LS.set("odex.tip." + key, true); b.remove(); };
  $("#tipOff").onclick = () => { LS.set("odex.tipsOff", true); b.remove(); };
}

// "Update available" banner across the top (owner 11/27): the Windows app reads the latest public release (AppUpdate.kt)
function updateBanner(u) {
  if (!u || !u.version || LS.get("odex.skip", "") === u.version) return;
  const bar = $("#updbar");
  bar.className = "";
  bar.style.cssText = "background:var(--arcdeep);color:var(--arclight);display:flex;align-items:center;gap:8px;padding:8px 12px;flex-wrap:wrap";
  bar.innerHTML = `${ic("download")}<div class="grow"><b>Update available: ODEX-1.0 ${esc(u.version)}</b> <span class="f13">(you have ${esc(ME.version)}). Run the new setup; your forms are kept.</span></div>` +
    `<a class="btn filled" href="${esc(u.download || u.page)}" target="_blank" rel="noopener">Download</a>` +
    `<button class="btn text" id="updSkip">Skip this version</button><button class="btn text" id="updLater">Later</button>`;
  $("#updLater").onclick = () => bar.classList.add("hidden");
  $("#updSkip").onclick = () => { LS.set("odex.skip", u.version); bar.classList.add("hidden"); };
  if (u.auto) autoUpdateBar(u, bar);
}
// 11/28 (owner: "make it so that it just auto updates the app if you can without a browser"): Windows downloads the new app files itself,
// checks them against GitHub's SHA-256, then offers Restart now / Later (Later = installs when ODEX is closed). No browser, no Setup.exe.
function autoUpdateBar(u, bar) {
  const show = st => {
    const head = `${ic("download")}<div class="grow"><b>ODEX-1.0 ${esc(u.version)}</b> <span class="f13">(you have ${esc(ME.version)}) · `;
    if (st.state === "downloading" || st.state === "verifying" || st.state === "idle")
      bar.innerHTML = head + `${st.state === "verifying" ? "checking the download…" : `downloading the update… ${st.pct || 0}%`}</span></div>`;
    else if (st.state === "ready") {
      bar.innerHTML = head + `${st.later ? "installs when you close ODEX" : "ready. Your forms are kept."}</span></div>` +
        `<button class="btn filled" id="updNow">Restart and update</button>` + (st.later ? "" : `<button class="btn text" id="updLater2">Later</button>`);
      $("#updNow").onclick = async () => { bar.innerHTML = `${ic("download")}<div class="grow"><b>Updating: ODEX closes and opens again in a few seconds…</b></div>`; await api("/api/appupdate/restart", {}).catch(() => {}); };
      const l = $("#updLater2"); if (l) l.onclick = async () => { await api("/api/appupdate/later", {}).catch(() => {}); show({ ...st, later: true }); };
      return true;
    } else {
      bar.innerHTML = head + `the automatic update didn't work: ${esc(st.msg || "unknown error")}</span></div>` +
        `<a class="btn text" href="${esc(u.page)}" target="_blank" rel="noopener">Release page</a><button class="btn text" id="updX">Close</button>`;
      $("#updX").onclick = () => bar.classList.add("hidden");
      return true;
    }
  };
  const poll = async () => { const st = await api("/api/appupdate/status").catch(() => null); if (!st) return; if (!show(st)) setTimeout(poll, 800); };
  show(u.status || { state: "downloading", pct: 0 }); poll();
}

async function start() {
  // owner 11/28: "default to all for all the filters": every visit starts with All (role, industry, trade); picks hold during the visit
  LS.set("odex.role", ""); LS.set("odex.ind", ""); LS.set("odex.trade", "All trades"); sessionStorage.removeItem("odexChemInd");
  if (window.applyMine) await applyMine();   // Mine (saved trade) starts from that trade's filters
  try { ME = await api("/api/me"); } catch { return; }
  $("#login").classList.add("hidden"); $("#app").classList.remove("hidden");
  route();
  if (ME.desktop && !ME.site) api("/api/appupdate").then(updateBanner).catch(() => {});
}

// ======================= ASK (AskScreen) =======================
const EXAMPLES = ["fall protection height construction", "not covered by OSHA", "contest a citation deadline", "types of OSHA inspections", "hydrogen sulfide PEL",
  "fatality reporting deadline", "written safety programs required", "13.8 kV minimum approach distance", "trench protective system depth"];
async function askScreen(q) {
  const run = text => { text = (text || "").replace(/\n/g, " ").trim(); if (!text) return; Saved.addRecent({ kind: "Q", key: text, label: text }); go("ask", text); };
  const direct = q && SEC_RE.test(q) ? await api("/api/section?id=" + encodeURIComponent(q.match(SEC_RE)[1])).catch(() => null) : null;
  const top = (window.SITE_ASK_TOP ? window.SITE_ASK_TOP() : "") + (!q && window.insideCard ? await insideCard(false) : "");   // 11/28: live counts
  main().innerHTML = top + tf({ id: "q", label: "Search OSHA rules: words, a topic, or a section (1926.501)", value: q }) +
    `<div class="btns" id="askbtn">${charged(q ? "Searching…" : "Search", () => run($("#q").value), true)}</div>` +
    (direct ? chip(`Open 29 CFR ${direct.id}: ${direct.t.slice(0, 50)}`, () => go("section", direct.id)) : "") + `<div id="res" style="display:flex;flex-direction:column;gap:8px"></div>`;
  $("#q").onkeydown = e => { if (e.key === "Enter") run($("#q").value); };
  if (!q) {
    $("#res").innerHTML = `<div class="muted">Try:</div>` + EXAMPLES.map(e => panel(`<div>${esc(e)}</div>`, () => run(e))).join("");
    return;
  }
  const r = await api((ME.desktop ? "/api/ask?q=" : "/api/search?q=") + encodeURIComponent(q));
  if (!document.getElementById("res")) return;   // left the page while searching
  $("#askbtn .btn").textContent = "Search";
  if (!r.ready) { $("#res").innerHTML = `<div class="warn f13">Search is still being prepared. Try again in a few seconds.</div>`; return; }
  const forms = await formCounts();
  let h = (r.sds || []).map(s => sdsTop(s)).join("");
  if (r.verified) h += verifiedAnswer(r.verified, q, forms);
  if (r.extract) h += panel(`<div class="row arc b">${ic("electric_bolt", "s16")}&nbsp; From the sources, word for word (no AI)</div><div class="pre">${esc(r.extract)}</div>` +
    `<div class="chips wrap">${(r.cited || []).map((p, i) => chip(`${i + 1}. ${p.cite}`, () => openPassage(p, q, p.quote ? [p.quote] : []))).join("")}</div>`);
  if (r.note) h += `<div class="warn f13">${esc(r.note)}</div>`;
  const fs = (r.forms || []).slice(0, 4), cs = (r.charts || []).slice(0, 2);
  if (fs.length || cs.length) h += `<div style="display:flex;flex-direction:column;gap:6px"><div class="muted b">Forms and charts</div>${fs.map(e => formEntryRow(e, forms)).join("")}${cs.map(c => chartView(c, false)).join("")}</div>`;
  // 11/28 (owner: "update search to search everything, certs, procedures etc"): guides / procedures, certifications, standards, Federal
  // Register rules, charts and forms that match every word (spelling mistakes forgiven), best match first
  const LIBK = { card: ["Guide / procedure", "menu_book"], cert: ["Certification", "workspace_premium"], std: ["Standard", "library_books"],
    fr: ["Federal Register", "gavel"], chart: ["Chart", "monitor_heart"], form: ["Form", "description"] };
  const lib = (r.lib || []).filter(x => !(x.k === "form" && fs.some(e => e.key === x.id)) && !(x.k === "chart" && cs.some(c => c.id === x.id)));
  const libRow = x => { const [kind, icon] = LIBK[x.k] || [x.k, "search"];
    const open = () => x.k === "card" ? go("card", x.id) : x.k === "cert" ? go("cert", x.id) : x.k === "std" ? go("std", x.id) : x.k === "fr" ? (x.id.startsWith("http") ? window.open(x.id, "_blank", "noopener") : go("fr"))
      : x.k === "chart" ? cached("charts", "/api/charts/all").then(all => { const c = all.find(z => z.id === x.id); if (c) dialog(c.title, chartView(c, true), [["Close", null]]); })
      : x.k === "form" ? newForm(x.id) : null;
    return `<div class="listrow" onclick="${on(open)}"><div class="ico">${ic(icon)}</div><div class="txt"><div class="t">${esc(x.t)}</div><div class="s"><span class="arc b">${esc(kind)}</span>${x.s ? " · " + esc(x.s) : ""}</div>${x.x ? `<div class="s f12">${esc(x.x)}</div>` : ""}</div>${ic("chevron_right", "chev")}</div>`; };
  if (window.jobTitles) await jobTitles();
  const jobHits = window.jobMatches ? jobMatches((await certMeta()).jobs || [], q).slice(0, 3) : [];
  if (jobHits.length) h += `<div style="display:flex;flex-direction:column;gap:6px"><div class="muted b">Trades</div>` + jobHits.map(j => `<div class="listrow" onclick="${on(() => { if (j.hitPos) sessionStorage.setItem("odexPos", j.hitPos); go("trade", j.t); })}"><div class="ico">${ic("engineering")}</div><div class="txt"><div class="t">${esc(j.t)}</div><div class="s">Certifications, common hazards and forms for this trade</div></div>${ic("chevron_right", "chev")}</div>`).join("") + `</div>`;
  if (lib.length) h += `<div style="display:flex;flex-direction:column;gap:6px"><div class="muted b">In the library: guides, procedures, certifications, standards (${lib.length})</div>` +
    lib.slice(0, 8).map(libRow).join("") + (lib.length > 8 ? `<details><summary class="arc b" style="cursor:pointer;padding:6px 4px">Show ${lib.length - 8} more</summary><div style="display:flex;flex-direction:column;gap:6px">${lib.slice(8).map(libRow).join("")}</div></details>` : "") + `</div>`;
  if (r.passages.length) h += `<div class="muted b">Sources (best match first)</div>` + r.passages.map((p, i) => passageCard(i + 1, p, q)).join("");
  if (!r.passages.length && !lib.length && !fs.length && !cs.length && !(r.sds || []).length && !r.verified) h += `<div class="muted">Nothing found. Try fewer words, or a rule number like 1926.501.</div>`;
  h += disclaimer();
  const res = $("#res"); if (res) res.innerHTML = h;   // 11/29 sweep: the person may have left the screen while titles loaded
}
function openPassage(p, q, quotes) {
  if (p.k === "REG") return openSection(p.key, p.anchor, q, quotes);
  if (p.k === "ACT") return go("act", p.key); if (p.k === "CARD") return go("card", p.key); if (p.k === "CERT") return go("cert", p.key);
  if (p.k === "STD") return go("std", p.key); if (p.k === "CHEM") return go("chem", p.key); if (p.k === "FR") return go("fr");
}
let NEXT_HL = null;
function openSection(key, anchor, q, m) { NEXT_HL = { q: q || "", m: (m || []).filter(Boolean) }; go("section", key + (anchor ? "#" + anchor : "")); }
const passageCard = (n, p, q) => panel(`<div class="arc f12 b">${n}. ${esc(p.kind)} · ${esc(p.cite)}</div>${p.verify ? `<div class="warn f12">⚠ A change to this rule has been proposed: open to see what to verify</div>` : ""}${p.title ? `<div class="sb">${esc(p.title)}</div>` : ""}<div class="muted f13">${marked(p.text, p.marks)}</div>`, () => openPassage(p, q));
function verifiedAnswer(v, q, forms) {
  const closest = v.closest;
  let h = `<div class="row arc b">${ic("verified")}&nbsp; ${closest ? "Closest verified answer" : "Verified answer"}</div>`;
  if (closest) h += `<div class="f13">Answers: “${esc(v.questions[0])}” (from the best-matching rule; check it fits your question)</div>`;
  h += `<div class="muted f11">Each line was checked word for word against the rule it cites.</div>`;
  if (v.ask && v.parts.length > 1) h += `<div class="sb" style="margin-top:6px">It depends: ${esc(v.ask)}</div>`;
  v.parts.forEach(p => {
    h += `<div style="margin-top:8px">${esc(p.text)}</div>`;
    // 11/29: "aid:<key>" = the first aid ODEX shows (CDC / NIOSH / OSHA summary); "cert:<id>" = the library's certification record
    const WILD_AID = /^aid:(snake|coral|lizard|widow|recluse|scorpion|sting|fireant|tick|mosquito|caterpillar|kissing|contact|photo|ingest|nettle|spines?|pollen|attack|rabies|jelly|gator)$/;
    h += p.srcKey ? chip(p.srcCite || p.cite, () => openSection(p.srcKey, p.srcAnchor, q, [p.fact, p.quote]))
      : /^cert:/.test(p.cite) ? chip("Certification record (open it)", () => go("cert", p.cite.slice(5)))
      : /^aid:/.test(p.cite) ? (WILD_AID.test(p.cite) ? chip("First aid · CDC / NIOSH guidance (ODEX summary) · Natural hazards", () => go("nature")) : `<div class="arc f12">First aid · CDC / NIOSH / OSHA / NWS guidance (ODEX summary)</div>`)
      : `<div class="arc f12">${esc(p.cite)}</div>`;
    if (p.srcText) h += `<div class="muted f12">“${marked(p.srcText, p.srcMarks)}”</div>`;
  });
  if (v.forms && v.forms.length && window.CATALOG) {
    const fs = v.forms.map(k => window.CATALOG.find(e => e.key === k)).filter(Boolean);
    if (fs.length) h += `<div class="muted b f12" style="margin-top:8px">Forms for this</div>` + fs.map(e => formEntryRow(e, forms)).join("");
  }
  return panel(h);
}
function sdsTop(s) {   // SdsTopCard
  return `<div class="sdstop" onclick="${on(() => go("chem", s.i))}"><div class="ico">${ic("science")}</div><div class="grow"><div class="row"><span style="color:#F2A31B;font-size:11px;font-weight:900">SDS · CHEMICAL SHEET&nbsp;&nbsp;</span>${signalBadge(s.sig)}</div>` +
    `<div class="b f16">${esc(s.n)}${s.cas ? `  (CAS ${esc(s.cas)})` : ""}</div>${s.pel ? `<div class="f13 one">OSHA: ${esc(s.pel)}</div>` : ""}${s.idlh ? `<div class="warn f13">IDLH ${esc(s.idlh)}</div>` : ""}` +
    `${!s.pel && s.note ? `<div class="muted f12 clamp2">${esc(s.note.split(". ")[0])}.</div>` : ""}${reactLine(s)}` +
    `<div class="muted f12">Hazards, exposure limits, first aid, where it's found, official SDS links</div></div><span style="color:#F2A31B">${ic("chevron_right")}</span></div>`;
}
// 12/02 (owner): the reacts-dangerously logic on the chemical and element lists too
const reactLine = c => c.rn ? `<div class="f12 b one" style="color:#E53935">Reacts dangerously with ${esc(c.rl.join(", "))}${c.rn > c.rl.length ? ` +${c.rn - c.rl.length} more` : ""}</div>` : "";
const signalColor = s => ({ danger: "#E53935", warning: "#FB8C00" })[(s || "").toLowerCase()] || "#6E6E6E";
const signalBadge = s => s ? `<span class="badge" style="background:${signalColor(s)}">${esc(s.toUpperCase())}</span>` : "";
// the /api/ask route on the phone's web view: /api/search answers instead (no verified map there); keep both shapes
// ======================= BROWSE (BrowseScreen / PartScreen / SectionScreen / ActScreen) =======================
async function browseScreen() {
  const [parts, home] = await Promise.all([cached("parts", "/api/parts"), cached("home", "/api/home")]);
  main().innerHTML = tf({ id: "jump", label: "Jump to a section (e.g. 1910.147, 2200.34)" }) + `<div id="found"></div>` + oshaParts(parts, home);
  let t = null;
  $("#jump").oninput = e => { clearTimeout(t); const v = e.target.value.trim(); t = setTimeout(async () => {
    const m = v.match(SEC_RE); const s = m ? await api("/api/section?id=" + encodeURIComponent(m[1])).catch(() => null) : null;
    $("#found").innerHTML = s ? chip(s.part === "FOM" ? `Open FOM ${s.t.slice(0, 60)}` : s.part === "LOI" ? `Open OSHA letter ${s.t.slice(0, 50)}` : `Open 29 CFR ${s.id}: ${s.t.slice(0, 60)}`, () => go("section", s.id)) : ""; }, 250); };
}
const sentence = s => s ? s.charAt(0) + s.slice(1).toLowerCase() : "";
const oshaParts = (parts, home) => titleBlock("29 CFR: every OSHA part", `eCFR text as of ${home.ecfr} · plus OSHRC (2200) and OALJ (18) hearing rules`) +
  parts.map(p => panel(`<div class="arc b">${p.n === "FOM" ? "Field Operations Manual" : p.n === "LOI" ? "OSHA interpretation letters" : "Part " + esc(p.n)}</div><div class="f14">${esc(sentence(p.t))}</div>`, () => go("part", p.n))).join("");
async function partScreen(n) {
  const p = await api("/api/part?n=" + encodeURIComponent(n));
  main().innerHTML = backRow(n === "LOI" ? "OSHA interpretation letters" : n === "FOM" ? "Field Operations Manual (CPL 02-00-164)" : `Part ${n}: ${sentence(p.t)}`) +
    p.subs.map(sp => `<div class="arc b" style="padding-top:8px">${sp.l ? `Subpart ${esc(sp.l)}: ${esc(sp.t)}` : esc(sp.t)}</div>` + sp.secs.map(s => `<div class="row click" style="padding:6px 4px;align-items:flex-start" onclick="${on(() => go("section", s.id))}">` +
      `<span class="arc f13" style="width:92px;flex:none">${s.app ? "App" : n === "FOM" ? "Ch. " + esc(s.id.replace("FOM ", "")) : n === "LOI" ? "Letter" : "§ " + esc(s.id)}</span><span class="f14 grow">${esc(s.t)}</span></div>`).join("")).join("");
}
async function sectionScreen(arg) {
  const [id, anchor] = arg.split("#");
  const h = NEXT_HL || { q: "", m: [] }; NEXT_HL = null;
  const s = await api("/api/section?id=" + encodeURIComponent(id) + "&a=" + encodeURIComponent(anchor || "") + "&q=" + encodeURIComponent(h.q) + "&m=" + encodeURIComponent(h.m.join("\n")));
  const fom = s.part === "FOM";
  const item = { kind: "SEC", key: id, label: `29 CFR ${id} ${s.t}` };
  Saved.addRecent(item);
  let out = backRow(s.part === "LOI" ? `OSHA letter ${s.t}` : fom ? `FOM ${s.t}` : `${/^App/i.test(s.t) ? "" : "§ "}${s.id} ${s.t}`, bookmarkBtn(item)) +
    (s.url ? srcLink(fom ? "OSHA's FOM chapter on osha.gov" : s.part === "LOI" ? "This letter on osha.gov" : "This section on eCFR (official, current)", s.url) : "") + verifyBanner(s.notes) +
    (!fom && s.part !== "LOI" && /^\d{4}\.\d+/.test(s.id) && window.luSectionSlot ? luSectionSlot(s.id) : "") +   // liveupdates.js: amended since the library
    (s.part === "LOI" ? `<div class="muted f12">Interpretation letters explain the rules as they stood when written. Check that the cited standard hasn't changed since.</div>` : "");
  if (s.toc.length > 1) out += panel(`<div class="arc b f13">Contents (${s.paras.length} paragraphs, tap to jump)</div>` + s.toc.map(([i, l, t]) => `<div class="row click" style="padding:6px 0;align-items:flex-start" onclick="document.getElementById('p${i}').scrollIntoView()"><span class="arc f14" style="width:52px;flex:none">${l && !/^APPENDIX/i.test(t) ? esc(l) + "." : ""}</span><span class="f14 grow">${esc(t)}</span></div>`).join(""), null, "toc");
  out += s.paras.map(([lab, t, table], i) => `<div class="para${i === s.hi ? " hl" : ""}${table ? " tbl" : ""}" id="p${i}">${fom && lab && (i === 0 || s.paras[i - 1][0] !== lab) ? `<div class="arc f12 b">§ ${esc(lab)}</div>` : ""}${table ? esc(t) : marked(t, (s.marks || {})[i])}</div>`).join("");
  out += disclaimer();
  main().innerHTML = out;
  if (s.hi > 0) setTimeout(() => document.getElementById("p" + s.hi)?.scrollIntoView({ block: "start" }), 30);
  upFab(s.toc.length > 1 ? "Back to contents" : "Back to top", () => (s.toc.length > 1 ? document.querySelector(".toc") : main()).scrollIntoView());
}
function upFab(title, f) {
  const b = document.createElement("button"); b.className = "fab hidden"; b.title = title; b.innerHTML = ic("keyboard_arrow_up"); b.onclick = f; document.body.appendChild(b);
  const sc = $("#scroll"); const chk = () => b.classList.toggle("hidden", sc.scrollTop < 400); sc.onscroll = chk; chk();
}
async function actScreen(usc) {
  const all = await cached("act", "/api/act");
  const a = all.find(x => x.usc === usc); if (!a) { main().innerHTML = backRow("Not found"); return; }
  const item = { kind: "ACT", key: usc, label: `${a.cite} ${a.t}` }; Saved.addRecent(item);
  const home = await cached("home", "/api/home");
  main().innerHTML = backRow(`${a.cite}: ${a.t}`, bookmarkBtn(item)) + (a.url ? srcLink(`29 U.S.C. ${a.usc} at uscode.house.gov (official)`, a.url) : "") +
    a.paras.map(p => `<div class="para">${esc(p)}</div>`).join("") + `<div class="muted f11">${esc(home.act)}</div>`;
}

// ======================= LAW (LawScreen / CardScreen) =======================
const LAW_TABS = [["Coverage", ["Covered", "Not covered"]], ["OSH Act", ["OSH Act"]], ["Enforcement", ["Enforcement"]], ["Inspections", ["Inspections"]], ["Timelines", ["Timelines"]],
  ["Hearings", ["Hearings"]], ["Employer duties", ["Employer duties"]], ["Worker duties", ["Worker duties"]]];
async function lawScreen() {
  const cards = await cached("cards", "/api/cards");
  const tab = sessionStorage.getItem("odexLaw") || "Coverage";
  const cats = LAW_TABS.find(t => t[0] === tab)[1];
  let h = panel(lawHereSlot(false)) + panel(luRulesSlot()) + pills(LAW_TABS.map(t => [t[0], t[0]]), tab, v => { sessionStorage.setItem("odexLaw", v); lawScreen(); });   // lawhere.js (owner 11/29)
  h += cards.filter(c => cats.includes(c.cat)).map(c => panel(`<div class="f11 b" style="color:${c.cat === "Not covered" ? "var(--warn)" : "var(--arc)"}">${esc(c.cat.toUpperCase())}</div><div class="b">${esc(c.t)}</div><div class="muted f13">${esc(c.x.slice(0, 220))}…</div>`, () => go("card", c.id))).join("");
  if (tab === "OSH Act") { const act = await cached("act", "/api/act"); h += titleBlock("Full text of the Act", "29 USC 651–678") + act.map(a => panel(`<div class="arc f12 b">${esc(a.cite)}</div><div class="f14 clamp3">${esc(a.t)}</div>`, () => go("act", a.usc))).join(""); }
  if (tab === "Hearings") h += chip("Full OSHRC Rules of Procedure: Part 2200", () => go("part", "2200"));
  if (tab === "Inspections") h += chip("Full inspection rules: Part 1903", () => go("part", "1903"));
  main().innerHTML = h;
}
async function cardScreen(id) {
  const cards = await cached("cards", "/api/cards");
  const c = cards.find(x => x.id === id); if (!c) { main().innerHTML = backRow("Not found"); return; }
  const item = { kind: "CARD", key: id, label: c.t }; Saved.addRecent(item);
  main().innerHTML = backRow(c.t, bookmarkBtn(item)) + verifyBanner(c.notes) + panel(`<div class="f15 pre" style="line-height:1.4">${esc(c.x)}</div>`) +
    `<div class="muted f12">Sources: ${esc(c.src)}</div>` + refChips(c.refs) + disclaimer();
}

// ======================= SAFETY (SafetyScreen) =======================
const SAFETY_TABS = [["forms", "Forms"], ["sds", "SDS"], ["osha", "OSHA"], ["ansi", "ANSI"], ["ieee", "IEEE / NESC"], ["nfpa", "NFPA"], ["nerc", "NERC"], ["astm", "ASTM"], ["ul", "UL"], ["asme", "ASME"],
  ["controls", "Hierarchy of controls"], ["prevent", "Hazard prevention"], ["programs", "Safety programs"], ["theory", "Accident theory"]];
const SAFETY_CATS = { controls: "Hierarchy of controls", prevent: "Hazard prevention", programs: "Safety programs", theory: "Accident theory" };
const PUBLISHER_TABS = { ansi: "ANSI", ieee: "IEEE (incl. NESC, ANSI C2)", nfpa: "NFPA", nerc: "NERC", astm: "ASTM", ul: "UL", asme: "ASME" };
async function safetyScreen() {
  const tab = sessionStorage.getItem("odexSafety") || "forms";
  const pick = v => { sessionStorage.setItem("odexSafety", v); sessionStorage.removeItem("odexSafetyQ"); safetyScreen(); };
  main().innerHTML = pills(SAFETY_TABS, tab, pick) + `<div id="stab" style="display:flex;flex-direction:column;gap:8px"><div class="progress"></div></div>`;
  const q = sessionStorage.getItem("odexSafetyQ") || "";
  const setQ = v => sessionStorage.setItem("odexSafetyQ", v);
  const el = $("#stab");
  if (tab === "forms") await window.formsMenu(el, q, setQ, true);
  else if (tab === "sds") await sdsItems(el, q, setQ);
  else if (PUBLISHER_TABS[tab]) await publisherItems(el, PUBLISHER_TABS[tab], q, setQ);
  else if (tab === "osha") { const [parts, home] = await Promise.all([cached("parts", "/api/parts"), cached("home", "/api/home")]);
    el.innerHTML = listRow("OSH Act, inspections, deadlines", "The law itself and how OSHA enforcement works", "gavel", () => go("law")) + oshaParts(parts, home); }
  else { const cards = await cached("cards", "/api/cards");
    el.innerHTML = cards.filter(c => c.cat === SAFETY_CATS[tab]).map(c => panel(`<div class="sb f16">${esc(c.t)}</div><div class="muted f13">${esc(c.x.slice(0, 200))}…</div>`, () => go("card", c.id))).join(""); }
}
// a search box that keeps focus while the list under it redraws
function liveSearch(el, label, q, setQ, draw, icon = "search") {
  el.innerHTML = tf({ id: "lq", label, value: q, icon }) + `<div id="lout" style="display:flex;flex-direction:column;gap:inherit"></div>`;
  const out = el.querySelector("#lout"); out.style.gap = getComputedStyle(el).gap;
  let t = null; const redraw = async v => { A_keep(); out.innerHTML = await draw(v); };
  el.querySelector("#lq").oninput = e => { setQ && setQ(e.target.value); clearTimeout(t); t = setTimeout(() => redraw(e.target.value), 120); };
  return redraw(q);
}
function A_keep() { /* handlers accumulate while a list redraws under a search box; they're cleared on the next screen */ }
// ---------- publishers (StandardsScreens.kt publisherItems / StandardRow / libraryGroup) ----------
const libraryGroup = s => s.org === "NERC" ? "NERC" : (s.id.startsWith("ieee") || s.org === "IEEE") ? "IEEE (incl. NESC, ANSI C2)" : s.org.startsWith("ASTM") ? "ASTM"
  : (s.org.includes("NFPA") || s.name.startsWith("NFPA") || s.org.includes("National Fire")) ? "NFPA" : (s.org.startsWith("UL") || s.name.startsWith("UL ")) ? "UL"
  : (s.name.includes("ANSI") || ["ASSP", "ISEA", "NEMA", "AWS", "ALI", "B11", "SAIA"].includes(s.org) || s.org.includes("Safety Professionals")) ? "ANSI"
  : (s.name.startsWith("ASME") || s.org.startsWith("ASME")) ? "ASME" : "Other";
const statusColor = s => s.startsWith("Mandatory") ? "#66BB6A" : s.startsWith("Subject to Future") ? "#FFD60A" : !s ? "var(--muted)" : "#9AA3AE";
async function myDocIds() { try { return new Set((await api("/api/mydocs")).map(d => d.to)); } catch { return new Set(); } }
function standardRow(s, attached) {
  return `<div class="stdrow" onclick="${on(() => go("std", s.id))}">${s.org === "NERC" ? `<span class="dot" style="background:${statusColor(s.status)}"></span>` : ""}<div class="grow">` +
    `<div class="arc f11">${esc([s.org, s.eff ? "effective " + s.eff : ""].filter(Boolean).join(" · "))}</div><div class="sb">${esc(s.name)}</div>${attached && attached.has(s.id) ? `<div class="f11" style="color:#66BB6A">📎 Your copy attached</div>` : ""}</div>${ic("chevron_right", "chev")}</div>`;
}
async function publisherItems(el, group, q, setQ) {
  const [all, att] = await Promise.all([cached("stds", "/api/standards"), myDocIds()]);
  await liveSearch(el, `Search ${group.split(" (")[0]} standards`, q, setQ, v => {
    const list = all.filter(s => libraryGroup(s) === group && (!v || `${s.name} ${s.org} ${s.kw || ""}`.toLowerCase().includes(v.toLowerCase())));
    return (group === "NFPA" && !v ? listRow("NFPA 70E Electrical Safety", "Energized work permit, arc flash & shock guides, OSHA's 70E letters, CESCP exam map", "electric_bolt", () => go("nfpa70e")) : "") +
      `<div class="muted f12">${list.length} standards · named and described in O-DEX's own words; the publisher's text is not included</div>` +
      list.map(s => standardRow(s, att)).join("") + (list.length ? "" : `<div class="muted">No standard matches "${esc(v)}".</div>`);
  });
}

// ---------- chemicals likely present by industry (owner 11/27; tools/chem_industries.py: OSHA / NIOSH / EPA sources) ----------
const chemInd = async () => C.ci || (C.ci = await (await fetch("chemind.json")).json());
const chemIndSel = () => sessionStorage.getItem("odexChemInd") || "";
// two rows: industry, and facility type (power plants of every kind, BESS, refineries, mills, fabs...); one choice at a time
function chemIndBar(ci, redraw) {
  if (sessionStorage.getItem("odexChemInd") === null && ci.industries[myInd()]) sessionStorage.setItem("odexChemInd", myInd());
  const pick = v => { sessionStorage.setItem("odexChemInd", v); redraw(); };
  return `<div class="muted f12" style="padding-left:4px">Likely on site: by industry</div>` + pills([["", "All"], ...Object.keys(ci.industries).map(k => [k, k])], chemIndSel(), pick) +
    `<div class="muted f12" style="padding-left:4px">or by facility type</div>` + pills(Object.keys(ci.facilities).map(k => [k, k]), chemIndSel(), pick);
}
const inChemInd = (ci, name) => { const k = chemIndSel(); return !k || ((ci.industries[k] || ci.facilities[k] || [])).includes(name); };

// ---------- SDS (StandardsScreens.kt sdsItems / chemicalItems) ----------
async function sdsItems(el, q, setQ) {
  const g = await cached("sds", "/api/sds");
  await liveSearch(el, "Search chemicals: name, SF6, H2S, CAS...", q, setQ, async v => {
    if (v.trim()) return chemicalItems(await api("/api/chems?q=" + encodeURIComponent(v)), v);
    const ci = await chemInd();
    let h = chemIndBar(ci, () => safetyScreen()) +
      (chemIndSel() ? chemicalItems((await cached("chemsAll", "/api/chems?q=")).filter(c => inChemInd(ci, c.n)), "").replace(/Chemicals( \(\d+\))?:/, `${esc(chemIndSel())}: chemicals likely on site:`) +
        `<div class="muted f11">From OSHA rules, NIOSH guidance, EPA chemical-use and accident-prevention lists for this kind of work. Not every one is at every site, and others can be: check the SDSs for the products actually on your site.</div>` : "") +
      `<div class="btns">${tonal("Exposure limits", () => go("limits"))}${tonal("HazCom program form", () => go("formlist", "tpl:plan-hazcom"))}</div>`;
    h += label("Reading an SDS: the 16 sections (tap one for OSHA's wording)");
    h += g.sections.map(([n, head, body, plain, pts]) => { const off = n >= 12 && n <= 15; const id = "sds" + n;
      return panel(`<div class="row"><span class="numdot" style="${off ? "background:var(--high);color:var(--text)" : ""}">${n}</span><div class="grow" style="padding-left:10px"><div class="sb">Section ${n}: ${esc(head)}</div>` +
        `${plain ? `<div class="muted f12">${esc(plain)}</div>` : ""}${off ? `<div class="warn f11">Not enforced by OSHA (other agencies), but must be on the SDS</div>` : ""}</div><span class="chev" id="${id}c">${ic("expand_more")}</span></div>` +
        (off ? "" : `<div id="${id}" class="hidden" style="padding:6px 0 0 38px"><div class="arc f11 b">OSHA's words (QuickCard 3493):</div>${(pts || [body]).map(t => `<div class="f13" style="padding-top:2px">• ${esc(t)}</div>`).join("")}</div>`),
        () => { const d = document.getElementById(id); if (!d) return; d.classList.toggle("hidden"); document.getElementById(id + "c").innerHTML = ic(d.classList.contains("hidden") ? "expand_more" : "expand_less"); }); }).join("");
    h += label("HazCom label procedures");
    h += (g.procedures || []).map((pr, k) => { const id = "proc" + k;
      return panel(`<div class="row"><div class="sb grow">${esc(pr.title)}</div><span class="chev" id="${id}c">${ic("expand_more")}</span></div>`, () => { const d = document.getElementById(id); d.classList.toggle("hidden"); document.getElementById(id + "c").innerHTML = ic(d.classList.contains("hidden") ? "expand_more" : "expand_less"); }) +
        `<div id="${id}" class="hidden">${panel(`<div class="row arc b">${ic("verified")}&nbsp; Verified answer</div><div class="muted f11">Each line was checked word for word against the rule it cites.</div>` + pr.parts.map(p => `<div style="margin-top:8px">${esc(p.text)}</div>` + chip(p.cite, () => openSection((p.cite.match(SEC_RE) || [""])[0], (p.cite.match(/\(.*$/) || [""])[0], pr.q, [p.fact]))).join(""))}</div>`; }).join("");
    h += label("Pictograms and the hazards they mean");
    h += g.pictograms.map(([n, hz]) => panel(`<div class="pictorow"><img src="pictograms/${esc(n.split(" (")[0].trim().toLowerCase().replace(/ /g, "-"))}.png" alt="${esc(n)}"><div><div class="arc b">${esc(n)}</div><div class="f13">${hz.map(esc).join(" · ")}</div></div></div>`)).join("");
    h += `<div class="muted f11">Pictogram images: OSHA (public domain), osha.gov/hazcom/pictograms.</div>`;
    if (g.gas) h += label("Gas cylinder labels (DOT diamonds)") + `<div class="muted f12">${esc(g.gas.note)}</div>` + g.gas.labels.map(l => panel(`<div class="pictorow"><img src="pictograms/${esc(l.file)}" alt="${esc(l.name)}"><div><div class="arc b">${esc(l.name)}</div><div class="f13">${esc(l.plain)}</div><div class="muted f11">${esc(l.rule)} (${esc(l.cite)})</div></div></div>`)).join("") +
      `<div class="f13">${esc(g.gas.extra)} (${esc(g.gas.extraCite)})</div><div class="muted f11">Sources: ${esc(g.gas.src)}</div>`;
    h += panel(`<div class="arc b">Labels</div><div class="f13">${esc(g.label)}</div>`);
    h += label("Employer duties (29 CFR 1910.1200, verbatim)") + g.rules.map(([c, t]) => panel(`<div class="arc f12">${esc(c)}</div><div class="f13">${esc(t)}</div>`, () => openSection("1910.1200", c.replace("1910.1200", ""), "", []))).join("");
    h += `<div><div class="muted f11">Sources: ${esc(g.src)}</div>${srcLink("OSHA SDS QuickCard", g.url)}</div>`;
    if (!chemIndSel()) h += chemicalItems(await cached("chemsAll", "/api/chems?q="), "");
    return h;
  });
}
function chemicalItems(list, q) {   // chemicalItems
  return label(`Chemicals (${list.length}): hazards, SDS links and exposure limits`).replace(/Chemicals \(\d+\)/, q ? `Chemicals (${list.length})` : "Chemicals") +
    (list.length ? "" : `<div class="muted f13">No chemical matches "${esc(q)}".</div>`) +
    list.map(c => `<div class="stdrow" style="border-radius:14px;padding:10px" onclick="${on(() => go("chem", c.i))}"><div class="grow"><div class="f14">${esc(c.n || c.syn)}</div><div class="muted f11">${esc([c.cas ? "CAS " + c.cas : "", c.idlh ? "IDLH " + c.idlh : "", c.haz ? "SDS / hazard links" : ""].filter(Boolean).join(" · "))}</div></div>${ic("chevron_right", "chev")}</div>`).join("");
}
// ---------- My documents (MyDocsList): files kept in this app copy ----------
async function myDocsList(el, prefix) {
  const all = (await api("/api/mydocs").catch(() => [])).filter(d => !prefix || d.to.startsWith(prefix));
  const sds = prefix === "sds:";
  const draw = (q) => {
    const shown = all.filter(d => !q || d.name.toLowerCase().includes(q.toLowerCase()));
    el.innerHTML = `<div class="btns">${charged(sds ? "Add an SDS" : "Add a document", () => pickFiles(prefix || "", false, () => myDocsList(el, prefix)), true)}</div>` +
      (all.length > 4 ? tf({ id: "mdq", label: sds ? "Search SDSs by product" : "Search my documents", icon: "search", value: q }) : "") +
      (shown.length ? "" : `<div class="muted f13">${sds ? "No SDSs yet. Add the supplier's SDS PDFs for the products on your site; they open here without internet." : "Nothing yet. Add standards you've bought (IEEE, NFPA, UL…), or save NERC PDFs from their pages."}</div>`) +
      shown.map(d => `<div class="stdrow" style="border-radius:14px;padding:10px"><span class="arc">${ic("description")}</span><div class="grow click" onclick="${on(() => openDoc(d))}"><div class="f14">${esc(d.name)}</div><div class="muted f11">${esc([d.std, Math.round(d.size / 1024) + " KB", d.added].filter(Boolean).join(" · "))}</div></div>` +
        (d.name.toLowerCase().endsWith(".pdf") ? `<button class="icon-btn arc" title="Print" onclick="${on(() => openDoc(d))}">${ic("print")}</button>` : "") +
        `<button class="icon-btn muted" title="Rename" onclick="${on(() => renameDoc(d, sds, () => myDocsList(el, prefix)))}">${ic("edit")}</button><button class="icon-btn muted" title="Delete" onclick="${on(async () => { await api("/api/mydoc/delete", { id: d.id }); myDocsList(el, prefix); })}">${ic("delete")}</button></div>`).join("");
    el.querySelector("#mdq")?.addEventListener("input", e => { const p = e.target.selectionStart; draw(e.target.value); const n = el.querySelector("#mdq"); n.focus(); n.setSelectionRange(p, p); });
  };
  el.style.cssText = "display:flex;flex-direction:column;gap:6px"; draw("");
}
function pickFiles(to, multiple, done, accept = "application/pdf,image/*,*/*") {
  const inp = document.createElement("input"); inp.type = "file"; inp.multiple = multiple; inp.accept = accept;
  inp.onchange = async () => { let last = null;
    for (const f of inp.files) { const data = await new Promise(r => { const rd = new FileReader(); rd.onload = () => r(rd.result); rd.readAsDataURL(f); });
      last = await api("/api/mydoc/add", { name: f.name, to: typeof to === "function" ? to(f.name) : to, data }).catch(e => { alert(e.message); return null; }); }
    done && done(last); };
  inp.click();
}
function renameDoc(d, sds, done) {
  const bg = dialog(sds ? "Product name" : "Name", tf({ id: "rn", label: "", value: d.name.replace(/\.[^.]+$/, "") }), [["Cancel", null], ["Save", async () => { await api("/api/mydoc/rename", { id: d.id, name: bg.querySelector("#rn").value }); done(); }]]);
}
async function openDoc(d) {
  const r = await api("/api/mydoc/get?id=" + encodeURIComponent(d.id));
  const a = document.createElement("a"); a.href = r.data; a.download = r.name; a.target = "_blank"; document.body.appendChild(a); a.click(); setTimeout(() => a.remove(), 1000);
}

// ======================= MORE (MoreScreen) =======================
async function moreScreen() {
  const home = await cached("home", "/api/home");
  main().innerHTML = (window.insideCard ? await insideCard(false) : "") + label("Reference") +
    listRow("My certs", "Save your certification cards, let ODEX read them, and count down to each renewal (Windows app)", "badge", () => go("mycerts")) +
    listRow("Trades", `${((await certMeta()).jobs || []).length} trades and job titles: certifications, common hazards and forms for yours · save it to tailor ODEX`, "engineering", () => go("trades")) +
    listRow("Certifications", `${home.certs} OSHA, electrical, construction and industry credentials`, "workspace_premium", () => go("certs")) +
    listRow("Standards", `IEEE, NERC (${home.nerc}), NFPA, UL, NETA, ANSI, ASTM · attach your purchased copies`, "library_books", () => go("standards")) +
    listRow("Resources", "NIOSH/CDC, CCOHS, consultation, trade associations, unions, COSH", "groups", () => go("resources")) +
    listRow("Federal Register rules", "OSHA rulemaking, newest first", "gavel", () => go("fr")) +
    // 12/02 (owner): Tools moved under the field charts on the Safety page; the chemical and element tables are in Tools
    label("You") +
    listRow("Comments", "Suggest updates and vote on other people's ideas: the most-voted get built first", "forum", () => go("comments")) +
    listRow("Saved", "Bookmarks and recent lookups", "bookmark", () => go("saved")) +
    listRow("Settings & logs", "Library info, tips, crash logs", "settings", () => go("settings")) +
    listRow("About sources & copyright", "What is quoted word for word, what is summarized, how to read paid standards free", "info", () => go("sources")) +
    (window.SITE_MORE ? window.SITE_MORE() : "");
}
async function resourcesScreen() {
  const cards = await cached("cards", "/api/cards");
  main().innerHTML = cards.filter(c => c.cat === "Resources").map(c => panel(`<div class="sb f16">${esc(c.t)}</div><div class="muted f13">${esc(c.x.slice(0, 180))}…</div>`, () => go("card", c.id))).join("");
}
async function frScreen() {
  const list = await cached("fr", "/api/fr");
  main().innerHTML = backRow("Federal Register: OSHA rules (newest first)") + list.map(f => panel(`<div class="arc f12">${esc(f.d)} · ${esc(f.ty)} · ${esc(f.c)}</div><div class="sb">${esc(f.t)}</div>${f.cfr && f.cfr.length ? `<div class="muted f12">${esc(f.cfr.join(", "))}</div>` : ""}${f.a ? `<div class="muted f12">${esc(f.a)}</div>` : ""}`)).join("");
}
async function savedScreen() {
  const open = s => ({ SEC: () => go("section", s.key), ACT: () => go("act", s.key), CARD: () => go("card", s.key), CERT: () => go("cert", s.key), STD: () => go("std", s.key),
    CHEM: () => go("chem", s.key), FORM: () => go("form", s.key) }[s.kind] || (() => go("ask", s.key)))();
  const draw = () => {
    const marks = Saved.marks(), rec = Saved.recents();
    main().innerHTML = titleBlock("Bookmarks", "newest first") + (marks.length ? marks.map(s => panel(`<div>${esc(s.label)}</div>`, () => open(s))).join("") : `<div class="muted">Tap the bookmark on any page to keep it here.</div>`) +
      `<div class="row">${titleBlock("Recent", "newest first")}<span class="grow"></span>${textBtn("Clear", () => { Saved.clear(); draw(); })}</div>` +
      rec.map(s => panel(`<div class="clamp2">${s.kind === "Q" ? "Q: " : ""}${esc(s.label)}</div>`, () => open(s))).join("") + chip("Federal Register: OSHA rules, newest first", () => go("fr"));
  };
  draw();
}

// ======================= certifications (CertsScreen / CertScreen) =======================
const LEVEL_COLORS = { 1: "#FF5252", 2: "#FF9800", 3: "#FFD60A", 4: "#66BB6A" };
// no provider preference (owner 11/30: "no ties, so make it have no preference, just list cheapest options first"): options, then fees, then
// extra training that doesn't earn the cert; cheapest first in each, no listed price last, same price A to Z. Same order as tools/cert_prefer.py
const courseOrd = c => c.supp ? 2 : c.kind === "fee" ? 1 : 0;
const coursePrice = c => c.price == null ? 1e9 : +c.price;
const courseCmp = (a, b) => courseOrd(a) - courseOrd(b) || coursePrice(a) - coursePrice(b) || (a.p.toLowerCase() < b.p.toLowerCase() ? -1 : a.p.toLowerCase() > b.p.toLowerCase() ? 1 : 0);
const certMeta = async () => C.cm || (C.cm = await (await fetch("certmeta.json")).json());
async function certsScreen() {
  // one flow (owner 11/27: "make it more intuitive"): Industry -> Trade -> Position. The solar owner's-rep roles are positions too: they show in
  // the Position row for Solar, wind & BESS (or All); picking one lists that role's certifications in the order to get them, filters kept.
  const [D, M] = await Promise.all([cached("certs", "/api/certs"), certMeta()]); if (window.jobSizes) await jobSizes(); if (window.jobTitles) await jobTitles();
  const ss = k => sessionStorage.getItem("odexCert" + k) || "", set = (k, v) => sessionStorage.setItem("odexCert" + k, v);
  const st = { ind: myInd(), role: myRole(), tr: ss("Tr"), pos: ss("Pos2"), rep: ss("Pos"), f: "", myCard: window.myTradeCard ? await myTradeCard() : "", mcCard: window.myCertsCard ? await myCertsCard() : "" };
  const meta = id => M.certs[id] || { i: [], t: [], p: [], r: [], courses: [] };
  const ladderRows = rows => `<div class="legend">${[1, 2, 3, 4].map(l => `<span><i style="background:${LEVEL_COLORS[l]}"></i>${esc(D.levels[l])}</span>`).join("")}</div>` +
    rows.map(([id, l, why], i) => { const x = D.certs.find(c => c.id === id); if (!x) return "";
      return `<div class="lvlrow" onclick="${on(() => go("cert", id))}"><div class="bar" style="background:${LEVEL_COLORS[l]}"></div><div class="n" style="background:${LEVEL_COLORS[l]}">${i + 1}</div><div class="grow" style="padding:10px"><div class="f11 b" style="color:${LEVEL_COLORS[l]}">${esc((D.levels[l] || "").toUpperCase())}</div><div class="b">${esc(x.name)}</div><div class="muted f12">${esc(why)}</div></div></div>`; }).join("");
  const draw = () => {
    if (st.ind !== myInd()) { st.tr = st.pos = ""; set("Tr", ""); set("Pos2", ""); }
    st.ind = myInd(); st.role = myRole();
    const inInd = D.certs.filter(x => (!st.ind || meta(x.id).i.includes(st.ind)) && (!st.role || (meta(x.id).r || []).includes(st.role)));
    const trades = M.trades.filter(t => inInd.some(x => meta(x.id).t.includes(t)));
    const inTr = inInd.filter(x => !st.tr || meta(x.id).t.includes(st.tr));
    const poss = M.positions.filter(q => inTr.some(x => meta(x.id).p.includes(q)));
    const showRep = (!st.ind || st.ind === "Solar, wind & BESS") && (!st.role || st.role === "Owner's rep");
    if (!showRep && st.rep) { st.rep = ""; set("Pos", ""); }
    const row = (label, items, sel, pick) => `<div class="muted f12" style="padding-left:4px">${label}</div>` + pills(items, sel, pick);
    let h = (st.mcCard || "") + (st.myCard || "") + `<div id="jobq"></div>` + roleIndBar(draw);
    if (st.ind) h += row("Trade", [["", "All"], ...trades.map(x => [x, x])], st.tr, v => { st.tr = v; st.pos = ""; set("Tr", v); set("Pos2", ""); draw(); });
    const posItems = [["", "All"], ...poss.map(x => ["g:" + x, x]), ...(showRep ? D.positions.map(x => ["r:" + x.id, "Solar owner's rep: " + x.t]) : [])];
    h += row("Position", posItems, st.rep ? "r:" + st.rep : st.pos ? "g:" + st.pos : "", v => {
      st.pos = v.startsWith("g:") ? v.slice(2) : ""; st.rep = v.startsWith("r:") ? v.slice(2) : ""; set("Pos2", st.pos); set("Pos", st.rep); draw(); });
    const p = D.positions.find(x => x.id === st.rep);
    if (p) {   // the role's certifications, in the order to get them
      h += `<div class="muted f12">${esc(p.t)}: in the order to get them. O-DEX guidance for solar-farm owner's-rep roles, not law; "Must have" cites the rule or duty behind it.</div>` + ladderRows(p.c);
      main().innerHTML = h; return;
    }
    if (st.role && !st.tr && !st.pos) {   // what this role needs in this industry, in order
      h += st.ind ? panel(`<div class="arc b f13">${esc(st.role)} · ${esc(st.ind)}: what to get, in order</div><div class="muted f12">${esc(M.roleHelp[st.role])}</div>` +
          `<div class="muted f12">O-DEX guidance, not law. "Must have" cites the rule that requires it when you do that work.</div>` + ladderRows((M.ladders[st.ind] || {})[st.role] || []))
        : `<div class="muted f12" style="padding-left:4px">Pick an industry to see what a ${esc(st.role)} needs, in order.</div>`;
      h += label("All certifications for this role");
    }
    h += tf({ id: "cf", label: "Filter", value: st.f }) + `<div id="clist" style="display:flex;flex-direction:column;gap:6px"></div>`;
    main().innerHTML = h;
    // 11/28: type your job title -> the matching trades, each with all its certifications (trades.js)
    const jq = $("#jobq");
    if (jq && window.jobMatches) {
      jq.innerHTML = tf({ id: "jt", label: "Your job title (e.g. lineman, pipefitter, safety officer)", icon: "search", value: st.jt || "" }) + `<div id="jres" style="display:flex;flex-direction:column;gap:6px"></div>` +
        textBtn("Browse all trades", () => go("trades"));
      const show = v => { st.jt = v; const hits = v.trim() ? jobMatches(M.jobs || [], v).slice(0, 6) : [];
        $("#jres").innerHTML = hits.map(j => `<div class="listrow" onclick="${on(() => { if (j.hitPos) sessionStorage.setItem("odexPos", j.hitPos); go("trade", j.t); })}"><div class="ico">${ic("engineering")}</div><div class="txt"><div class="t">${esc(j.t)}</div>${j.hitPos || j.hitTitle ? `<div class="s arc">${esc(j.hitPos ? "Position: " + j.hitPos : "Job title: " + j.hitTitle)}</div>` : ""}<div class="s">${j.c.length + (j.x || []).length} certifications · ${j.h.length} common hazards${(j.a || []).length ? " · " + esc(j.a.slice(0, 2).join(", ")) : ""}</div></div>${ic("chevron_right", "chev")}</div>`).join("") ||
          (v.trim() ? `<div class="muted f13">No trade matches that title. Try one word, or browse all trades.</div>` : ""); };
      let tt = null; $("#jt").oninput = e => { clearTimeout(tt); tt = setTimeout(() => show(e.target.value), 120); }; show(st.jt || "");
    }
    const list = () => { const f = st.f.toLowerCase();
      // 11/29 (owner): most common jobs first, OSHA 10 / 30 on top (trades.js certOrder); a picked position keeps its ladder order
      const shown0 = inTr.filter(x => (!st.pos || meta(x.id).p.includes(st.pos)) && (!f || `${x.name} ${x.learn} ${x.issuer} ${x.kw || ""} ${x.cat || ""}`.toLowerCase().includes(f)));
      const shown = st.pos || st.rep || !window.certOrder ? shown0 : certOrder(shown0);
      // 11/28 (owner: "only showing 65 but it says there 248"): say it's filtered, and offer one tap back to everything
      const filtered = st.role || st.ind || st.tr || st.pos || f;
      $("#clist").innerHTML = `<div class="row" style="align-items:center;gap:8px"><div class="muted f12 grow">${filtered ? `Showing ${shown.length} of ${D.certs.length} certifications` : `${shown.length} certifications`}${st.role ? " · " + esc(st.role) : ""}${st.ind ? " · " + esc(st.ind) : ""}${st.tr ? " · " + esc(st.tr) : ""}${st.pos ? " · " + esc(st.pos) : ""}${f ? " · “" + esc(st.f) + "”" : ""}</div>` +
        (filtered ? textBtn("Show all", () => { LS.set("odex.solarRole", ""); LS.set("odex.ind", ""); set("Tr", ""); set("Pos2", ""); set("Pos", ""); st.f = ""; st.tr = st.pos = st.rep = "";
          if (window.MODE && MODE() === "mine") LS.set("odex.mode", "normal"); route(); }) : "") + `</div>` +
        shown.map(x => { const co = meta(x.id).courses, pc = co.filter(c => courseOrd(c) === 0 && c.price != null);
          const lo = pc.length ? Math.min(...pc.map(c => +c.price)) : null;
          return panel(`<div class="arc f11 one">${esc(x.cat)} · ${esc(x.issuer)}</div><div class="b">${esc(x.name)}</div>${x.hours ? `<div class="muted f12">${esc(x.hours)}</div>` : ""}${typeof JOBSZ !== "undefined" && JOBSZ && JOBSZ.need[x.id] >= 1000 ? `<div class="muted f11">Needed in trades employing ${aboutN(JOBSZ.need[x.id])} U.S. workers</div>` : ""}` +
            `${x.ry ? `<div class="f12 b" style="color:#FFD60A">Renew: ${esc(x.ry)}</div>` : ""}${lo != null ? `<div class="f12" style="color:var(--ok)">${lo ? "From $" + lo.toFixed(2) : "Free option"}</div>` : ""}${co.some(c => c.combo) ? `<div class="f11 b" style="color:#FFD60A">Combo available</div>` : ""}`, () => go("cert", x.id)); }).join("") ||
        `<div class="muted">No certification matches these filters.</div>`; };
    $("#cf").oninput = e => { st.f = e.target.value; list(); }; list();
  };
  draw();
}
async function certScreen(id) {
  const D = await cached("certs", "/api/certs");
  const x = D.certs.find(c => c.id === id); if (!x) { main().innerHTML = backRow("Not found"); return; }
  const item = { kind: "CERT", key: id, label: x.name }; Saved.addRecent(item);
  const fld = (l, v) => v ? `<div class="arc f11 b">${esc(l.toUpperCase())}</div><div class="f14 pre">${esc(v)}</div>` : "";
  const roles = D.positions.map(p => [p, p.c.find(c => c[0] === id)]).filter(r => r[1]);
  const home = await cached("home", "/api/home");
  let h = backRow(x.name, bookmarkBtn(item));
  if (roles.length) h += panel(`<div class="arc b f13">Solar owner's-rep roles</div>` + roles.map(([p, c]) => `<div class="f13" style="color:${LEVEL_COLORS[c[1]]}">● ${esc(p.t)}: ${esc(D.levels[c[1]])}</div>`).join(""));
  const cert = !x.id.startsWith("oti-") && !x.id.startsWith("out-") && !(x.url || "").includes("osha.gov");
  h += panel(fld("Issued by", x.issuer) + fld("Category", x.cat) + fld("What you learn / what it requires", x.learn) + fld("Eligibility (summarized from the issuer's official document)", x.elig) +
    (cert ? legalAlert(home.certLegal) : "") +
    fld("Hours", x.hours) + fld("Prerequisites", x.prereq) +
    ((x.ry || x.renew) ? `<div class="arc f11 b">RENEWAL</div>${x.ry ? `<div class="f18 b" style="color:#FFD60A">${esc(x.ry)}</div>` : ""}${x.renew ? `<div class="f14" style="color:#FFD60A">${esc(x.renew)}</div>` : ""}` : "") +
    fld("Notes", x.notes) + fld("Source", x.src) + (x.url ? srcLink("Issuer's official page / document", x.url) : ""));
  const cm = (await certMeta()).certs[id];
  if (cm && cm.courses.length) {
    // singles, then combos with what they save (owner 11/27: "let people know when there is combo courses that could save them time or money or both")
    const all = (await certMeta()).certs, M2 = await certMeta();
    // cheapest single course for a certification (the course itself, so one course covering two certifications is counted once)
    const cheapest = cid => { const cs = ((all[cid] || {}).courses || []).filter(c => !c.combo && courseOrd(c) === 0 && c.price != null); return cs.length ? cs.reduce((a, b) => (+b.price < +a.price ? b : a)) : null; };
    const courseRow = c => `<a class="listrow" style="padding:10px 12px;background:var(--high)" href="${esc(c.u)}" target="_blank" rel="noopener noreferrer"><div class="txt"><div class="t f14">${esc(c.t)}</div>` +
      `<div class="s">${c.supp ? `<span class="b f11" style="color:#FFD600">EXTRA TRAINING, NOT THE CERT</span> · ` : ""}${c.kind === "official" ? `<span class="arc b f11">OFFICIAL</span> · ` : c.kind === "fee" ? `<span class="b f11" style="color:#4FC3F7">EXAM / LICENSE FEE</span> · ` : ""}${esc(c.p)}${c.price != null ? ` · <span style="color:var(--ok);font-weight:700">${+c.price === 0 ? "Free" : "$" + (+c.price).toFixed(2)}</span>${c.was && c.was > c.price ? ` <s>$${(+c.was).toFixed(2)}</s>` : ""}` : " · price on the provider's page"}</div>` +
      (c.note ? `<div class="f11" style="color:#FFD600">${esc(c.note)}</div>` : "") +
      (c.pnote ? `<div class="muted f11">${esc(c.pnote)}</div>` : "") + `</div>${ic("open_in_new", "arc")}</a>`;   // 11/29: where the price came from / why none
    const singles = cm.courses.filter(c => !c.combo), combos = cm.courses.filter(c => c.combo).sort(courseCmp);
    let ch = ["Courses and official pages, cheapest first", "Exam and license fees", "Extra training: doesn't earn this cert"].map((t, i) => { const r = singles.filter(c => courseOrd(c) === i).sort(courseCmp);
      return r.length ? `<div class="arc b f13" style="padding-top:6px">${t}</div>` + r.map(courseRow).join("") : ""; }).join("");
    if (combos.length) ch += `<div class="arc b f13" style="padding-top:6px">Combos: one sign-up for more than one cert</div>` + combos.map(c => {
      const parts = (c.covers || []).map(cheapest), known = parts.every(v => v != null);
      const sum = known ? [...new Map(parts.map(x => [x.u, +x.price])).values()].reduce((a, b) => a + b, 0) : null;
      const names = (c.covers || []).map(cid => (D.certs.find(x => x.id === cid) || {}).name || cid);
      const save = sum != null && c.price ? sum - c.price : null;
      const msg = save != null && save > 0.5 ? `Saves $${save.toFixed(2)} compared with buying the courses separately ($${sum.toFixed(2)}), and one sign-up covers ${names.length}.`
        : save != null && save < -0.5 ? `Costs $${(-save).toFixed(2)} more than the cheapest separate courses ($${sum.toFixed(2)}), but one sign-up covers ${names.length}.`
        : `One sign-up covers ${names.length}${sum != null ? ` (separately from $${sum.toFixed(2)})` : ""}: saves time.`;
      return `<div class="f12" style="color:${save != null && save < -0.5 ? "#FFD600" : "var(--ok)"};font-weight:700;padding:4px 2px 0">${esc(msg)}</div><div class="muted f11" style="padding:0 2px">Covers: ${esc(names.join(" · "))}</div>` + courseRow(c); }).join("");
    ch += `<div class="muted f11">Prices are as listed on ${esc(cm.courses.reduce((d, c) => c.checked > d ? c.checked : d, M2.checked))} or earlier; only 360training prices are re-checked, on Sundays when the site is updated. No provider gets preference: each section lists the lowest listed price first, and anything without a listed price last. The cheapest isn't always accepted. Check that your employer or site accepts a course before you pay. Prices can change: the provider's page has the current one. ODEX isn't affiliated with or paid by any course provider.</div>`;
    h += panel(ch);
    // owner 11/30: "360 training have multiple website disguised as different providers ... make sure no misleading information is posted"
    if (cm.courses.some(c => c.kind !== "official" && c.kind !== "fee")) h += panel(`<div class="b f13" style="color:#FFD60A">Different name, same company</div>` +
      `<div class="f13">360training says its brands include Hard Hat Training, OSHAcampus, OSHA.com, AdvanceOnline, Compliance Training Online, UST Training, Atlantic Training, and the National OSHA, HAZWOPER and Forklift Foundations. ODEX lists 360training's courses under the name 360training. This list may not be complete, and other websites can resell its courses.</div>` +
      `<div class="f13">OSHA's list of authorized online 10/30-hour providers shows 360Training (OSHAcampus) and AdvanceOnline separately, but AdvanceOnline is a 360training brand. OSHA.com is not the government's site: that's osha.gov.</div>` +
      `<div class="f13">Before you pay, check who runs the course, who charges your card and whose name is on the certificate.</div>` +
      `<div class="muted f11">Checked 2026-11-30. Ownership can change. Brand names belong to their owners.</div>` +
      srcLink("360training's own brand list", "https://www.360training.com/contact") +
      srcLink("360training: Hard Hat Training purchase (2023)", "https://www.360training.com/press-media/acls-medical-safety-provisions") +
      srcLink("360training: AdvanceOnline purchase (2023)", "https://www.360training.com/press-media/advanceonline") +
      srcLink("OSHA's authorized online providers", "https://www.osha.gov/training/outreach/training-providers"));
  }
  if (cm) h += panel(`<div class="arc b f13">Who it's for</div><div class="muted f12">Industries</div><div class="f13">${esc(cm.i.join(" · "))}</div>` +
    (cm.t.length ? `<div class="muted f12">Trades</div><div class="f13">${esc(cm.t.length > 10 ? "All trades" : cm.t.join(" · "))}</div>` : "") + `<div class="muted f12">Positions</div><div class="f13">${esc(cm.p.join(" · "))}</div>`);
  if (x.st || x.id === "epa-ahera") h += `<div id="statep"></div>`;
  if (x.req.length) h += panel(`<div class="arc b" id="reqt">Full requirements in the regulation (${x.req.length} paragraphs, verbatim) ▼</div><div id="reqs" class="hidden">${x.req.map(([c, t]) => `<div class="arc f11 click" style="padding-top:6px" onclick="${on(ev => { ev.stopPropagation(); const m = c.match(SEC_RE); if (m) go("section", m[1]); })}">${esc(c)}</div><div class="f13">${esc(t)}</div>`).join("")}</div>`,
    () => { const r = $("#reqs"); r.classList.toggle("hidden"); $("#reqt").textContent = `Full requirements in the regulation (${x.req.length} paragraphs, verbatim) ${r.classList.contains("hidden") ? "▼" : "▲"}`; });
  if ((x.refs || []).length) h += `<div class="muted">Standards it covers</div>` + refChips(x.refs);
  // 11/29 (owner: "add a note on the osha 30 and 10 that getting an osha 30 usually means you dont need the 10"), checked against OSHA's
  // Outreach Training Program FAQ (osha.gov/training/outreach/faq): 30-hour = greater depth on an expanded list of topics; a 10-hour card is
  // returned when a student is upgraded to 30 hours (holding both "may inaccurately imply" 40 hours); the body requiring the training decides
  // what it accepts; Construction / General Industry cards don't expire.
  if (["out-c10", "out-c30", "out-g10", "out-g30"].includes(id)) h = panel(`<div class="sb">${ic("info", "arc")} OSHA 10-Hour or 30-Hour?</div>` +
    `<div class="f13">The 30-hour course covers the same core hazards as the 10-hour course in greater depth, along with an expanded list of topics, and is intended for supervisors and workers with safety responsibilities. ` +
    `A worker who holds a 30-hour card in an industry generally does not also need the 10-hour card in that industry; OSHA does not intend for a student to hold both, as that may suggest 40 hours of training. ` +
    `Whether a 30-hour card satisfies a specific 10-hour requirement is decided by the state, employer, union or owner that requires it, so confirm with them. ` +
    `Construction and General Industry Outreach cards do not expire, although some employers and jurisdictions require periodic refresher training.</div>` +
    `<div class="muted f11">Source: OSHA Outreach Training Program FAQ (osha.gov/training/outreach/faq). The Outreach program is voluntary and is not a certification.</div>`) + h;
  if (window.myCertForLib) h = (await myCertForLib(id, x.name)) + h;   // 11/29: your own copy + countdown (apps)
  main().innerHTML = h;
  if (x.st || x.id === "epa-ahera") statePanel($("#statep"), D, x);
}
function statePanel(el, D, x) {   // StatePanel
  let st = LS.get("odex.state", ""), pick = false;
  const draw = () => {
    let h = `<div class="arc f11 b">THIS DEPENDS ON YOUR STATE</div>`;
    if (!st || pick) h += `<div class="f14">Which state do you work in?</div><div class="chips wrap">${D.states.map(([code]) => `<button class="fchip small${st === code ? " on" : ""}" onclick="${on(() => { st = code; LS.set("odex.state", code); pick = false; draw(); })}">${code}</button>`).join("")}</div>`;
    else h += `<div class="row"><div class="b grow">${esc((D.states.find(s => s[0] === st) || [st, st])[1])}</div>${textBtn("Change state", () => { pick = true; draw(); })}</div>` +
      (x.stateHelp[st] || []).map(([l, u, note]) => (note ? `<div class="f13" style="color:#FFD60A">${esc(note)}</div>` : "") + srcLink(l, u)).join("");
    el.innerHTML = panel(h);
  };
  draw();
}

// ======================= exposure limits (LimitsScreen / ChemScreen) =======================
async function limitsScreen() {
  const home = await cached("home", "/api/home");
  const tab = sessionStorage.getItem("odexLim") || "chem";
  const ci = await chemInd();
  main().innerHTML = pills([["chem", `Chemicals (${home.chems})`], ["el", `Elements (${home.elements})`]], tab, v => { sessionStorage.setItem("odexLim", v); limitsScreen(); }) +
    chemIndBar(ci, () => limitsScreen()) + listRow("Noble gases", "Helium, neon, argon, krypton, xenon, radon, oganesson: data for calculations, phenomena, old books", "air", () => go("noble")) +
    `<div id="lim" style="display:flex;flex-direction:column;gap:6px"></div>`;
  const el = $("#lim");
  if (tab === "el") {
    const els = await cached("elements", "/api/elements");
    await liveSearch(el, "Element name, symbol or atomic number", "", null, v => { const f = v.trim().toLowerCase();
      return `<div class="muted f12">All 118 elements. Red = GHS Danger, orange = Warning, purple = radioactive. Tap one for its hazards, limits and what it reacts with.</div>` +
        els.filter(e => (!chemIndSel() || (e.cn && inChemInd(ci, e.cn))) && (!f || e.n.toLowerCase().includes(f) || e.s.toLowerCase() === f || String(e.z) === f)).map(e => { const rad = e.z >= 84 || e.z === 43 || e.z === 61; const col = rad ? "#8E44AD" : signalColor(e.sig);
          return `<div class="elem" ${e.i >= 0 ? `onclick="${on(() => go("chem", e.i))}"` : ""}><div class="sq" style="background:${col}"><span style="font-size:10px">${e.z}</span><b style="font-size:20px;font-weight:900">${esc(e.s)}</b></div>` +
            `<div class="grow" style="padding-left:12px"><div class="b f16">${esc(e.n)}</div>${e.cn && e.cn !== e.n ? `<div class="muted f12 one">${esc(e.cn)}</div>` : ""}<div class="f12 one" style="color:${e.pel ? "var(--arc)" : "var(--muted)"}">${e.pel ? "OSHA: " + esc(e.pel) : rad ? "Radioactive" : "No OSHA limit of its own"}</div>${reactLine(e)}</div>${hzPhoto("el:" + e.n, { t: `${e.n} (${e.s}), element ${e.z}`, why: e.pel ? "OSHA limit: " + e.pel : rad ? "Radioactive" : "" }, 40)}${signalBadge(e.sig)}</div>`; }).join(""); });
  } else {
    await liveSearch(el, "Chemical name, synonym or CAS no.", "", null, async v => {
      const list = (chemIndSel() && !v ? await cached("chemsAll", "/api/chems?q=") : await api("/api/chemlist?q=" + encodeURIComponent(v))).filter(c => inChemInd(ci, c.n));
      return `<div class="muted f12">${home.chems} chemicals and agents · OSHA, NIOSH, Cal/OSHA, EPA AEGL</div>` + list.map(c => panel(`<div class="row"><div class="b grow">${esc(c.n)}</div>${signalBadge(c.sig)}${c.cas ? `<span class="muted f12">&nbsp; ${esc(c.cas)}</span>` : ""}</div>${c.pel ? `<div class="arc f12 one">OSHA: ${esc(c.pel)}</div>` : ""}${c.idlh ? `<div class="warn f12">IDLH ${esc(c.idlh)}</div>` : ""}${reactLine(c)}`, () => go("chem", c.i))).join("");
    });
  }
}
async function chemScreen(i) {
  const ch = await api("/api/chem?i=" + encodeURIComponent(i));
  if (!ch) { main().innerHTML = backRow("Not found"); return; }
  const item = { kind: "CHEM", key: ch.i, label: "Limits: " + ch.n }; Saved.addRecent(item);
  let h = backRow(ch.n, bookmarkBtn(item));
  // 11/29: example photo for elements (photos.js; tap for full screen with the hazard and NIOSH first aid over it)
  const el = ((await cached("elements", "/api/elements").catch(() => [])) || []).find(e => e.i == ch.i);
  { const fa0 = (ch.npg || []).find(([k]) => /first aid/i.test(k)), nm = el ? `${el.n} (${el.s})` : ch.n;
    const ph = hzPhoto(el ? "el:" + el.n : "chem:" + ch.n, { t: nm, why: [ch.sig ? ch.sig.toUpperCase() : "", ch.idlh ? "IDLH " + ch.idlh : ""].filter(Boolean).join(" · "), aid: fa0 ? [fa0[1]] : [] }, 72);
    if (ph) h += `<div class="row" style="gap:12px;align-items:center">${ph}<div class="muted f12">Example photo of ${esc(nm)} (a sample or its structure). Tap it for full screen with its hazards and first aid.</div></div>`; }
  h += `<div class="btns">${ch.cas ? chip("CAS " + ch.cas) : ""}${ch.idlh ? `<span style="background:var(--warn);color:#000;border-radius:8px;padding:4px 8px">IDLH ${esc(ch.idlh)}</span>` : ""}${ch.skin ? chip("Skin") : ""}${ch.ca ? chip("NIOSH: potential carcinogen") : ""}</div>`;
  if (ch.syns.length) h += `<div class="muted f12">Also: ${esc(ch.syns.join("; "))}</div>`;
  if (ch.sig) { const pic = ch.ghs.find(g => g[0] === "Pictograms"); h += `<div class="signal" style="background:${signalColor(ch.sig)}">${ic("warning")}<div><div class="blk f16">${esc(ch.sig.toUpperCase())}: HAZARDOUS</div>${pic ? `<div class="f13">${esc(pic[1])}</div>` : ""}</div></div>`; }
  if (ch.note) h += panel(`<div class="warn f13">${esc(ch.note)}</div>`);
  // 11/28 owner: "intuitive linking to all information regarding an exposure ... and a path to the appropriate form in the event of an exposure"
  { const all = await cached("charts", "/api/charts/all"); const key = ch.n.toLowerCase().replace(/\(.*?\)|,.*$/g, "").replace(/\b(inorganic|compounds?|and|as)\b/g, "").trim().split(/\s+/).slice(0, 2).join(" ");
    const rel = key.length > 2 ? all.filter(c => (c.t + " " + JSON.stringify(c.rows)).toLowerCase().includes(key)) : [];
    const fa = ch.npg.find(([k]) => /first aid/i.test(k));
    h += `<div class="panel" style="border:2px solid #E53935"><div class="b f16" style="color:#E53935">${ic("warning")} If someone is exposed</div>` +
      (fa ? `<div class="muted f12" style="padding-top:4px">First aid (NIOSH)</div><div class="f13">${esc(fa[1])}</div>` : "") +
      `<div class="muted f12" style="padding-top:6px">Get medical help for symptoms. Then record it:</div><div class="btns">` +
      tonal("Exposure report", () => newForm("tpl:inc-exposure", { substance: ch.n, object: ch.n })) + tonal("Injury / illness report", () => newForm("tpl:inc-injury")) +
      tonal("Exposure monitoring record", () => newForm("tpl:rec-exposure", { substance: ch.n })) + `</div>` +
      (rel.length ? `<div class="muted f12" style="padding-top:6px">Charts for ${esc(ch.n)} (${rel.length})</div>` + rel.map(c => chartView(c, false)).join("") : "") + `</div>`; }
  // 12/02: the noble gases have their own section
  if (/^(Helium|Neon|Argon|Krypton|Xenon|Radon|Oganesson)\b/i.test(ch.n)) h += `<div class="btns">${tonal("Noble gases section", () => go("noble"))}</div>`;
  if (ch.reactL.length) h += `<div class="react"><div class="blk f13" style="color:#E53935">REACTS DANGEROUSLY WITH</div><div class="muted f12">Keep apart in storage and use. Tap a material to open it.</div><div class="chips wrap">${ch.reactL.map(([l, ti, tn, ts]) => ti >= 0
    ? `<span class="rchip click b" style="background:${signalColor(ts || "danger")};color:#fff" onclick="${on(() => go("chem", ti))}">${esc(tn || l)}  ›</span>` : `<span class="rchip" style="background:var(--high)">${esc(l)}</span>`).join("")}</div>` +
    (ch.rsrc === "cameo" && ch.rcameo ? `<div class="muted f12" style="padding-top:6px">CAMEO Chemicals reactivity profile (NOAA), word for word:</div><div class="f13">${esc(ch.rcameo[0])}</div>${srcLink("CAMEO Chemicals page", ch.rcameo[1])}<div class="muted f11">Source: CAMEO Chemicals (NOAA) via NIH PubChem. NIOSH lists no reactive materials for this one.</div>`
      : `<div class="muted f11">Source: NIOSH Pocket Guide, Incompatibilities & Reactivities (linked both ways)</div>`) + `</div>`;
  else { const ni = (ch.npg.find(([k]) => /incompat/i.test(k)) || [])[1] || "";
    h += `<div class="panel" style="border:1px solid #555"><div class="b f13">Reacts dangerously with</div>` + (ch.rcameo ? `<div class="f13">${esc(ch.rcameo[0])}</div>${srcLink("CAMEO Chemicals page (NOAA)", ch.rcameo[1])}`
      : /^none reported/i.test(ni) ? `<div class="f13">None reported by NIOSH.</div>` : ni ? `<div class="f13">NIOSH: ${esc(ni)}</div>`
      : `<div class="f13">Not in ODEX's sources (NIOSH, CAMEO Chemicals).</div>`) +
      `<div class="muted f12">Check section 10 (stability and reactivity) of the supplier's SDS for the product you have.</div></div>`; }
  if (ch.ghs.length) h += panel(`<div class="arc b f13">Hazard classification (GHS) - NIH PubChem, word for word</div>` + ch.ghs.map(([k, v]) => `<div class="muted f12" style="padding-top:6px">${esc(k)}</div><div class="f13">${esc(v)}</div>`).join(""));
  if (ch.found) { const f = ch.found; h += panel(`<div class="warn b f14">Where it's found</div>${f.own ? `<div class="f14">${esc(f.own)}</div>` : ""}${f.site.length ? `<div class="arc f12 b" style="padding-top:6px">On a jobsite, watch for:</div>${f.site.map(s => `<div class="f13">• ${esc(s)}</div>`).join("")}` : ""}` +
    (f.chart ? chartView(f.chart, false) : "") + f.gov.map(([t, s]) => `<div class="f13" style="padding-top:6px">${esc(t)}</div><div class="muted f11">— ${esc(s)}</div>`).join("") + (f.cat.length ? `<div class="muted f12" style="padding-top:6px">Product uses reported to EPA: ${esc(f.cat.join(", "))}</div>` : "")); }
  h += `<div class="btns">${tonal("Save PDF", () => printDocFrom("/api/chemdoc?i=" + ch.i))}${tonal("Send", () => printDocFrom("/api/chemdoc?i=" + ch.i))}${tonal("Print", () => printDocFrom("/api/chemdoc?i=" + ch.i))}</div>`;
  if (ch.npg.length) h += panel(`<div class="arc b f13">NIOSH Pocket Guide (U.S. government, word for word)</div>` + ch.npg.map(([k, v]) => `<div class="muted f12" style="padding-top:6px">${esc(k)}</div><div class="f13">${esc(v)}</div>`).join(""));
  h += ch.limits.map(g => panel(`<div class="b f13" style="color:${g.src.startsWith("OSHA") ? "var(--arc)" : "var(--muted)"}">${esc(g.src)}</div>` + g.rows.map(([k, v]) => `<div class="row" style="align-items:flex-start"><span class="muted f13" style="width:120px;flex:none">${esc(k)}</span><span class="f14 grow">${esc(v)}</span></div>`).join("") +
    `<div class="chips wrap">${g.refs.filter(r => SEC_RE.test(r)).map(r => chip("Open § " + r, () => go("section", r.match(SEC_RE)[1]))).join("")}</div>`)).join("");
  h += panel(`<div class="arc b f13">Hazards & SDS (official sources)</div>${legalAlert(ch.legal)}${ch.links.map(([l, u]) => srcLink(l, u)).join("")}${ch.cas ? srcLink("Search PubChem for CAS " + ch.cas, "https://pubchem.ncbi.nlm.nih.gov/#query=" + ch.cas) : ""}` +
    `<div class="muted f11">An SDS is written by the supplier for its exact product, so O-DEX links to it rather than copying it. Get the SDS for the product on your site from its supplier (they must provide it, 29 CFR 1910.1200(g)) and add it under Safety → SDS to keep it offline.</div>`);
  h += `<div class="muted f11">OSHA PELs are the enforceable federal limits. NIOSH RELs, Cal/OSHA (California only) and EPA AEGLs (emergency planning) are shown for comparison. ACGIH TLVs are copyrighted and not included.</div>`;
  main().innerHTML = h;
}

// ======================= charts (ChartView / ChartsScreen / ChartEntryRows) =======================
const CHART_GROUPS = [
  ["Trenching & soil", "field", "#B9824A", "landscape", ["soil-classes", "soil-tests", "trench-soils"]],
  ["Fire", "field", "#E5483B", "local_fire_department", ["fire-classes", "fire-ext-types", "fire-extinguishers", "fire-hotwork", "fire-flammables", "fire-plans"]],
  ["Hazardous materials", "field", "#F2A31B", "warning", ["haz-hazcom", "haz-cylinders", "haz-flam-storage", "haz-corrosives"]],
  ["Wind, solar & BESS", "field", "#2EAD6B", "wind_power", ["wind-farm", "solar-pv", "batteries"]],
  ["Electrical clearances", "field", "#FFD60A", "electric_bolt", ["mad-ac", "power-lines"]],
  ["Falls, respirators & lighting", "field", "#3FA7D6", "height", ["fall-clearance", "respirator-apf", "illumination"]],
  ["Recordkeeping", "field", "#8D6E63", "description", ["records"]],
  ["Shock & arc flash", "exposure", "#FFC107", "electric_bolt", ["shock", "arcflash"]],
  ["Heat & cold", "exposure", "#FF7A2F", "thermostat", ["heat-index", "heat-illness", "cold-stress", "wind-chill"]],
  ["Air, gases & confined spaces", "exposure", "#26B5A6", "air", ["o2", "h2s", "co", "hazatmo"]],
  ["Dust, metals & chemicals", "exposure", "#A36BDB", "science", ["silica-tasks", "asbestos", "lead", "lead-tasks", "cadmium", "chromium-vi", "beryllium", "mda", "welding-metals", "health-stds", "lead-gi"]],
  ["Noise, RF & radiation", "exposure", "#7C8DA6", "hearing", ["noise", "rf-limits", "rf-effects", "laser", "radiation"]],
];
const OTHER_GROUP = ["Other", "field", "#9E9E9E", "monitor_heart", []];
const groupOf = id => CHART_GROUPS.find(g => g[4].includes(id)) || OTHER_GROUP;
const lum = hex => { const n = parseInt(hex.slice(1), 16); return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255; };
const inkOn = hex => lum(hex) > 0.5 ? "#000" : "#fff";
function chartView(c, open, inForm) {
  const [gname, kind, col, icon] = groupOf(c.id); const ink = inkOn(col); const id = "ch" + Math.random().toString(36).slice(2, 8);
  const tog = () => { const b = document.getElementById(id); b.classList.toggle("hidden"); const o = !b.classList.contains("hidden");
    document.getElementById(id + "x").innerHTML = ic(o ? "expand_less" : "expand_more"); const t = document.getElementById(id + "t"); if (t) t.textContent = `REFERENCE CHART  ·  tap to ${o ? "close" : "open"}`; };
  let body = "";
  if (c.id === "noise" && ROUTES.dbmeter) body += `<div>${charged("Open the decibel meter (live, uses the microphone)", () => go("dbmeter"))}</div>`;
  if ((c.found || []).length) body += `<div class="warn b f12">Where you'll find it on a jobsite</div>${c.found.map(f => `<div class="f13">• ${esc(f)}</div>`).join("")}`;
  if ((c.bands || []).length) {
    const cols = (c.legend || []).map(l => l[2] || "#2A2A2A");
    body += `<div class="grid"><table><tr>${c.cols.map((h, i) => `<td class="arc b f11">${i ? esc(h) : ""}</td>`).join("")}</tr>${c.rows.map((r, ri) => `<tr>${r.map((v, i) => { const b = (c.bands[ri] || [])[i]; const bg = b >= 0 ? cols[b] || "#2A2A2A" : i === 0 ? "transparent" : "#2A2A2A";
      return `<td style="background:${bg};color:${i === 0 ? "var(--arc)" : b >= 0 ? inkOn(bg) : "var(--text)"};${i === 0 ? "font-weight:700;width:44px" : ""}">${esc(v)}</td>`; }).join("")}</tr>`).join("")}</table></div>` +
      `<div class="muted f11">${esc(c.cols[0] || "")} · swipe sideways for more</div>` + (c.legend || []).map((l, i) => `<div class="row f12"><span style="width:14px;height:14px;border-radius:3px;background:${cols[i]};display:inline-block"></span>&nbsp; ${esc(l[0])}: ${esc(l[1] || "")}</div>`).join("");
  } else {
    const w = c.cols.length === 2 ? [35, 65] : c.cols.map(() => 100 / c.cols.length);
    body += `<div class="th" style="background:${col};color:${ink}">${c.cols.map((h, i) => `<span class="cell" style="width:${w[i]}%">${esc(h)}</span>`).join("")}</div>` +
      `<div>${c.rows.map(r => `<div class="tr">${r.map((x, i) => `<span class="cell" style="width:${w[i] || 30}%;${i ? "" : "font-weight:600"}">${esc(x)}</span>`).join("")}</div>`).join("")}</div>`;
  }
  if (c.note) body += `<div class="muted f12">${esc(c.note)}</div>`;
  body += `<div class="muted f11">Source: ${esc(c.src)}</div>${c.url ? srcLink("Open the original source", c.url) : ""}`;
  // owner 11/28: prefilled exposure forms at the bottom of each exposure chart (not inside a form that already shows the chart)
  if (kind === "exposure" && !inForm) {
    const what = c.t.split(/[:(]/)[0].trim();
    const chem = ["Dust, metals & chemicals", "Air, gases & confined spaces"].includes(gname);
    const route = chem ? (/mda|skin/i.test(c.id + JSON.stringify(c.rows)) ? ["Inhaled", "Skin"] : ["Inhaled"]) : [];
    const eff = (c.rows || []).find(r => /health effects|effects/i.test(String(r[0])));
    const pre = { substance: what, object: what, chart: c.id, ...(route.length ? { route } : {}), ...(eff ? { injury: "Watch for: " + eff[1] } : {}) };
    const hand = () => ME.site ? printDocFrom("/api/blank?id=inc-exposure&pre=" + encodeURIComponent(JSON.stringify(pre))) : openPdf({ blank: "inc-exposure" });
    body += `<div class="panel" style="border:2px solid #E53935;margin-top:6px"><div class="b f13" style="color:#E53935">${ic("warning")} Exposure to ${esc(what)}? Get medical help for symptoms, then record it:</div>` +
      `<div class="muted f12">Already filled in: substance, ${route.length ? "route, " : ""}${eff ? "symptoms to watch for, " : ""}and this chart.</div><div class="btns">` +
      tonal("Fill exposure report", () => newForm("tpl:inc-exposure", pre)) + tonal("Print hand-fill copy", hand) +
      tonal("Injury / illness report", () => newForm("tpl:inc-injury", { object: what })) +
      tonal("Exposure monitoring record", () => newForm("tpl:rec-exposure", { substance: what })) + `</div></div>`;
  }
  return `<div class="chart" style="background:${col}1a;border:${inForm ? 2 : 1}px solid ${col}"><div class="band" style="background:${col}"></div><div class="body">` +
    (inForm ? `<div id="${id}t" class="blk f11 click" style="color:${col}" onclick="${on(tog)}">REFERENCE CHART  ·  tap to ${open ? "close" : "open"}</div>` : "") +
    `<div class="head" onclick="${on(tog)}"><div class="cic" style="background:${col};color:${ink}">${ic(icon, "s20")}</div><div class="grow" style="padding-left:10px"><div class="b f15">${esc(c.t)}</div><div class="b f11" style="color:${col}">${kind === "exposure" ? "EXPOSURE CHART" : "FIELD CHART"} · ${esc(gname)}</div></div><span id="${id}x" style="color:${col}">${ic(open ? "expand_less" : "expand_more")}</span></div>` +
    `<div id="${id}" class="${open ? "" : "hidden"}" style="display:${open ? "flex" : ""};flex-direction:column;gap:4px">${body}</div></div></div>`;
}
async function chartEntryRows() {
  const all = await cached("charts", "/api/charts/all");
  const nf = all.filter(c => groupOf(c.id)[1] === "field").length, ne = all.length - nf;
  return `<div class="tiles">${[["field", "Field charts", nf, "#F2A31B", "engineering", "soil, fire, hazmat, batteries, clearances"], ["exposure", "Exposure charts", ne, "#26B5A6", "monitor_heart", "heat, cold, gases, noise, metals, shock"]]
    .map(([k, l, n, col, icn, s]) => `<div class="tile" style="background:${col}" onclick="${on(() => go("charts", k))}">${ic(icn)}<div class="t">${l}</div><div class="s">${n} charts · ${s}</div></div>`).join("")}</div>`;
}
async function chartsScreen(kind) {
  kind = kind === "exposure" ? "exposure" : "field";
  const all = await cached("charts", "/api/charts/all");
  const mine = all.filter(c => groupOf(c.id)[1] === kind), other = kind === "field" ? "exposure" : "field";
  main().innerHTML = `<div class="muted f13">${kind === "field" ? "Site rules and set-up: soil and trenching, fire, hazardous materials, batteries, electrical clearances, falls." : "What an exposure does to the body, and its limits: shock and arc flash, heat and cold, gases, dust and metals, noise and radiation."}</div>` + `<div id="cs" style="display:flex;flex-direction:column;gap:8px"></div>`;
  await liveSearch($("#cs"), `Search ${mine.length} ${kind} charts`, "", null, v => {
    const words = v.toLowerCase().split(/[^a-z0-9.]+/).filter(w => w.length > 1);
    const shown = mine.filter(c => !words.length || words.every(w => c.t.toLowerCase().includes(w) || c.src.toLowerCase().includes(w) || c.rows.some(r => r.some(x => x.toLowerCase().includes(w)))));
    let h = listRow(other === "field" ? "Field charts" : "Exposure charts", other === "field" ? "Soil, fire, hazmat, batteries, clearances" : "Heat, cold, gases, noise, metals, shock", other === "field" ? "engineering" : "monitor_heart", () => go("charts", other));
    if (!shown.length) h += `<div class="muted">No chart matches. Try one word, like "trench" or "noise".</div>`;
    for (const g of [...CHART_GROUPS, OTHER_GROUP].filter(g => g[1] === kind)) {
      const cs = shown.filter(c => groupOf(c.id) === g).sort((a, b) => { const i = x => { const k = g[4].indexOf(x.id); return k < 0 ? 99 : k; }; return i(a) - i(b); });
      if (cs.length) h += `<div class="groupbanner" style="background:${g[2]};color:${inkOn(g[2])}">${ic(g[3])}<span class="grow">${esc(g[0])}</span><span class="b">${cs.length}</span></div>` + cs.map(c => chartView(c, words.length > 0 && shown.length <= 3)).join("");
    }
    return h + `<div class="muted f12">Each value is checked word-for-word against its OSHA / CFR / National Weather Service source when the library is built. JHAs show the right charts automatically.</div>`;
  });
}

// ======================= NFPA 70E (Nfpa70eScreen) =======================
async function nfpaScreen() {
  const [cards, loi] = await Promise.all([cached("cards", "/api/cards"), cached("loi", "/api/part?n=LOI")]);
  const letters = loi.subs.flatMap(s => s.secs);
  const related = [["1910.333", "Selection and use of work practices"], ["1910.335", "Safeguards for personnel protection"], ["1910.137", "Electrical protective equipment"],
    ["1910.269", "Electric power generation, transmission, distribution"], ["1926.416", "Construction: general electrical requirements"]];
  main().innerHTML = `<div class="muted f13">NFPA 70E, Standard for Electrical Safety in the Workplace: summarized in plain language (the standard itself is copyrighted; NFPA offers free read-only access at nfpa.org). OSHA's own position is quoted from its letters.</div>` +
    label("Fill in, save and export as PDF") + listRow("Energized Electrical Work Permit", "Justification, shock & arc flash assessments, PPE, briefing, approvals", "assignment", () => go("formlist", "eewp")) +
    listRow("Job Hazard Analysis", "Use the Electrical energy chip for each step", "checklist", () => go("formlist", "jha")) +
    label("Guides") + cards.filter(c => c.cat === "NFPA 70E").map(c => listRow(c.t, "", null, () => go("card", c.id))).join("") +
    label("OSHA interpretation letters on 70E (newest first)") + letters.map(s => listRow(s.t, "Official OSHA letter, full text", "description", () => go("section", s.id))).join("") +
    label("Related OSHA rules") + related.map(([id, t]) => listRow("§ " + id, t, null, () => go("section", id))).join("");
}

// ======================= calculators (ToolsScreen) =======================
const money = n => "$" + Math.round(n).toLocaleString("en-US");
const lbs = n => Math.round(n).toLocaleString("en-US") + " lb";
async function toolsScreen() {
  const tab = sessionStorage.getItem("odexTool") || "cost";
  main().innerHTML = pills([["rig", "Rigging / hoisting"], ["cost", "Injury cost"], ["rates", "Incident rates"], ["risk", "Risk matrix"]], tab, v => { sessionStorage.setItem("odexTool", v); toolsScreen(); }) + `<div id="calc" style="display:flex;flex-direction:column;gap:10px"></div>`;
  const el = $("#calc");
  const num = (id, l, v = "") => tf({ id, label: l, value: v, inputmode: "decimal" });
  const val = id => el.querySelector("#" + id)?.value || "";
  const live = (ids, f) => { ids.forEach(id => el.querySelector("#" + id).addEventListener("input", f)); f(); };
  if (tab === "cost") {
    el.innerHTML = panel(`<div class="sb f17">Injury cost: OSHA $afety Pays method</div><div class="muted f12">Enter the direct cost of one injury (workers' comp medical + indemnity). Indirect costs (lost time, investigation, training a replacement, damage, schedule delays) are estimated with OSHA's multiplier, then the sales needed to pay for it from profit.</div>` +
      num("direct", "Direct cost per injury ($)") + num("count", "Number of injuries", "1") + num("margin", "Profit margin (%), optional") + `<div id="out"></div><div class="muted f11">Multipliers: under $3,000 ×4.5 · $3,000–4,999 ×1.6 · $5,000–9,999 ×1.2 · $10,000+ ×1.1 (OSHA $afety Pays). Estimates only.</div>` +
      chip('Background: the cost "iceberg"', () => go("card", "th-heinrich")));
    live(["direct", "count", "margin"], async () => { if (!(+val("direct") > 0)) { el.querySelector("#out").innerHTML = ""; return; }
      const r = await api(`/api/calc?op=cost&direct=${val("direct")}&count=${val("count")}&margin=${val("margin")}`).catch(() => null);
      el.querySelector("#out").innerHTML = r ? `<hr class="div">` + resultRow("Direct cost", money(r.direct)) + resultRow(`Indirect cost (×${r.ratio})`, money(r.indirect)) + resultRow("Total cost", money(r.total), true) +
        (r.st != null ? resultRow("Sales to cover direct cost", money(r.sd)) + resultRow("Sales to cover indirect cost", money(r.si)) + resultRow("Sales to cover total cost", money(r.st), true) : "") : ""; });
  } else if (tab === "rates") {
    el.innerHTML = panel(`<div class="sb f17">Incident rates</div><div class="muted f12">Rate = cases × 200,000 ÷ hours worked (200,000 = 100 full-time workers × 40 h × 50 weeks), so rates compare across company sizes. Use the OSHA 300 log counts.</div>` +
      num("hours", "Total hours worked by all employees") + num("rec", "Recordable cases (300 log)") + num("dart", "Days away, restricted or transferred cases") + num("lt", "Lost-time (days away) cases") + num("days", "Total lost workdays") +
      `<div id="out"></div><div class="muted f11">EMR (experience modification rate) is set by your workers' comp rating bureau (NCCI or state) from your claim history vs. your industry. 1.0 is average; under 1.0 lowers premiums and helps win bids.</div>`);
    live(["hours", "rec", "dart", "lt", "days"], async () => { let o = "";
      for (const [l, id] of [["TRIR (total recordable incident rate)", "rec"], ["DART rate", "dart"], ["LTIR (lost-time incident rate)", "lt"], ["Severity rate (lost days)", "days"]]) {
        if (val(id) === "") continue; const r = await api(`/api/calc?op=rate&cases=${val(id)}&hours=${val("hours")}`); if (r != null) o += resultRow(l, r.toFixed(2), true); }
      el.querySelector("#out").innerHTML = o; });
  } else if (tab === "risk") {
    const d = {};
    const draw = async () => { el.innerHTML = panel(`<div class="sb f17">Risk matrix (likelihood × severity)</div>${await window.riskGrid(d, "l0", "s0", "Rate the risk", draw)}<div class="muted f11">Bands: 1–4 Low · 5–9 Medium · 10–16 High · 20–25 Extreme. This is a general risk-matrix practice (ISO 31000 / ANSI Z590.3 concepts), not an OSHA requirement.</div>` +
      `<div class="btns">${tonal("Save as a full risk assessment", async () => { const r = await api("/api/form/new2", { key: "risk", init: { l0: d.l0, s0: d.s0 } }); go("form", r.id); })}</div>`); };
    draw();
  } else {
    el.innerHTML = panel(`<div class="sb f17">1. Gross load</div><div class="muted f12">Everything the top block holds on the load side: the load, rigging hardware, and the rope in the air (load rope and tag rope at their longest).</div>` +
      num("load", "Load: mount / antenna / radio / steel (lb)") + num("hw", "Rigging hardware and slings (lb)") + num("lrFt", "Load rope in the air (ft)") + num("lrW", "Load rope weight (lb/ft)") + num("trFt", "Tag rope in the air (ft)") + num("trW", "Tag rope weight (lb/ft)") + `<div id="o1"></div>`) +
      panel(`<div class="sb f17">2. Straight-tag lift: load line and tag line</div><div class="muted f12">Load line angle measured from VERTICAL; tag line angle measured from the GROUND. Smaller angles = smaller forces (industry practice: load line under 10°, tag line under 70°).</div>` +
        num("phi", "Load line angle from vertical (°)", "7") + num("tag", "Tag line angle from horizontal (°)", "60") + `<div id="o2"></div>` + num("heel", "Heel / snatch block: included angle between rope legs (°)", "90") + `<div id="o2b"></div>`) +
      panel(`<div class="sb f17">3. Parts of line (block and tackle)</div><div class="muted f12">Pull on the lead line. 100% = no friction; enter the block maker's sheave efficiency to include friction.</div>` + num("parts", "Parts of line supporting the load", "1") + num("eff", "Sheave efficiency per sheave (%)", "100") + `<div id="o3"></div>`) +
      panel(`<div class="sb f17">4. Sling legs</div><div class="muted f12">Equal legs, angle measured from horizontal. OSHA: don't use angles under 30° unless the sling maker or a qualified person allows it; for angles not in the sling's table use the next lower angle.</div>` + num("legs", "Number of legs carrying the load", "2") + num("sAng", "Sling angle from horizontal (°)", "60") + `<div id="o4"></div>`) +
      `<div class="muted f11">Planning aid only: statics with straight, equal legs. Gin pole capacity comes from its load chart (manufacturer / qualified engineer). Telecom rigging plans follow ANSI/ASSP A10.48 and ANSI/TIA-322 (named only); Class III needs a Qualified Person, Class IV also a Qualified Engineer. Sling rules: OSHA Guidance on Safe Sling Use (osha.gov/safe-sling-use).</div>`;
    const ids = ["load", "hw", "lrFt", "lrW", "trFt", "trW", "phi", "tag", "heel", "parts", "eff", "legs", "sAng"];
    live(ids, async () => {
      const r = await api("/api/calc?op=rig&" + ids.map(i => `${i}=${encodeURIComponent(val(i))}`).join("&"));
      const g = r.g > 0;
      el.querySelector("#o1").innerHTML = g ? `<hr class="div">` + resultRow("Gross load", lbs(r.g), true) + resultRow("ANSI/ASSP A10.48 class (by weight only)", r.cls) : "";
      el.querySelector("#o2").innerHTML = !g ? "" : r.tagOk ? `<hr class="div">` + resultRow("Load line force", lbs(r.ll), true) + resultRow("Tag line force", lbs(r.tl)) : `<hr class="div"><div class="warn b">These angles can't hold the load (tag + load-line angle reaches 90°). Change the rigging.</div>`;
      el.querySelector("#o2b").innerHTML = g && r.tagOk ? resultRow("Heel block force", lbs(r.heel), true) + resultRow("Top block force (rope down the tower)", lbs(r.top)) + resultRow("Capstan / hoist line pull (frictionless)", lbs(r.ll)) : "";
      el.querySelector("#o3").innerHTML = g ? `<hr class="div">` + resultRow("Lead line pull", lbs(r.pull), true) : "";
      el.querySelector("#o4").innerHTML = g && +val("sAng") > 0 ? `<hr class="div">` + resultRow("Load angle factor", r.factor.toFixed(3)) + resultRow("Tension in each leg", lbs(r.leg), true) + (+val("sAng") < 30 ? `<div class="warn b">Under 30°: not allowed without the sling manufacturer or a qualified person.</div>` : "") : "";
    });
  }
}

// ======================= standards (StandardsScreen / StdDetail) =======================
const POWER_ORGS = ["IEEE", "NFPA", "UL", "InterNational Electrical Testing Association (NETA)"];
async function standardsScreen() {
  const [all, home, att] = await Promise.all([cached("stds", "/api/standards"), cached("home", "/api/home"), myDocIds()]);
  const nerc = all.filter(s => s.org === "NERC");
  const st = { tab: sessionStorage.getItem("odexStd") || "power", solar: LS.get("odex.solar", true), fam: "" };
  const draw = () => {
    main().innerHTML = pills([["power", "IEEE & power"], ["nerc", `NERC (${nerc.length})`], ["astm", "ASTM"], ["safety", "Safety (ANSI, ASSP…)"], ["mine", "My documents"]], st.tab, v => { st.tab = v; sessionStorage.setItem("odexStd", v); draw(); }) + `<div id="sl" style="display:flex;flex-direction:column;gap:6px"></div>`;
    const el = $("#sl");
    if (st.tab === "mine") { myDocsList(el, ""); return; }
    liveSearch(el, "Search standards", "", null, v => {
      const f = v.toLowerCase();
      const list = (st.tab === "power" ? all.filter(s => POWER_ORGS.includes(s.org) || s.id.startsWith("ieee")) : st.tab === "nerc" ? nerc.filter(s => (!st.solar || s.solar) && (!st.fam || s.family === st.fam))
        : st.tab === "astm" ? all.filter(s => s.org.startsWith("ASTM")) : all.filter(s => s.org !== "NERC" && !POWER_ORGS.includes(s.org) && !s.id.startsWith("ieee") && !s.org.startsWith("ASTM")))
        .filter(s => !f || `${s.name} ${s.kw || ""}`.toLowerCase().includes(f));
      let h = "";
      if (st.tab === "nerc") h += `<div style="display:flex;flex-direction:column;gap:4px"><div class="row">${sw(st.solar, () => { st.solar = !st.solar; LS.set("odex.solar", st.solar); draw(); })}<span class="f13">&nbsp; Solar / BESS generator and substation standards only</span></div>` +
        `<div class="chips wrap">${["", ...home.families].map(fm => `<button class="fchip small${st.fam === fm ? " on" : ""}" onclick="${on(() => { st.fam = fm; draw(); })}">${esc(fm || "All")}</button>`).join("")}</div>` +
        `<div class="muted f11">Status and effective dates from nerc.com (U.S.). Green: in force · Yellow: future date.</div></div>`;
      return h + list.map(s => standardRow(s, att)).join("");
    });
  };
  draw();
}
function accessBadge(acc, org) {
  if (!acc) return "";
  const col = acc === "Purchase" ? "#FFB74D" : acc === "Public domain" ? "#66BB6A" : "#4FC3F7";
  const signUp = acc.startsWith("Free to read") ? (org === "NFPA" || org.startsWith("National Fire Protection") ? "https://www.nfpa.org/login" : org === "UL" || org.startsWith("UL ") ? "https://www.shopulstandards.com/Account/Register.aspx" : "") : "";
  const inner = `<span class="f11 b" style="margin-left:8px;border-radius:8px;background:${col}26;color:${col};padding:2px 8px;${signUp ? "text-decoration:underline" : ""}">${esc(signUp ? acc + ": sign up free ↗" : acc)}</span>`;
  return signUp ? `<a href="${signUp}" target="_blank" rel="noopener">${inner}</a>` : inner;
}
async function stdScreen(id) {
  const s = await api("/api/standard?id=" + encodeURIComponent(id));
  if (!s) { main().innerHTML = backRow("Not found"); return; }
  const item = { kind: "STD", key: id, label: s.name }; Saved.addRecent(item);
  const fld = (l, v, top = true) => v ? `<div class="muted f12" ${top ? 'style="padding-top:6px"' : ""}>${esc(l)}</div><div>${esc(v)}</div>` : "";
  let p = `<div class="row"><span class="arc f12 b">${esc(s.org)}</span>${accessBadge(s.acc, s.org)}</div>${legalAlert(s.legal)}`;
  if (s.status) p += `<div class="f13" style="color:${statusColor(s.status)}">${esc(s.status)}${s.eff ? ` · effective ${esc(s.eff)} (U.S.)` : ""}</div>`;
  if (s.org === "NERC") p += (s.purpose ? fld("Purpose (from the standard)", `“${s.purpose}”`, false) : "") + fld("What it means on site", s.key) + (s.applic ? `<div class="muted f12" style="padding-top:6px">Applicability (from the standard)</div><div class="f13">${esc(s.applic)}</div>` : "");
  else p += (s.scopeOfficial ? fld("Official scope (IEEE SA, reprinted with IEEE's permission policy)", `“${s.scopeOfficial}”`, false) + fld("In O-DEX's own words", s.scope) : fld("Scope (in O-DEX's own words)", s.scope, false)) +
    fld("In the field (O-DEX notes)", s.key) + fld("How OSHA uses it", s.osha) + `<div class="muted f11" style="padding-top:6px">The standard's own text is copyrighted and not included. Attach your purchased copy below.</div>`;
  p += (s.read || []).map(([l, u]) => srcLink(l, u)).join("") + (s.org === "NERC" ? srcLink("This standard on nerc.com (official PDF)", s.pdf || s.url) : srcLink("Publisher page (buy / details)", s.buy || s.url));
  if (s.credit) p += `<div class="muted f11">${esc(s.credit)}</div>`;
  let h = backRow(s.name, bookmarkBtn(item)) + panel(p);
  if ((s.ibr || []).length) h += panel(`<div class="arc b f13">Part of the OSHA rule by reference (29 CFR ${esc(s.ibr.map(x => x[0]).join(", "))})</div>` + s.ibr.slice(0, 6).map(([c, t]) => `<div class="arc f11 click" style="padding-top:6px" onclick="${on(() => { const m = c.match(SEC_RE); if (m) go("section", m[1]); })}">${esc(c)}</div><div class="f13">${esc(t)}</div>`).join("") +
    `<div class="muted f11" style="padding-top:6px">Read it free, read-only: ANSI IBR Portal, ASTM Reading Room or NFPA free access (links above), or at any OSHA office.</div>`);
  if (s.reqs.length) h += panel(`<div class="arc b f13">Requirements</div>` + s.reqs.map(([r, t]) => `<div class="f13" style="padding-top:4px">${esc(r)}. ${esc(t)}</div>`).join("") + `<div class="muted f11">Read the full requirements, measures and attachments in the official PDF on nerc.com.</div>`);
  if (s.cites.length) h += panel(`<div class="arc b f13">Where OSHA's regulations cite it (verbatim)</div>` + s.cites.slice(0, 20).map(([c, t]) => `<div class="arc f11 click" style="padding-top:6px" onclick="${on(() => { const m = c.match(SEC_RE); if (m) go("section", m[1]); })}">${esc(c)}</div><div class="f13">${esc(t)}</div>`).join(""));
  h += refChips(s.refs);
  h += panel(`<div class="arc b f13">Your copy</div><div id="mycopy"></div>`);
  main().innerHTML = h;
  myCopy($("#mycopy"), s);
}
async function myCopy(el, s) {   // MyCopy
  const docs = (await api("/api/mydocs").catch(() => [])).filter(d => d.to === s.id);
  el.innerHTML = docs.map(d => `<div class="row"><span style="color:#66BB6A">${ic("description")}</span><span class="f13 grow click" onclick="${on(() => openDoc(d))}">&nbsp; ${esc(d.name)}</span>` +
    (d.name.toLowerCase().endsWith(".pdf") ? `<button class="icon-btn arc" title="Print" onclick="${on(() => openDoc(d))}">${ic("print")}</button>` : "") +
    `<button class="icon-btn muted" title="Remove" onclick="${on(async () => { await api("/api/mydoc/delete", { id: d.id }); myCopy(el, s); })}">${ic("delete")}</button></div>`).join("") +
    `<div class="btns">${tonal(s.org === "NERC" ? "Attach a file" : "Attach my purchased copy", () => pickFiles(s.id, false, () => myCopy(el, s)))}${s.pdf ? `<a class="btn tonal" href="${esc(s.pdf)}" target="_blank" rel="noopener">Save official PDF</a>` : ""}</div>` +
    `<div class="muted f11">Kept only ${ME.site ? "in this browser" : ME.desktop ? "on this computer" : "on this phone"}. Open it with any PDF app.</div>`;
}

// ======================= About sources (AboutSourcesScreen) =======================
async function aboutSources() {
  const home = await cached("home", "/api/home");
  main().innerHTML = panel(`<div class="arc b f14">Word for word (U.S. government, public domain)</div><div class="f13">OSHA regulations (29 CFR, from eCFR), the OSH Act, OSHA's Field Operations Manual, OSHA letters of interpretation and QuickCards, NIOSH, the National Weather Service, EPA AEGLs and the Federal Register. These are quoted exactly and linked to the official site.</div>`) +
    panel(`<div class="arc b f14">Summarized in O-DEX's own words</div><div class="f13">Consensus standards (NFPA, UL, ANSI/ASSP, ISEA, ASTM, ASME, NETA, ACGIH) and certification requirements are copyrighted. O-DEX names them, describes them in its own words and links to the publisher's own site. None of their text, tables or figures are included. The build fails if a summary copies 12 or more words in a row from a publisher's page.</div>` +
      `<div class="f13" style="padding-top:6px">IEEE: only the official scope/abstract is shown word for word, because IEEE permits reprinting it (credited © IEEE).</div><div class="f13" style="padding-top:6px">NERC: reliability standards are free PDFs on nerc.com; O-DEX follows NERC's legal notice and links to each official PDF.</div>`) +
    panel(`<div class="arc b f14">Read paid standards free (official, read-only)</div>` + srcLink("ANSI IBR Portal: standards OSHA incorporates by reference", "https://ibr.ansi.org/") + srcLink("ASTM Reading Room: ASTM standards in U.S. regulations", "https://www.astm.org/products-services/reading-room.html") +
      srcLink("NFPA free access (free sign-in)", "https://www.nfpa.org/for-professionals/codes-and-standards/list-of-codes-and-standards") + srcLink("UL Digital View (free registration)", "https://www.shopulstandards.com/") + srcLink("29 CFR 1910.6: what OSHA incorporates by reference", "https://www.ecfr.gov/current/title-29/section-1910.6") +
      `<div class="muted f12" style="padding-top:6px">Standards OSHA incorporates by reference (1910.6 / 1926.6) are part of the OSHA rule and can also be inspected at any OSHA office. ${home.ibr} of O-DEX's standards carry a "Part of the OSHA rule" badge.</div>`) +
    panel(`<div class="arc b f14">Your purchased copies</div><div class="f13">Files you attach under "Your copy" (My documents) stay ${ME.site ? "in this browser" : ME.desktop ? "on this computer" : "on this phone"} only. They are never in the app's library or source code, and web viewers who sign in with the viewer PIN can't open them.</div>`) +
    `<div class="muted f11">General guidance from public sources, not legal advice. Links go only to publishers' own sites or their official free reading rooms.</div>`;
}

// ======================= map (MapScreen + assets/web/map.html) =======================
async function mapScreen() {
  main().innerHTML = `<div style="position:relative"><div id="map"></div><div id="minfo" style="position:absolute;z-index:1000;left:8px;right:8px;top:8px;background:#1E1E1Ee6;color:var(--text);border-radius:12px;padding:8px 12px;font-size:13px">Tap the map to drop a pin, or Find me. Drag the pin to adjust.</div>` +
    `<div style="position:absolute;z-index:1000;left:8px;right:8px;bottom:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn filled" id="findme" style="min-height:44px">Find me</button><button class="btn tonal" id="mform" style="min-height:44px">Start a form here</button><button class="btn tonal" id="mcopy" style="min-height:44px">Copy</button></div></div>` +
    `<div class="muted f11">Map data © OpenStreetMap contributors. The pin is kept ${ME.site ? "in this browser" : ME.desktop ? "on this computer" : "on this phone"} only.</div>`;
  if (!window.L) { $("#map").innerHTML = "<p class='muted'>The map library didn't load.</p>"; return; }
  const saved = () => LS.get("odexPin", null);
  const p0 = saved();
  const map = L.map("map").setView(p0 ? [p0.lat, p0.lon] : [39.5, -98.35], p0 ? 15 : 4);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors" }).addTo(map);
  L.Icon.Default.imagePath = "leaflet/images/";
  let pin = null;
  const setPin = (lat, lon, how) => { lat = +(+lat).toFixed(6); lon = +(+lon).toFixed(6);
    if (!pin) { pin = L.marker([lat, lon], { draggable: true }).addTo(map); pin.on("dragend", e => { const ll = e.target.getLatLng(); setPin(ll.lat, ll.lng, "pin moved"); }); } else pin.setLatLng([lat, lon]);
    LS.set("odexPin", { lat, lon, how }); $("#minfo").innerHTML = `📍 ${lat}, ${lon} <span style="opacity:.7">(${esc(how)})</span>`; };
  if (p0) setPin(p0.lat, p0.lon, p0.how || "saved pin");
  map.on("click", e => setPin(e.latlng.lat, e.latlng.lng, "dropped by hand"));
  $("#findme").onclick = () => { $("#minfo").textContent = "Getting your location…";
    const viaIp = async () => { if (!ME.desktop || ME.site) { $("#minfo").textContent = "Location isn't available here; drop the pin by hand."; return; }
      const r = await api("/api/locate"); if (!r.ok) { $("#minfo").textContent = r.error; return; } setPin(r.lat, r.lon, "approximate, from the internet address" + (r.place ? ": " + r.place : "")); map.setView([r.lat, r.lon], 12); };
    if (navigator.geolocation && window.isSecureContext) navigator.geolocation.getCurrentPosition(p => { setPin(p.coords.latitude, p.coords.longitude, `${ME.site ? "device" : "computer"} location, ±${Math.round(p.coords.accuracy)} m`); map.setView([p.coords.latitude, p.coords.longitude], 17); }, () => viaIp(), { enableHighAccuracy: true, timeout: 8000 });
    else viaIp(); };
  $("#mcopy").onclick = () => { const p = saved(); if (p) navigator.clipboard?.writeText(`${p.lat}, ${p.lon}`); };
  $("#mform").onclick = async () => { const p = saved(); if (!p) { $("#minfo").textContent = "Drop a pin first."; return; }
    const cat = await window.catalog(); const entries = cat.filter(e => e.key.startsWith("tpl:") || e.key === "jha");
    const bg = dialog("Start a form at the pin", `<div style="max-height:420px;overflow:auto">${entries.map(e => `<div class="mitem" style="padding:10px 4px;cursor:pointer;color:var(--text)" data-k="${esc(e.key)}">${esc(e.title)}</div>`).join("")}</div>`, [["Cancel", null]]);
    bg.querySelector(".dialog").onclick = async ev => { const it = ev.target.closest("[data-k]"); if (!it) return; bg.remove(); const r = await api("/api/form/new2", { key: it.dataset.k, gps: `${p.lat}, ${p.lon} (${p.how})` }); go("form", r.id); }; };
  setTimeout(() => map.invalidateSize(), 200);
}

// ======================= export (ExportScreen) =======================
async function exportScreen() {
  const src = await api("/api/export/sources");
  const picked = new Set(); let all = false;
  const draw = (msg = "") => {
    const types = [...new Set(src.map(s => s.type))];
    main().innerHTML = `<div class="muted f13">Pick sources, whole types, or everything, then a format. It opens the share menu (email, Drive, Teams, Files…). Government text is exported word for word; paid standards as O-DEX's summary plus the official link.</div>` +
      `<div class="btns">${charged("Spreadsheet", () => run("csv"), true)}${tonal("PDF", () => run("pdf"))}</div>` + (msg ? `<div class="arc f13">${esc(msg)}</div>` : "") +
      `<div class="cbrow" onclick="${on(() => { all = !all; draw(); })}">${cbx(all, () => {})}<span class="sb">Everything</span></div>` +
      `<div class="muted f12">By type</div><div class="chips wrap">${types.map(t => { const ids = src.filter(s => s.type === t).map(s => s.id); const onv = ids.every(i => picked.has(i));
        return `<button class="fchip small${onv ? " on" : ""}" onclick="${on(() => { ids.forEach(i => onv ? picked.delete(i) : picked.add(i)); draw(); })}">${esc(t)}</button>`; }).join("")}</div>` +
      `<div class="muted f12">By source</div>` + src.map(s => `<div class="cbrow" style="${all ? "opacity:.5" : ""}" onclick="${on(() => { if (all) return; picked.has(s.id) ? picked.delete(s.id) : picked.add(s.id); draw(); })}">${cbx(all || picked.has(s.id), () => {})}<div><div class="f14">${esc(s.label)}</div><div class="muted f11">${esc(s.type)} · ${s.count}</div></div></div>`).join("");
  };
  const run = fmt => {
    if (!all && !picked.size) { draw("Pick at least one source (or Everything)."); return; }
    draw(fmt === "pdf" ? "Making the PDF… (large selections take a while)" : "Making the spreadsheet…");
    window.open(`/api/export?fmt=${fmt}&${all ? "all=1" : "ids=" + encodeURIComponent([...picked].join(","))}`, "_blank");
  };
  draw();
}

// ======================= Settings & about (SettingsScreen) =======================
async function settingsScreen() {
  const s = await api("/api/settings");
  const fld = (l, v) => v ? `<div class="arc f11 b">${esc(l.toUpperCase())}</div><div class="f14">${esc(v)}</div>` : "";
  main().innerHTML = backRow("Settings & about") +
    panel(fld("Version", `${ME.edition || "ODEX-1.0"} ${s.version} (${s.code})`) + fld("Library built", s.built) + fld("Forms", s.forms) + fld("Regulations", s.regs) + fld("OSH Act", s.act) + fld("Library", s.library) + fld("Answers", s.answers)) +
    (window.langPanel ? langPanel() : "") +
    panel(`<div class="sb">Company & logo</div><div class="muted f12">Shown in the black header of every PDF you export. Leave blank for plain forms.</div><div id="brands"></div>`) +
    panel(`<div class="sb">Your IEEE standards</div><div class="muted f12">Bought your IEEE standards? Add them all at once: pick the PDFs. Each one is attached to its standard by the number in its file name (e.g. "IEEE 1584-2018.pdf"). Kept only ${ME.site ? "in this browser" : ME.desktop ? "on this computer" : "on this phone"}, never shared or bundled; follow the license you bought them under.</div><div class="btns">${tonal("Add files", () => ieeeImport())}</div><div class="muted f12" id="ieeemsg"></div>`) +
    panel(`<div class="row"><div class="grow"><div class="sb">First-time tips</div><div class="muted f12">A short tip the first time you open each screen.</div></div>${sw(!LS.get("odex.tipsOff", false), () => { LS.set("odex.tipsOff", !LS.get("odex.tipsOff", false)); settingsScreen(); })}</div>` +
      textBtn("Show all tips again", () => { Object.keys(localStorage).filter(k => k.startsWith("odex.tip.")).forEach(k => localStorage.removeItem(k)); LS.set("odex.tipsOff", false); settingsScreen(); })) +
    panel(siteLocationPanel() + `<div class="row" style="margin-top:10px"><div class="grow"><div class="sb">GPS on each new form</div><div class="muted f12">Adds GPS coordinates to each new form and its PDF. Uses ${ME.site ? "this device's" : "this computer's"} location only; nothing is sent anywhere. You can update or remove them on any form.</div></div>${sw(LS.get("odex.loc", false), () => {
      const want = !LS.get("odex.loc", false);
      if (!want) { LS.set("odex.loc", false); settingsScreen(); return; }
      if (!navigator.geolocation) { LS.set("odex.loc", true); settingsScreen(); return; }
      navigator.geolocation.getCurrentPosition(() => { LS.set("odex.loc", true); settingsScreen(); }, () => { LS.set("odex.loc", true); settingsScreen(); }, { timeout: 8000 }); })}</div>`) +
    panel(`<div class="sb">Remembered entries</div><div class="muted f12">Names, roles, places and equipment you type in forms are suggested next time. Kept only ${ME.site ? "in this browser" : ME.desktop ? "on this computer" : "on this phone"}.</div>` +
      textBtn("Forget remembered entries and form habits", async () => { await api("/api/forget", {}); dialog("Done", "Remembered entries and form habits were forgotten.", [["OK", null]]); }, "warn") +
      textBtn("Clear hospital & police autofill", async () => { await api("/api/emergency/clear", {}); dialog("Done", "Hospital and police autofill cleared.", [["OK", null]]); }, "warn")) +
    (window.SITE_SETTINGS ? window.SITE_SETTINGS() : "") + disclaimer();
  window.brandProfiles($("#brands")); if (window.wireLangPanel) wireLangPanel();
}
async function ieeeImport() {
  const stds = (await cached("stds", "/api/standards")).filter(s => s.id.startsWith("ieee"));
  const match = name => { const m = name.match(/(\d{2,5}(?:\.\d+)?)/); if (!m) return ""; const s = stds.find(x => x.name.includes(" " + m[1]) || x.name.includes(m[1] + "-") || x.name.includes(m[1] + ":")); return s ? s.id : ""; };
  pickFiles(match, true, () => { $("#ieeemsg").textContent = "Added. Open them from Standards → IEEE & power, or Standards → My documents."; }, "application/pdf");
}

// ======================= storm sky: Gadget's StormSky.kt, yellow (owner 11/27) =======================
(function storm() {
  const R = Math.random, reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FLASH_MS = 900;
  // flash curve: a bright first stroke, a dimmer return stroke, a fade (never more than three flashes a second)
  const flashLevel = ms => ms < 0 ? 0 : ms < 60 ? 1 : ms < 140 ? 0.25 : ms < 210 ? 0.85 : ms < FLASH_MS ? 0.85 * (1 - (ms - 210) / (FLASH_MS - 210)) : 0;
  // jagged channel: bend the midpoint of each segment again and again, with side forks
  function bolt(aspect) {
    let pts = [[0.25 + R() * 0.55, -0.02], [0.2 + R() * 0.6, 0.55 + R() * 0.3]];
    let off = 0.12;
    for (let d = 0; d < 6; d++) { const n = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]];
      n.push([(a[0] + b[0]) / 2 + (R() - 0.5) * off, (a[1] + b[1]) / 2 + (R() - 0.5) * off * 0.4]); n.push(b); } pts = n; off *= 0.55; }
    const forks = [];
    for (let k = 0; k < 2 + Math.floor(R() * 3); k++) { const i = 4 + Math.floor(R() * (pts.length - 8)); let [x, y] = pts[i]; const f = [[x, y]];
      const dir = R() < 0.5 ? -1 : 1; for (let j = 0; j < 6; j++) { x += dir * (0.01 + R() * 0.025); y += 0.012 + R() * 0.02; f.push([x, y]); } forks.push(f); }
    return { pts, forks };
  }
  const start = () => {
    const sc = document.getElementById("scroll"); if (!sc || document.getElementById("storm")) return;
    const cv = document.createElement("canvas"); cv.id = "storm"; sc.prepend(cv);
    const cx = cv.getContext("2d");
    let W = 0, H = 0, layers = [];
    const cloudLayer = (n, ry, alpha, speed, col) => ({ speed, alpha, col, puffs: Array.from({ length: n }, () => ({ x: R(), y: ry[0] + R() * (ry[1] - ry[0]), r: 0.12 + R() * 0.22 })) });
    const size = () => { W = cv.width = Math.round(innerWidth / 2); H = cv.height = Math.round(innerHeight / 2);   // half resolution: soft clouds, far less work
      layers = [cloudLayer(9, [0.0, 0.35], 0.55, 0.000004, "40,34,10"), cloudLayer(8, [0.15, 0.6], 0.45, 0.000007, "28,24,8"), cloudLayer(7, [0.45, 1.0], 0.5, 0.000011, "18,15,6")]; };
    size(); addEventListener("resize", size);
    let strike = null, nextAt = performance.now() + 2500 + R() * 4000;
    let lastDraw = 0;
    const draw = now => {
      // like Gadget: drifting clouds don't need every frame (about 15 a second); a strike draws every frame
      const busy = strike && now - strike.at < FLASH_MS;
      if (!busy && now - lastDraw < 66 && !(now > nextAt)) { requestAnimationFrame(draw); return; }
      lastDraw = now;
      const sky = cx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#2a2208"); sky.addColorStop(0.55, "#121212"); sky.addColorStop(1, "#1E1E1E");
      cx.fillStyle = sky; cx.fillRect(0, 0, W, H);
      if (!reduce && now > nextAt) { strike = { at: now, shape: R() < 0.25 ? null : bolt(W / H) }; nextAt = now + 3500 + R() * 7000; }
      const flash = strike ? flashLevel(now - strike.at) : 0;
      for (const L of layers) for (const p of L.puffs) {   // drifting clouds, lit from inside during a flash
        const x = (((p.x + now * L.speed) % 1.4) - 0.2) * W, y = p.y * H, r = p.r * Math.max(W, H);
        const g = cx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${L.col},${L.alpha})`); g.addColorStop(1, "rgba(0,0,0,0)");
        cx.fillStyle = g; cx.fillRect(x - r, y - r, 2 * r, 2 * r);
        if (flash > 0) { const l = cx.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, `rgba(255,214,10,${0.18 * flash})`); l.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = l; cx.fillRect(x - r, y - r, 2 * r, 2 * r); }
      }
      if (flash > 0) {
        cx.fillStyle = `rgba(255,240,176,${flash * (strike.shape ? 0.26 : 0.14)})`; cx.fillRect(0, 0, W, H);
        const s = strike.shape;
        if (s) { const lv = Math.min(1, flash * 1.5), P = pts => { cx.beginPath(); pts.forEach(([a, b], i) => i ? cx.lineTo(a * W, b * H) : cx.moveTo(a * W, b * H)); };
          const [gx, gy] = s.pts[0]; const glow = cx.createRadialGradient(gx * W, gy * H, 0, gx * W, gy * H, W * 0.55);   // the cloud the bolt leaves from lights up
          glow.addColorStop(0, `rgba(255,236,170,${lv * 0.55})`); glow.addColorStop(1, "rgba(0,0,0,0)"); cx.fillStyle = glow; cx.fillRect(0, 0, W, H);
          cx.lineCap = cx.lineJoin = "round";
          for (const f of s.forks) { P(f); cx.strokeStyle = `rgba(255,214,10,${lv * 0.22})`; cx.lineWidth = 6; cx.stroke(); cx.strokeStyle = `rgba(255,244,200,${lv * 0.8})`; cx.lineWidth = 1.2; cx.stroke(); }
          P(s.pts); cx.strokeStyle = `rgba(255,214,10,${lv * 0.18})`; cx.lineWidth = 23; cx.stroke(); cx.strokeStyle = `rgba(255,226,120,${lv * 0.4})`; cx.lineWidth = 8; cx.stroke();
          cx.strokeStyle = `rgba(255,255,255,${lv})`; cx.lineWidth = 2.4; cx.stroke(); }
      }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else setTimeout(start, 0);
  addEventListener("hashchange", () => setTimeout(start, 50));
})();
