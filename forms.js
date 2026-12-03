// ODEX web forms = the phone's form screens (ui/TemplateScreens.kt formsMenu / FormsCatScreen / FormEntryRow, ui/FormScreens.kt FormsHome /
// FormsLibraryScreen / FormEditScreen and the JHA, PPE, Risk, EEWP and Investigation editors, ui/SignatureUi.kt, ui/FormAlerts.kt,
// ui/EmergencyPanel.kt, ui/BrandScreens.kt). Same sections, fields, wording and logic (the logic runs in the shared Kotlin core).
"use strict";

// ---------- catalog ----------
window.catalog = async () => window.CATALOG || (window.CATALOG = await api("/api/catalog"));
window.entryTitle = async key => { const e = (await catalog()).find(x => x.key === key); return e ? e.title.split(" (")[0].slice(0, 32) : ""; };
async function formCounts() { await catalog(); const l = await api("/api/formlist"); const m = {}; l.forEach(f => m[f.key] = (m[f.key] || 0) + 1); return m; }
const formEntryRow = (e, counts) => listRow(e.title, ((counts && counts[e.key]) ? `${counts[e.key]} saved · ` : "") + e.about.slice(0, 110), null, () => go("formlist", e.key));
const TRADES = ["All trades", "Electrical & utility (T&D)", "Telecom, tower & RF", "Cranes & rigging", "Excavation, trenching & civil", "Steel, concrete & structural", "Roofing & work at height",
  "Welding & hot work", "Demolition & abatement", "Confined space & industrial", "Marine & diving", "Blasting & explosives", "Wind, solar & BESS", "Environmental & stormwater", "Mechanical, pipe & plumbing"];
const trade = () => LS.get("odex.trade", "All trades");
const forTrade = e => forRoleInd(e) && (trade() === "All trades" || (e.trades || []).includes("All trades") || (e.trades || []).includes(trade()));
const tradeChips = redraw => roleIndBar(redraw) + filterRow("Trade", [], "", null).replace(/<div class="chips[^"]*"><\/div>$/, "") + `<div class="chips">${TRADES.map(t => `<span class="trade${t === trade() ? " on" : ""}" onclick="${on(ev => {
  // 11/28 (owner): tapping "All trades" when it's already selected opens a drop-down of every trade, A-Z (trades.js)
  if (t === "All trades" && trade() === t && window.allTradesMenu) return allTradesMenu(ev);
  LS.set("odex.trade", t); redraw(); })}">${esc(t)}${t === "All trades" && t === trade() ? " ▾" : ""}</span>`).join("")}</div>`;
const entryText = e => [e.title, e.about, e.group, ...(e.refs || [])].join(" ").toLowerCase();
function searchForms(cat, q) {
  const words = q.toLowerCase().split(/[^a-z0-9.]+/).filter(w => w.length > 1); if (!words.length) return [];
  return cat.filter(e => forTrade(e) && words.every(w => entryText(e).includes(w))).sort((a, b) => words.filter(w => b.title.toLowerCase().includes(w)).length - words.filter(w => a.title.toLowerCase().includes(w)).length);
}
const TOP = [["jha", "Plan a job (JHA)", "Pick the work; it fills in hazards, PPE and permits", "checklist"], ["plan", "Plans & programs", "Fall protection, AEGCP, confined space, lift, silica, site plans…", "description"],
  ["permit", "Permits", "Energized work, confined space, hot work, dig, critical lift…", "assignment"], ["inspect", "Inspections", "Scaffold, excavation, ladders, lifts, cranes, cords, any equipment…", "fact_check"],
  ["incident", "Incidents", "Injury, near miss, damage, vehicle, utility strike, witness…", "report_problem"], ["assess", "Assessments", "PPE hazard assessment, risk assessment", "shield"]];
const CAT_TITLE = Object.fromEntries(TOP.map(t => [t[0], t[1]]));
// owner 11/28: on the Safety page, a Certifications button right under Permits that opens the certifications library
async function openRecords() { const all = await cached("charts", "/api/charts/all"); const c = all.find(x => x.id === "records"); main().innerHTML = backRow("Recordkeeping") + (c ? chartView(c, true) : panel("Not in this library version yet.")); }
const topList = safety => TOP.flatMap(e => safety && e[0] === "permit" ? [e, ["certs", "Certifications", "OSHA, electrical, construction and industry credentials", "workspace_premium"], ["records", "Recordkeeping", "What records to keep, for how long, and OSHA reporting deadlines", "description"]] : [e])
  .map(([k, t, s, i]) => bigChoice(t, s, i, () => k === "jha" ? go("formlist", "jha") : k === "certs" ? go("certs") : k === "records" ? openRecords() : go("formscat", k))).join("");
const bigChoice = (t, s, icon, click) => `<div class="bigchoice" onclick="${on(click)}"><div class="ico">${ic(icon)}</div><div class="txt"><div class="t">${esc(t)}</div><div class="s">${esc(s)}</div></div>${ic("chevron_right", "chev")}</div>`;


// ---------- what a trade needs (owner 11/27: "when you click a trade, autopopulate the items on that page for the pertinent information") ----------
// Key OSHA rules for the trade's work, its charts, the chemical list (industry / facility filter) and its certifications (certmeta tags).
const TRADE_INFO = {
  "Electrical & utility (T&D)": { rules: ["1910.269", "1926.950", "1910.333", "1910.147", "1926.416"], charts: ["mad-ac", "power-lines", "shock", "arcflash"], chem: "Substation & power lines" },
  "Telecom, tower & RF": { rules: ["1910.268", "1926.501", "1910.97", "1926.1400"], charts: ["rf-limits", "rf-effects", "fall-clearance", "power-lines"], chem: "Telecom" },
  "Cranes & rigging": { rules: ["1926.1400", "1926.1408", "1926.1427", "1926.251", "1910.184"], charts: ["power-lines", "mad-ac", "wind-chill"], chem: "Construction" },
  "Excavation, trenching & civil": { rules: ["1926.650", "1926.651", "1926.652", "1926.1153"], charts: ["soil-classes", "soil-tests", "trench-soils", "hazatmo"], chem: "Construction" },
  "Steel, concrete & structural": { rules: ["1926.750", "1926.760", "1926.701", "1926.1153"], charts: ["silica-tasks", "fall-clearance", "welding-metals"], chem: "Construction" },
  "Roofing & work at height": { rules: ["1926.501", "1926.502", "1926.503", "1926.451", "1926.1053"], charts: ["fall-clearance", "heat-index", "heat-illness"], chem: "Construction" },
  "Welding & hot work": { rules: ["1910.252", "1910.253", "1926.352", "1926.353", "1910.1026"], charts: ["fire-hotwork", "welding-metals", "haz-cylinders", "fire-extinguishers"], chem: "Steel mill & foundry" },
  "Demolition & abatement": { rules: ["1926.850", "1926.1101", "1926.62", "1926.1153"], charts: ["asbestos", "lead", "lead-tasks", "silica-tasks"], chem: "Environmental & remediation" },
  "Confined space & industrial": { rules: ["1910.146", "1926.1203", "1910.147", "1910.134"], charts: ["o2", "h2s", "co", "hazatmo"], chem: "General industry" },
  "Marine & diving": { rules: ["1915.12", "1915.152", "1910.410", "1910.424"], charts: ["o2", "co", "h2s"], chem: "Maritime" },
  "Blasting & explosives": { rules: ["1926.900", "1926.902", "1910.109"], charts: ["noise", "co"], chem: "Mining" },
  "Wind, solar & BESS": { rules: ["1910.269", "1910.333", "1910.147", "1926.501"], charts: ["wind-farm", "solar-pv", "batteries", "arcflash"], chem: "Battery energy storage (BESS)" },
  "Environmental & stormwater": { rules: ["1910.120", "1926.65", "1926.1101", "1910.1200"], charts: ["asbestos", "lead", "silica-tasks"], chem: "Environmental & remediation" },
  "Mechanical, pipe & plumbing": { rules: ["1910.147", "1910.146", "1926.651", "1926.1153"], charts: ["o2", "h2s", "heat-index", "silica-tasks"], chem: "Construction" },
};
async function tradePanel(tr) {
  const info = TRADE_INFO[tr]; if (!info) return "";
  const [charts, ci, cm, certs] = await Promise.all([cached("charts", "/api/charts/all"), chemInd(), certMeta(), cached("certs", "/api/certs")]);
  const chems = (ci.facilities[info.chem] || ci.industries[info.chem] || []);
  const cs = certs.certs.filter(x => ((cm.certs[x.id] || {}).t || []).includes(tr) && ((cm.certs[x.id] || {}).t || []).length < cm.trades.length && (!myRole() || ((cm.certs[x.id] || {}).r || []).includes(myRole())) && (!myInd() || ((cm.certs[x.id] || {}).i || []).includes(myInd())));   // trade-specific, not "all trades"
  let h = `<div class="title" style="padding-top:6px">${esc(tr)}</div>`;
  h += label("Key OSHA rules") + `<div class="chips wrap">${info.rules.map(r => chip("§ " + r, () => go("section", r))).join("")}</div>`;
  h += label("Charts") + info.charts.map(id => charts.find(c => c.id === id)).filter(Boolean).map(c => chartView(c, false)).join("");
  if (chems.length) h += label(`Chemicals likely on site (${info.chem})`) + `<div class="chips wrap">${chems.slice(0, 14).map(n => chip(n.split(" (")[0].split(",")[0], async () => { const r = await api("/api/chem?n=" + encodeURIComponent(n)); if (r) go("chem", r.i); }, "f12")).join("")}</div>` +
    textBtn(`All ${chems.length} chemicals and their SDS help`, () => { sessionStorage.setItem("odexChemInd", info.chem); sessionStorage.setItem("odexSafety", "sds"); go("safety"); });
  if (cs.length) h += label("Certifications for this trade") + cs.slice(0, 8).map(x => listRow(x.name, x.issuer, "workspace_premium", () => go("cert", x.id))).join("") +
    (cs.length > 8 ? textBtn(`All ${cs.length} certifications`, () => { sessionStorage.setItem("odexCertTr", tr); sessionStorage.setItem("odexCertInd", ""); go("certs"); }) : "");
  return h + label("Forms for this trade");
}

// Safety → Forms (formsMenu)
// certifications matching every typed word (name, issuer, category, keywords, id); best: words in the name first
async function searchCertsQ(v) {
  const D = await cached("certs", "/api/certs"), w = v.toLowerCase().split(/\s+/).filter(x => x.length > 1);
  if (!w.length) return [];
  return (D.certs || []).map(x => { const name = (x.name || "").toLowerCase(), all = `${name} ${x.issuer || ""} ${x.cat || ""} ${x.kw || ""} ${x.id}`.toLowerCase();
      return w.every(t => all.includes(t)) ? [x, w.filter(t => name.includes(t)).length] : null; })
    .filter(Boolean).sort((a, b) => b[1] - a[1]).slice(0, 25).map(r => r[0]);
}
window.formsMenu = async function (el, q, setQ, fromSafety) {
  const [cat, counts] = await Promise.all([catalog(), formCounts()]);
  const redraw = () => window.formsMenu(el, $("#fq") ? $("#fq").value : q, setQ, fromSafety);
  el.innerHTML = tradeChips(redraw) + tf({ id: "fq", label: fromSafety ? `Search ${cat.length} forms and all certifications (e.g. scaffold, OSHA 30, NABCEP)` : `Search all ${cat.length} forms (e.g. scaffold, hot work, 1926.502)`, icon: "search", value: q }) + `<div id="fout" style="display:flex;flex-direction:column;gap:8px"></div>`;
  const out = el.querySelector("#fout");
  const draw = async v => {
    // 11/29 (owner): "make the search bar on the safety page search all certs along with forms"
    if (v.trim()) { const hits = searchForms(cat, v), ch = fromSafety ? await searchCertsQ(v) : [];
      // 11/29 (owner): "use the existing logic so people can type in a trade and it will find certs for it": the certs page's job-title
      // matching (trades.js jobMatches: 541 trades + O*NET / owner job titles); each matching trade lists its certs, Must have first
      const tr = fromSafety && window.jobMatches ? jobMatches((await certMeta()).jobs || [], v).slice(0, 3) : [];
      const D = tr.length ? await cached("certs", "/api/certs") : null;
      const trHtml = tr.map(j => { const lv = j.lvl || {}, ids = [...(j.c || [])].sort((a, b) => (lv[a] || 2) - (lv[b] || 2));
        return `<div class="listrow" onclick="${on(() => { if (j.hitPos) sessionStorage.setItem("odexPos", j.hitPos); go("trade", j.t); })}"><div class="ico">${ic("engineering")}</div><div class="txt"><div class="t">${esc(j.t)}</div><div class="s">Trade · tap for its full page</div></div>${ic("chevron_right", "chev")}</div>` +
          ids.map(id => { const x = (D.certs || []).find(c => c.id === id); if (!x) return ""; const l = lv[id] || 2, col = (typeof LEVEL_COLORS !== "undefined" ? LEVEL_COLORS : {})[l] || "#888";
            return `<div class="listrow" style="margin-left:18px;border-left:5px solid ${col}" onclick="${on(() => go("cert", id))}"><div class="txt"><div class="f11 b" style="color:${col}">${esc((D.levels || {})[l] || "")}</div><div class="t">${esc(x.name)}</div><div class="s">${esc(x.issuer || "")}</div></div>${ic("chevron_right", "chev")}</div>`; }).join(""); }).join("");
      out.innerHTML = (tr.length ? label(`Trades and their certifications (${tr.length})`) + trHtml : "") +
        (hits.length ? (ch.length || tr.length ? label(`Forms (${hits.length})`) : "") + hits.map(e => formEntryRow(e, counts)).join("") : "") +
        (ch.length ? label(`Certifications (${ch.length})`) + ch.map(x => listRow(x.name, [x.issuer, x.cat].filter(Boolean).join(" · "), "workspace_premium", () => go("cert", x.id))).join("") : "") +
        (!hits.length && !ch.length && !tr.length ? `<div class="muted">Nothing matches. Try one word, like "crane", "trench" or "OSHA 30".</div>` : ""); return; }
    const usage = await api("/api/usage").catch(() => []);
    const mine = usage.slice(0, 4).map(k => cat.find(e => e.key === k)).filter(Boolean);
    const recent = (await api("/api/formlist")).slice(0, 5);
    const tp = trade() !== "All trades" ? await tradePanel(trade()) : "";
    // 12/03 (owner): "move tools menu on safety page to above the plan a job menu" (it was under the field charts since 12/02)
    const toolsRow = listRow("Tools", "Chemicals and elements tables, noble gases, decibel meter, calculators, map, library export", "engineering", () => go("toolbox"));
    const tiles = (window.myTradeCard ? await myTradeCard() : "") + await chartEntryRows() +
      (window.natCard ? await natCard() : "") + (window.myCertsHomeAlert ? await myCertsHomeAlert() : "");   // 11/29: natural hazards for the saved location   // owner 11/28: field + exposure charts always at the top, whatever the filters
    if (tp) { out.innerHTML = tiles + tp + cat.filter(e => (e.trades || []).includes(trade()) && forRoleInd(e)).map(e => formEntryRow(e, counts)).join("") + label("All forms") +
      toolsRow + topList(fromSafety); return; }
    if (myRole() || myInd()) {
      const fit = cat.filter(e => forRoleInd(e) && (e.trades || []).some(x => x.startsWith("role:") || x.startsWith("ind:")));
      const names = { plan: "Plans & programs", permit: "Permits", inspect: "Inspections", incident: "Incidents" };
      out.innerHTML = tiles + `<div class="muted f12">${fit.length} forms for ${esc([myRole(), myInd()].filter(Boolean).join(" · "))} (JHA, PPE and the other core forms are always on the Forms tab)</div>` +
        Object.keys(names).map(k => { const g = fit.filter(e => e.cat === k); return g.length ? label(names[k]) + g.map(e => formEntryRow(e, counts)).join("") : ""; }).join("") +
        label("All forms") + toolsRow + topList(fromSafety); return;
    }
    out.innerHTML = (!fromSafety && mine.length ? label("Your most used") + mine.map(e => formEntryRow(e, counts)).join("") + label("All forms") : "") + tiles +
      listRow("My forms library", "Every form you've filled in, newest first · tap the bin to delete", "folder_open", () => go("library")) +
      toolsRow + topList(fromSafety) +
      (recent.length ? label("Recent (newest first)") + recent.map(f => listRowU(f.title, [f.kind ? f.kind : "", f.date].filter(Boolean).join(" · "), "history", () => go("form", f.id))).join("") : "") +
      (fromSafety ? label("Electrical") + listRow("NFPA 70E Electrical Safety", "Energized work permit, arc flash & shock guides, OSHA's 70E letters", "electric_bolt", () => go("nfpa70e")) +
        label("Calculators") + listRow("Tools", "Injury cost ($afety Pays), incident rates, risk matrix", "calculate", () => go("tools")) : "");
  };
  let t = null; el.querySelector("#fq").oninput = e => { setQ && setQ(e.target.value); clearTimeout(t); t = setTimeout(() => draw(e.target.value), 120); };
  await draw(q);
};
// one category (FormsCatScreen)
window.formsCatScreen = async function (catKey) {
  const [cat, counts] = await Promise.all([catalog(), formCounts()]);
  const all = cat.filter(e => e.cat === catKey && forTrade(e));
  main().innerHTML = tradeChips(() => formsCatScreen(catKey)) + tf({ id: "cq", label: `Search ${all.length} forms here`, icon: "search" }) + `<div id="cout" style="display:flex;flex-direction:column;gap:6px"></div>`;
  const draw = v => { const shown = v.trim() ? searchForms(cat, v).filter(e => e.cat === catKey) : all; const groups = [...new Set(shown.map(e => e.group))];
    $("#cout").innerHTML = groups.map(g => label(g) + shown.filter(e => e.group === g).map(e => formEntryRow(e, counts)).join("")).join(""); };
  $("#cq").oninput = e => draw(e.target.value); draw("");
};
// saved forms of one kind (FormsHome)
const FORM_HELP = {
  jha: "Break a job into steps, find the hazards in each step (the energy grid helps), choose controls using the hierarchy, and rate the risk before and after.",
  ppe: "Walk the area body part by body part, mark the hazards found, choose the PPE, and certify the assessment, as 29 CFR 1910.132(d) requires.",
  risk: "Rate likelihood × severity, add controls by hierarchy level, re-rate the residual risk. Optional bowtie: threats, barriers, consequences.",
  eewp: "NFPA 70E permit for energized work: why it can't be de-energized, the shock and arc flash assessments, boundaries, PPE, keeping unqualified people out, the job briefing and approvals. De-energize first whenever you can.",
  inv: "OSHA's 4-step systems approach: preserve and document the scene, collect information, determine root causes, implement corrective actions. Guided prompts help you find causes without blame.",
};
async function newForm(key, init) {
  let gps = "";
  if (LS.get("odex.loc", false) && navigator.geolocation) gps = await new Promise(r => navigator.geolocation.getCurrentPosition(p => r(`${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)} (±${Math.round(p.coords.accuracy)} m)`), () => r(""), { enableHighAccuracy: true, timeout: 8000 }));
  const r = await api("/api/form/new2", { key, gps, init: init || {} });
  go("form", r.id);
}
window.formsHome = async function (key) {
  const [cat, list] = await Promise.all([catalog(), api("/api/formlist?k=" + encodeURIComponent(key))]);
  api("/api/usage/record", { key }).catch(() => {});
  const e = cat.find(x => x.key === key);
  const sel = new Set();
  const draw = () => {
    main().innerHTML = `<div class="btns">${charged("New", () => newForm(key), true)}${sel.size ? tonal(`Share ${sel.size} PDFs`, () => openPdfs([...sel])) : ""}</div>` +
      (key === "jha" ? `<div class="btns">${tonal("Blank JHA to print", () => printBlankJha())}${tonal("Fillable blank JHA (PDF)", () => window.odexFillableJha(blankJha()))}</div>` : "") +
      `<div class="muted f13">${esc(FORM_HELP[key] || (e ? e.about : ""))}</div>` +
      (list.length ? label("Saved (newest first) · tick to share several") : `<div class="muted">Nothing saved yet. Tap New: the date and time fill in for you, and names you typed before are suggested.</div>`) +
      list.map(f => `<div class="listrow" style="padding:8px" onclick="${on(() => go("form", f.id))}">${cbx(sel.has(f.id), ev => { ev.stopPropagation(); sel.has(f.id) ? sel.delete(f.id) : sel.add(f.id); draw(); })}<div class="txt"><div class="t"><span class="notranslate" translate="no">${esc(f.title)}</span></div><div class="muted f13">${esc([f.date, f.photos ? f.photos + " photos" : ""].filter(Boolean).join(" · ") || "No date")}</div></div>${ic("chevron_right", "chev")}</div>`).join("");
  };
  draw();
};
// every saved form (FormsLibraryScreen)
window.formsLibraryScreen = async function () {
  const all = await api("/api/formlist");
  main().innerHTML = tf({ id: "lq2", label: `Search my ${all.length} forms`, icon: "search" }) + `<div class="muted f12">Newest first. Tap to open · tap the bin to delete (you'll be asked first).</div><div id="lout2" style="display:flex;flex-direction:column;gap:8px"></div>`;
  const draw = q => { const shown = all.filter(f => !q || `${f.title} ${f.kind || ""} ${f.date}`.toLowerCase().includes(q.toLowerCase()));
    $("#lout2").innerHTML = shown.length ? shown.map(f => `<div class="listrow" style="padding:12px" onclick="${on(() => go("form", f.id))}"><div class="txt"><div class="arc f11">${esc((f.kind || "").split(" (")[0])}</div><div class="t"><span class="notranslate" translate="no">${esc(f.title)}</span></div><div class="muted f12">${esc([f.date || "No date", f.photos ? f.photos + " photos" : ""].filter(Boolean).join(" · "))}</div></div>` +
      `<button class="icon-btn muted" title="Delete" onclick="${on(ev => { ev.stopPropagation(); dialog(`Delete "${f.title}"?`, `This ${esc(((f.kind || "form").split(" (")[0]).toLowerCase())} and its photos are removed. PDFs already shared or saved are not affected.`,
        [["Cancel", null], ["Delete", async () => { await api("/api/form/delete", { id: f.id }); formsLibraryScreen(); }, "warn"]]); })}">${ic("delete")}</button>${ic("chevron_right", "chev")}</div>`).join("")
      : `<div class="muted">${all.length ? "No form matches." : "No forms yet. Pick a form above and tap New."}</div>`; };
  $("#lq2").oninput = e => draw(e.target.value); draw("");
};

// ======================= the editor (FormEditScreen) =======================
let F = null, E = null;        // F = {form, data, template, meta}; E = editing registry
const LEVELS = [["elimination", "Elimination"], ["substitution", "Substitution"], ["engineering", "Engineering"], ["administrative", "Admin"], ["ppe", "PPE"]];
const LEVEL_COLOR = { elimination: "#7BD88F", substitution: "#A7E07B", engineering: "#FFD60A", administrative: "#FFB86B", ppe: "#FF8A80" };
const BAND_COLOR = { LOW: "#2E7D32", MEDIUM: "#F9A825", HIGH: "#EF6C00", EXTREME: "#C62828" };
window.formTitle = async id => { try { const m = await api("/api/formmeta?id=" + encodeURIComponent(id)); return (m.entry || "Form").split(" (")[0].slice(0, 32); } catch { return "Form"; } };
window.formTip = id => (F && F.form.id === id && F.form.key === "jha") ? "jha" : "form";
let saveT = null;
function changed(redraw) {
  clearTimeout(saveT); const d = F.data;
  saveT = setTimeout(async () => { try { await api("/api/form/save", { id: F.form.id, data: d }); const s = $("#savedmsg"); if (s) s.textContent = ""; } catch (e) { const s = $("#savedmsg"); if (s) s.textContent = "Couldn't save: " + e.message; } }, 600);
  const here = F && decodeURIComponent(location.hash.slice(1)) === "form/" + F.form.id;   // still on this form? (a late weather answer must not redraw another page)
  if (redraw && here) drawForm();
  else if (here) spotSoon();
}
const rowsOf = (m, k) => Array.isArray(m[k]) ? m[k] : (m[k] = []);
const picks = (m, k) => Array.isArray(m[k]) ? m[k] : (m[k] = []);
// FText: outlined field; dropdown of quick dates / remembered + preset answers; Today / Now; remembered names while typing
let FT = [];
function ftext(map, key, lab, lines = 1, opt = {}) {
  const i = FT.length; FT.push({ map, key, lab, opt, lines });
  const v = map[key] ?? "";
  const trail = (opt.today || opt.now || lines === 1) ? `<button class="icon-btn trailbtn muted" title="Choices" onclick="ftChoices(${i},event)">${ic("arrow_drop_down")}</button>` : "";
  return `<div><div class="tfrow"><div style="position:relative;flex:1"><label class="tf${trail ? " trail" : ""}">${lines > 1 ? `<textarea rows="${lines}" placeholder=" " data-ft="${i}">${esc(v)}</textarea>` : `<input placeholder=" " value="${esc(v)}" data-ft="${i}" autocomplete="off">`}<span class="lab">${esc(lab)}</span>${trail}</label></div>` +
    (opt.today ? `<button class="btn text" onclick="ftSet(${i},'@today')">Today</button>` : "") + (opt.now ? `<button class="btn text" onclick="ftSet(${i},'@now')">Now</button>` : "") + `</div><div class="chips notranslate" translate="no" data-sug="${i}"></div></div>`;
}
window.ftSet = async (i, v) => { const f = FT[i]; if (v === "@today" || v === "@now") { const n = await api("/api/now"); v = v === "@today" ? n.today : n.now; } f.map[f.key] = v; changed(true); };
window.ftChoices = async (i, ev) => {
  ev.preventDefault(); ev.stopPropagation(); document.querySelectorAll(".dropdown").forEach(d => d.remove());
  const f = FT[i]; let choices = [], recent = new Set();
  if (f.opt.today) choices = (await api("/api/dates")).map(([s, v]) => [s, v]);
  else if (f.opt.now) { const n = await api("/api/now"); choices = [[`Now (${n.now})`, n.now]]; }
  else { const rec = await api("/api/recalled?k=" + encodeURIComponent(f.key)); recent = new Set(rec); choices = (await api(`/api/presets?k=${encodeURIComponent(f.key)}&l=${encodeURIComponent(f.lab)}`)).map(x => [x, x]); }
  if (!choices.length) return;
  const dd = document.createElement("div"); dd.className = "dropdown";
  dd.innerHTML = choices.map(([s, v], k) => `<div class="mitem${recent.has(v) ? " recent" : ""}" data-k="${k}">${recent.has(v) ? ic("history", "s18") : ""}${esc(s)}</div>`).join("");
  dd.onclick = e => { const it = e.target.closest(".mitem"); if (!it) return; f.map[f.key] = choices[+it.dataset.k][1]; dd.remove(); changed(true); };
  ev.currentTarget.closest("div[style*='relative']").appendChild(dd);
  setTimeout(() => document.addEventListener("click", function c() { dd.remove(); document.removeEventListener("click", c); }), 0);
};
function wireFT(root) {
  root.querySelectorAll("[data-ft]").forEach(el => {
    const f = FT[+el.dataset.ft];
    el.addEventListener("input", () => { f.map[f.key] = el.value; changed(false); if (f.lines === 1 && !f.opt.today && !f.opt.now) suggest(el, f); });
    if (f.lines === 1 && !f.opt.today && !f.opt.now) { el.addEventListener("focus", () => suggest(el, f)); el.addEventListener("blur", () => setTimeout(() => { const s = root.querySelector(`[data-sug="${el.dataset.ft}"]`); if (s) s.innerHTML = ""; }, 200)); }
  });
}
async function suggest(el, f) {
  const box = document.querySelector(`[data-sug="${el.dataset.ft}"]`); if (!box) return;
  const list = await api(`/api/suggest?k=${encodeURIComponent(f.key)}&t=${encodeURIComponent(el.value)}`).catch(() => []);
  box.innerHTML = list.map(v => `<button class="achip f12" style="color:var(--text)" onmousedown="event.preventDefault()" onclick="${on(() => { f.map[f.key] = v; changed(true); })}">${esc(v)}</button>`).join("");
}
const section = (n, title, sub, content) => panel(`<div class="row">${n ? `<span class="numdot">${esc(n)}</span>` : ""}<div style="padding-left:${n ? 10 : 0}px"><div class="sb f17">${esc(title)}</div>${sub ? `<div class="muted f12">${esc(sub)}</div>` : ""}</div></div><div style="display:flex;flex-direction:column;gap:8px;margin-top:6px">${content}</div>`);
const pickChips = (map, key, options, onAdd) => `<div class="chips wrap">${options.map(o => { const p = picks(map, key); const sel = p.includes(o);
  return `<button class="fchip small${sel ? " on" : ""}" onclick="${on(() => { const l = picks(map, key); const k = l.indexOf(o); if (k >= 0) l.splice(k, 1); else { l.push(o); onAdd && onAdd(o); } changed(true); })}">${esc(o)}</button>`; }).join("")}</div>`;
const LONG_FIELDS = ["account", "statement", "event", "text", "why", "now", "normal", "step"];
function rowsEditor(map, key, fields, addLabel, extra) {
  const rows = rowsOf(map, key);
  return rows.map((row, i) => `<div class="box"><div class="row"><span class="arc b grow">${i + 1}</span><button class="icon-btn muted" title="Remove" onclick="${on(() => { rows.splice(i, 1); changed(true); })}">${ic("close")}</button></div>` +
    fields.map(([k, l]) => ftext(row, k, l, LONG_FIELDS.includes(k) ? 2 : 1)).join("") + (extra ? extra(row, i) : "") + `</div>`).join("") +
    textBtn(`${ic("add")} ${esc(addLabel)}`, () => { rows.push({}); changed(true); });
}
const levelPicker = row => `<div class="lvl">${LEVELS.map(([k, l]) => `<span style="${row.level === k ? `background:${LEVEL_COLOR[k]};color:#000` : ""}" onclick="${on(() => { row.level = k; changed(true); })}">${l}</span>`).join("")}</div>`;
let BANDS = null;
window.riskGrid = async function (map, lKey, sKey, lab, redraw) {
  BANDS = BANDS || await api("/api/calc?op=bands");
  const l = map[lKey], s = map[sKey];
  let h = `<div class="md">${esc(lab)}</div><div class="risk">`;
  for (let sev = 5; sev >= 1; sev--) { h += `<div class="r"><span class="lab">S${sev}</span>`;
    for (let lik = 1; lik <= 5; lik++) { const sc = lik * sev, b = BANDS.bands[(sev - 1) * 5 + (lik - 1)], onv = l === lik && s === sev;
      h += `<div class="c${onv ? " on" : ""}" style="background:${BAND_COLOR[b]};opacity:${onv ? 1 : .45}" onclick="${on(() => { map[lKey] = lik; map[sKey] = sev; (redraw || (() => changed(true)))(); })}">${sc}</div>`; }
    h += `</div>`; }
  h += `<div class="r"><span class="lab"></span>${[1, 2, 3, 4, 5].map(x => `<span class="muted f11" style="flex:1">L${x}</span>`).join("")}</div></div>`;
  if (l && s) { const b = BANDS.bands[(s - 1) * 5 + (l - 1)], [bl, act] = BANDS.labels[b];
    h += `<div class="b" style="color:${BAND_COLOR[b]}">${l * s} ${esc(bl)}: ${esc(act)}</div><div class="muted f12">Likelihood: ${esc(BANDS.lik[l - 1])} · Severity: ${esc(BANDS.sev[s - 1])}</div>`; }
  else h += `<div class="muted f12">Tap a square. Likelihood 1 Rare → 5 Almost certain; Severity 1 First aid → 5 Fatality.</div>`;
  return h;
};
const score = (m, l, s) => m[l] && m[s] ? m[l] * m[s] : null;
// photos (PhotosEditor): re-encoded in the browser before saving, so location data (EXIF) is dropped
const photoSrc = f => "/api/photo?f=" + encodeURIComponent(f);
function photosEditor(map, key = "photos") {
  const rows = rowsOf(map, key);
  const add = capture => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*"; inp.multiple = !capture; if (capture) inp.capture = "environment";
    inp.onchange = async () => { for (const f of [...inp.files].slice(0, 8)) { const data = await shrink(f); const r = await api("/api/photo/add", { data }); rows.push({ file: r.file, caption: "" }); } changed(true); }; inp.click(); };
  return rows.map((ph, i) => `<div class="row" style="gap:8px"><img class="thumb" src="${photoSrc(ph.file)}" alt="Photo ${i + 1}"><div class="grow">${ftext(ph, "caption", `Photo ${i + 1} caption (what, where, scale)`)}</div>` +
    `<button class="icon-btn muted" title="Remove photo" onclick="${on(() => { rows.splice(i, 1); changed(true); })}">${ic("delete")}</button></div>`).join("") +
    `<div class="btns">${tonal("Add photos", () => add(false))}${tonal("Take photo", () => add(true))}</div>`;
}
function shrink(file) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => { const s = Math.min(1, 1600 / Math.max(img.width, img.height)); const c = document.createElement("canvas");
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", 0.85)); }; img.onerror = rej; img.src = URL.createObjectURL(file); });
}
// signatures (SignEditor): name and role, then Sign opens a full-screen pad
function signEditor(map, key, lab) {
  const rows = rowsOf(map, key);
  return `<div class="arc f13">${esc(lab)}</div>` + rows.map((row, i) => { const signed = !!row.file;
    return `<div class="box"><div class="row"><span class="arc b grow">${i + 1}</span><button class="icon-btn muted" title="Remove" onclick="${on(() => { rows.splice(i, 1); changed(true); })}">${ic("close")}</button></div>` +
      ftext(row, "name", "Name") + ftext(row, "role", "Role / company") +
      (signed ? `<img class="sig" src="${photoSrc(row.file)}" alt="Signature"><div class="muted f11">Signed ${esc(row.time)} · ${esc(String(row.hash || "").slice(0, 12))}</div>` +
        textBtn("Clear signature", () => { delete row.file; delete row.hash; delete row.time; delete row.snap; changed(true); })
        : (row.void ? `<div class="warn f12">${esc(row.void)}</div>` : "") + `<div class="btns"><button class="btn filled" ${(row.name || "").trim() ? "" : "disabled style='opacity:.4'"} onclick="${on(() => signPad(key, i))}">Sign</button></div>` +
          ((row.name || "").trim() ? "" : `<div class="muted f11">Type the name first</div>`)) + `</div>`; }).join("") +
    textBtn(`${ic("add")} Add signer`, () => { rows.push({}); changed(true); });
}
function signPad(field, ri) {
  const w = document.createElement("div");
  w.style.cssText = "position:fixed;inset:0;background:#fff;z-index:95;display:flex;flex-direction:column";
  w.innerHTML = `<canvas id="pad" style="flex:1;touch-action:none;width:100%"></canvas><div style="position:absolute;left:8%;right:8%;bottom:30%;border-top:2px solid #999"></div>` +
    `<div style="display:flex;gap:8px;justify-content:flex-end;padding:10px;background:#f2f2f2"><button class="btn text" style="color:#333" id="pC">Clear</button><button class="btn text" style="color:#333" id="pX">Cancel</button><button class="btn charged" id="pS">Save</button></div>`;
  document.body.appendChild(w);
  const cv = w.querySelector("#pad"); cv.width = cv.clientWidth * devicePixelRatio; cv.height = cv.clientHeight * devicePixelRatio;
  const cx = cv.getContext("2d"); cx.lineWidth = 3 * devicePixelRatio; cx.lineCap = "round"; cx.strokeStyle = "#000"; let down = false, ink = false;
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  cv.onpointerdown = e => { down = ink = true; cv.setPointerCapture(e.pointerId); const [x, y] = at(e); cx.beginPath(); cx.moveTo(x, y); };
  cv.onpointermove = e => { if (!down) return; const [x, y] = at(e); cx.lineTo(x, y); cx.stroke(); };
  cv.onpointerup = () => down = false;
  w.querySelector("#pC").onclick = () => { cx.clearRect(0, 0, cv.width, cv.height); ink = false; };
  w.querySelector("#pX").onclick = () => w.remove();
  w.querySelector("#pS").onclick = async () => {
    if (!ink) return;
    const out = document.createElement("canvas"); out.width = cv.width; out.height = cv.height; const o = out.getContext("2d"); o.fillStyle = "#fff"; o.fillRect(0, 0, out.width, out.height); o.drawImage(cv, 0, 0);
    try { clearTimeout(saveT); await api("/api/form/save", { id: F.form.id, data: F.data }); F.data[field][ri] = await api("/api/signature", { id: F.form.id, field, ri, png: out.toDataURL("image/png") }); w.remove(); drawForm(); }
    catch (e) { alert(e.message); }
  };
}
// GPS line (GpsRow)
function gpsRow() {
  const d = F.data, gps = d._gps || "";
  if (!gps && !LS.get("odex.loc", false)) return "";
  return `<div class="row">${ic("location_on", "arc")}<span class="f13 grow">&nbsp; ${esc(gps || d._gpsMsg || "No coordinates")}</span>` +
    (LS.get("odex.loc", false) ? textBtn(gps ? "Update" : "Add", () => { if (!navigator.geolocation) return; navigator.geolocation.getCurrentPosition(p => { d._gps = `${p.coords.latitude.toFixed(6)}, ${p.coords.longitude.toFixed(6)} (±${Math.round(p.coords.accuracy)} m)`; delete d._gpsMsg; changed(true); },
      () => { d._gpsMsg = "No location fix (is location allowed for this page?)"; changed(true); }, { enableHighAccuracy: true, timeout: 10000 }); }) : "") +
    (gps ? textBtn("Remove", () => { delete d._gps; changed(true); }) : "") + `</div>`;
}
// weather (WeatherRow): National Weather Service, saved with the form (the Windows app and the phone's web view look it up)
function weatherRow() {
  const d = F.data, w = d._wx;
  if (!w && !d._wxAsked) return "";
  return `<div style="display:flex;flex-direction:column;gap:2px"><div class="row"><span class="arc sb f13 grow">Weather${w && w.at ? " · " + esc(w.at) : ""}${w && w.date ? " · " + esc(w.date) : ""}</span>${textBtn(w ? "Update" : "Get", () => getWeather(false))}${textBtn("Change location", () => getWeather(true))}</div>` +
    (w ? (w.lines || []).map(l => `<div class="f13">${esc(l)}</div>`).join("") + (w.alerts || []).map(a => `<div class="warn sb f13">⚠ ${esc(a)}</div>`).join("") + wxAidOf(w).map(a => `<div class="f13 row" style="border-left:3px solid #E53935;padding-left:8px;gap:8px;align-items:flex-start">${aidPhoto(a)}<div><b>First aid:</b> ${esc(a)}</div></div>`).join("") + `<div class="muted f11">National Weather Service forecast, saved with this form.</div>` : "") + `<div class="muted f12" id="wxmsg"></div></div>`;
}
const wxKey = () => (F.data.date || "") + "|" + (F.data._gps || (F.data.location || "").trim().toLowerCase());
let wxT = null;
function weatherAuto() { }   // the form asks once instead (weather.js formWeatherPrompt)
// hazards spotted in what was typed (SpottedHazards / SpottedRow)
let spotT = null;
function spotSoon() { clearTimeout(spotT); spotT = setTimeout(drawSpot, 800); weatherAuto(); }
async function drawSpot() {
  const el = $("#spot"); if (!el || !F) return;
  const found = await api("/api/spot", { data: F.data, key: F.form.key }).catch(() => []);
  el.innerHTML = found.length ? `<div style="display:flex;flex-direction:column;gap:4px"><div class="warn b f14">⚠ Possible exposure hazards spotted (${found.length})</div><div class="muted f11">From what's typed in this form. Check each one; they print in the PDF with their charts.</div>${found.map(f => spottedRow(f)).join("")}</div>` : "";
}
// owner 11/29: "Add" puts a spotted hazard (hazard, controls, first aid) into this form's PDF and its paper copy; on a JHA it joins the
// hazards-and-controls table. Saved as F.data._hzAdd (rule ids); Reports.kt prints it. Works on every form.
function hzAddBtn(rid) {
  if (typeof F === "undefined" || !F || !F.data) return "";   // F is a top-level let in forms.js (not on window)
  const on_ = (F.data._hzAdd || []).includes(rid);
  return `<button class="${on_ ? "" : "tonal"}" style="border:0;border-radius:16px;padding:6px 12px;font:600 13px Roboto,sans-serif;cursor:pointer;flex:none;${on_ ? "background:#2FBF71;color:#000" : ""}" onclick="${on(ev => {
    const a = F.data._hzAdd = F.data._hzAdd || [], i = a.indexOf(rid); if (i >= 0) a.splice(i, 1); else a.push(rid);
    const b = ev.currentTarget, now = a.includes(rid); b.textContent = now ? "✓ Added" : "+ Add to report"; b.style.background = now ? "#2FBF71" : ""; b.style.color = now ? "#000" : ""; changed(true); })}">${on_ ? "✓ Added" : "+ Add to report"}</button>`;
}
function spottedRow(f, onRemove) {
  const id = "sp" + f.id.replace(/[^a-z0-9]/gi, "");
  return panel(`<div class="row" style="gap:10px;align-items:center">${hzPhoto(scanPhotoKey(f.id), { t: f.t, why: f.why, aid: f.aid })}<span class="sb grow">${esc(f.t)}</span>${hzAddBtn(f.id)}${onRemove ? textBtn("Not here", onRemove, "muted") : ""}</div><div class="f13">${esc(f.why)}</div>${f.ctl ? `<div class="f13" style="border-left:3px solid #2FBF71;padding-left:8px;margin-top:4px"><b>Controls:</b> ${esc(f.ctl)}</div>` : ""}${f.aid ? `<div class="f13" style="border-left:3px solid #E53935;padding-left:8px;margin-top:4px"><b>First aid / response:</b> ${esc(f.aid)}</div>` : ""}<div class="muted f11">${esc(f.cite)} · matched: ${esc(f.words.join(", "))}</div>` +
    `<div class="chips wrap">${f.forms.map(t => chip("Start: " + t.t, () => newForm(t.key, F ? { title: F.data.job || F.data.title || "", location: F.data.location || "", _gps: F.data._gps || "", _wx: F.data._wx || "" } : {}))).join("")}</div>` +
    `<div id="${id}" class="hidden" style="display:none;flex-direction:column;gap:6px">${f.charts.map(c => chartView(c, false)).join("")}${f.chemI >= 0 ? chip("Limits and where it's found: " + f.chem.split(" (")[0], () => go("chem", f.chemI)) : ""}</div>`,
    () => { const e = document.getElementById(id); const open = e.style.display === "none"; e.style.display = open ? "flex" : "none"; e.classList.toggle("hidden", !open); });
}
// hospital / police (EmergencyPanel)
function emergencyPanel(hKey, pKey) {
  const d = F.data, found = d._nearby;
  const place = (p, kind, chosen, use) => `<div class="place${chosen ? " on" : ""}" onclick="${on(use)}"><div class="row">${ic(chosen ? "check_circle" : kind === "police" ? "local_police" : "local_hospital", "", "")}<span class="sb f14 grow" style="color:var(--text)">&nbsp; ${esc(p.name)}</span><span class="arc f13">${(+p.mi).toFixed(1)} mi</span></div>` +
    (kind === "hospital" ? `<div class="f11" style="color:${p.er ? "var(--ok)" : "var(--warn)"}">${p.er ? "Emergency room: yes" : "Emergency room not confirmed: call to check"}</div>` : "") + (p.addr ? `<div class="muted f12">${esc(p.addr)}</div>` : "") + (p.phone ? `<div class="muted f12">Tel ${esc(p.phone)}</div>` : "") +
    srcLink("Directions in Google Maps", `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`) + `</div>`;
  const line = (p, kind) => [p.name + (kind === "hospital" && !p.er ? " (ER not confirmed)" : ""), p.addr, p.phone ? "Tel " + p.phone : ""].filter(Boolean).join(" · ") + ` (${(+p.mi).toFixed(1)} mi)`;
  const opts = kind => (found && found[kind] || []);
  const pick = (k, kind, p) => () => { d[k] = line(p, kind); api("/api/emergency/save", kind === "hospital" ? { hospital: d[k], at: found && found.from || "" } : { police: d[k] }).catch(() => {}); changed(true); };
  return section("", "Emergency services", "Call 911 first. OSHA 29 CFR 1926.50(b), (c), (f) and 1910.151(b): arrange prompt medical care before work starts and post the numbers.",
    `<div class="btns">${tonal("Find nearest 3", () => findNearby())}<button class="btn outlined" style="color:var(--warn)" onclick="${on(async () => { await api("/api/emergency/clear", {}); delete d[hKey]; delete d[pKey]; delete d._nearby; changed(true); $("#emsg") && ($("#emsg").textContent = "Autofill cleared. New forms start blank until you pick or type again."); })}">${ic("clear")} Clear autofill</button></div><div class="muted f12" id="emsg"></div>` +
    `<div class="arc f13">Hospital / emergency room</div>` + ftext(d, hKey, "Hospital (name, address, phone): pick below or type your own", 2) + opts("hospital").map(p => place(p, "hospital", line(p, "hospital") === d[hKey], pick(hKey, "hospital", p))).join("") +
    `<div class="arc f13">Police station</div>` + ftext(d, pKey, "Police station (name, address, phone): pick below or type your own", 2) + opts("police").map(p => place(p, "police", line(p, "police") === d[pKey], pick(pKey, "police", p))).join("") +
    `<div class="muted f11">Found with OpenStreetMap (free, no account): only this form's coordinates are sent to look them up. Your pick fills in on future forms until you change it or tap Clear autofill. Confirm the ER is open 24/7 and post the numbers at the site.</div>`);
}
async function findNearby() {
  const m = () => $("#emsg"); const say = t => { if (m()) m().textContent = t; };
  let at = (F.data._gps || "").match(/(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
  if (!at && navigator.geolocation) at = await new Promise(r => navigator.geolocation.getCurrentPosition(p => r([0, p.coords.latitude, p.coords.longitude]), () => r(null), { timeout: 10000 }));
  if (!at) { say("No location. Add GPS to the form (Settings → Location on forms) or type them in."); return; }
  say("Finding the 3 closest hospitals and police stations…");
  try { const r = await api("/api/nearby", { lat: +at[1], lon: +at[2] }); F.data._nearby = r; changed(true); say(!r.hospital.length && !r.police.length ? "None found within about 37 miles. Type them in." : "Tap one to use it, or type your own."); }
  catch (e) { say("Couldn't look them up (no internet, or the map server is busy). Type them in, or try again."); }
}

// ---------- open the form ----------
window.formEdit = async function (id) {
  const [f, meta] = await Promise.all([api("/api/form?id=" + encodeURIComponent(id)), api("/api/formmeta?id=" + encodeURIComponent(id))]);
  F = { form: f.form, data: f.data, template: f.template, meta };
  Saved.addRecent({ kind: "FORM", key: id, label: f.form.title });
  await drawForm(true);
};
let VOC = null, ENERGY = null, HFACS = null, PPEA = null, JMETA = null;
async function needs(type) {
  const vk = "energy,haddon,weakActions,photoTips,who,what,when,where,why,how,acts,conditions,personal,job,petersen,fishbone,causeClass,rootQuestions";
  VOC = VOC || await api("/api/vocab?k=" + vk); ENERGY = ENERGY || await api("/api/energy");
  if (type === "inv") HFACS = HFACS || await api("/api/hfacs");
  if (type === "ppe") PPEA = PPEA || await api("/api/ppeareas");
  if (type === "jha") JMETA = JMETA || await api("/api/jha/meta");
  BANDS = BANDS || await api("/api/calc?op=bands");
}
async function drawForm(first) {
  const y = $("#scroll").scrollTop;
  const type = F.form.key.startsWith("tpl:") ? "tpl" : F.form.key;
  await needs(type);
  FT = []; A.f = {}; A.n = 0;
  let h = `<div class="btns">${charged("Print / Share PDF", () => exportPdf(), true)}</div><div class="muted f12" id="savedmsg"></div>` + gpsRow() + weatherRow() + (type === "jha" ? "" : `<div id="spot"></div>`);
  h += type === "jha" ? await jhaItems() : type === "ppe" ? ppeItems() : type === "risk" ? await riskItems() : type === "eewp" ? await eewpItems() : type === "inv" ? await invItems() : await tplItems();
  h += `<div class="btns">${tonal("Duplicate", async () => { const r = await api("/api/form/duplicate", { id: F.form.id }); go("form", r.id); })}<button class="btn outlined" style="color:var(--warn)" onclick="${on(() => dialog(`Delete this ${(F.meta.label || "form").toLowerCase()}?`, "It and its photos are removed. PDFs already shared are not affected.", [["Cancel", null], ["Delete", async () => { await api("/api/form/delete", { id: F.form.id }); history.back(); }, "warn"]]))}">Delete</button></div>` +
    `<div class="muted f11">Exported PDFs contain only what you typed here, plus your own company name and logo if you added them (Settings → Company & logo). No app name, and photos are stripped of location data.</div>`;
  if (decodeURIComponent(location.hash.slice(1)) !== "form/" + F.form.id) return;   // left the form while it was being drawn
  main().innerHTML = h; wireFT(main());
  if (!first) $("#scroll").scrollTop = y;
  drawSpot(); weatherAuto();
  if (first) setTimeout(formWeatherPrompt, 400);
}
async function exportPdf() {
  clearTimeout(saveT); await api("/api/form/save", { id: F.form.id, data: F.data });
  // one button, every option (owner 11/27): Print first, then share to email / messages / any compatible app, or save
  // 11/28 (owner): "Finish by hand" prints what's filled in (typed + auto-filled) with blank lines, boxes and rows for everything else
  const tplForm = true;   // 11/28: every form, built-in ones included, can print a copy to finish by hand
  const go2 = () => dialog("Print or share", `<div class="muted f13">Print it, or send the PDF with any app on this device.${tplForm ? " <b>Finish by hand</b> prints what's filled in so far, with blanks for everything else." : ""}</div>`, [
    ["Print", () => openPdf({ id: F.form.id })],
    ...(tplForm ? [["Finish by hand (print with blanks)", () => printDocFrom("/api/blankfrom?id=" + encodeURIComponent(F.form.id))]] : []),
    ["Share (email, messages, apps)", () => sharePdf(F.form.id)],
    ["Save PDF", () => openPdf({ id: F.form.id })],
    ["Cancel", null]]);
  if (LS.get("odex.brandAsked", false)) return go2();
  const bg = dialog("Put your company on your forms?", `<div class="f13">Add your logo, company, name and phone to the black header of every PDF. It's saved as a profile used on all forms; you can add more, switch or delete them anytime in More → Settings → Company & logo.</div><div id="bp" style="margin-top:12px"></div>`,
    [["Not now", () => { LS.set("odex.brandAsked", true); go2(); }]]);
  brandProfiles(bg.querySelector("#bp"), () => { LS.set("odex.brandAsked", true); bg.remove(); go2(); });
}

// ---------- template forms (tplItems / TplField) ----------
function visible(cond, d) {
  if (!cond) return true;
  const v = d[cond.f];
  return cond.v.some(w => w.startsWith(">=") ? parseFloat(v) >= parseFloat(w.slice(2)) : w.startsWith("<") ? parseFloat(v) < parseFloat(w.slice(1)) : Array.isArray(v) ? v.includes(w) : String(v ?? "") === w);
}
const yna = (map, k) => `<div class="yna">${["Yes", "No", "N/A"].map(a => `<span class="${map[k] === a ? a.replace("/", "") : ""}" onclick="${on(() => { map[k] = map[k] === a ? "" : a; changed(true); })}">${a}</span>`).join("")}</div>`;
async function tplItems() {
  const t = F.template, d = F.data;
  if (!t) return `<div class="warn">This form's template isn't in this library version.</div>`;
  let h = `<div style="display:flex;flex-direction:column;gap:6px"><div class="muted f13">${esc(t.about)}</div><div class="chips wrap">${t.refs.map(r => chip(r, () => go("section", r))).join("")}</div>${verifyBanner(t.notes)}` +
    `<div class="btns">${tonal("Blank form to print", () => openPdf({ blank: t.id }))}</div></div>`;
  const emer = F.meta.emer;
  if (emer) h += emergencyPanel(emer[0], emer[1]);
  let n = 0;
  for (const [si, s] of t.secs.entries()) {
    if (!visible(s.if, d)) continue;
    let body = "";
    for (const f of s.f) { if (!visible(f.if, d) || (emer && f.id === emer[0])) continue; body += tplField(f); }
    h += section(String(si + 1), s.t, "", body); n++;
  }
  return h;
}
function tplField(f) {
  const d = F.data;
  switch (f.k) {
    case "text": case "num": return ftext(d, f.id, f.l);
    case "long": return ftext(d, f.id, f.l, 3);
    case "date": return ftext(d, f.id, f.l, 1, { today: true });
    case "time": return ftext(d, f.id, f.l, 1, { now: true });
    case "info": return `<div class="muted f13">${esc(f.l)}</div>`;
    case "choice": return `<div class="md">${esc(f.l)}</div><div class="chips wrap">${f.o.map(o => `<button class="fchip small${d[f.id] === o ? " on" : ""}" onclick="${on(() => { d[f.id] = d[f.id] === o ? "" : o; changed(true); })}">${esc(o)}</button>`).join("")}</div>`;
    case "multi": case "energy": return `<div class="md">${esc(f.l)}</div>` + pickChips(d, f.id, f.o);
    case "yesno": return `<div>${esc(f.l)}</div>${yna(d, f.id)}${d[f.id] === "No" || d[f.id + "_n"] ? ftext(d, f.id + "_n", d[f.id] === "No" ? "Corrective action (required)" : "Note") : ""}`;
    case "check": { const done = f.i.filter((_, i) => d[`${f.id}#${i}`]).length;
      return `<div class="muted f12">${esc(f.l)}</div><div class="f12" style="color:${done === f.i.length ? "var(--ok)" : "var(--arc)"}">${done} of ${f.i.length} answered</div>` +
        f.i.map(([text, ref], i) => `<div class="box12"><div class="f13">${esc(text)}</div><div class="row"><div class="grow">${yna(d, `${f.id}#${i}`)}</div><span class="arc f11 click" onclick="${on(() => go("section", (ref.match(SEC_RE) || [ref])[0]))}">${esc(ref)}</span></div>` +
          (d[`${f.id}#${i}`] === "No" || d[`${f.id}#${i}n`] ? ftext(d, `${f.id}#${i}n`, d[`${f.id}#${i}`] === "No" ? "Corrective action" : "Note") : "") + `</div>`).join(""); }
    case "table": {
      if (f.rf) { const want = Math.min(200, Math.max(0, Math.floor(parseFloat(d[f.rf]) || 0))); const rs = rowsOf(d, f.id); while (rs.length < want) rs.push({}); }
      return `<div class="arc f13">${esc(f.l)}</div>` + rowsEditor(d, f.id, f.c.map((c, i) => ["c" + i, c]), "Add row");
    }
    case "sign": return signEditor(d, f.id, f.l);
    case "people": return `<div class="arc f13">${esc(f.l)}</div>` + rowsEditor(d, f.id, [["name", "Name"], ["role", "Role"], ["sign", "Signature / date"]], "Add person");
    case "photos": return `<div class="arc f13">${esc(f.l)}</div>` + photosEditor(d, f.id);
    case "risk": return `<div id="rk_${esc(f.id)}"></div>` + lateRisk(d, f.id + "L", f.id + "S", f.l, "rk_" + f.id);
    case "chart": return f.chartData ? chartView(f.chartData, false, true) : `<div id="chart_${esc(f.ch)}" data-chart="${esc(f.ch)}"></div>` + lateChart(f.ch);
  }
  return "";
}
// risk grids and charts are filled in right after the form is drawn
function lateRisk(map, l, s, lab, id) { setTimeout(async () => { const el = document.getElementById(id); if (el) el.outerHTML = await riskGrid(map, l, s, lab); }); return ""; }
function lateChart(cid) { setTimeout(async () => { const el = document.getElementById("chart_" + cid); if (!el) return; const c = await api("/api/chart?id=" + encodeURIComponent(cid)).catch(() => null); el.outerHTML = c ? chartView(c, false, true) : ""; }); return ""; }

// ---------- JHA (jhaItems + SmartStart) ----------
async function jhaItems() {
  const d = F.data;
  let h = await smartStart();
  h += section("", "Job information", "", ftext(d, "job", "Job / task") + ftext(d, "location", "Location / project") + ftext(d, "date", "Date", 1, { today: true }) + ftext(d, "preparedBy", "Prepared by") +
    ftext(d, "crew", "Crew") + ftext(d, "equipment", "Tools / equipment") + ftext(d, "training", "Required training / permits") + ftext(d, "ppeRequired", "Required PPE (whole job)"));
  h += emergencyPanel("hospital", "police");
  const steps = rowsOf(d, "steps");
  for (const [i, step] of steps.entries()) {
    const lv = rowsOf(step, "controls").map(c => c.level || ""); const s0 = score(step, "l0", "s0");
    const weak = s0 != null ? await api(`/api/calc?op=weak&score=${s0}&levels=${encodeURIComponent(lv.join(","))}`) : false;
    h += section(String(i + 1), `Step ${i + 1}`, "What is done → what could hurt someone → how it's controlled",
      ftext(step, "step", "Job step", 2) + energyAdd(e => { rowsOf(step, "hazards").push({ energy: e, text: "" }); changed(true); }) +
      `<div class="arc f13">Hazards</div>` + rowsEditor(step, "hazards", [["text", "Hazard (what could happen)"]], "Add hazard", hz => hz.energy ? `<div class="muted f12">Energy: ${esc(hz.energy)}</div>` : "") +
      `<div class="arc f13">Controls (prefer the top of the hierarchy)</div>` + rowsEditor(step, "controls", [["text", "Control"]], "Add control", c => levelPicker(c)) +
      `<div class="muted f11">Ideas: ${esc(VOC.haddon.slice(0, 6).join(" · "))}</div>` + await riskGrid(step, "l0", "s0", "Risk before controls") + await riskGrid(step, "l1", "s1", "Risk after controls") +
      (weak ? `<div class="warn f12">High risk with only admin/PPE controls. Look for elimination, substitution or engineering.</div>` : "") + photosEditor(step) +
      textBtn("Remove step", () => { steps.splice(i, 1); changed(true); }, "warn"));
  }
  h += `<div class="btns">${tonal("Add job step", () => { steps.push({}); changed(true); })}</div>`;
  h += section("", "Review and notes", "", ftext(d, "reviewedBy", "Reviewed by") + ftext(d, "reviewDate", "Review date", 1, { today: true }) + ftext(d, "notes", "Notes", 3));
  h += section("", "Signatures", "", signEditor(d, "jha_sign", "Crew and reviewer signatures"));
  return h;
}
const energyAdd = pickF => `<div class="muted f12">What energy could hurt someone here?</div><div class="chips wrap">${ENERGY.map(r => chip(r[1], () => pickF(r[1]), "f12")).join("")}</div>`;
async function smartStart() {
  const d = F.data, wt = picks(d, "wt"), cd = picks(d, "cond"), off = picks(d, "hzOff");
  const types = JMETA.types, cats = [...new Set(types.map(t => t.cat))];
  const curCat = F.jcat ?? (types.find(t => wt.includes(t.id)) || {}).cat ?? "";
  let h = section("", "1. What type of work?", "Pick a category, then the work. Pick more than one if the job mixes trades.",
    `<div class="chips wrap">${cats.map(k => `<button class="fchip small${curCat === k ? " on" : ""}" onclick="${on(() => { F.jcat = curCat === k ? "" : k; drawForm(); })}">${esc(k)}</button>`).join("")}</div>` +
    (curCat ? `<div class="chips wrap">${types.filter(w => w.cat === curCat).map(w => `<button class="fchip small${wt.includes(w.id) ? " on" : ""}" onclick="${on(() => {
      const k = wt.indexOf(w.id); if (k >= 0) wt.splice(k, 1); else { wt.push(w.id); if (!(d.job || "").trim()) d.job = w.t; const steps = rowsOf(d, "steps"); const have = new Set(steps.map(s => s.step || "")); w.steps.filter(s => !have.has(s)).forEach(s => steps.push({ step: s })); }
      changed(true); })}">${esc(w.t)}</button>`).join("")}</div>` : "") +
    (wt.length ? `<div class="arc f13">Picked: ${esc(wt.map(id => (types.find(t => t.id === id) || {}).t).filter(Boolean).join(" · "))}</div>` : ""));
  const r = await api("/api/jha/derive", { data: d });
  if (!wt.length) { const sp = r.spotted; return h + (sp.length ? `<div style="display:flex;flex-direction:column;gap:4px"><div class="warn b f14">⚠ Possible exposure hazards spotted (${sp.length})</div><div class="muted f11">From what's typed in this form. Check each one; they print in the PDF with their charts.</div>${sp.map(f => spottedRow(f)).join("")}</div>` : ""); }
  const likely = JMETA.conds.filter(c => r.likely.includes(c.id)), rest = JMETA.conds.filter(c => !r.likely.includes(c.id));
  h += section("", "2. Job conditions", "Tap every one that applies. Hazards, PPE and permits below update as you go.",
    [...likely, ...(F.jmore ? rest : [])].map(q => `<div class="cbrow" onclick="${on(() => { const k = cd.indexOf(q.id); k >= 0 ? cd.splice(k, 1) : cd.push(q.id); changed(true); })}">${cbx(cd.includes(q.id), () => {})}<span class="f14">${esc(q.q)}</span></div>`).join("") +
    textBtn(F.jmore ? "Show fewer" : `More conditions (${rest.length})`, () => { F.jmore = !F.jmore; drawForm(); }));
  if (r.spotted.length) h += section("", "Exposure hazards spotted in this job", 'From the job, steps and notes you typed (and the weather). Tap one for its chart; "Not here" drops it.',
    r.spotted.map(f => spottedRow(f, () => { off.push("scan:" + f.id); changed(true); })).join(""));
  h += section("", "3. Hazards and controls found", "From the work and conditions. Tap × to drop one that doesn't apply.",
    r.hazards.map(hz => `<div class="box" style="padding:8px;gap:2px"><div class="row"><span class="sb grow">${esc(hz.t)}</span><button class="icon-btn muted" title="Remove" onclick="${on(() => { off.push(hz.key); changed(true); })}">${ic("close")}</button></div>` +
      `<div class="muted f12">Energy: ${esc(hz.e)}</div>${hz.c.map(([t, l]) => `<div class="f13">• ${esc(t)}  [${esc((LEVELS.find(x => x[0] === l) || [l, l])[1])}]</div>`).join("")}<div class="chips wrap">${hz.refs.map(rf => chip(rf, () => go("section", rf), "f12")).join("")}</div></div>`).join("") +
    (off.length ? textBtn(`Restore ${off.length} removed`, () => { off.length = 0; changed(true); }) : ""));
  h += section("", "4. Required PPE", "Identified from the work and hazards. Add anything else in Job information.",
    r.ppe.map(p => `<div class="f14">• ${esc(p)}</div>`).join("") + `<div class="muted f11">Hazard assessment and PPE selection: 29 CFR 1910.132(d); construction PPE: 1926 Subpart E.</div>`);
  if (r.forms.length) h += section("", "5. Permits, plans and inspections needed", "Opens a new form with this job's name, location and date filled in.",
    r.forms.map(en => listRow(en.title, en.about.slice(0, 90), "note_add", () => newForm(en.key, { title: d.job || "", location: d.location || "", _gps: d._gps || "", _wx: d._wx || "" }))).join(""));
  if (r.charts.length) h += section("", "6. Exposure effects", "Also printed in the PDF.", r.charts.map(c => chartView(c, false, true)).join(""));
  h += verifyBanner(r.notes);
  return h;
}

// ---------- PPE assessment (ppeItems) ----------
function ppeItems() {
  const d = F.data;
  let h = section("", "Workplace evaluated", "29 CFR 1910.132(d)(1): assess the workplace for hazards that need PPE",
    ftext(d, "area", "Workplace / area") + ftext(d, "task", "Task(s) / job(s)") + ftext(d, "date", "Date", 1, { today: true }) + ftext(d, "evaluator", "Evaluated by"));
  for (const a of PPEA) {
    const m = d["a_" + a.id] && typeof d["a_" + a.id] === "object" ? d["a_" + a.id] : (d["a_" + a.id] = {});
    const hz = picks(m, "hz");
    h += section("", a.t, "", `<div class="muted f12">Hazards present? (tap all that apply)</div>` +
      a.hz.map(x => `<div class="cbrow" onclick="${on(() => { const k = hz.indexOf(x[0]); k >= 0 ? hz.splice(k, 1) : hz.push(x[0]); changed(true); })}">${cbx(hz.includes(x[0]), () => {})}<div><div class="f14">${esc(x[1])}</div><div class="muted f11">Look for: ${esc(x[3])}</div></div></div>`).join("") +
      (hz.length ? ftext(m, "src", "Sources found (where / what)", 2) + `<div class="arc f13">PPE required</div>` + pickChips(m, "ppe", a.ppe) : "") + refChips(a.refs));
  }
  h += section("", "Photos", "", photosEditor(d));
  h += section("", "Certification", "1910.132(d)(2): written certification identifying the workplace, the person certifying and the date",
    ftext(d, "certifier", "Person certifying the evaluation") + ftext(d, "certDate", "Date of the hazard assessment", 1, { today: true }) + ftext(d, "notes", "Notes", 2) + signEditor(d, "cert_sign", "Signature of the person certifying"));
  return h;
}
// ---------- Risk assessment (riskItems) ----------
async function riskItems() {
  const d = F.data;
  let h = section("1", "Activity and hazard", "", ftext(d, "title", "Activity / hazard") + ftext(d, "location", "Location") + ftext(d, "date", "Date", 1, { today: true }) + ftext(d, "assessor", "Assessed by") +
    ftext(d, "hazard", "Describe the hazard (what could happen)", 3) + `<div class="muted f12">Energy involved</div>` + pickChips(d, "energy", VOC.energy) + ftext(d, "exposure", "Exposure (who, how often, how long)", 2));
  h += section("2", "Initial risk", "", await riskGrid(d, "l0", "s0", "Likelihood × severity, as things are now"));
  h += section("3", "Controls", "Elimination → substitution → engineering → administrative → PPE", rowsEditor(d, "controls", [["text", "Control"]], "Add control", c => levelPicker(c)) + `<div class="muted f11">Ideas: ${esc(VOC.haddon.join(" · "))}</div>`);
  const s0 = score(d, "l0", "s0"), s1 = score(d, "l1", "s1");
  const weak = s0 != null ? await api(`/api/calc?op=weak&score=${s0}&levels=${encodeURIComponent(rowsOf(d, "controls").map(c => c.level || "").join(","))}`) : false;
  h += section("4", "Residual risk", "", await riskGrid(d, "l1", "s1", "After the controls") + (s0 != null && s1 != null ? `<div>Reduction: ${s0} → ${s1}</div>` : "") +
    (weak ? `<div class="warn f12">High/extreme risk controlled only by admin or PPE. Can it be eliminated or engineered out?</div>` : ""));
  h += section("5", "Bowtie (optional)", "Threats → preventive barriers → top event → mitigating barriers → consequences",
    rowsEditor(d, "threats", [["text", "Threat (cause)"]], "Add threat") + rowsEditor(d, "prevent", [["text", "Preventive barrier"]], "Add preventive barrier") + ftext(d, "topEvent", "Top event (the moment control is lost)") +
    rowsEditor(d, "mitigate", [["text", "Mitigating barrier"]], "Add mitigating barrier") + rowsEditor(d, "consequences", [["text", "Consequence"]], "Add consequence"));
  h += section("", "Photos and notes", "", photosEditor(d) + ftext(d, "notes", "Notes", 3));
  h += section("", "Signatures", "", signEditor(d, "risk_sign", "Assessed / approved by"));
  return h;
}
// ---------- Energized Electrical Work Permit (eewpItems) ----------
async function eewpItems() {
  const d = F.data, cards = await cached("cards", "/api/cards");
  const guide = (id, l) => cards.some(c => c.id === id) ? chip(l, () => go("card", id)) : "";
  const tabs = (key, items) => pills(items, d[key] || "", v => { d[key] = v; changed(true); });
  let h = section("1", "Requested by", "What, where, and why it can't be de-energized", ftext(d, "equipment", "Equipment / circuit (panel, breaker, bus)") + ftext(d, "location", "Location") + ftext(d, "date", "Date", 1, { today: true }) +
    ftext(d, "work", "Work to be performed", 3) + `<div class="muted f12">Justification (NFPA 70E / OSHA 1910.333(a)(1))</div>` +
    pickChips(d, "justType", ["De-energizing creates a greater hazard", "Infeasible: equipment design or operating limits", "Testing / troubleshooting / diagnostics"]) +
    ftext(d, "justification", "Explain why it can't be de-energized", 3) + ftext(d, "requester", "Requested by"));
  h += section("2", "Shock risk assessment", "Boundaries and shock protection", ftext(d, "voltage", "Nominal voltage") + ftext(d, "lab", "Limited approach boundary") + ftext(d, "rab", "Restricted approach boundary") +
    ftext(d, "shockPpe", "Shock protection (rubber glove class + protectors, insulated tools, covers, barriers)", 2) + guide("70e-shock", "Guide: approach boundaries"));
  h += section("3", "Arc flash risk assessment", "Is an arc flash likely? How severe?", tabs("arcLikely", [["Likely", "Likely"], ["Not likely (normal operation)", "Not likely"]]) + ftext(d, "afb", "Arc flash boundary") +
    ftext(d, "ie", "Incident energy at working distance (cal/cm²) OR PPE category") + ftext(d, "arcPpe", "Arc flash PPE (arc rating, face, hands, hearing)", 2) + guide("70e-ppe", "Guide: PPE categories"));
  h += section("4", "Safe work practices and access", "", ftext(d, "practices", "Safe work practices to be used", 3) + ftext(d, "restrict", "How unqualified persons are kept out (barricades, attendant)", 2) +
    `<div class="cbrow" onclick="${on(() => { d.briefed = d.briefed !== true; changed(true); })}">${cbx(d.briefed === true, () => {})}<span>Job briefing held</span></div>` + ftext(d, "briefing", "Job briefing: who and when") +
    `<div class="muted f12">Can the work be done safely? (If no, don't do it energized)</div>` + tabs("safe", [["Yes", "Yes"], ["No", "No"]]) + signEditor(d, "workers", "Qualified person(s) doing the work"));
  h += section("5", "Approvals", "Names typed by the approvers", signEditor(d, "approvals", "Approvals (put the title, e.g. manager, safety, electrically knowledgeable person, in Role)"));
  h += section("", "Photos and notes", "", photosEditor(d) + ftext(d, "notes", "Notes", 3));
  return h;
}
// ---------- Accident investigation (invItems) ----------
async function invItems() {
  const d = F.data, cards = await cached("cards", "/api/cards");
  const addCause = (text, cat, cls) => { const c = rowsOf(d, "causes"); if (!c.some(x => x.text === text)) c.push({ text, cat, cls }); };
  const checks = list => list.map(([k, l]) => `<div class="cbrow" onclick="${on(() => { d[k] = d[k] !== true; changed(true); })}">${cbx(d[k] === true, () => {})}<span>${esc(l)}</span></div>`).join("");
  const warns = await api("/api/invwarn", { data: d }).catch(() => []);
  let h = warns.length ? panel(warns.map(w => `<div class="warn f13">• ${esc(w)}</div>`).join("")) : "";
  h += section("1", "Preserve and document the scene", "Safety first: finish emergency response before investigating",
    ftext(d, "title", "Short title") + pickChips(d, "kind", ["Injury", "Illness", "Near miss / close call", "Property damage", "Environmental release", "Vehicle"]) +
    ftext(d, "date", "Date of incident", 1, { today: true }) + ftext(d, "time", "Time") + ftext(d, "location", "Exact location") + ftext(d, "activity", "Work being done at the time", 2) +
    checks([["safe", "Scene made safe"], ["aid", "First aid / EMS given"], ["preserved", "Scene preserved (cones, tape, guards)"], ["documented", "Photos, video and sketch taken"]]) +
    `<div class="muted f11">Photo tips (OSHA guide): ${esc(VOC.photoTips.join(" "))}</div><div class="arc f13">Report to OSHA? (29 CFR 1904.39)</div>` +
    checks([["fatal", "Fatality: within 8 hours"], ["hosp", "In-patient hospitalization: within 24 hours"], ["amp", "Amputation: within 24 hours"], ["eye", "Loss of an eye: within 24 hours"]]) +
    (["fatal", "hosp", "amp", "eye"].some(k => d[k] === true) ? ftext(d, "reported", "Reported to OSHA (when / how / reference)") : "") + ftext(d, "recordable", "OSHA 300 log decision (recordable? why)", 2) +
    `<div class="chips wrap">${chip("§ 1904.39 reporting", () => go("section", "1904.39"))}${chip("§ 1904.7 recording criteria", () => go("section", "1904.7"))}</div>`);
  h += section("", "Scene photos", "", photosEditor(d));
  h += section("2", "Collect information", "Investigate programs, not people. Use a team of managers and workers.",
    ftext(d, "lead", "Lead investigator") + ftext(d, "team", "Team members") + ftext(d, "invDate", "Investigation date", 1, { today: true }) + `<div class="arc f13">People involved</div>` +
    rowsEditor(d, "people", [["name", "Name"], ["jobTitle", "Job title"], ["jobAtTime", "Job at time of incident"], ["empType", "Full-time / part-time / temp / seasonal"], ["tenure", "Time with employer / in position"], ["lang", "First language"], ["injury", "Injury and body part"]], "Add person") +
    ftext(d, "description", "What happened: before, during and after (best from the injured person)", 5) +
    `<div class="muted f11">Witnesses and interviews: fact-finding, not fault-finding; their language; they may have a representative; don't interrupt; ask what could have prevented it</div>` +
    rowsEditor(d, "witnesses", [["name", "Person interviewed"], ["title", "Job title"], ["when", "Date / time of interview"], ["account", "Their account"]], "Add interview") +
    ftext(d, "conditions", "Conditions (lighting, weather, noise, surface, space)", 2) + ftext(d, "shift", "Shift, time into shift, staffing") + ftext(d, "equipment", "Equipment, tools, materials involved", 2) +
    ftext(d, "documents", "Documents reviewed (procedures, permits, JHA, training records, maintenance logs, earlier corrective actions)", 2));
  h += section("", "Sequence of events", "Timeline → events and causal factors", rowsEditor(d, "timeline", [["time", "Time"], ["event", "Event"], ["factor", "Condition / causal factor here"]], "Add event"));
  const qa = d.qa && typeof d.qa === "object" && !Array.isArray(d.qa) ? d.qa : (d.qa = {});
  const qOpen = F.qOpen || "";
  h += section("", "Checklist: who, what, when, where, why, how", "OSHA guide, Appendix E: answer what you can",
    pills(["who", "what", "when", "where", "why", "how"].map(k => [k, k.toUpperCase()]), qOpen, v => { F.qOpen = F.qOpen === v ? "" : v; drawForm(); }) + (qOpen ? (VOC[qOpen] || []).map(q => ftext(qa, q, q)).join("") : ""));
  h += section("3", "Determine root causes", 'Keep asking why. "Worker was careless" is never a root cause.',
    `<div class="arc f13">Energy released (and barriers)</div>` + pickChips(d, "energy", VOC.energy) + rowsEditor(d, "barriers", [["text", "Barrier / safeguard that should have stopped it"], ["status", "Missing / failed / bypassed / worked"]], "Add barrier") +
    `<div class="arc f13">Immediate causes: tap to add each as a direct cause</div><div class="muted f12">Unsafe acts / practices</div>` + pickChips(d, "acts", VOC.acts, o => addCause(o, "People", "Direct")) +
    `<div class="muted f12">Unsafe conditions</div>` + pickChips(d, "conditions", VOC.conditions, o => addCause(o, "Environment", "Direct")) +
    `<div class="arc f13">Underlying causes: why did those exist? (error traps, not blame)</div><div class="muted f12">Personal factors</div>` + pickChips(d, "personal", VOC.personal, o => addCause(o, "People", "Contributing")) +
    `<div class="muted f12">Job / system factors</div>` + pickChips(d, "job", VOC.job, o => addCause(o, "Management", "Root")) +
    `<div class="muted f12">Overload, traps, decision to err</div>` + pickChips(d, "petersen", VOC.petersen, o => addCause(o, "Methods", "Contributing")) +
    `<div class="arc f13">System layers: where were the holes in the defenses?</div>` + HFACS.map(([layer, opts]) => `<div class="muted f12">${esc(layer)}</div>` + pickChips(d, "hfacs", opts, o => addCause(o, layer.startsWith("Organ") || layer.startsWith("Unsafe sup") ? "Management" : "People", layer.startsWith("Organ") ? "Root" : "Contributing"))).join(""));
  h += section("", "Change analysis", "Normal way vs. this time: why each difference?", rowsEditor(d, "changes", [["normal", "Normally…"], ["now", "This time…"], ["why", "Why the difference"]], "Add difference"));
  h += section("", "5 Whys", "", rowsEditor(d, "whys", [["problem", "Problem / causal factor"]], "Add a 5-Whys chain", w => { const chain = Array.isArray(w.chain) ? w.chain : (w.chain = []);
    return chain.map((v, k) => { const holder = { v }; return `<label class="tf"><input placeholder=" " value="${esc(v)}" oninput="${on(ev => { chain[k] = ev.target.value; changed(false); }).replace("event", "event")}"><span class="lab">Why ${k + 1}?</span></label>`; }).join("") +
      `<div class="btns">${textBtn("Ask why again", () => { chain.push(""); changed(true); })}${chain.length ? textBtn("Use last answer as root cause", () => { addCause(String(chain[chain.length - 1]), "Management", "Root"); changed(true); }) : ""}</div>` +
      (chain.length >= 3 ? `<div class="muted f11">Stop when you reach a management-system cause you can fix (procedure, training, design, maintenance, staffing, supervision).</div>` : ""); }));
  const rq = d.rq && typeof d.rq === "object" && !Array.isArray(d.rq) ? d.rq : (d.rq = {});
  const qs = VOC.rootQuestions;
  h += section("", "Root-cause questions", "OSHA guide, Appendix F (33 questions): tap Yes / No / N.A.",
    qs.slice(0, F.rqAll ? qs.length : 6).map((q, i) => `<div class="f13">${i + 1}. ${esc(q)}</div>` + pills(["Yes", "No", "N.A."].map(a => [a, a]), rq[i] || "", v => { rq[i] = rq[i] === v ? "" : v; changed(true); }) +
      (rq[i] === "No" || rq["n" + i] ? ftext(rq, "n" + i, "Why? (becomes a cause)") + textBtn("Add as cause", () => { addCause(rq["n" + i] || q, "Management", "Root"); changed(true); }) : "")).join("") +
    textBtn(F.rqAll ? "Show fewer" : `Show all ${qs.length} questions`, () => { F.rqAll = !F.rqAll; drawForm(); }));
  const tree = rowsOf(d, "tree");
  h += section("", "Fault tree (optional)", "Top event first; indent causes beneath it; mark AND / OR gates",
    tree.map((n, i) => `<div class="row" style="gap:4px"><span style="width:${(n.lvl || 0) * 14}px;flex:none"></span><div class="grow">${ftext(n, "text", i === 0 ? "Top event" : "Cause")}</div>` +
      textBtn(esc(n.gate || "OR"), () => { n.gate = n.gate === "AND" ? "OR" : "AND"; changed(true); }) + `<button class="icon-btn muted" title="Indent" onclick="${on(() => { n.lvl = ((n.lvl || 0) + 1) % 5; changed(true); })}">${ic("format_indent_increase")}</button>` +
      `<button class="icon-btn muted" title="Remove" onclick="${on(() => { tree.splice(i, 1); changed(true); })}">${ic("close")}</button></div>`).join("") +
    textBtn("Add node", () => { tree.push({ text: "", gate: "OR", lvl: tree.length ? 1 : 0 }); changed(true); }));
  const causes = rowsOf(d, "causes");
  h += section("", "Causes (fishbone)", "Every cause found, sorted into categories and typed Direct → Contributing → Root",
    rowsEditor(d, "causes", [["text", "Cause"]], "Add cause", row => pills(VOC.fishbone.map(x => [x, x]), row.cat || "", v => { row.cat = v; changed(true); }) + pills(VOC.causeClass.map(x => [x, x]), row.cls || "", v => { row.cls = v; changed(true); })) +
    VOC.fishbone.map(cat => { const inCat = causes.filter(c => c.cat === cat); return inCat.length ? `<div class="muted f12">${esc(cat)}: ${esc(inCat.map(c => c.text).join("; "))}</div>` : ""; }).join(""));
  const roots = causes.filter(c => c.cls === "Root").map(c => c.text);
  h += section("4", "Implement corrective actions", "Fix root causes at the program level, using the top of the hierarchy where you can",
    (roots.length ? `<div class="f13">Root causes: ${esc(roots.join("; "))}</div>` : "") +
    rowsEditor(d, "actions", [["text", "Action"], ["cause", "Addresses which cause"], ["owner", "Responsible"], ["due", "Due date"], ["status", "Status (open / in progress / done)"], ["verify", "How and when effectiveness is checked"]], "Add action", a => levelPicker(a)));
  h += section("", "Lessons learned", "", `<div class="cbrow" onclick="${on(() => { d.sif = d.sif !== true; changed(true); })}">${cbx(d.sif === true, () => {})}<span>Could this have been a serious injury or fatality (SIF)?</span></div>` +
    (d.sif === true ? ftext(d, "sifWhy", "Why (high energy, missing critical control…)", 2) : "") + ftext(d, "lessons", "Lessons learned", 3) + ftext(d, "shared", "Shared with (crews, other sites, contractors, staffing agency)"));
  h += section("", "Sign-off", "", ftext(d, "signBy", "Investigated by") + ftext(d, "signDate", "Date", 1, { today: true }) + ftext(d, "reviewBy", "Reviewed by") + ftext(d, "reviewDate", "Review date", 1, { today: true }) +
    signEditor(d, "inv_sign", "Investigator and reviewer signatures") + `<div class="chips wrap">${cards.some(c => c.id === "th-investigate") ? chip("Guide: OSHA's 4-step investigation", () => go("card", "th-investigate")) : ""}${cards.some(c => c.id === "th-tools") ? chip("Guide: root cause analysis tools", () => go("card", "th-tools")) : ""}</div>`);
  return h;
}

// ======================= Company & logo (BrandProfiles / BrandEditor / HeaderPreview) =======================
function headerPreview(b) {
  return `<div class="header-prev">${b.logo ? `<img src="${b.logo}" alt="Logo">` : ""}<div class="grow" style="min-width:0"><div class="b f14 one" style="color:${b.company ? "#fff" : "gray"}">${esc((b.company || "Company name").toUpperCase())}</div>` +
    (b.tagline ? `<div class="b f11 one" style="color:#FF8C1A">${esc(b.tagline)}</div>` : "") + `</div><div style="text-align:right;min-width:0"><div class="b f12 one" style="color:${b.person ? "#fff" : "gray"}">${esc(b.person || "Your name")}</div>` +
    `<div class="one" style="color:#fff;font-size:10px">${esc([b.role, b.phone].filter(Boolean).join(" • "))}</div></div></div>`;
}
window.brandProfiles = async function (el, chosen) {
  const r = await api("/api/brands");
  const setActive = async id => { await api("/api/brand/active", { id }); chosen ? chosen() : brandProfiles(el, chosen); };
  el.innerHTML = `<div style="display:flex;flex-direction:column;gap:8px">` + r.profiles.map(b => `<div class="profile${b.id === r.active ? " on" : ""}" onclick="${on(() => setActive(b.id))}">${headerPreview(b)}` +
    `<div class="row" style="padding:0 8px"><span class="${b.id === r.active ? "arc" : "muted"}">${ic(b.id === r.active ? "radio_button_checked" : "radio_button_unchecked")}</span><span class="f13 grow">&nbsp; ${esc(b.label || b.company || "Profile")}${b.id === r.active ? "  (used on forms)" : ""}</span>` +
    `<button class="icon-btn muted" title="Edit" onclick="${on(ev => { ev.stopPropagation(); brandEditor(el, b, chosen); })}">${ic("edit")}</button>` +
    `<button class="icon-btn muted" title="Delete" onclick="${on(ev => { ev.stopPropagation(); dialog("Delete this profile?", `"${esc(b.label || b.company)}" and its logo are removed. Forms already exported keep their header.`, [["Cancel", null], ["Delete", async () => { await api("/api/brand/delete", { id: b.id }); brandProfiles(el, chosen); }, "warn"]]); })}">${ic("delete")}</button></div></div>`).join("") +
    (r.profiles.length ? `<div class="cbrow" onclick="${on(() => setActive(""))}"><span class="${r.active ? "muted" : "arc"}" style="padding:8px">${ic(r.active ? "radio_button_unchecked" : "radio_button_checked")}</span><span class="f13">Plain forms (no header profile)</span></div>` : "") +
    `<div class="btns">${tonal("New header profile", () => brandEditor(el, { id: "", label: "", company: "", tagline: "", person: "", role: "", phone: "", email: "", logo: null }, chosen))}</div></div>`;
};
function brandEditor(el, start, chosen) {
  const b = { ...start }; let logo = start.logo || null;
  const draw = () => {
    el.innerHTML = `<div style="display:flex;flex-direction:column;gap:6px">${headerPreview({ ...b, logo })}<div class="btns">${tonal(logo ? "Change logo" : "Choose logo", () => pickLogo())}${logo ? textBtn("Remove logo", () => { logo = ""; draw(); }, "warn") : ""}</div>` +
      `<div class="muted f12">The logo is cropped to a circle and faded into the black header automatically.</div>` +
      [["company", "Company name"], ["tagline", "Tagline or division (optional)"], ["person", "Your name"], ["role", "Title / role"], ["phone", "Phone"], ["email", "Email (optional)"], ["label", "Profile name (e.g. the job or client)"]]
        .map(([k, l]) => tf({ id: "bf_" + k, label: l, value: b[k] })).join("") +
      `<div class="btns">${charged("Save and use on forms", async () => { await api("/api/brand/save", { b, logo: logo === null ? undefined : logo }); chosen ? chosen() : brandProfiles(el, chosen); }, true)}${textBtn("Cancel", () => brandProfiles(el, chosen))}</div></div>`;
    ["company", "tagline", "person", "role", "phone", "email", "label"].forEach(k => el.querySelector("#bf_" + k).addEventListener("input", e => { b[k] = e.target.value; el.querySelector(".header-prev").outerHTML = headerPreview({ ...b, logo }); }));
  };
  const pickLogo = () => { const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*";
    inp.onchange = () => { const f = inp.files[0]; if (!f) return; const img = new Image(); img.onload = () => {
      // Brand.faded on the phone: centre square, circle crop, edge fades out from 70% of the radius; 512 px PNG (no EXIF)
      const S = 512, side = Math.min(img.width, img.height), c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d");
      x.save(); x.beginPath(); x.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); x.clip(); x.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, S, S); x.restore();
      x.globalCompositeOperation = "destination-in"; const g = x.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); g.addColorStop(0, "#000"); g.addColorStop(0.7, "#000"); g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.fillRect(0, 0, S, S); logo = c.toDataURL("image/png"); draw(); }; img.src = URL.createObjectURL(f); }; inp.click(); };
  draw();
}

// ======================= PDFs =======================
// Windows / phone web view: the server makes the real PDF. Website: the same report as a print page (Print → Save as PDF).
function openPdf(o) {
  if (ME.site) return printDocFrom(o.id ? "/api/formdoc?id=" + encodeURIComponent(o.id) : o.blank ? "/api/blank?id=" + encodeURIComponent(o.blank) : "/api/chemdoc?i=" + o.chem);
  window.open(o.id ? "/api/pdf?id=" + encodeURIComponent(o.id) : o.blank ? "/api/pdf?blank=" + encodeURIComponent(o.blank) : "/api/pdf?chem=" + o.chem, "_blank");
}
async function openPdfs(ids) { if (ME.site) { const docs = []; for (const id of ids) docs.push(await api("/api/formdoc?id=" + encodeURIComponent(id))); printDocs(docs); } else ids.forEach(id => window.open("/api/pdf?id=" + encodeURIComponent(id), "_blank")); }
// 11/28 (owner: "auto fill the date and time", "but allow for changing it too", "or removing it"): paper copies get today's date and the
// current time on their empty date / time lines; change them, or clear them to leave the lines blank
function askDateTime() {
  return new Promise(res => {
    const n = new Date(), p2 = x => String(x).padStart(2, "0");
    const v = { date: `${n.getFullYear()}-${p2(n.getMonth() + 1)}-${p2(n.getDate())}`, time: `${p2(n.getHours())}:${p2(n.getMinutes())}` };
    const inp = (k, type) => `<div class="row" style="gap:8px;margin-top:8px"><span class="b" style="width:46px">${k === "date" ? "Date" : "Time"}</span>` +
      `<input id="pd_${k}" type="${type}" value="${v[k]}" style="flex:1;padding:8px;border-radius:8px;border:1px solid #666;background:var(--surface,#222);color:var(--text,#fff)">` +
      `<button class="btn text" id="pd_${k}x">Clear</button></div>`;
    const bg = dialog("Date and time on the printout", `<div class="f13">Filled in for you on the empty date and time lines. Change them, or clear them to leave blank lines.</div>` + inp("date", "date") + inp("time", "time"),
      [["Print", () => res(v)], ["Cancel", () => res(null)]]);
    for (const k of ["date", "time"]) {
      const el = bg.querySelector("#pd_" + k); el.oninput = () => { v[k] = el.value; };
      bg.querySelector("#pd_" + k + "x").onclick = () => { el.value = ""; v[k] = ""; };
    }
  });
}
async function printDocFrom(path) {
  if (path.includes("/api/blank")) { const dt = await askDateTime(); if (!dt) return; path += `&date=${encodeURIComponent(dt.date)}&time=${encodeURIComponent(dt.time)}`; }
  if (!ME.site && !path.includes("/api/formdoc") && !path.includes("/api/blank") && !path.includes("/api/chemdoc")) return window.open(path, "_blank");
  if (!ME.site) { const m = path.match(/chemdoc\?i=(\d+)/); if (m) return window.open("/api/pdf?chem=" + m[1], "_blank"); }
  printDocs([await api(path)]); }
window.printDocFrom = printDocFrom;
async function printDocs(docs) {
  const w = window.open("", "_blank");
  if (!w) { alert("Your browser blocked the new tab. Allow pop-ups for this site, then try again."); return; }
  const brand = await api("/api/brand").catch(() => null);
  const media = f => { try { return window.odexMediaUrl ? window.odexMediaUrl(f) : "/api/photo?f=" + encodeURIComponent(f); } catch { return ""; } };
  // 11/28 (owner: "get them down to as few pages as possible" without losing anything): short fields two to a line, photos two to a row,
  // reference charts in a smaller type; everything that was printed is still printed.
  const short = b => b && b.k === "f" && !String(b.v).includes(String.fromCharCode(10)) && (String(b.l).length + String(b.v).length) <= 64;
  let attN = 0;   // 12/02: each "Attachment: ..." section gets a number for its print checkbox
  window.__printDocs = docs;
  const page = doc => { const out = []; const bl = doc.blocks;
    for (let i = 0; i < bl.length; i++) {
      if (short(bl[i]) && short(bl[i + 1])) { const run = []; while (short(bl[i])) run.push(bl[i++]); i--;
        out.push(`<div class="fg">${run.map(b => `<div class="f"><b>${esc(b.l)}</b><span>${esc(b.v)}</span></div>`).join("")}</div>`); continue; }
      if (bl[i].k === "i") { const run = []; while (bl[i] && bl[i].k === "i") run.push(bl[i++]); i--; out.push(`<div class="photos">${run.map(one).join("")}</div>`); continue; }
      if (doc.one && bl[i].k === "s") { const run = []; while (bl[i] && bl[i].k === "s") run.push(bl[i++]); i--; out.push(`<div class="sigs">${run.map(one).join("")}</div>`); continue; }   // 12/02: two per row
      out.push(one(bl[i]));
    }
    return `<section class="sec">` + out.join("") + `</section>`; };
  const one = b => {
    switch (b.k) {
      case "h": return /^Attachment/.test(b.t) ? `</section><section class="sec att" data-att="${attN++}"><h2>${esc(b.t)}</h2>` : `</section><section class="sec"><h2>${esc(b.t)}</h2>`;
      case "f": return `<div class="f"><b>${esc(b.l)}</b><span>${esc(b.v)}</span></div>`;
      case "p": return `<p>${esc(b.t)}</p>`;
      case "t": { const sg = b.h.some(h => /signature|signed|sign-off|sign off/i.test(h)) || (b.h.some(h => /name/i.test(h)) && b.h.some(h => /role|date/i.test(h)) && b.h.length <= 4);
        if (sg) return `<table class="sigt">${`<tr>${b.h.map((h, i) => `<th${/signature|sign/i.test(h) || i === 0 && !/name/i.test(h) ? ' class="w"' : ""}>${esc(h)}</th>`).join("")}</tr>`}${b.r.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`; }
      return `<table${b.s ? ' class="s"' : ""}><tr>${b.h.map(h => `<th>${esc(h)}</th>`).join("")}</tr>${b.r.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;
      case "i": { const s = media(b.f); return s ? `<figure><img src="${s}"><figcaption>Photo ${b.n}${b.c ? ": " + esc(b.c) : ""}</figcaption></figure>` : ""; }
      case "s": { const s = media(b.f); return `<div class="sig">${s ? `<img src="${s}">` : ""}<div><b>${esc(b.name)}</b> ${esc(b.role)}<br><span class="m">Signed ${esc(b.time)} · ${esc(String(b.hash).slice(0, 16))}</span></div></div>`; }
    }
    return "";
  };
  // 12/02 (owner): "put the extra details on the later pages so they can be selected and deselected to print but you can print a 1 page
  // compliant fillable pdf". Shown on screen only; a document with nothing to choose prints straight away as before.
  const pickBar = () => {
    let n = 0; const atts = [];
    docs.forEach(d => (d.blocks || []).forEach(b => { if (b.k === "h" && /^Attachment/.test(b.t)) atts.push([n++, b.t.replace(/^Attachment:\s*/, "")]); }));
    const fill = docs.map((d, i) => d.one ? i : -1).filter(i => i >= 0);
    if (!atts.length && !fill.length) return "";
    return `<div class="pick"><b>Page 1 is the complete JHA.</b>${atts.length ? " Extra pages to print (untick to leave one out):" : ""}` +
      atts.map(([i, t]) => `<label><input type="checkbox" data-att="${i}" checked> ${esc(t)}</label>`).join("") +
      `<div><button onclick="print()">Print</button>` + fill.map(i => `<button onclick="opener.odexFillableJha(opener.__printDocs[${i}])">Fillable 1-page PDF</button>`).join("") + `</div></div>`;
  };
  const set = brand && (brand.company || brand.person || brand.logo);
  // the phone's PDF header (Pdf.kt chrome): black bar; logo left; COMPANY (or the title) + orange tagline; person, role • phone on the right
  const head = doc => set ? `<div class="bar">${brand.logo ? `<img src="${brand.logo}">` : ""}<div class="l"><b>${esc((brand.company || doc.title).toUpperCase())}</b>${brand.tagline ? `<div class="tag">${esc(brand.tagline)}</div>` : ""}</div>` +
      `<div class="r"><b>${esc(brand.person || doc.title)}</b><div>${esc([brand.role, brand.phone].filter(Boolean).join("  •  "))}</div></div></div>`
    : `<div class="bar"><div class="l"><b>${esc(doc.title)}</b>${doc.subtitle ? `<div>${esc(doc.subtitle)}</div>` : ""}</div></div>`;
  const foot = set ? [brand.company, [brand.phone, brand.email].filter(Boolean).join("  •  ")].filter(Boolean).join("  •  ") : "";
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(docs[0].fileName.replace(/\.pdf$/, ""))}</title><style>
    @page { size: letter; margin: 12mm 11mm 14mm; }
    body { font: 9.5pt/1.3 Arial, Helvetica, sans-serif; color: #111; margin: 0; }
    .bar { background: #000; color: #fff; display: flex; align-items: center; gap: 10px; padding: 8px 12px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .bar img { width: 40px; height: 40px; } .bar .l { flex: 1; } .bar .l b { font-size: 11pt; } .bar .tag { color: #FF8C1A; font-weight: 700; font-size: 8.5pt; }
    .bar .r { text-align: right; font-size: 8pt; } .bar .r b { font-size: 10pt; } .bar div { font-size: 8.5pt; }
    .tip { background: #fff8d0; border: 1px solid #e6c200; padding: 8px 12px; margin: 10px 0; } @media print { .tip { display: none; } }
    h1 { font-size: 14pt; margin: 8px 0 2px; } h2 { font-size: 11pt; border-bottom: 1px solid #ccc; padding-bottom: 2px; margin: 9px 0 4px; page-break-after: avoid; }
    .sub { color: #444; font-size: 8.5pt; }
    .f { display: grid; grid-template-columns: 34% 1fr; gap: 8px; padding: 1px 0; } p { margin: 3px 0; white-space: pre-wrap; }
    .fg { display: grid; grid-template-columns: 1fr 1fr; column-gap: 14px; } .fg .f { grid-template-columns: 42% 1fr; }
    .photos { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .photos figure { margin: 4px 0; } .photos figure img { max-height: 240px; }
    table { border-collapse: collapse; width: 100%; margin: 3px 0 6px; } th, td { border: 1px solid #bbb; padding: 2px 4px; text-align: left; vertical-align: top; font-size: 8.5pt; }
    table.s th, table.s td { font-size: 7pt; padding: 1px 3px; }
    th { background: #eee; -webkit-print-color-adjust: exact; print-color-adjust: exact; } tr { page-break-inside: avoid; }
    figure { margin: 8px 0; page-break-inside: avoid; } figure img { max-width: 100%; max-height: 330px; } figcaption, .m { color: #555; font-size: 8.5pt; }
    .sig { display: flex; gap: 12px; align-items: center; margin: 6px 0; } .sig img { height: 60px; }
    .foot { margin-top: 18px; background: #000; color: #fff; font-size: 7.5pt; padding: 4px 12px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .doc + .doc { page-break-before: always; }
    .sec.keep { break-inside: avoid; page-break-inside: avoid; }
    table.sigt td { height: 34px; vertical-align: bottom; } table.sigt th.w { width: 38%; }
    .doc.cx1 { font-size: 9pt; line-height: 1.22; } .doc.cx1 h2 { margin: 6px 0 3px; } .doc.cx1 p { margin: 2px 0; } .doc.cx1 td, .doc.cx1 th { padding: 1px 3px; }
    .doc.cx2 { font-size: 8.5pt; line-height: 1.17; } .doc.cx2 h2 { font-size: 10pt; margin: 5px 0 2px; } .doc.cx2 figure img { max-height: 260px; } .doc.cx2 .photos figure img { max-height: 190px; }
    /* 12/02 (owner): one-page documents print nothing smaller than 12 pt; detail goes to the attachments instead of shrinking */
    .doc.one, .doc.one * { font-size: 12pt !important; line-height: 1.18; } .doc.one h1 { font-size: 14pt !important; margin: 2px 0 0; } .doc.one h2 { font-size: 13pt !important; margin: 5px 0 2px; }
    .doc.one .f { grid-template-columns: 30% 1fr; gap: 6px; } .doc.one .fg { grid-template-columns: 1fr 1fr; column-gap: 12px; } .doc.one .fg .f { grid-template-columns: 44% 1fr; }
    .doc.one td, .doc.one th { padding: 1px 3px; } .doc.one p { margin: 2px 0; } .doc.one .sec.att { page-break-before: always; } .doc.one .bar { padding: 4px 10px; }
    .doc.one .sigs { display: grid; grid-template-columns: 1fr 1fr; column-gap: 12px; } .doc.one .sig { margin: 2px 0; } .doc.one .sig img { height: 34px; }
    .doc.one table.sigt td { height: 26px; } .doc.one .foot { margin-top: 6px; }
    .doc.blank table:not(.sigt) td { height: 38px; } .doc.blank table.sigt td { height: 30px; }   /* room to write by hand (12/02) */
    .doc.cx3 { font-size: 8pt; line-height: 1.13; } .doc.cx3 h2 { font-size: 9.5pt; margin: 4px 0 2px; } .doc.cx3 h1 { font-size: 12pt; } .doc.cx3 td, .doc.cx3 th { font-size: 7.5pt; } .doc.cx3 figure img { max-height: 220px; } .doc.cx3 .photos figure img { max-height: 160px; }
    @media screen { body { width: 733px; } }
    .pick { position: sticky; top: 0; z-index: 5; background: #fff8d0; border: 1px solid #e6c200; padding: 8px 12px; margin: 8px 0; font-size: 12pt; }
    .pick label { display: block; margin: 4px 0; cursor: pointer; } .pick button { font-size: 12pt; padding: 6px 12px; margin: 6px 8px 0 0; cursor: pointer; }
    .sec.off { display: none; } @media print { .pick { display: none; } }
  </style></head><body><div class="tip">To save it as a PDF: Print, then choose <b>Save as PDF</b> as the printer. On a phone: Share or Print, then Save as PDF.</div>` +
    pickBar() +
    docs.map(doc => `<div class="doc${doc.one ? " one" : ""}${doc.blank ? " blank" : ""}">${head(doc)}${doc.one && !set ? "" : `<h1>${esc(doc.title)}</h1>${doc.subtitle ? `<div class="sub">${esc(doc.subtitle)}</div>` : ""}`}${page(doc)}${foot ? `<div class="foot">${esc(foot)}</div>` : ""}</div>`).join("") +
    `<script>(function(){var PH=957;` +
    `document.querySelectorAll(".pick input[data-att]").forEach(function(c){c.onchange=function(){var s=document.querySelector('.sec.att[data-att="'+c.getAttribute("data-att")+'"]');if(s)s.classList.toggle("off",!c.checked);};});` +
    `document.querySelectorAll(".sec").forEach(function(s){if(s.offsetHeight<PH*0.4)s.classList.add("keep");});` +
    // one-page documents (the JHA): never shrunk (12 pt minimum, owner 12/02); data-fit says whether everything before the attachments is on page 1
    `document.querySelectorAll(".doc.one").forEach(function(d){var top=d.getBoundingClientRect().top,b=0;` +
    `d.querySelectorAll(".sec:not(.att)").forEach(function(s){b=Math.max(b,s.getBoundingClientRect().bottom)});d.setAttribute("data-fit",b-top<=PH?"1":"0");});` +
    `document.querySelectorAll(".doc:not(.one)").forEach(function(d){var top=d.getBoundingClientRect().top;` +
    `function pages(){return Math.ceil((d.getBoundingClientRect().bottom-top)/PH);}` +
    `function tail(){var h=d.getBoundingClientRect().bottom-top;return h-(pages()-1)*PH;}` +
    `var p0=pages();if(p0<2||tail()>PH*0.33)return;` +
    `var steps=["cx1","cx2","cx3"];for(var i=0;i<steps.length;i++){d.classList.remove("cx1","cx2","cx3");d.classList.add(steps[i]);if(pages()<p0)return;}` +
    `d.classList.remove("cx1","cx2","cx3");});` +
    `if(!document.querySelector(".pick"))setTimeout(function(){print()},500);})();<\/script></body></html>`);
  w.document.close();
}
window.printDocs = printDocs;

// blank Job Hazard Analysis to print and fill in by hand (owner 11/27): same sections as the JHA form and its PDF
function blankJha() {
  const line = "______________________________";
  const f = l => ({ k: "f", l, v: line }), rows = (n, c) => Array.from({ length: n }, () => Array(c).fill("   "));
  return { title: "Job Hazard Analysis", subtitle: "", fileName: "Job-Hazard-Analysis-blank.pdf", one: true, blank: true, blocks: [
    { k: "h", t: "Job information" }, ...["Job / task", "Location / project", "Date", "Prepared by", "Crew", "Tools / equipment"].map(f),
    { k: "f", l: "Emergency", v: "Call 911 first. Hospital / ER: ____________________  Police: ____________________" },
    { k: "h", t: "Job steps, hazards and controls" },
    { k: "t", h: ["#", "Job step", "Hazards", "Controls (best first)", "Risk before → after"], r: rows(8, 5).map((r, i) => [String(i + 1), ...r.slice(1)]) },
    { k: "p", t: "Controls, best first: Elimination, Substitution, Engineering, Administrative, PPE. Risk = likelihood x severity (1 to 5 each)." },
    f("Required PPE"), f("Training, permits, plans and inspections"),
    { k: "h", t: "Review and certification" }, f("Reviewed / certified by"), f("Date"), f("Notes"),
    { k: "p", t: "Certification of hazard assessment (29 CFR 1910.132(d)(2)): the person above certifies that the workplace and work described on this page were evaluated for hazards on the date shown." },
    { k: "t", h: ["Name", "Role / company", "Signature", "Date / time"], r: rows(6, 4) } ] };
}

async function sharePdf(id) {
  if (!ME.site) try {
    const blob = await (await fetch("/api/pdf?id=" + encodeURIComponent(id))).blob();
    const file = new File([blob], (F && F.form.title || "form").replace(/[^A-Za-z0-9]+/g, "-") + ".pdf", { type: "application/pdf" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) return navigator.share({ files: [file], title: file.name });
  } catch (e) {}
  // no share menu here: open the PDF / print page; save it as a PDF, then attach it to an email or message
  openPdf({ id });
}
