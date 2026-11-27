// O-DEX on the Web: talks to the phone (same library, forms and logic). All text is escaped before it goes into the page.
"use strict";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const main = () => $("#main");
let ME = { owner: false };
const CATS = { jha: "Plan a job (JHA)", plan: "Plans & programs", permit: "Permits", inspect: "Inspections", incident: "Incidents", assess: "Assessments" };

async function api(path, body) {
  const r = await fetch(path, body === undefined ? {} : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (r.status === 401) { showLogin(); throw new Error("Sign in"); }
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}

function showLogin() { $("#login").classList.remove("hidden"); $("#app").classList.add("hidden"); $("#pin").focus(); }
$("#login-form").addEventListener("submit", async e => {
  e.preventDefault();
  const r = await fetch("/api/login", { method: "POST", body: JSON.stringify({ pin: $("#pin").value.trim() }) });
  const j = await r.json();
  if (!r.ok) { $("#login-msg").textContent = j.error || "Wrong PIN"; return; }
  start();
});

async function start() {
  try { ME = await api("/api/me"); } catch { return; }
  $("#login").classList.add("hidden"); $("#app").classList.remove("hidden");
  $("#ver").textContent = "v" + ME.version + (ME.site ? " · free website" : ME.owner ? " · owner" : " · view only");
  $("#side-foot").innerHTML = `eCFR as of ${esc(ME.ecfr)}<br>${esc(ME.update)}`;
  route();
  // Windows app: "Update available" from the latest GitHub release (AppUpdate.kt); the link opens in the system browser
  if (ME.desktop) api("/api/appupdate").then(u => {
    if (!u || !u.version) return;
    const b = document.createElement("div");
    b.className = "banner"; b.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:50;max-width:420px";
    b.innerHTML = `<b>Update available: ODEX ${esc(u.version)}</b> (you have ${esc(ME.version)})<div class="small">${esc((u.notes || "").slice(0, 300))}</div>` +
      `<div style="margin-top:8px"><a class="btn" href="${esc(u.download || u.page)}" target="_blank" rel="noopener">Download</a> <button class="ghost" id="updLater">Later</button></div>` +
      `<div class="muted small">Run the new Setup to update. Your forms are kept.</div>`;
    document.body.appendChild(b);
    $("#updLater").onclick = () => b.remove();
  }).catch(() => {});
}
document.querySelectorAll("#nav a").forEach(a => a.addEventListener("click", () => go(a.dataset.v)));
window.addEventListener("hashchange", route);
function go(v, arg) { location.hash = arg ? `${v}/${encodeURIComponent(arg)}` : v; }
function route() {
  const [v, ...rest] = (location.hash.slice(1) || "ask").split("/");
  showTip({ act: "law", guides: "law", fr: "law", certs: "more", standards: "libraries", export: "more" }[v] || v);
  const arg = decodeURIComponent(rest.join("/"));
  document.querySelectorAll("#nav a").forEach(a => a.classList.toggle("on", a.dataset.v === v || (v === "section" && a.dataset.v === "browse") || (v === "form" && a.dataset.v === "forms")));
  main().scrollTop = 0;
  const views = { ...(window.SITE_VIEWS || {}), ask, forms, form: formView, browse, part, section, certs, charts, exposure, limits, guides, fr, standards, sds, map: mapView, act, export: exportView };
  (views[v] || ask)(arg).catch(err => { main().innerHTML = `<div class="banner">${esc(err.message)}</div>`; });
}
const srcLink = (url, label) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" class="small">↗ ${esc(label || "Official source")}</a>` : "";
const banner = notes => (notes || []).length ? `<div class="banner"><b>⚠ May be out of date: verify</b>${notes.map(n => { const [t, u] = n.split(" | "); return `<div>${esc(t)} ${u && u.startsWith("https://") ? srcLink(u, "Federal Register notice") : ""}</div>`; }).join("")}</div>` : "";
const refChips = refs => (refs || []).map(r => `<span class="chip" onclick="go('section','${esc(r.match(/\d+\.\d+[a-z]?/)?.[0] || r)}')">${esc(r)}</span>`).join("");

// ---------- first-time tips (Tips.kt via /api/tips; offline). Remembered in this browser only. ----------
let TIPS = null;
const tipStore = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
async function showTip(key) {
  document.getElementById("tip")?.remove();
  if (tipStore.get("odexTipsOff") === "1" || tipStore.get("odexTip:" + key) === "1") return;
  if (!TIPS) { try { TIPS = await api("/api/tips"); } catch { return; } }
  const t = TIPS && TIPS[key]; if (!t) return;
  const b = document.createElement("div"); b.id = "tip"; b.className = "panel";
  b.style.cssText = "position:fixed;left:50%;transform:translateX(-50%);bottom:16px;z-index:60;max-width:520px;width:calc(100% - 32px);border:2px solid var(--arc)";
  b.innerHTML = `<b style="color:var(--arc)">💡 ${esc(t.t)}</b><div style="margin:6px 0">${esc(t.x)}</div>` +
    `<div style="display:flex;justify-content:space-between"><button class="ghost" id="tipOff">Turn off tips</button><button id="tipOk">Got it</button></div>`;
  document.body.appendChild(b);
  $("#tipOk").onclick = () => { tipStore.set("odexTip:" + key, "1"); b.remove(); };
  $("#tipOff").onclick = () => { tipStore.set("odexTipsOff", "1"); b.remove(); };
}

// ---------- highlights (spans come from search/Highlight.kt on the server: the same no-AI logic as the phone) ----------
// marks = [[start, end, 0 quote | 1 searched word], ...]
const marked = (text, marks) => {
  if (!marks || !marks.length) return esc(text);
  let out = "", at = 0;
  for (const [s, e, lv] of marks) { if (s < at) continue; out += esc(text.slice(at, s)) + `<mark class="${lv ? "w" : "q"}">${esc(text.slice(s, e))}</mark>`; at = e; }
  return out + esc(text.slice(at));
};
let NEXT_HL = null;   // what the next section page should light up: {q: searched words, m: [quoted words]}
function openSection(key, anchor, q, m) { NEXT_HL = { q: q || "", m: (m || []).filter(Boolean) }; go("section", key + (anchor ? "#" + anchor : "")); }
const jsq = s => esc(JSON.stringify(s || ""));

// ---------- search ----------
async function ask(q) {
  main().innerHTML = `<h1>Search O-DEX</h1><div class="searchbar"><input id="q" placeholder="Any OSHA question, a section number (1926.501), a form, a chemical…" value="${esc(q)}"><button id="go">Search</button></div><div id="res" class="muted">Search covers every OSHA standard, the OSH Act, the Field Operations Manual, OSHA letters, guides, certifications, limits, forms and charts.</div>`;
  const run = () => go("ask", $("#q").value.trim());
  $("#go").onclick = run; $("#q").onkeydown = e => { if (e.key === "Enter") run(); }; $("#q").focus();
  if (!q) return;
  const r = await api((ME.desktop ? "/api/ask?q=" : "/api/search?q=") + encodeURIComponent(q));
  if (!r.ready) { $("#res").textContent = "Search is still being prepared. Try again in a few seconds."; return; }
  const open = (p, m) => p.k === "REG" ? `openSection(${jsq(p.key)},${jsq(p.anchor)},${jsq(q)},${esc(JSON.stringify(m ? [m] : []))})` : p.k === "CERT" ? `go('certs','${esc(p.key)}')` : p.k === "CARD" ? `go('guides','${esc(p.key)}')` : p.k === "CHEM" ? `go('limits','${esc(p.title)}')` : "";
  const v = r.verified;
  const verified = v ? `<div class="panel" style="border:2px solid var(--arc)"><b style="color:var(--arc)">✔ Verified answer</b><div class="muted small">Each line was checked word for word against the rule it cites.</div>
    ${v.ask && v.parts.length > 1 ? `<div style="margin-top:6px"><b>It depends: ${esc(v.ask)}</b></div>` : ""}
    ${v.parts.map(p => `<div style="margin-top:10px">${esc(p.text)}</div><div><a class="chip" onclick="openSection(${jsq(p.srcKey || (p.cite.match(/\d+\.\d+[a-z]?/) || [""])[0])},${jsq(p.srcAnchor)},${jsq(q)},${esc(JSON.stringify([p.fact, p.quote]))})">${esc(p.srcCite || p.cite)}</a></div>${p.srcText ? `<div class="muted small">“${marked(p.srcText, p.srcMarks)}”</div>` : ""}`).join("")}
    ${v.forms && v.forms.length ? `<div style="margin-top:8px" class="small">Forms for this: ${v.forms.map(k => `<a class="chip" onclick="go('forms','${esc(k)}')">${esc(k.replace("tpl:", ""))}</a>`).join("")}</div>` : ""}</div>`
    : r.extract ? `<div class="panel"><b style="color:var(--arc)">From the rules, word for word</b><div style="white-space:pre-wrap;margin-top:6px">${esc(r.extract)}</div>${(r.cited || []).map((p, i) => `<a class="chip" onclick="${open(p, p.quote)}">${i + 1}. ${esc(p.cite)}</a>`).join("")}</div>` : "";
  // 11/27 (owner): a chemical named in the search puts its SDS sheet at the very top
  const sds = (r.sds || []).map(s => `<div class="panel click" onclick="go('limits',${jsq(s.name)})" style="border:2px solid #F2A31B;border-left:10px solid #F2A31B;background:#F2A31B1f"><div style="color:#F2A31B;font-weight:900;font-size:11px">🧪 SDS · CHEMICAL SHEET</div><h3 style="margin:2px 0">${esc(s.name)}${s.cas ? ` <span class="muted small">(CAS ${esc(s.cas)})</span>` : ""}</h3>${s.pel ? `<div>OSHA: ${esc(s.pel)}</div>` : ""}${s.idlh ? `<div style="color:var(--warn)">IDLH ${esc(s.idlh)}</div>` : ""}<div class="muted small">Hazards, exposure limits, first aid, where it's found, official SDS links</div></div>`).join("");
  $("#res").outerHTML = `${sds}${verified}<div class="grid2"><div>${r.passages.length ? r.passages.map((p, i) => `<div class="panel click" onclick="${open(p)}"><span class="tag">${i + 1}. ${esc(p.kind)} · ${esc(p.cite)}</span>${p.verify ? ` <span class="small" style="color:var(--warn)">⚠ change proposed</span>` : ""}<h3>${esc(p.title)}</h3><div class="muted small">${marked(p.text, p.marks)}</div></div>`).join("") : "<p class='muted'>Nothing matches. Try other words or a section number.</p>"}</div>
    <div class="sticky">${r.forms.length ? "<h2>Forms</h2>" + r.forms.map(f => `<div class="panel click" onclick="go('forms','${esc(f.key)}')"><b>${esc(f.title)}</b><div class="muted small">${esc(f.about)}</div></div>`).join("") : ""}
    ${r.charts.map(c => chartHtml(c, true)).join("")}</div></div>`;
}

// ---------- OSH Act ----------
async function act(usc) {
  const all = await api("/api/act");
  const a = all.find(x => x.usc === usc);
  main().innerHTML = `<h1>OSH Act (29 U.S.C. 651–678)</h1><div class="grid2" style="grid-template-columns:340px 1fr"><div>${all.map(x => `<div class="panel click" onclick="go('act','${esc(x.usc)}')"><span class="tag">${esc(x.cite)}</span><div>${esc(x.t)}</div></div>`).join("")}</div>
    <div class="sticky">${a ? `<div class="panel"><h2 style="margin-top:0">${esc(a.cite)}: ${esc(a.t)}</h2>${srcLink(a.url, "uscode.house.gov (official)")}${a.paras.map(p => `<div class="para">${esc(p)}</div>`).join("")}</div>` : "<p class='muted'>Pick a section.</p>"}</div></div>`;
}

// ---------- export: spreadsheet or PDF, by source, by type, or everything ----------
async function exportView() {
  if (!ME.desktop) { main().innerHTML = `<h1>Export</h1><p class="muted">Exports are made in the ODEX program on the computer or phone.</p>`; return; }
  const src = await api("/api/export/sources");
  const types = [...new Set(src.map(s => s.type))];
  main().innerHTML = `<h1>Export the library</h1><p class="muted">Pick sources one by one, whole types, or everything, then a format. Government text is exported word for word; paid standards as O-DEX's summary plus the official link.</p>
    <div class="toolbar"><button id="xcsv">Spreadsheet (CSV, opens in Excel)</button><button id="xpdf" class="ghost">PDF</button><label class="small"><input type="checkbox" id="xall" style="width:auto"> Everything</label><span id="xmsg" class="muted small"></span></div>
    <h2>By type</h2><div class="pills">${types.map(t => `<span class="pill" data-type="${esc(t)}">${esc(t)}</span>`).join("")}</div>
    <h2>By source</h2><div class="grid3">${src.map(s => `<label class="panel" style="display:flex;gap:8px;align-items:flex-start;cursor:pointer"><input type="checkbox" class="xs" value="${esc(s.id)}" data-type="${esc(s.type)}" style="width:auto;margin-top:4px"><span><b>${esc(s.label)}</b><br><span class="muted small">${esc(s.type)} · ${s.count}</span></span></label>`).join("")}</div>`;
  document.querySelectorAll("[data-type].pill").forEach(p => p.onclick = () => { p.classList.toggle("on"); const on = p.classList.contains("on");
    document.querySelectorAll(".xs").forEach(c => { if (c.dataset.type === p.dataset.type) c.checked = on; }); });
  const run = fmt => {
    const all = $("#xall").checked, ids = [...document.querySelectorAll(".xs:checked")].map(c => c.value);
    if (!all && !ids.length) { $("#xmsg").textContent = "Pick at least one source (or Everything)."; return; }
    const big = all || ids.filter(i => i.startsWith("cfr-1910") || i.startsWith("cfr-1926")).length;
    $("#xmsg").textContent = fmt === "pdf" && big ? "Making the PDF (large: this can take a minute)…" : "Exporting…";
    window.open(`/api/export?fmt=${fmt}&${all ? "all=1" : "ids=" + encodeURIComponent(ids.join(","))}`, "_blank");
    setTimeout(() => $("#xmsg").textContent = "Saved to Documents\\ODEX Exports (it opens when ready).", 1500);
  };
  $("#xcsv").onclick = () => run("csv"); $("#xpdf").onclick = () => run("pdf");
}

// ---------- map ----------
// Real map (Leaflet + OpenStreetMap tiles): zoom, drop / drag a pin, find me (computer location service, else the PC's
// internet address on the Windows app), copy coordinates, start a form with the pin's coordinates.
let MAP = null, PIN = null;
function savedPin() { try { return JSON.parse(localStorage.getItem("odexPin") || "null"); } catch { return null; } }
async function mapView() {
  main().innerHTML = `<h1>Map</h1><div class="toolbar"><button id="findme">Find me</button><button class="ghost" id="copy">Copy coordinates</button>
    <select id="mapform" style="max-width:320px"><option value="">Start a form at the pin…</option></select><span id="pininfo" class="muted small"></span></div>
    <div id="map" style="height:calc(100vh - 190px);border-radius:14px"></div>
    <p class="muted small">Click the map to drop a pin; drag it to adjust. Map data © OpenStreetMap contributors. Needs internet for the map pictures; your pin stays on this computer.</p>`;
  if (!window.L) { $("#map").innerHTML = "<p class='muted'>The map library didn't load.</p>"; return; }
  const p0 = savedPin();
  MAP = L.map("map").setView(p0 ? [p0.lat, p0.lon] : [39.5, -98.35], p0 ? 15 : 4);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors' }).addTo(MAP);
  L.Icon.Default.imagePath = "leaflet/images/";
  const setPin = (lat, lon, how) => {
    lat = +(+lat).toFixed(6); lon = +(+lon).toFixed(6);
    if (!PIN) { PIN = L.marker([lat, lon], { draggable: true }).addTo(MAP); PIN.on("dragend", e => { const ll = e.target.getLatLng(); setPin(ll.lat, ll.lng, "pin moved"); }); }
    else PIN.setLatLng([lat, lon]);
    localStorage.setItem("odexPin", JSON.stringify({ lat, lon, how }));
    $("#pininfo").innerHTML = `📍 ${lat}, ${lon} <span class="muted">(${esc(how)})</span> · <a href="https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}" target="_blank" rel="noopener">open in OpenStreetMap ↗</a>`;
  };
  if (p0) setPin(p0.lat, p0.lon, p0.how || "saved pin");
  MAP.on("click", e => setPin(e.latlng.lat, e.latlng.lng, "dropped by hand"));
  $("#findme").onclick = () => {
    $("#pininfo").textContent = "Finding this computer…";
    const viaIp = async () => {
      if (!ME.desktop) { $("#pininfo").textContent = "Location isn't available in this browser view; drop the pin by hand."; return; }
      const r = await api("/api/locate");
      if (!r.ok) { $("#pininfo").textContent = r.error; return; }
      setPin(r.lat, r.lon, "approximate, from the internet address" + (r.place ? ": " + r.place : "")); MAP.setView([r.lat, r.lon], 12);
    };
    if (navigator.geolocation && window.isSecureContext) navigator.geolocation.getCurrentPosition(
      pos => { setPin(pos.coords.latitude, pos.coords.longitude, `computer location service, ±${Math.round(pos.coords.accuracy)} m`); MAP.setView([pos.coords.latitude, pos.coords.longitude], 16); },
      () => viaIp(), { enableHighAccuracy: true, timeout: 8000 });
    else viaIp();
  };
  $("#copy").onclick = () => { const p = savedPin(); if (p) navigator.clipboard?.writeText(`${p.lat}, ${p.lon}`); };
  CATALOG = CATALOG || await api("/api/forms/catalog");
  $("#mapform").innerHTML += CATALOG.filter(e => e.web).map(e => `<option value="${esc(e.key)}">${esc(e.title)}</option>`).join("");
  $("#mapform").onchange = async e => {
    const p = savedPin(); if (!e.target.value) return;
    if (!p) { $("#pininfo").textContent = "Drop a pin first."; e.target.value = ""; return; }
    if (!ME.owner) { $("#pininfo").textContent = "View only: sign in with the owner PIN to make forms."; return; }
    const r = await api("/api/form/new", { key: e.target.value, gps: `${p.lat}, ${p.lon} (${p.how})` }); go("form", r.id);
  };
  setTimeout(() => MAP.invalidateSize(), 200);
}

// ---------- charts ----------
// owner 11/27: field charts and exposure charts are separate lists, colour-coded by group (same groups/colours as CHART_GROUPS in
// TemplateScreens.kt); inside forms a chart carries a bold "Reference chart" banner.
const CHART_GROUPS = [
  ["Trenching & soil", "field", "#B9824A", "⛏", ["soil-classes", "soil-tests", "trench-soils"]],
  ["Fire", "field", "#E5483B", "🔥", ["fire-classes", "fire-ext-types", "fire-extinguishers", "fire-hotwork", "fire-flammables", "fire-plans"]],
  ["Hazardous materials", "field", "#F2A31B", "⚠", ["haz-hazcom", "haz-cylinders", "haz-flam-storage", "haz-corrosives"]],
  ["Wind, solar & BESS", "field", "#2EAD6B", "🌬", ["wind-farm", "solar-pv", "batteries"]],
  ["Electrical clearances", "field", "#FFD60A", "⚡", ["mad-ac", "power-lines"]],
  ["Falls, respirators & lighting", "field", "#3FA7D6", "🪜", ["fall-clearance", "respirator-apf", "illumination"]],
  ["Shock & arc flash", "exposure", "#FFC107", "⚡", ["shock", "arcflash"]],
  ["Heat & cold", "exposure", "#FF7A2F", "🌡", ["heat-index", "heat-illness", "cold-stress", "wind-chill"]],
  ["Air, gases & confined spaces", "exposure", "#26B5A6", "💨", ["o2", "h2s", "co", "hazatmo"]],
  ["Dust, metals & chemicals", "exposure", "#A36BDB", "🧪", ["silica-tasks", "asbestos", "lead", "lead-tasks", "cadmium", "chromium-vi", "beryllium", "mda", "welding-metals", "health-stds"]],
  ["Noise, RF & radiation", "exposure", "#7C8DA6", "🔊", ["noise", "rf-limits", "rf-effects", "laser", "radiation"]],
];
const OTHER_GROUP = ["Other", "field", "#9E9E9E", "📊", []];
const groupOf = id => CHART_GROUPS.find(g => g[4].includes(id)) || OTHER_GROUP;
const inkOn = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 140 ? "#000" : "#fff"; };
function chartHtml(c, inForm) {
  const [gname, kind, col] = groupOf(c.id);
  const ink = inkOn(col);
  return `<div class="panel" style="border:${inForm ? 2 : 1}px solid ${col};border-left:10px solid ${col};background:linear-gradient(${col}1a,${col}0d)">` +
    (inForm ? `<div style="color:${col};font-weight:900;font-size:11px;letter-spacing:.06em">REFERENCE CHART</div>` : "") +
    `<h3 style="margin:2px 0 0">${esc(c.t)}</h3><div style="color:${col};font-weight:700;font-size:11px;margin-bottom:6px">${kind === "exposure" ? "EXPOSURE CHART" : "FIELD CHART"} · ${esc(gname)}</div>` +
    `<table><tr>${c.cols.map(h => `<th style="background:${col};color:${ink}">${esc(h)}</th>`).join("")}</tr>${c.rows.map(r => `<tr>${r.map((x, i) => `<td${i ? "" : " style='font-weight:600;white-space:nowrap'"}>${esc(x)}</td>`).join("")}</tr>`).join("")}</table>` +
    `${c.note ? `<div class="muted small">${esc(c.note)}</div>` : ""}<div class="muted small">Source: ${esc(c.src)} ${srcLink(c.url, "original")}</div></div>`;
}
const exposure = () => charts("exposure");
async function charts(kind) {
  kind = kind === "exposure" ? "exposure" : "field";
  const all = await api("/api/charts");
  const list = all.filter(c => groupOf(c.id)[1] === kind);
  const grid = (cs) => `<div class="grid3" style="grid-template-columns:repeat(auto-fill,minmax(460px,1fr))">${cs.map(c => chartHtml(c)).join("")}</div>`;
  const draw = (q) => {
    const words = q.toLowerCase().split(/[^a-z0-9.]+/).filter(w => w.length > 1);
    const hit = c => words.every(w => (c.t + " " + c.src + " " + c.rows.flat().join(" ")).toLowerCase().includes(w));
    const shown = list.filter(hit);
    let out = "";
    for (const g of [...CHART_GROUPS, OTHER_GROUP].filter(g => g[1] === kind)) {
      const cs = shown.filter(c => groupOf(c.id) === g).sort((a, b) => g[4].indexOf(a.id) - g[4].indexOf(b.id));
      if (cs.length) out += `<h2 style="background:${g[2]};color:${inkOn(g[2])};padding:8px 14px;border-radius:12px">${g[3]} ${esc(g[0])} <span style="float:right">${cs.length}</span></h2>` + grid(cs);
    }
    document.getElementById("chartsOut").innerHTML = out || `<p class="muted">No chart matches. Try one word, like "trench" or "noise".</p>`;
  };
  const other = kind === "field" ? "exposure" : "charts";
  main().innerHTML = `<h1>${kind === "field" ? "Field charts" : "Exposure charts"}</h1>` +
    `<p class="muted">${kind === "field" ? "Site rules and set-up: soil and trenching, fire, hazardous materials, batteries, electrical clearances, falls." : "What an exposure does to the body, and its limits: shock and arc flash, heat and cold, gases, dust and metals, noise and radiation."} ` +
    `<a onclick="go('${other}')">${kind === "field" ? "Exposure charts →" : "Field charts →"}</a></p>` +
    `<div class="searchbar"><input id="cq" placeholder="Search ${list.length} ${kind} charts"></div><div id="chartsOut"></div>` +
    `<p class="muted small">Each value is checked word-for-word against its OSHA / CFR / National Weather Service source when the library is built.</p>`;
  document.getElementById("cq").oninput = e => draw(e.target.value);
  draw("");
}

// ---------- browse ----------
async function browse() {
  const parts = await api("/api/parts");
  main().innerHTML = `<h1>Browse</h1><div class="searchbar"><input id="jump" placeholder="Jump to a section, e.g. 1910.147"><button id="j">Open</button></div><div class="grid3">${parts.map(p => `<div class="panel click" onclick="go('part','${esc(p.n)}')"><span class="tag">${p.n === "FOM" ? "Field Operations Manual" : p.n === "LOI" ? "OSHA letters" : "Part " + esc(p.n)}</span><div>${esc(p.t)}</div></div>`).join("")}</div>`;
  const j = () => { const v = $("#jump").value.match(/\d+\.\d+[a-z]?/); if (v) go("section", v[0]); };
  $("#j").onclick = j; $("#jump").onkeydown = e => { if (e.key === "Enter") j(); };
}
async function part(n) {
  const p = await api("/api/part?n=" + encodeURIComponent(n));
  main().innerHTML = `<h1>${n === "FOM" ? "Field Operations Manual" : n === "LOI" ? "OSHA interpretation letters" : "Part " + esc(n) + ": " + esc(p.t)}</h1>${p.subs.map(s => `<h2>${s.l ? "Subpart " + esc(s.l) + ": " : ""}${esc(s.t)}</h2><table>${s.secs.map(x => `<tr class="click" onclick="go('section','${esc(x.id)}')"><td style="width:150px;color:var(--arc)">${esc(x.id)}</td><td>${esc(x.t)}</td></tr>`).join("")}</table>`).join("")}`;
}
async function section(arg) {
  const [id, anchor] = arg.split("#");
  const h = NEXT_HL || { q: "", m: [] }; NEXT_HL = null;
  const s = await api("/api/section?id=" + encodeURIComponent(id) + "&a=" + encodeURIComponent(anchor || "") + "&q=" + encodeURIComponent(h.q) + "&m=" + encodeURIComponent(h.m.join("\n")));
  const paras = s.paras.map(([lab, t, table], i) => table
    ? `<div class="para" id="p${i}"><table>${t.split("\n").map(r => `<tr>${r.split(" | ").map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table></div>`
    : `<div class="para${i === s.hi ? " hl" : ""}" id="p${i}" data-lab="${esc(lab)}">${lab && s.part === "FOM" ? `<span class="lab">§ ${esc(lab)}</span>` : ""}${marked(t, (s.marks || {})[i])}</div>`).join("");
  const toc = s.toc.length > 1 ? `<div class="panel toc sticky"><b class="tag">Contents</b>${s.toc.map(([i, l, t]) => `<a onclick="document.getElementById('p${i}').scrollIntoView()">${esc(l)} ${esc(t)}</a>`).join("")}</div>` : "";
  main().innerHTML = `<h1>${s.part === "FOM" || s.part === "LOI" ? esc(s.t) : "§ " + esc(s.id) + " " + esc(s.t)}</h1><div>${srcLink(s.url, s.part === "FOM" ? "OSHA's FOM chapter on osha.gov" : s.part === "LOI" ? "This letter on osha.gov" : "This section on eCFR (official, current)")}</div>${banner(s.notes)}<div class="${toc ? "grid2" : ""}" style="${toc ? "grid-template-columns:1fr 320px" : ""}"><div>${paras}</div>${toc}</div>`;
  if (s.hi >= 0) document.getElementById("p" + s.hi)?.scrollIntoView({ block: "center" });
}

// ---------- certifications ----------
let CERTS = null;
async function certs(sel) {
  CERTS = CERTS || await api("/api/certs");
  const { levels, positions, certs: all } = CERTS;
  const pos = positions.find(p => p.id === sel);
  const one = all.find(c => c.id === sel);
  const colors = { 1: "var(--l1)", 2: "var(--l2)", 3: "var(--l3)", 4: "var(--l4)" };
  const left = pos
    ? `<div class="legend small">${[1, 2, 3, 4].map(l => `<span><i style="background:${colors[l]}"></i>${esc(levels[l])}</span>`).join("")}</div><p class="muted small">In the order to get them. O-DEX guidance for solar-farm owner's-rep roles, not law.</p>` +
      pos.c.map(([id, l, why], i) => { const c = all.find(x => x.id === id); return c ? `<div class="level" onclick="showCert('${esc(id)}')"><div class="bar" style="background:${colors[l]}"></div><div class="num" style="background:${colors[l]}">${i + 1}</div><div class="body"><span class="tag" style="color:${colors[l]}">${esc(levels[l]).toUpperCase()}</span><h3>${esc(c.name)}</h3><div class="muted small">${esc(why)}</div></div></div>` : ""; }).join("")
    : `<input id="cf" placeholder="Filter certifications">` + `<div id="clist">${all.map(c => `<div class="panel click" data-t="${esc((c.name + " " + c.cat + " " + c.issuer).toLowerCase())}" onclick="showCert('${esc(c.id)}')"><span class="tag">${esc(c.cat)} · ${esc(c.issuer)}</span><h3>${esc(c.name)}</h3>${c.ry ? `<div class="small" style="color:#FFD60A;font-weight:700">Renew: ${esc(c.ry)}</div>` : ""}</div>`).join("")}</div>`;
  main().innerHTML = `<h1>Certifications</h1><div class="toolbar"><select id="pos" style="max-width:460px"><option value="">Filter by solar owner's-rep position…</option>${positions.map(p => `<option value="${esc(p.id)}"${p.id === pos?.id ? " selected" : ""}>${esc(p.t)}</option>`).join("")}</select></div><div class="grid2"><div>${left}</div><div id="cert" class="sticky"><p class="muted">Pick a certification to see its requirements.</p></div></div>`;
  $("#pos").onchange = e => go("certs", e.target.value);
  $("#cf")?.addEventListener("input", e => { const f = e.target.value.toLowerCase(); document.querySelectorAll("#clist .panel").forEach(p => p.classList.toggle("hidden", !p.dataset.t.includes(f))); });
  if (one) showCert(one.id);
}
// certifications whose rules differ by state: ask once, remember in this browser, show that state's official links
function stateBox(c) {
  if (!c.stateHelp || !Object.keys(c.stateHelp).length) return "";
  let st = ""; try { st = localStorage.getItem("odexState") || ""; } catch (e) {}
  const opts = CERTS.states.map(([k, n]) => `<option value="${k}"${k === st ? " selected" : ""}>${esc(n)}</option>`).join("");
  const help = (c.stateHelp[st] || []).map(([l, u, note]) => (note ? `<div class="small" style="color:#FFD60A">${esc(note)}</div>` : "") + `<div>${srcLink(u, l)}</div>`).join("");
  return `<div class="field"><label>This depends on your state</label><select onchange="try{localStorage.setItem('odexState',this.value)}catch(e){};showCert('${esc(c.id)}')"><option value="">Which state do you work in?</option>${opts}</select>${help}</div>`;
}
window.showCert = id => {
  const c = CERTS.certs.find(x => x.id === id); if (!c) return;
  const roles = CERTS.positions.map(p => [p, p.c.find(x => x[0] === id)]).filter(x => x[1]);
  const f = (l, v) => v ? `<div class="field"><label>${l}</label><div style="white-space:pre-wrap">${esc(v)}</div></div>` : "";
  $("#cert").innerHTML = `<div class="panel"><span class="tag">${esc(c.cat)}</span><h2 style="margin-top:4px">${esc(c.name)}</h2>
    ${roles.length ? `<div class="small">${roles.map(([p, x]) => `<div style="color:var(--l${x[1]})">● ${esc(p.t)}: ${esc(CERTS.levels[x[1]])}</div>`).join("")}</div>` : ""}
    ${f("Issued by", c.issuer)}${f("What you learn / what it requires", c.learn)}${f("Eligibility (from the issuer's official document)", c.elig)}${f("Hours", c.hours)}${f("Prerequisites", c.prereq)}${(c.ry || c.renew) ? `<div class="field"><label>Renewal</label>${c.ry ? `<div style="color:#FFD60A;font-size:1.25em;font-weight:700">${esc(c.ry)}</div>` : ""}<div style="color:#FFD60A;white-space:pre-wrap">${esc(c.renew)}</div></div>` : ""}${stateBox(c)}${f("Notes", c.notes)}${f("Source", c.src)}${srcLink(c.url, "Issuer's official page / document")}
    <div>${refChips(c.refs)}</div>
    ${c.req.length ? `<details><summary class="tag" style="cursor:pointer">Full requirements in the regulation (${c.req.length} paragraphs, verbatim)</summary>${c.req.map(([cite, t]) => `<div class="para"><span class="lab">${esc(cite)}</span>${esc(t)}</div>`).join("")}</details>` : ""}</div>`;
};

// ---------- limits / guides / FR ----------
async function limits(q) {
  const all = await api("/api/limits");
  main().innerHTML = `<h1>Exposure limits</h1><input id="lf" placeholder="Chemical name, SF6, H2S or CAS" value="${esc(q)}"><table id="lt"></table>`;
  // same rules as the phone (ChemSearch.kt): form words never block a match; exact names and short names first
  const FILLER = new Set(["gas", "gases", "vapor", "vapors", "vapour", "fume", "fumes", "liquid", "sds", "chemical", "msds", "the", "of", "for"]);
  const draw = () => { const f = $("#lf").value.toLowerCase().trim(); const allW = f.split(/[ ,]+/).filter(Boolean); const w = allW.filter(x => !FILLER.has(x)); const words = w.length ? w : allW;
    const names = c => [c.n.toLowerCase(), ...(c.s ? c.s.toLowerCase().split(" | ") : [])];
    const rank = c => { const n = names(c); return n.some(x => x === f || (words.length === 1 && x === words[0])) ? 0 : n.some(x => x.split(/[ ,()\-]+/).includes(words[0])) ? 1 : 2; };
    const rows = all.filter(c => !words.length || words.every(x => c.cas.includes(x) || names(c).some(n => n.includes(x)))).sort((a, b) => rank(a) - rank(b) || a.n.localeCompare(b.n)).slice(0, 80);
    $("#lt").innerHTML = `<tr><th>Substance</th><th>CAS</th><th>Limits</th><th>IDLH</th></tr>` + rows.map(c => `<tr><td><b>${esc(c.n)}</b>${c.w ? `<div class="muted small">Found: ${esc(c.w)}</div>` : ""}${c.skin ? " <span class='tag'>skin</span>" : ""}${c.ca ? " <span class='tag' style='color:var(--warn)'>carcinogen</span>" : ""}</td><td>${esc(c.cas)}</td><td>${c.L.map(l => `<div class="small"><b>${esc(l[0])}</b> ${esc(l[1])}: ${esc(l[2])}</div>`).join("")}</td><td>${esc(c.idlh)}</td></tr>`).join(""); };
  $("#lf").oninput = draw; draw();
}
async function guides(id) {
  const cards = await api("/api/cards");
  const cats = [...new Set(cards.map(c => c.cat))];
  main().innerHTML = `<h1>Guides</h1><div class="grid2"><div>${cats.map(cat => `<h2>${esc(cat)}</h2>` + cards.filter(c => c.cat === cat).map(c => `<div class="panel click" onclick="go('guides','${esc(c.id)}')"><b>${esc(c.t)}</b></div>`).join("")).join("")}</div><div id="card" class="sticky"></div></div>`;
  const c = cards.find(x => x.id === id);
  if (c) $("#card").innerHTML = `<div class="panel"><h2 style="margin-top:0">${esc(c.t)}</h2>${c.broken.length ? `<div class="banner"><b>Source changed:</b> ${c.broken.map(esc).join("; ")}</div>` : ""}${banner(c.notes)}<div style="white-space:pre-wrap">${esc(c.x)}</div><p class="muted small">Sources: ${esc(c.src)}</p>${refChips(c.refs)}</div>`;
}
async function fr() {
  const list = await api("/api/fr");
  main().innerHTML = `<h1>Federal Register: OSHA rules (newest first)</h1>${list.map(d => `<div class="panel"><span class="tag">${esc(d.d)} · ${esc(d.ty)} · ${esc(d.c)}</span><h3>${esc(d.t)}</h3><div class="muted small">${esc(d.a)}</div></div>`).join("")}`;
}

// ---------- standards ----------
let STDS = null;
async function standards(id) {
  STDS = STDS || await api("/api/standards");
  // owner 11/26: "do osha, then the rest same scrolling top tabs" (same order as the phone's Safety tabs)
  const tabs = { osha: "OSHA", ansi: "ANSI", ieee: "IEEE / NESC", nfpa: "NFPA", nerc: "NERC", astm: "ASTM", ul: "UL", asme: "ASME", other: "Other" };
  const GK = { "ANSI": "ansi", "IEEE (incl. NESC, ANSI C2)": "ieee", "NFPA": "nfpa", "NERC": "nerc", "ASTM": "astm", "UL": "ul", "ASME": "asme", "Other": "other" };
  // same publisher groups as the phone's Safety > Libraries (StandardsScreens.kt libraryGroup)
  const grp = s => s.org === "NERC" ? "NERC" : (s.id.startsWith("ieee") || s.org === "IEEE") ? "IEEE (incl. NESC, ANSI C2)" : s.org.startsWith("ASTM") ? "ASTM"
    : (s.org.includes("NFPA") || s.name.startsWith("NFPA") || s.org.includes("National Fire")) ? "NFPA" : (s.org.startsWith("UL") || s.name.startsWith("UL ")) ? "UL"
    : (s.name.includes("ANSI") || ["ASSP", "ISEA", "NEMA", "AWS", "ALI", "B11", "SAIA"].includes(s.org) || s.org.includes("Safety Professionals")) ? "ANSI"
    : (s.name.startsWith("ASME") || s.org.startsWith("ASME")) ? "ASME" : "Other";
  const sel = STDS.find(s => s.id === id);
  if (id === "osha") { go("browse"); return; }
  const tab = sel ? GK[grp(sel)] : (id && tabs[id] ? id : "ansi");
  const list = STDS.filter(s => GK[grp(s)] === tab);
  const col = s => s.startsWith("Mandatory") ? "#66BB6A" : s.startsWith("Subject to Future") ? "#FFD60A" : "#9aa3ae";
  main().innerHTML = `<h1>Standards</h1><div class="pills">${Object.entries(tabs).filter(([k]) => k === "osha" || STDS.some(s => GK[grp(s)] === k)).map(([k, v]) => `<span class="pill${tab === k ? " on" : ""}" onclick="go('standards','${k}')">${esc(v)}</span>`).join("")}</div>
    <div class="grid2"><div><input id="sf" placeholder="Filter">${tab === "nerc" ? `<label class="small"><input type="checkbox" id="solar" checked style="width:auto"> Solar / BESS and substation standards only</label>` : ""}<div id="slist">${list.map(s => `<div class="panel click" data-t="${esc((s.name + " " + s.org + " " + (s.kw || "")).toLowerCase())}" data-solar="${s.solar}" onclick="go('standards','${esc(s.id)}')">${s.org === "NERC" ? `<span class="tag" style="color:${col(s.status)}">● ${esc(s.status)}${s.eff ? " · " + esc(s.eff) : ""}</span>` : `<span class="tag">${esc(s.org)}</span>`}<div><b>${esc(s.name)}</b>${s.doc ? " 📎" : ""}</div></div>`).join("")}</div></div><div id="sdet" class="sticky"><p class="muted">Pick a standard.</p></div></div>`;
  const filt = () => { const f = $("#sf").value.toLowerCase(), so = $("#solar")?.checked; document.querySelectorAll("#slist .panel").forEach(p => p.classList.toggle("hidden", !p.dataset.t.includes(f) || (!!so && p.dataset.solar !== "true"))); };
  $("#sf").oninput = filt; $("#solar")?.addEventListener("change", filt); filt();
  if (!sel) return;
  const s = await api("/api/standard?id=" + encodeURIComponent(sel.id));
  const f = (l, v) => v ? `<div class="field"><label>${l}</label><div style="white-space:pre-wrap">${esc(v)}</div></div>` : "";
  $("#sdet").innerHTML = `<div class="panel"><span class="tag">${esc(s.org)}</span>${s.acc ? ` <span class="tag">${esc(s.acc)}</span>` : ""}<h2 style="margin-top:4px">${esc(s.name)}</h2>${s.status ? `<div style="color:${col(s.status)}">${esc(s.status)}${s.eff ? " · effective " + esc(s.eff) + " (U.S.)" : ""}</div>` : ""}
    ${s.org === "NERC" ? f("Purpose (from the standard)", s.purpose ? "“" + s.purpose + "”" : "") + f("What it means on site", s.key) + f("Applicability (from the standard)", s.applic)
      : (s.scopeOfficial ? f("Official scope (IEEE SA, reprinted with IEEE's permission policy)", "“" + s.scopeOfficial + "”") + f("In O-DEX's own words", s.scope) : f("Scope (in O-DEX's own words)", s.scope)) + f("In the field (O-DEX notes)", s.key) + f("How OSHA uses it", s.osha)
        + `<p class="muted small">The standard's own text is copyrighted and not included.</p>`}
    <div>${(s.read || []).map(([l, u]) => srcLink(u, l)).join(" ")} ${s.org === "NERC" ? srcLink(s.url, "This standard on nerc.com") : srcLink(s.buy || s.url, "Publisher page (buy / details)")}</div>
    ${s.credit ? `<p class="muted small">${esc(s.credit)}</p>` : ""}
    ${s.legal ? `<details style="color:#FFD600"><summary class="small" style="cursor:pointer;font-weight:600">ⓘ ${esc(s.legal.short)}</summary><ol class="small">${s.legal.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol></details>` : ""}
    ${(s.ibr || []).length ? `<h3>Part of the OSHA rule by reference (29 CFR ${esc(s.ibr.map(x => x[0]).join(", "))})</h3>${s.ibr.slice(0, 6).map(([c, t]) => `<div class="para"><span class="lab">${esc(c)}</span>${esc(t)}</div>`).join("")}<p class="muted small">Read it free, read-only: ANSI IBR Portal, ASTM Reading Room or NFPA free access, or at any OSHA office.</p>` : ""}
    ${s.reqs.length ? `<h3>Requirements</h3>${s.reqs.map(([r, t]) => `<div class="para"><span class="lab">${esc(r)}</span>${esc(t)}</div>`).join("")}` : ""}
    ${s.cites.length ? `<h3>Where OSHA cites it (verbatim)</h3>${s.cites.slice(0, 20).map(([c, t]) => `<div class="para"><a class="lab" onclick="go('section','${esc(c.match(/\d+\.\d+[a-z]?/)?.[0] || "")}')">${esc(c)}</a>${esc(t)}</div>`).join("")}` : ""}
    ${refChips(s.refs)}
    <h3>Your copy</h3>${s.docs.length ? s.docs.map(d => ME.owner ? `<div><a href="/api/doc?id=${esc(d.id)}" target="_blank">📎 ${esc(d.name)}</a></div>` : `<div class="muted">📎 ${esc(d.name)} (owner PIN to open)</div>`).join("") : `<p class="muted small">Attach purchased copies on the phone (Standards → this standard → Your copy).</p>`}</div>`;
}

// ---------- SDS ----------
async function sds() {
  const g = await api("/api/sds");
  main().innerHTML = `<h1>Safety Data Sheets</h1><input id="sdsq" placeholder="Search chemicals: name, SF6, H2S, CAS… (Enter)" style="margin-bottom:12px"><div class="grid2"><div>
    <h2>Your SDS library</h2>${g.docs.length ? g.docs.map(d => ME.owner ? `<div class="panel"><a href="/api/doc?id=${esc(d.id)}" target="_blank">📄 ${esc(d.name)}</a></div>` : `<div class="panel">📄 ${esc(d.name)}</div>`).join("") : "<p class='muted'>Add SDS PDFs on the phone: Safety → SDS → Add an SDS.</p>"}
    ${(g.procedures || []).length ? `<h2>HazCom label procedures</h2>${g.procedures.map(pr => `<details class="panel"><summary><b>${esc(pr.title)}</b></summary><div class="muted small">Each line was checked word for word against the rule it cites.</div>${pr.parts.map(p => `<div style="margin-top:8px">${esc(p.text)}</div><a class="chip" onclick="openSection(${jsq((p.cite.match(/\d+\.\d+[a-z]?/) || [""])[0])},${jsq((p.cite.match(/\(.*$/) || [""])[0])},${jsq(pr.q)},${esc(JSON.stringify([p.fact]))})">${esc(p.cite)}</a>`).join("")}</details>`).join("")}` : ""}<h2>Reading an SDS: the 16 sections (open one for OSHA's wording)</h2>${g.sections.map(([n, h, b, plain, pts]) => `<details class="panel"><summary><b>Section ${n}: ${esc(h)}</b>${plain ? `<div class="muted small">${esc(plain)}</div>` : ""}${n >= 12 && n <= 15 ? `<div class="small" style="color:var(--warn)">Not enforced by OSHA (other agencies), but must be on the SDS</div>` : ""}</summary>${n >= 12 && n <= 15 ? "" : `<div class="small" style="color:var(--arc);font-weight:700;margin-top:6px">OSHA's words (QuickCard 3493):</div><ul style="margin:4px 0 0 18px;padding:0">${(pts || [b]).map(t => `<li>${esc(t)}</li>`).join("")}</ul>`}</details>`).join("")}</div>
    <div class="sticky"><h2>Pictograms</h2>${g.pictograms.map(([n, h]) => `<div class="panel" style="display:flex;gap:12px;align-items:center"><img src="pictograms/${esc(n.split(" (")[0].trim().toLowerCase().replace(/ /g, "-"))}.png" alt="${esc(n)}" style="width:72px;height:72px;flex:none"><div><b style="color:var(--arc)">${esc(n)}</b><div class="small">${h.map(esc).join(" · ")}</div></div></div>`).join("")}${g.gas ? `<h2>Gas cylinder labels (DOT diamonds)</h2><div class="muted small">${esc(g.gas.note)}</div>${g.gas.labels.map(l => `<div class="panel" style="display:flex;gap:12px;align-items:center"><img src="pictograms/${esc(l.file)}" alt="${esc(l.name)}" style="width:72px;height:72px;flex:none"><div><b style="color:var(--arc)">${esc(l.name)}</b><div class="small">${esc(l.plain)}</div><div class="muted small">${esc(l.rule)} (${esc(l.cite)})</div></div></div>`).join("")}<div class="small">${esc(g.gas.extra)} (${esc(g.gas.extraCite)})</div><div class="muted small">Sources: ${esc(g.gas.src)}</div>` : ""}
    <p class="muted small">Pictogram images: OSHA (public domain), osha.gov/hazcom/pictograms.</p>
    <div class="panel"><b>Labels</b><div class="small">${esc(g.label)}</div></div>
    <h2>Employer duties (29 CFR 1910.1200, verbatim)</h2>${g.rules.map(([c, t]) => `<div class="para"><span class="lab">${esc(c)}</span>${esc(t)}</div>`).join("")}
    <p class="muted small">Sources: ${esc(g.src)} ${srcLink(g.url, "OSHA SDS QuickCard")}</p></div></div>`;
  $("#sdsq").onkeydown = e => { if (e.key === "Enter" && e.target.value.trim()) go("limits", e.target.value.trim()); };
}

// ---------- forms ----------
let CATALOG = null;
async function forms(key) {
  CATALOG = CATALOG || await api("/api/forms/catalog");
  const saved = await api("/api/forms/saved");
  const cat = key && CATS[key] ? key : "";
  const entry = key && !cat ? CATALOG.find(e => e.key === key) : null;
  if (entry) return formList(entry, saved.filter(f => f.key === entry.key));
  const list = cat ? CATALOG.filter(e => e.cat === cat) : CATALOG;
  const groups = [...new Set(list.map(e => e.group))];
  const usage = await api("/api/usage");
  const mine = usage.map(k => CATALOG.find(e => e.key === k)).filter(Boolean);
  main().innerHTML = `<h1>Forms</h1>${mine.length && !cat ? `<h2>Your most used</h2><div class="grid3">${mine.map(e => `<div class="panel click" onclick="go('forms','${esc(e.key)}')"><b>${esc(e.title)}</b></div>`).join("")}</div>` : ""}<div class="searchbar"><input id="ff" placeholder="Search all ${CATALOG.length} forms (scaffold, hot work, 1926.502…)"></div>
    <div class="pills"><span class="pill${cat ? "" : " on"}" onclick="go('forms')">All</span>${Object.entries(CATS).map(([k, v]) => `<span class="pill${cat === k ? " on" : ""}" onclick="go('forms','${k}')">${esc(v)}</span>`).join("")}</div>
    <div class="grid2"><div id="cat">${groups.map(g => `<h2>${esc(g)}</h2>` + list.filter(e => e.group === g).map(e => `<div class="panel click" data-t="${esc((e.title + " " + e.about + " " + e.group + " " + e.refs.join(" ")).toLowerCase())}" onclick="go('forms','${esc(e.key)}')"><b>${esc(e.title)}</b><div class="muted small">${esc(e.about.slice(0, 160))}</div></div>`).join("")).join("")}</div>
    <div class="sticky"><h2>Saved forms (newest first)</h2>${saved.length ? saved.slice(0, 60).map(f => `<div class="panel click" onclick="go('form','${esc(f.id)}')"><span class="tag">${esc(f.kind)}</span><div><b>${esc(f.title)}</b> <span class="muted small">${esc(f.date)}</span></div></div>`).join("") : "<p class='muted'>None yet.</p>"}</div></div>`;
  $("#ff").oninput = e => { const w = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); document.querySelectorAll("#cat .panel").forEach(p => p.classList.toggle("hidden", !w.every(x => p.dataset.t.includes(x)))); document.querySelectorAll("#cat h2").forEach(h => { let n = h.nextElementSibling, any = false; while (n && n.tagName !== "H2") { if (!n.classList.contains("hidden")) any = true; n = n.nextElementSibling; } h.classList.toggle("hidden", !any); }); };
}
function formList(e, saved) {
  main().innerHTML = `<h1>${esc(e.title)}</h1><p class="muted">${esc(e.about)}</p><div>${refChips(e.refs)}</div>
    <div class="toolbar" style="margin-top:12px">${e.web ? (ME.owner ? `<button id="new">New</button>` : `<span class="muted">View only: sign in with the owner PIN to fill in forms.</span>`) : `<span class="muted">Fill this one in on the phone (it uses the phone's smart steps); saved ones can be viewed and downloaded here.</span>`}</div>
    <h2>Saved (newest first)</h2>${saved.length ? saved.map(f => `<div class="panel click" onclick="go('form','${esc(f.id)}')"><b>${esc(f.title)}</b> <span class="muted small">${esc(f.date)}</span></div>`).join("") : "<p class='muted'>None yet.</p>"}`;
  $("#new")?.addEventListener("click", async () => { const r = await api("/api/form/new", { key: e.key }); go("form", r.id); });
}

// template editor (same fields, show-if logic and dropdown choices as the phone)
let F = null, saveTimer = null;
function matches(cond, data) {
  if (!cond) return true;
  const v = data[cond.f];
  return cond.v.some(w => w.startsWith(">=") ? parseFloat(v) >= parseFloat(w.slice(2)) : w.startsWith("<") ? parseFloat(v) < parseFloat(w.slice(1)) : Array.isArray(v) ? v.includes(w) : String(v ?? "") === w);
}
// ---------- hazards spotted + weather on web forms (same Kotlin logic as the phone: /api/scan, /api/weather) ----------
let spotTimer = null;
function spotSoon(d) { clearTimeout(spotTimer); spotTimer = setTimeout(() => drawSpot(d), 900); }
async function drawSpot(d) {
  const el = $("#spot"); if (!el) return;
  const r = await api("/api/scan", { data: d });
  el.innerHTML = r.found.length ? `<div class="panel" style="border:2px solid var(--warn)"><b style="color:var(--warn)">⚠ Possible exposure hazards spotted (${r.found.length})</b><div class="muted small">From what's typed in this form. They print in the PDF with their charts.</div>${r.found.map(f => `<div style="margin-top:8px"><b>${esc(f.t)}</b><div class="small">${esc(f.why)}</div><div class="muted small">${esc(f.cite)} · matched: ${f.words.map(esc).join(", ")}</div>${(f.forms || []).map(x => ` <a class="chip" onclick="startForm('${esc(x.key)}')">Start: ${esc(x.t)}</a>`).join("")}</div>`).join("")}<details><summary class="small">Charts (${r.charts.length})</summary>${r.charts.map(c => chartHtml(c, true)).join("")}</details></div>` : "";
}
function drawWx(d) {
  const w = d._wx, el = $("#wx"); if (!el) return;
  el.innerHTML = (d.location || d._gps || w) ? `<div class="panel"><b style="color:var(--arc)">Weather${w && w.at ? " · " + esc(w.at) : ""}${w ? " · " + esc(w.date) : ""}</b> <button class="ghost" id="wxGo">${w ? "Update" : "Get weather"}</button>${w ? (w.lines || []).map(l => `<div class="small">${esc(l)}</div>`).join("") + (w.alerts || []).map(a => `<div class="small" style="color:var(--warn)"><b>⚠ ${esc(a)}</b></div>`).join("") + `<div class="muted small">National Weather Service forecast, saved with this form.</div>` : ""}<div class="muted small" id="wxMsg"></div></div>` : "";
}
function spotAndWeather(d, save) {
  main().insertAdjacentHTML("beforeend", `<div id="wx"></div><div id="spot"></div>`);
  const getWx = async () => { try { $("#wxMsg") && ($("#wxMsg").textContent = "Getting the forecast…"); d._wx = await api("/api/weather", { data: d }); drawWx(d); save(); } catch (e) { $("#wxMsg") && ($("#wxMsg").textContent = e.message); } };
  drawWx(d); $("#wxGo") && ($("#wxGo").onclick = getWx);
  if (!d._wx && (d._gps || (d.location || "").length > 5) && ME.owner) getWx();
  drawSpot(d);
}
async function startForm(key) { try { const r = await api("/api/form/new", { key }); go("form", r.id); } catch (e) { alert(e.message); } }

// drawing pad (mouse, pen or touch). The server saves the PNG, time and fingerprint; changes above a signature void it.
function signPad(d, field, ri, done) {
  const row = (d[field] || [])[ri] || {};
  if (!(row.name || "").trim()) { alert("Type the name first."); return; }
  const w = document.createElement("div");
  w.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:70;display:flex;align-items:center;justify-content:center";
  w.innerHTML = `<div class="panel" style="width:min(640px,94vw)"><b>Sign: ${esc(row.name)}</b><canvas id="pad" width="600" height="200" style="width:100%;background:#fff;border-radius:8px;touch-action:none;margin:8px 0"></canvas>` +
    `<div style="display:flex;gap:8px;justify-content:flex-end"><button class="ghost" id="padClear">Clear</button><button class="ghost" id="padCancel">Cancel</button><button id="padSave">Save signature</button></div></div>`;
  document.body.appendChild(w);
  const cv = $("#pad"), cx = cv.getContext("2d"); cx.lineWidth = 3; cx.lineCap = "round"; cx.strokeStyle = "#000"; let down = false, inked = false;
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.onpointerdown = e => { down = true; inked = true; cv.setPointerCapture(e.pointerId); const [x, y] = at(e); cx.beginPath(); cx.moveTo(x, y); };
  cv.onpointermove = e => { if (!down) return; const [x, y] = at(e); cx.lineTo(x, y); cx.stroke(); };
  cv.onpointerup = () => { down = false; };
  $("#padClear").onclick = () => { cx.clearRect(0, 0, cv.width, cv.height); inked = false; };
  $("#padCancel").onclick = () => w.remove();
  $("#padSave").onclick = async () => {
    if (!inked) return;
    const white = document.createElement("canvas"); white.width = cv.width; white.height = cv.height;
    const wx = white.getContext("2d"); wx.fillStyle = "#fff"; wx.fillRect(0, 0, white.width, white.height); wx.drawImage(cv, 0, 0);
    try {
      await api("/api/form/save", { id: F.form.id, data: d });          // the name must be saved first
      d[field][ri] = await api("/api/signature", { id: F.form.id, field, ri, png: white.toDataURL("image/png") });
      w.remove(); done();
    } catch (err) { alert(err.message); }
  };
}

async function formView(id) {
  F = await api("/api/form?id=" + encodeURIComponent(id));
  const head = `<div class="toolbar"><a class="btn" href="/api/pdf?id=${esc(id)}" target="_blank">Open PDF</a>${ME.owner ? `<button class="ghost" id="dup">Duplicate</button><button class="danger" id="del">Delete</button>` : ""}<span class="saved" id="saved"></span></div>`;
  if (!F.template) { main().innerHTML = `<h1>${esc(F.form.kind)}</h1>${head}<pre class="doc">${esc(F.text)}</pre>`; return wireFormButtons(id); }
  drawForm(head); wireFormButtons(id);
}
function wireFormButtons(id) {
  $("#del")?.addEventListener("click", async () => { if (confirm("Delete this form and its photos?")) { await api("/api/form/delete", { id }); go("forms"); } });
  $("#dup")?.addEventListener("click", async () => { const r = await api("/api/form/duplicate", { id }); go("form", r.id); });
}
function drawForm(head) {
  const t = F.template, d = F.data, ro = !ME.owner;
  const val = k => esc(d[k] ?? "");
  const dl = (id, opts) => opts && opts.length ? `<datalist id="dl-${id}">${opts.map(o => `<option value="${esc(o)}">`).join("")}</datalist>` : "";
  const field = f => {
    if (!matches(f.if, d)) return "";
    const lab = `<label>${esc(f.l)}</label>`;
    switch (f.k) {
      case "text": case "num": case "time": return `<div class="field">${lab}<input data-k="${esc(f.id)}" value="${val(f.id)}" ${f.presets.length ? `list="dl-${esc(f.id)}"` : ""} ${ro ? "disabled" : ""}>${dl(f.id, f.presets)}</div>`;
      case "date": return `<div class="field">${lab}<input type="date" data-k="${esc(f.id)}" value="${val(f.id)}" ${ro ? "disabled" : ""}></div>`;
      case "long": return `<div class="field">${lab}<textarea data-k="${esc(f.id)}" ${ro ? "disabled" : ""}>${val(f.id)}</textarea></div>`;
      case "info": return `<p class="muted">${esc(f.l)}</p>`;
      case "choice": return `<div class="field">${lab}<div class="pills">${f.o.map(o => `<span class="pill${d[f.id] === o ? " on" : ""}" data-choice="${esc(f.id)}" data-v="${esc(o)}">${esc(o)}</span>`).join("")}</div></div>`;
      case "multi": case "energy": return `<div class="field">${lab}<div class="pills">${f.o.map(o => `<span class="pill${(d[f.id] || []).includes(o) ? " on" : ""}" data-multi="${esc(f.id)}" data-v="${esc(o)}">${esc(o)}</span>`).join("")}</div></div>`;
      case "yesno": return `<div class="field">${lab}${yna(f.id)}${d[f.id] === "No" || d[f.id + "_n"] ? `<input data-k="${esc(f.id)}_n" placeholder="${d[f.id] === "No" ? "Corrective action (required)" : "Note"}" value="${val(f.id + "_n")}">` : ""}</div>`;
      case "check": { const done = f.i.filter((_, i) => d[`${f.id}#${i}`]).length;
        return `<div class="field"><label>${esc(f.l)} · <span style="color:var(--arc)">${done} of ${f.i.length} answered</span></label>${f.i.map(([text, ref], i) => `<div class="check"><div>${esc(text)}</div><div style="text-align:right"><a class="ref" onclick="go('section','${esc(ref.match(/\d+\.\d+[a-z]?/)?.[0] || "")}')">${esc(ref)}</a><br>${yna(`${f.id}#${i}`)}</div>${d[`${f.id}#${i}`] === "No" || d[`${f.id}#${i}n`] ? `<div style="grid-column:1/3"><input data-k="${esc(f.id)}#${i}n" placeholder="Corrective action" value="${val(`${f.id}#${i}n`)}"></div>` : ""}</div>`).join("")}</div>`; }
      case "table": case "people": { const cols = f.k === "people" ? ["Name", "Role", "Signature / date"] : f.c; const keys = f.k === "people" ? ["name", "role", "sign"] : f.c.map((_, i) => "c" + i);
        if (f.rf) { const want = Math.min(200, parseInt(d[f.rf]) || 0); const rs = d[f.id] || (d[f.id] = []); while (rs.length < want) rs.push({}); }
        const rows = d[f.id] || [];
        return `<div class="field">${lab}<table class="rows"><tr>${cols.map(c => `<th>${esc(c)}</th>`).join("")}<th></th></tr>${rows.map((r, ri) => `<tr>${keys.map((k, ci) => `<td><input data-row="${esc(f.id)}" data-ri="${ri}" data-rk="${k}" value="${esc(r[k] ?? "")}" ${f.colPresets?.[ci]?.length ? `list="dl-${esc(f.id)}-${ci}"` : ""} ${ro ? "disabled" : ""}></td>`).join("")}<td>${ro ? "" : `<a data-delrow="${esc(f.id)}" data-ri="${ri}">✕</a>`}</td></tr>`).join("")}</table>${(f.colPresets || []).map((p, ci) => dl(`${f.id}-${ci}`, p)).join("")}${ro ? "" : `<a data-addrow="${esc(f.id)}">+ Add row</a>`}</div>`; }
      case "sign": {   // real drawn signatures (Signatures.kt): the server stores and checks them
        const rows = d[f.id] || (d[f.id] = []);
        return `<div class="field">${lab}${rows.map((r, ri) => `<div class="panel" style="margin:6px 0">` +
          `<input data-row="${esc(f.id)}" data-ri="${ri}" data-rk="name" placeholder="Name" value="${esc(r.name ?? "")}" ${ro ? "disabled" : ""}> ` +
          `<input data-row="${esc(f.id)}" data-ri="${ri}" data-rk="role" placeholder="Role / company" value="${esc(r.role ?? "")}" ${ro ? "disabled" : ""}>` +
          (r.file ? `<div><img src="/api/photo?f=${esc(r.file)}" style="height:70px;background:#fff;border-radius:6px;padding:4px;margin-top:6px"></div><div class="small muted">Signed ${esc(r.time)} · ${esc((r.hash || "").slice(0, 12))}</div>`
                  : (r.void ? `<div class="small" style="color:var(--warn)">${esc(r.void)}</div>` : "") + (ro ? "" : `<button data-sign="${esc(f.id)}" data-ri="${ri}" style="margin-top:6px">Sign</button>`)) +
          (ro ? "" : ` <a data-delrow="${esc(f.id)}" data-ri="${ri}">✕ remove</a>`) + `</div>`).join("")}${ro ? "" : `<a data-addrow="${esc(f.id)}">+ Add signer</a>`}</div>`;
      }
      case "photos": return `<div class="field">${lab}${(d[f.id] || []).map(p => `<img src="/api/photo?f=${esc(p.file)}" style="max-width:220px;border-radius:8px;margin:4px"><div class="small muted">${esc(p.caption)}</div>`).join("") || "<span class='muted small'>Add photos on the phone.</span>"}</div>`;
      case "risk": return `<div class="field">${lab}${riskGrid(f.id)}</div>`;
      case "chart": return "";
    }
    return "";
  };
  const yna = k => `<span class="yna">${["Yes", "No", "N/A"].map(a => `<span class="${d[k] === a ? a.replace("/", "") : ""}" data-yn="${esc(k)}" data-v="${a}">${a}</span>`).join("")}</span>`;
  const riskGrid = id => { const L = d[id + "L"], S = d[id + "S"]; let h = `<table style="width:auto">`; for (let s = 5; s >= 1; s--) { h += `<tr><td class="muted small">S${s}</td>`; for (let l = 1; l <= 5; l++) { const sc = l * s, col = sc >= 15 ? "#C62828" : sc >= 10 ? "#EF6C00" : sc >= 5 ? "#F9A825" : "#2E7D32"; h += `<td data-risk="${esc(id)}" data-l="${l}" data-s="${s}" style="background:${col};opacity:${L == l && S == s ? 1 : .45};cursor:pointer;text-align:center;width:46px">${sc}</td>`; } h += "</tr>"; } return h + `<tr><td></td>${[1, 2, 3, 4, 5].map(l => `<td class="muted small">L${l}</td>`).join("")}</tr></table>`; };
  main().innerHTML = `<h1>${esc(t.title)}</h1>${head}<p class="muted">${esc(t.about)}</p><div>${refChips(t.refs)}</div>${banner(t.notes)}` +
    t.secs.filter(s => matches(s.if, d)).map((s, i) => `<div class="panel"><h2 style="margin-top:0">${i + 1}. ${esc(s.t)}</h2>${s.f.map(field).join("")}</div>`).join("");
  if (ro) return;
  spotAndWeather(d, () => changed(true));
  const changed = (redraw) => { spotSoon(d); clearTimeout(saveTimer); $("#saved").textContent = "Saving…"; saveTimer = setTimeout(async () => { await api("/api/form/save", { id: F.form.id, data: d }); $("#saved").textContent = "Saved in this browser"; }, 700); if (redraw) { const y = main().scrollTop; drawForm(head); wireFormButtons(F.form.id); main().scrollTop = y; } };
  main().querySelectorAll("[data-k]").forEach(el => el.addEventListener("input", () => { d[el.dataset.k] = el.value; changed(false); }));
  main().querySelectorAll("[data-k]").forEach(el => el.addEventListener("change", () => changed(true)));
  main().querySelectorAll("[data-choice]").forEach(el => el.onclick = () => { const k = el.dataset.choice; d[k] = d[k] === el.dataset.v ? "" : el.dataset.v; changed(true); });
  main().querySelectorAll("[data-multi]").forEach(el => el.onclick = () => { const k = el.dataset.multi, l = d[k] || (d[k] = []); const i = l.indexOf(el.dataset.v); i >= 0 ? l.splice(i, 1) : l.push(el.dataset.v); changed(true); });
  main().querySelectorAll("[data-yn]").forEach(el => el.onclick = () => { const k = el.dataset.yn; d[k] = d[k] === el.dataset.v ? "" : el.dataset.v; changed(true); });
  main().querySelectorAll("[data-row]").forEach(el => el.addEventListener("input", () => { d[el.dataset.row][+el.dataset.ri][el.dataset.rk] = el.value; changed(false); }));
  main().querySelectorAll("[data-sign]").forEach(el => el.onclick = () => signPad(d, el.dataset.sign, +el.dataset.ri, () => changed(true)));
  main().querySelectorAll("[data-addrow]").forEach(el => el.onclick = () => { (d[el.dataset.addrow] || (d[el.dataset.addrow] = [])).push({}); changed(true); });
  main().querySelectorAll("[data-delrow]").forEach(el => el.onclick = () => { d[el.dataset.delrow].splice(+el.dataset.ri, 1); changed(true); });
  main().querySelectorAll("[data-risk]").forEach(el => el.onclick = () => { d[el.dataset.risk + "L"] = +el.dataset.l; d[el.dataset.risk + "S"] = +el.dataset.s; changed(true); });
}

start();
