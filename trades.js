// Trades (owner 11/28): "do the top 300 trades in the world, include all certifications and forms associated for those trades and to
// positions within those trades"; "a way to enter your job title into search in certs and return all associated certs"; "a trade list menu
// so you can scroll through the list and find your trade or search it, and add an option to save it so the app becomes taylored to you";
// "make the toggle that says normal and mine at the top toggle between the curated version and the normal version"; "make sure the common
// hazards to each trade works good". Data: certmeta.json jobs / levels / hz (tools/cert_jobs.py).

ROUTES.trades = { f: tradesScreen, t: () => "Trades", gap: 6 };
ROUTES.trade = { f: tradeScreen, t: () => null, gap: 8 };   // the page has its own back row with the title

const MODE = () => LS.get("odex.mode", "normal");
const myTrade = () => LS.get("odex.myTrade", null);   // { t: trade name, pos: position or "" }
const jobWords = s => String(s).toLowerCase().split(/[^a-z0-9&]+/).filter(Boolean);

// job title -> trades, best first: whole name / other name, all words (word starts or 5-letter starts forgive typos)
const JOB_STOP = new Set(["a", "an", "the", "of", "for", "and", "in", "at", "to", "on", "with", "i", "am", "my", "s"]);
const JOB_FILLER = new Set(["night", "day", "shift", "senior", "sr", "junior", "jr", "lead", "assistant", "trainee", "apprentice", "helper", "i", "ii", "iii", "iv",
  "1", "2", "3", "4", "certified", "licensed", "union", "non", "traveling", "local", "field", "shop", "site", "plant", "residential", "commercial", "industrial",
  "specialist", "level", "class", "a", "b", "c"]);
// real job titles (owner 11/29): O*NET 31.0 titles -> trades (tools/job_titles.py), loaded once, the first time a search screen opens
let JOBT = null;
async function jobTitles() {
  if (JOBT) return JOBT;
  try { const d = await (await fetch("jobtitles.json")).json(); JOBT = { credit: d.credit, rows: d.t.map(r => [r[0], jobWords(r[0]), r.slice(1).map(i => d.n[i])]) }; }
  catch (e) { JOBT = { credit: "", rows: [] }; }
  return JOBT;
}
function jobMatches(jobs, q) {
  const qw = jobWords(q).filter(w => !JOB_STOP.has(w)); if (!qw.length) return [];
  const near = (a, b) => {   // one letter missing, extra or different ("fiter" ~ "fitter")
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, d = 0;
    while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
    return d + (a.length - i) + (b.length - j) <= 1;
  };
  const hit = (w, words) => words.some(x => x === w || x.startsWith(w) || (w.length >= 5 && x.length >= 5 && x.slice(0, 5) === w.slice(0, 5)) || (w.length >= 4 && near(w, x)));
  const scored = jobs.map(j => {
    const names = [j.t, ...(j.a || [])];
    let best = 0;
    for (const n of names) {
      const nl = n.toLowerCase(), nw = jobWords(n);
      if (nl === q.trim().toLowerCase()) best = Math.max(best, 100);
      else if (qw.every(w => hit(w, nw))) best = Math.max(best, 60 - nw.length + (n === j.t ? 5 : 0));
    }
    // 11/29 sweep: "electrick lineman" found nothing: the words sit in different names of one trade ("Electrical lineworker" / "lineman").
    // So the words may also match across the trade's name and other names together (ranked below a single-name match).
    if (!best) { const all = names.flatMap(x => jobWords(x)); if (qw.every(w => hit(w, all))) best = 20; }
    // 11/29 (owner: "I cant type 'high voltage manager' and find my position"): positions on the trade's career ladder match too,
    // and open the trade with that position picked
    let pos = "";
    if (best < 60) for (const s of j.lv || []) { const sw = jobWords(s[0]); if (qw.every(w => hit(w, sw))) { best = Math.max(best, 40 - sw.length); pos = s[0]; break; } }
    return [best, pos ? Object.assign({}, j, { hitPos: pos }) : j];
  });
  // real job titles from employers (O*NET): a title that matches points to its trades
  const got = new Map(scored.filter(x => x[0] > 0).map(x => [x[1].t, x]));
  if (JOBT) for (const [title, tw, trades] of JOBT.rows) {
    if (!qw.every(w => hit(w, tw))) continue;
    const sc = title.toLowerCase() === q.trim().toLowerCase() ? 90 : 18 - tw.length / 10;
    for (const t of trades) { const j = jobs.find(x => x.t === t); if (!j) continue;
      const cur = got.get(t); if (!cur || cur[0] < sc) got.set(t, [sc, Object.assign({}, j, { hitTitle: title })]); }
  }
  // nothing found: drop shift / seniority / level words ("night shift substation electrician II") and try again
  if (!got.size) { const core = qw.filter(w => !JOB_FILLER.has(w)); if (core.length && core.length < qw.length) return jobMatches(jobs, core.join(" ")); }
  return [...got.values()].sort((a, b) => b[0] - a[0] || jobW(b[1]) - jobW(a[1])).map(x => x[1]);   // equal matches: the more common job first
}

// ---------- How common each job is (owner 11/29: "do research on which jobs are most common and reorganize the certs list accordingly",
// "utilize this new information intuitively throughout the app", "updated monthly by itself from the github web code") ----------
// oews.json = U.S. employment per occupation from the Bureau of Labor Statistics (OEWS). GitHub Actions refreshes it monthly on the website
// (oews_update.py); the ?m= month tag makes browsers pick up the new file. Trades that share one occupation code split its count, so no
// worker is counted twice. Trades with no code (specialties) count 1, so their certs still sort by how many trades need them.
let JOBSZ = null;
async function jobSizes() {
  if (JOBSZ) return JOBSZ;
  const M = await certMeta(), jobs = M.jobs || []; let O = null;
  try { O = await (await fetch("oews.json?m=" + new Date().toISOString().slice(0, 7))).json(); } catch (e) { }
  if (window.luJobData) { O = O || { emp: {}, wage: {} }; const L = await luJobData(O, [...new Set(jobs.map(j => j.soc).filter(Boolean))]).catch(() => null);   // liveupdates.js (11/29)
    if (L) { O.emp = { ...O.emp, ...L.emp }; O.wage = { ...(O.wage || {}), ...L.wage }; } }
  const share = {}; jobs.forEach(j => { if (j.soc) share[j.soc] = (share[j.soc] || 0) + 1; });
  const w = {}; jobs.forEach(j => { const e = O && j.soc && O.emp[j.soc]; w[j.t] = e ? e * (j.socw != null ? j.socw : 1 / share[j.soc]) : 1; });
  // rank score: certs the whole trade needs count the trade's full size; certs only on a career-ladder step (foreman, supervisor...) a quarter,
  // since only those workers need them. need = the workers whose trade needs it (shown on the card).
  const cert = {}, need = {}; jobs.forEach(j => { const own = new Set(j.c || []);
    own.forEach(c => { cert[c] = (cert[c] || 0) + w[j.t]; need[c] = (need[c] || 0) + w[j.t]; });
    new Set((j.lv || []).flatMap(s => s[1] || [])).forEach(c => { if (!own.has(c)) cert[c] = (cert[c] || 0) + w[j.t] / 4; }); });
  return JOBSZ = { O, w, cert, need, share, jobs };
}
const jobW = j => JOBSZ ? JOBSZ.w[j.t] || 0 : 0;
const jobPay = j => (JOBSZ && JOBSZ.O && j.soc && (JOBSZ.O.wage || {})[j.soc]) || 0;   // BLS median annual pay (owner 11/29: order by salary)
const CERT_PIN = ["out-c10", "out-c30"];   // owner: OSHA 10 and OSHA 30 first and second
function certOrder(list) {   // most workers' trades first; stable, so ties keep the library order
  const s = JOBSZ ? JOBSZ.cert : {}, p = id => { const i = CERT_PIN.indexOf(id); return i < 0 ? 9 : i; };
  return list.slice().sort((a, b) => p(a.id) - p(b.id) || (s[b.id] || 0) - (s[a.id] || 0));
}
const aboutN = n => n >= 1000 ? "about " + (n >= 1e6 ? (Math.round(n / 1e5) / 10) + " million" : (Math.round(n / 1000) * 1000).toLocaleString("en-US")) : "";
function jobSizeLine(j) {   // trade page: the BLS count, honestly labeled (a shared occupation code says which trades it covers)
  const Z = JOBSZ, e = Z && Z.O && j.soc && Z.O.emp[j.soc]; if (!e) return "";
  const others = Z.jobs.filter(x => x.soc === j.soc && x.t !== j.t).map(x => x.t);
  return `<div class="muted f12">${ic("groups")} ${aboutN(e)} people work in this occupation in the U.S. (Bureau of Labor Statistics, ${esc(Z.O.year)}, code ${esc(j.soc)})` +
    `${others.length ? `; the count also covers ${esc(others.slice(0, 4).join(", "))}${others.length > 4 ? " and more" : ""}` : ""}.</div>`;
}

const jobRow = (j, sub) => `<div class="listrow" onclick="${on(() => { if (j.hitPos) sessionStorage.setItem("odexPos", j.hitPos); go("trade", j.t); })}"><div class="ico">${ic("engineering")}</div><div class="txt"><div class="t">${esc(j.t)}</div>` +
  (j.hitPos || j.hitTitle ? `<div class="s arc">${esc(j.hitPos ? "Position: " + j.hitPos : "Job title: " + j.hitTitle)}</div>` : "") +
  `<div class="s">${esc(sub != null ? sub : (j.a || []).slice(0, 3).join(" · ") || (j.tr || []).filter(x => x !== "*").join(" · "))}</div></div>${ic("chevron_right", "chev")}</div>`;

// More > Trades: the whole list, searchable, your trade pinned on top
async function tradesScreen(q0) {
  const M = await certMeta(), jobs = M.jobs || [], mine = myTrade(), Z = await jobSizes(), JT = await jobTitles();
  const mode = LS.get("odex.tradesSort", LS.get("odex.tradesAZ", false) ? "az" : "common"), az = mode === "az", pay = mode === "pay";   // 11/29: + Highest pay
  main().innerHTML = `<div class="muted f13">${jobs.length} trades and job titles. Find yours to see its certifications, common hazards and forms, then save it to tailor ODEX to you.</div>` +
    (mine ? `<div class="label">My trade</div>` + jobRow({ t: mine.t, a: [] }, (mine.pos ? mine.pos + " · " : "") + "tap to open or change") : "") +
    tf({ id: "tq", label: "Search your trade or job title (e.g. lineman, pipefitter, scaffolder)", icon: "search", value: q0 || "" }) +
    `<div class="chips">${[["common", "Most common"], ["pay", "Highest pay"], ["az", "A–Z"]].map(([v, l]) => `<button class="fchip${mode === v ? " on" : ""}" onclick="${on(() => { LS.set("odex.tradesSort", v); tradesScreen($("#tq").value); })}">${l}</button>`).join("")}</div>` +
    `<div id="tl" style="display:flex;flex-direction:column;gap:6px"></div>`;
  const byCount = jobs.slice().sort((a, b) => jobW(b) - jobW(a));   // stable: specialties (no count) keep A-Z after the counted jobs
  const byPay = jobs.slice().sort((a, b) => jobPay(b) - jobPay(a));
  const draw = v => {
    const list = v.trim() ? jobMatches(jobs, v) : az ? jobs : pay ? byPay : byCount;
    let h = "", last = "", counted = true;
    for (const j of list.slice(0, v.trim() ? 60 : list.length)) {
      if (!v.trim() && az) { const L = j.t[0].toUpperCase(); if (L !== last) { h += `<div class="label">${esc(L)}</div>`; last = L; } }
      if (!v.trim() && !az && counted && (pay ? !jobPay(j) : jobW(j) < 2)) { counted = false; h += `<div class="label">${pay ? "No pay data (A–Z)" : "Specialties (A–Z)"}</div>`; }
      const n = jobW(j), w = jobPay(j);
      const bits = [w ? "$" + w.toLocaleString("en-US") + "/yr median" : "", n >= 1000 ? aboutN(n) + " U.S. workers" : ""].filter(Boolean);
      if (pay) bits.reverse();
      h += jobRow(j, bits.length ? (pay ? [bits[bits.length - 1], ...bits.slice(0, -1)] : bits).join(" · ") + ((j.a || []).length ? " · " + j.a.slice(0, 2).join(" · ") : "") : undefined);
    }
    if (v.trim() && JT.credit) h += `<div class="muted f11">${esc(JT.credit)}</div>`;
    if (!v.trim() && !az && Z.O) h += `<div class="muted f11">Worker counts and median yearly pay: U.S. Bureau of Labor Statistics (OEWS ${esc(Z.O.year)}, national, all industries), kept up to date by the website itself. Trades that share one occupation share its count; pay is the occupation's median.</div>`;
    $("#tl").innerHTML = h || `<div class="muted">No trade matches. Try one word, like "electric" or "weld".</div>`;
  };
  let t = null; $("#tq").oninput = e => { clearTimeout(t); t = setTimeout(() => draw(e.target.value), 120); }; draw(q0 || "");
}

// one trade: positions, certifications, common hazards, forms; save as my trade
async function tradeScreen(name) {
  const M = await certMeta(), j = (M.jobs || []).find(x => x.t === name); await jobSizes();
  if (!j) { main().innerHTML = backRow("Not found") + `<div class="muted">That trade isn't in the list. Search Trades for another name.</div>`; return; }
  const [D, cat, counts] = await Promise.all([cached("certs", "/api/certs"), catalog(), formCounts()]);
  const mine = myTrade(); let pos = (mine && mine.t === j.t ? mine.pos : sessionStorage.getItem("odexPos")) || "";
  // 11/29 (owner): the certs-page colours on every trade: 1 Must have (red) · 2 Expected (orange) · 3 Recommended (yellow) · 4 Helpful (green)
  const LV = j.lvl || {}, lvOf = id => LV[id] || 2;
  const lawOf = id => (M.law || {})[id] || ((D.certs.find(c => c.id === id) || {}).req || [])[0]?.[0] || "";
  const byLv = ids => [...ids].sort((a, b) => lvOf(a) - lvOf(b));
  const certRow = (id, why) => { const x = D.certs.find(c => c.id === id); if (!x) return ""; const l = lvOf(id), col = LEVEL_COLORS[l], law = l === 1 ? lawOf(id) : "";
    return `<div class="listrow" style="border-left:5px solid ${col}" onclick="${on(() => go("cert", id))}"><div class="ico">${ic("workspace_premium")}</div><div class="txt"><div class="f11 b" style="color:${col}">${esc(D.levels[l] || "")}${law ? ` · ${esc(law)}` : ""}</div><div class="t">${esc(x.name)}</div><div class="s">${esc(x.issuer)}${why ? ` · <span class="arc">${esc(why)}</span>` : ""}${x.ry ? ` · <span style="color:#FFD60A">Renew: ${esc(x.ry)}</span>` : ""}</div></div>${ic("chevron_right", "chev")}</div>`; };
  const lvLegend = `<div class="legend">${[1, 2, 3, 4].map(l => `<span><i style="background:${LEVEL_COLORS[l]}"></i>${esc(D.levels[l])}</span>`).join("")}</div>`;
  const hzRow = k => { const h = (M.hz || {})[k]; if (!h) return ""; const id = "hz" + k;
    return panel(`<div class="row"><span class="sb grow">${esc(h.t)}</span><span class="muted f11">${esc(h.e || "")}</span></div>` +
      `<div id="${id}" class="hidden" style="display:none;flex-direction:column;gap:4px;margin-top:6px">${(h.c || []).map(([c, lvl]) => `<div class="f13">• <b class="arc">${esc(lvl)}</b>: ${esc(c)}</div>`).join("")}` +
      `${(h.refs || []).length ? `<div class="chips wrap">${h.refs.slice(0, 6).map(r => chip("§ " + r, () => go("section", r.match(/^\d{4}\.\d+[a-z]?/) ? r.match(/^\d{4}\.\d+[a-z]?/)[0] : r))).join("")}</div>` : ""}</div>`,
      () => { const e = document.getElementById(id); const open = e.style.display === "none"; e.style.display = open ? "flex" : "none"; e.classList.toggle("hidden", !open); }); };
  // the big trades have their own ladder (groundman -> journeyman -> foreman ...); the rest use the general positions
  const steps = j.lv ? j.lv.map(s => s[0]) : Object.keys(M.levels || {});
  if (pos && !steps.includes(pos)) pos = "";
  const draw = () => {
    const isMine = mine && mine.t === j.t;
    const step = j.lv ? j.lv.find(s => s[0] === pos) : null;
    const levelCerts = pos ? (step ? step[1] : (M.levels[pos] || [])) : [];
    const own = j.c.filter(id => !levelCerts.includes(id));
    let h = backRow(j.t) +
      ((j.a || []).length ? `<div class="muted f12">Also called: ${esc(j.a.join(", "))}</div>` : "") + jobSizeLine(j) +
      (j.lv && !pos ? panel(`<div class="arc b f13">Career ladder · tap a step</div>` + j.lv.map((s, i) => `<div class="lvlrow" onclick="${on(() => { pos = s[0]; sessionStorage.setItem("odexPos", pos); draw(); })}"><div class="n" style="background:var(--arc,#FFD60A);color:#000">${i + 1}</div><div class="grow" style="padding:8px"><div class="b">${esc(s[0])}</div><div class="muted f12">${esc(s[2])}</div></div></div>`).join("")) : "") +
      (step ? `<div class="f13" style="padding:4px 2px"><b class="arc">${esc(step[0])}:</b> ${esc(step[2])}</div>` : "") +
      filterRow(j.lv ? "Your step" : "Your position", [["", "All"], ...steps.map(p => [p, p])], pos, v => { pos = v; sessionStorage.setItem("odexPos", v); if (isMine) LS.set("odex.myTrade", { t: j.t, pos }); draw(); }) +
      `<div class="btns">${isMine ? tonal("✓ Saved as my trade", () => {}) + textBtn("Remove", () => { LS.set("odex.myTrade", null); LS.set("odex.mode", "normal"); drawTop(ROUTES.trade.t()); draw(); })
        : charged("Save as my trade", () => { LS.set("odex.myTrade", { t: j.t, pos }); LS.set("odex.mode", "mine"); applyMine(); drawTop(ROUTES.trade.t()); location.hash = "trade/" + encodeURIComponent(j.t); tradeScreen(j.t); })}</div>` +
      `<div class="muted f12">Saved, ODEX switches to <b>Mine</b>: your trade first on Safety and Certifications, with its filters set. Tap <b>Normal</b> at the top for everything.</div>`;
    h += label(`Common hazards (${j.h.length}) · tap one for its controls`) + j.h.map(hzRow).join("");
    h += label("Natural hazards on this job · animals, insects, plants, weather") + natTradeSlot(j);   // natural.js (owner 11/29)
    h += label("Certifications for this trade") + lvLegend + byLv(own).map(id => certRow(id, "")).join("") +
      (levelCerts.length ? label(`For ${pos}`) + levelCerts.map(id => certRow(id, pos)).join("") : "") +
      ((j.rel || []).filter(id => !levelCerts.includes(id)).length ? label("Related certifications") + byLv(j.rel.filter(id => !levelCerts.includes(id))).map(id => certRow(id, "")).join("") : "") +
      ((j.x || []).length ? label("Other countries (not OSHA: check your country's rules)") + j.x.map(id => certRow(id, "")).join("") : "") +
      `<div class="btns">${textBtn("All certifications for this trade's filters", () => { if (j.tr[0] && j.tr[0] !== "*") sessionStorage.setItem("odexCertTr", j.tr[0]); go("certs"); })}</div>`;
    const core = ["jha", "ppe", "tpl:inc-injury", "tpl:inc-nearmiss"].map(k => cat.find(e => e.key === k)).filter(Boolean);
    const fs = j.f.map(k => cat.find(e => e.key === k)).filter(Boolean);
    h += label(`Forms (${fs.length + core.length})`) + [...core, ...fs.filter(e => !core.includes(e))].map(e => formEntryRow(e, counts)).join("");
    main().innerHTML = h;
  };
  draw();
}

// Normal / Mine in the header
function modeSwitch() {
  const m = MODE();
  return `<div class="vswitch mswitch" title="Normal = everything · Mine = tailored to your saved trade">` +
    [["normal", "Normal"], ["mine", "Mine"]].map(([k, l]) => `<button class="${m === k ? "on" : ""}" onclick="setMode('${k}')"><span class="ml">${l}</span></button>`).join("") + `</div>`;
}
function setMode(k) {
  if (k === "mine" && !myTrade()) { LS.set("odex.mode", "normal"); go("trades"); setTimeout(() => dialog("Pick your trade first", "Find your trade in the list, open it and tap <b>Save as my trade</b>. Then <b>Mine</b> shows ODEX tailored to it.", [["OK", null]]), 300); return; }
  LS.set("odex.mode", k);
  if (k === "mine") applyMine(); else { LS.set("odex.role", ""); LS.set("odex.ind", ""); LS.set("odex.trade", "All trades"); }
  route();
}
// Mine: the saved trade's filters (Forms / Safety / Certifications / chemicals)
async function applyMine() {
  const m = myTrade(); if (MODE() !== "mine" || !m) return;
  const M = await certMeta(), j = (M.jobs || []).find(x => x.t === m.t); if (!j) return;
  const tr = (j.tr || []).find(x => x !== "*" && TRADES.includes(x));
  LS.set("odex.trade", tr || "All trades"); LS.set("odex.ind", (j.i || [])[0] || "");
}
// the "My trade" card on Safety / Forms and Certifications when Mine is on
async function myTradeCard() {
  const m = myTrade(); if (MODE() !== "mine" || !m) return "";
  const M = await certMeta(), j = (M.jobs || []).find(x => x.t === m.t); if (!j) return "";
  const hz = j.h.slice(0, 5).map(k => (M.hz[k] || {}).t).filter(Boolean);
  return panel(`<div class="row"><span class="arc b f13 grow">MY TRADE · ${esc(j.t)}${m.pos ? " · " + esc(m.pos) : ""}</span>${ic("chevron_right", "chev")}</div>` +
    `<div class="f12 muted">${j.c.length + ((M.levels || {})[m.pos] || []).length} certifications · ${j.h.length} common hazards · ${j.f.length + 4} forms</div>` +
    `<div class="f12" style="margin-top:4px">Watch for: ${esc(hz.join(" · "))}</div>`, () => go("trade", j.t));
}
// drop-down of every trade, A-Z, under the "All trades" chip (owner 11/28); type to narrow it; pick one to open its page
async function allTradesMenu(ev) {
  closeMenu();
  const M = await certMeta(), jobs = M.jobs || [], mine = myTrade();
  const r = (ev && ev.target && ev.target.getBoundingClientRect) ? ev.target.getBoundingClientRect() : { left: 16, bottom: 120 };
  const s = document.createElement("div"); s.className = "scrim"; s.onclick = closeMenu;
  const m = document.createElement("div"); m.className = "menu tmenu";
  const w = Math.min(380, window.innerWidth - 16);
  m.style.cssText = `left:${Math.max(8, Math.min(r.left, window.innerWidth - w - 8))}px;top:${r.bottom + 4}px;width:${w}px;max-height:${Math.max(240, window.innerHeight - r.bottom - 24)}px;display:flex;flex-direction:column;padding:6px`;
  m.innerHTML = `<input id="tmq" placeholder="Type to find your trade (${jobs.length})" style="margin:2px 2px 6px;padding:9px 10px;border-radius:10px;border:1px solid var(--outline,#555);background:var(--surface,#222);color:var(--text,#fff);font-size:15px">` +
    `<div id="tml" style="overflow-y:auto;flex:1"></div>`;
  document.body.append(s, m);
  const row = j => `<div class="mitem" data-t="${esc(j.t)}">${ic("engineering")}<span>${esc(j.t)}</span></div>`;
  const draw = v => {
    const list = v.trim() ? jobMatches(jobs, v) : jobs;
    $("#tml").innerHTML = (mine && !v.trim() ? `<div class="muted f11" style="padding:4px 10px">MY TRADE</div>` + row({ t: mine.t }) + `<div class="muted f11" style="padding:4px 10px">ALL TRADES A-Z</div>` : "") +
      (list.map(row).join("") || `<div class="muted f13" style="padding:8px 10px">No trade matches.</div>`);
    $("#tml").querySelectorAll(".mitem").forEach(el => el.onclick = () => { closeMenu(); go("trade", el.dataset.t); });
  };
  draw("");
  const q = $("#tmq"); q.oninput = () => draw(q.value);
}
// "What's inside" (owner 11/28: "update the other flexes in the information like how many trades ... add all other pertinent data").
// Every number is read live from the library, so it never goes stale. Tap a line to open that part.
async function insideCard(open) {
  const [h, M] = await Promise.all([cached("home", "/api/home"), certMeta()]);
  const jobs = M.jobs || [], ladders = jobs.filter(j => j.lv);
  const courses = Object.values(M.certs || {}).flatMap(c => c.courses || []);
  const D = await cached("certs", "/api/certs").catch(() => ({ certs: [] }));
  const intl = (D.certs || []).filter(c => String(c.cat || "").startsWith("International")).length;
  const n = x => Number(x || 0).toLocaleString("en-US");
  const rows = [
    ["gavel", `${n(h.sections)} OSHA regulation sections`, `All ${n(h.parts)} parts of 29 CFR (eCFR as of ${h.ecfr}) and the OSH Act, word for word`, "law"],
    ["verified", `${n(h.answers)} verified answers`, "Every fact proven word for word against the rule it cites", "ask"],
    ["description", `${n(h.forms)} safety forms`, "Permits, plans, inspections, incident reports, JHA, PPE, risk, energized work: fill in or print to finish by hand", "forms"],
    ["engineering", `${n(jobs.length)} trades`, `${n(ladders.length)} career ladders (${n(ladders.reduce((a, j) => a + j.lv.length, 0))} steps), common hazards and forms for each`, "trades"],
    ["workspace_premium", `${n(h.certs)} certifications`, `${n(intl)} international · ${n(courses.length)} course links, ${n(courses.filter(c => c.price != null).length)} with a listed price · 5 roles, ${n((M.industries || []).length)} industries`, "certs"],
    ["warning", `${n(Object.keys(M.hz || {}).length)} job hazards with controls`, `${n(h.types)} work types for the smart JHA; hazard spotting in every form`, "forms"],
    ["monitor_heart", `${n(h.charts)} field and exposure charts`, "Soil, fire, hazmat, batteries, power-line clearances, heat, cold, gases, noise, metals, shock", "charts/field"],
    ["science", `${n(h.chems)} chemicals and agents`, `Exposure limits (OSHA, NIOSH, Cal/OSHA, AEGL), ${n(h.elements)} elements, filters by industry and facility type`, "limits"],
    ["library_books", `${n(h.standards - h.nerc)} consensus standards`, `IEEE, NFPA, UL, NETA, ANSI, ASTM, plus ${n(h.nerc)} NERC reliability standards`, "standards"],
    ["gavel", `${n(h.fr)} Federal Register rules`, "OSHA rulemaking, newest first", "fr"],
    ["menu_book", `${n(h.cards)} guide cards`, "OSHA coverage, inspections, duties, hierarchy of controls, NFPA 70E in plain words", "browse"],
    ["engineering", "5 tools", "Decibel meter, electrical references (70E annexes), calculators, map, library export", "toolbox"],
  ];
  if (typeof LANGS !== "undefined" && window.SITE_MORE) rows.push(["question_answer", `${n(LANGS.length)} languages`, "Settings > Language (machine translation; English is the legal text)", "settings"]);
  return `<details class="inside"${open ? " open" : ""}><summary class="achip" style="list-style:none;cursor:pointer">${ic("apps", "s18")}&nbsp;What's inside</summary><div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">` +
    // owner 11/29: the experience behind the app
    `<div class="listrow" style="cursor:default"><div class="ico">${ic("engineering")}</div><div class="txt"><div class="t">Built from 20 years of construction experience</div><div class="s">20 years in the field and recent industry training went into the creation of this app.</div></div></div>` +
    rows.map(([i, t, s, r]) => `<div class="listrow" onclick="${on(() => go(...r.split("/")))}"><div class="ico">${ic(i)}</div><div class="txt"><div class="t">${esc(t)}</div><div class="s">${esc(s)}</div></div>${ic("chevron_right", "chev")}</div>`).join("") +
    `<div class="muted f11">Works with no internet in the apps. No accounts, ads or tracking.</div></div></details>`;
}
window.insideCard = insideCard;
window.allTradesMenu = allTradesMenu;
window.jobMatches = jobMatches; window.modeSwitch = modeSwitch; window.setMode = setMode; window.applyMine = applyMine; window.myTradeCard = myTradeCard;
