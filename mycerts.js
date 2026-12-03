// ---------- My certs: upload, save, organize your own certifications (owner 11/29) ----------
// "include a feature to upload save and organize your own certs in the app. integrate it intuitively"; "include in that feature a way that it
// scans the cert and gives a countdown of how many days till it needs renewed".
// - Stored ONLY in this browser (IndexedDB "odex-mycerts"): photos / PDFs never leave the device. Backup / restore file so nothing is lost.
// - Scan: text read on the device (Tesseract.js OCR, Apache-2.0, loaded on first use; PDFs: pdf.js text first, OCR of page 1 if it's a scan).
//   Dates and the cert type are found and FILLED IN FOR YOU TO CONFIRM (scans can be wrong). No expiry printed: estimated from the cert's usual
//   renewal period, clearly marked as an estimate.
// - Countdown everywhere: My certs list, the library cert's page, the Certifications screen card and a Home alert (60 days).
// - Lists: newest added first (owner's standing rule), with "Renews soonest" and A-Z one tap away; folders + search.

ROUTES.mycerts = { f: myCertsScreen, t: () => "My certs", gap: 8 };
ROUTES.mycert = { f: myCertScreen, t: () => "My cert", gap: 8 };

// ---- storage (IndexedDB) ----
const MC_DB = () => new Promise((res, rej) => { const r = indexedDB.open("odex-mycerts", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("certs", { keyPath: "id" }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function mcAll() { const db = await MC_DB(); return new Promise((res, rej) => { const q = db.transaction("certs").objectStore("certs").getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => rej(q.error); }); }
async function mcPut(c) { const db = await MC_DB(); return new Promise((res, rej) => { const t = db.transaction("certs", "readwrite"); t.objectStore("certs").put(c); t.oncomplete = () => res(c); t.onerror = () => rej(t.error); }); }
async function mcDel(id) { const db = await MC_DB(); return new Promise((res, rej) => { const t = db.transaction("certs", "readwrite"); t.objectStore("certs").delete(id); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function mcGet(id) { return (await mcAll()).find(c => c.id === id) || null; }

// ---- dates and countdown ----
const MC_DAY = 864e5;
const mcToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const mcDays = iso => iso ? Math.round((new Date(iso + "T00:00:00") - mcToday()) / MC_DAY) : null;
const mcFmt = iso => iso ? new Date(iso + "T00:00:00").toLocaleDateString([], { dateStyle: "medium" }) : "";
function mcCount(c) {   // [text, color]
  const d = mcDays(c.expires);
  if (d == null) return ["No expiry set", "#9E9E9E"];
  if (d < 0) return [`Expired ${-d} day${d === -1 ? "" : "s"} ago`, "#E53935"];
  if (d === 0) return ["Expires today", "#E53935"];
  return [`${d} day${d === 1 ? "" : "s"} left`, d <= 30 ? "#E53935" : d <= 90 ? "#FF8A00" : "#2FBF71"];
}
const mcPill = c => { const [t, col] = mcCount(c); return `<span class="b f12" style="padding:3px 10px;border-radius:12px;background:${col}22;color:${col};border:1px solid ${col};white-space:nowrap">${t}</span>`; };

// renewal period in months, from the library's "Renew" text, else typical periods for common certs (marked as estimates in the app)
const MC_TYPICAL = { "hazwoper-40": 12, "hazwoper-24": 12, "el-70e": 36, "con-forklift": 36, "el-firstaid": 24, "con-crane": 60, "u-nccco": 60, "atssa-flagger": 48,
  "u-twic": 60, "cdl-license": 48, "bcsp-chst": 60, "bcsp-csp": 60, "bcsp-asp": 60, "bcsp-stsc": 60, "pmi-pmp": 36, "aws-cwi": 36, "u-aws-cwi": 36, "con-mewp": 60 };
function mcRenewMonths(libId, lib) {
  const x = lib && lib.find(c => c.id === libId), ry = ((x && x.ry) || "").toLowerCase();
  let m = ry.match(/every (\d+) years?/); if (m) return +m[1] * 12;
  if (/every year|yearly|annual/.test(ry)) return 12;
  m = ry.match(/every (\d+) months?/); if (m) return +m[1];
  return MC_TYPICAL[libId] || null;
}
const mcAddMonths = (iso, n) => { const d = new Date(iso + "T00:00:00"); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 10); };

// ---- scan: read text on the device, then find dates and the cert type ----
const mcScript = src => new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("Couldn't load the scanner (needs internet the first time).")); document.head.appendChild(s); });
async function mcOcr(blob, onp) {
  await mcScript("https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js");
  const r = await Tesseract.recognize(blob, "eng", { logger: m => m.status === "recognizing text" && onp && onp(Math.round(m.progress * 100)) });
  return r.data.text || "";
}
async function mcPdfText(blob, onp) {
  await mcScript("https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js";
  const pdf = await pdfjsLib.getDocument({ data: await blob.arrayBuffer() }).promise, page = await pdf.getPage(1);
  const t = (await page.getTextContent()).items.map(i => i.str).join(" ");
  if (t.replace(/\s/g, "").length > 40) return t;
  const vp = page.getViewport({ scale: 2 }), cv = document.createElement("canvas"); cv.width = vp.width; cv.height = vp.height;   // a scanned PDF: OCR page 1
  await page.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise;
  return mcOcr(await new Promise(r => cv.toBlob(r, "image/png")), onp);
}
const MC_MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
function mcDates(text) {   // every date in the text with its position: [iso, index]
  const out = [], push = (y, m, d, i) => { y = +y; if (y < 100) y += 2000; m = +m; d = +d;
    if (y < 1970 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return; out.push([`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`, i]); };
  let m; const t = text;
  const reIso = /\b(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})\b/g; while ((m = reIso.exec(t))) push(m[1], m[2], m[3], m.index);
  const reUs = /\b(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})\b/g; while ((m = reUs.exec(t))) push(m[3], m[1], m[2], m.index);
  const reTxt = /\b(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/gi; while ((m = reTxt.exec(t))) push(m[3], MC_MON[m[1].toLowerCase()], m[2], m.index);
  const reTxt2 = /\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?,?\s+(\d{4})\b/gi; while ((m = reTxt2.exec(t))) push(m[3], MC_MON[m[2].toLowerCase()], m[1], m.index);
  const reMy = /\b(?:exp(?:ires|iration)?\.?:?\s*)(\d{1,2})[\/-](\d{4})\b/gi; while ((m = reMy.exec(t))) push(m[2], m[1], 28, m.index);   // "Exp 06/2028"
  return out.sort((a, b) => a[1] - b[1]);
}
// cert type: strong patterns first, then the library names
const MC_PAT = [[/30[\s-]*hour/i, /general industry/i, "out-g30"], [/30[\s-]*hour/i, null, "out-c30"], [/10[\s-]*hour/i, /general industry/i, "out-g10"], [/10[\s-]*hour/i, null, "out-c10"],
  [/hazwoper|hazardous waste operations/i, /\b24\b/, "hazwoper-24"], [/hazwoper|hazardous waste operations/i, /\b8[\s-]*hour|refresher/i, "hazwoper-40"], [/hazwoper|hazardous waste operations/i, null, "hazwoper-40"],
  [/70\s*e\b|arc flash/i, null, "el-70e"], [/\bcpr\b|first aid|\baed\b/i, null, "el-firstaid"], [/forklift|powered industrial truck/i, null, "con-forklift"],
  [/\bchst\b|construction health and safety technician/i, null, "bcsp-chst"], [/\bstsc\b|safety trained supervisor/i, null, "bcsp-stsc"], [/\bcsp\b|certified safety professional/i, null, "bcsp-csp"],
  [/\basp\b|associate safety professional/i, null, "bcsp-asp"], [/nccco|crane operator/i, null, "con-crane"], [/rigger/i, null, "con-rigger"], [/signal ?person/i, null, "con-signal"],
  [/aerial|mewp|scissor lift|boom lift/i, null, "con-mewp"], [/confined space/i, null, "con-cs"], [/fall protection/i, null, "con-fall"], [/scaffold/i, null, "con-scaffold"],
  [/flagger/i, null, "atssa-flagger"], [/\btwic\b|transportation worker identification/i, null, "u-twic"], [/commercial driver|\bcdl\b/i, null, "cdl-license"],
  [/\bneta\b/i, null, "el-neta"], [/\bpmp\b|project management professional/i, null, "pmi-pmp"], [/certified welding inspector|\bcwi\b/i, null, "aws-cwi"],
  [/swppp|stormwater|cesswi/i, null, "cesswi"], [/\bsprat\b|\birata\b|rope access/i, null, "u-sprat"], [/\bgwo\b/i, null, "u-gwo-bst"], [/nabcep/i, null, "nabcep-pvip"]];
function mcGuess(text, lib) {
  for (const [a, b, id] of MC_PAT) if (a.test(text) && (!b || b.test(text)) && lib.some(c => c.id === id)) return id;
  const words = new Set((text.toLowerCase().match(/[a-z0-9]{3,}/g) || []));
  let best = null, bs = 0;
  for (const c of lib) { const w = (c.name.toLowerCase().match(/[a-z0-9]{3,}/g) || []).filter(x => !["and", "the", "for", "training", "certification", "certified", "course", "level", "levels", "card"].includes(x));
    if (!w.length) continue; const s = w.filter(x => words.has(x)).length / w.length; if (s > bs && w.filter(x => words.has(x)).length >= 2) { bs = s; best = c.id; } }
  return bs >= 0.6 ? best : null;
}
// automatic cataloging (owner 11/29: "when it scans have it automatically determine what kind of cert it is and catalog it appropriately"):
// the folder comes from the detected cert (its name and issuer) or, for certs the library doesn't know, from the words on the cert
const MC_FOLDERS = [
  ["First aid & medical", /\bcpr\b|first aid|\baed\b|bloodborne|\bbls\b|emergency medical|\bemt\b|paramedic/i],
  ["Safety professional", /\b(csp|asp|chst|stsc|sts|sms|ohst|cih|chmm|cescp)\b|safety professional|safety trained supervisor|industrial hygien|bcsp|abih/i],
  ["Hazmat & environmental", /hazwoper|hazardous (waste|materials)|hazmat|\bdot\b.*hazard|rcra|spcc|swppp|stormwater|erosion|cesswi|cpesc|asbestos|\blead\b.*(abatement|renovat|rrp)|radon|environmental/i],
  ["Height & confined space", /fall protection|scaffold|confined space|rope access|sprat|irata|climber|tower climb|\bgwo\b|rescue/i],
  ["Electrical", /electric|70\s*e\b|arc flash|\bneta\b|lineworker|lineman|line worker|qualified person|substation|relay|nicet|journeyman electrician|master electrician/i],
  ["Equipment & rigging", /crane|rigger|rigging|signal ?person|forklift|powered industrial truck|aerial|mewp|scissor|boom lift|excavat|heavy equipment|nccco|\bcic\b|operator cert/i],
  ["Welding & inspection", /weld|\bcwi\b|\baws\b|\bndt\b|\basnt\b|inspector|inspection|thermograph|\bicc\b/i],
  ["Licenses & IDs", /licen[cs]e|\btwic\b|\bcdl\b|commercial driver|merchant mariner|\bmmc\b|blaster|faa|part 107|state of /i],
  ["Management & quality", /\bpmp\b|project management|\bccm\b|construction manager|lead auditor|iso 45001|iso 9001|\bcqi\b|quality/i],
  ["OSHA training", /\bosha\b|outreach|10[\s-]*hour|30[\s-]*hour|\b#?\d{3,4}\b.*osha|training institute/i],
  ["Trade credentials", /nccer|apprentic|journeyman|red seal|\bnate\b|epa (section )?608|ua star|nabcep|\bbicsi\b|\bfoa\b|\beta\b|craft/i],
];
function mcFolder(...texts) { const t = texts.filter(Boolean).join(" "); for (const [f, re] of MC_FOLDERS) if (re.test(t)) return f; return "Other"; }

function mcParse(text, lib) {
  const t = text.replace(/\s+/g, " "), dates = mcDates(t), low = t.toLowerCase();
  const near = (i, re) => re.test(low.slice(Math.max(0, i - 45), i));
  let exp = dates.find(([, i]) => near(i, /(expir|exp\.?|valid (thru|through|until|to)|renew|re-?cert|due)[^0-9]{0,20}$/));
  let iss = dates.find(([, i]) => near(i, /(issue|issued|completion|completed|complete|date of|awarded|granted|certified|effective|training date|attended|conducted|on)[^0-9]{0,20}$/));
  const isoE = exp && exp[0], isoI = iss && iss[0] !== isoE ? iss[0] : null;
  let e = isoE, i = isoI;
  if (!e && !i && dates.length) { const s = [...new Set(dates.map(d => d[0]))].sort(); i = s[0]; if (s.length > 1 && s[s.length - 1] > s[0]) e = s[s.length - 1]; }
  const num = (t.match(/(?:card|cert(?:ificate)?|license|licence|id|student|registration)\s*(?:no\.?|number|#)\s*[:#]?\s*([A-Z0-9-]{4,})/i) || [])[1] || "";
  return { libId: mcGuess(t, lib), issued: i || "", expires: e || "", num };
}

// ---- image shrink (photos are big; 2000 px is plenty to read and keep) ----
async function mcShrink(file) {
  if (!/^image\//.test(file.type)) return file;
  const img = await createImageBitmap(file), k = Math.min(1, 2000 / Math.max(img.width, img.height));
  const cv = document.createElement("canvas"); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
  cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
  return new Promise(r => cv.toBlob(r, "image/jpeg", 0.85));
}

// ---- add / edit ----
async function mcPick(libId) {   // choose or photograph, then scan and confirm
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*,application/pdf";
  inp.onchange = async () => { const f = inp.files[0]; if (f) mcScanAndEdit(f, libId); };
  inp.click();
}
async function mcScanAndEdit(file, libId) {
  const D = await cached("certs", "/api/certs"), lib = D.certs;
  const blob = await mcShrink(file), isPdf = file.type === "application/pdf";
  main().innerHTML = backRow("Scanning your cert") + `<div class="panel"><div class="sb">Reading the certificate on this device…</div><div id="mcprog" class="muted f13">Starting</div></div>`;
  let found = { libId: libId || null, issued: "", expires: "", num: "" }, text = "";
  try { text = isPdf ? await mcPdfText(blob, p => { const e = $("#mcprog"); if (e) e.textContent = p + "%"; }) : await mcOcr(blob, p => { const e = $("#mcprog"); if (e) e.textContent = p + "%"; });
    const p = mcParse(text, lib); found = { ...p, libId: libId || p.libId }; }
  catch (e) { console.warn("scan", e); }
  const x = lib.find(c => c.id === found.libId);
  const folder = x ? mcFolder(x.name, x.issuer) : mcFolder(text);   // detected cert first, else the words on the cert
  mcEdit({ id: "mc" + Date.now(), added: new Date().toISOString(), file: blob, type: isPdf ? "application/pdf" : "image/jpeg", fileName: file.name,
    libId: found.libId || "", name: x ? x.name : "", issuer: x ? x.issuer : "", num: found.num, issued: found.issued, expires: found.expires,
    expEst: false, folder, notes: "", scanned: !!text, ocr: text.slice(0, 4000), detected: x ? x.name : "" }, true);
}
async function mcEdit(c, isNew) {
  const D = await cached("certs", "/api/certs"), lib = D.certs;
  const fld = (id, l, v, type) => `<label class="f13" style="display:block;margin:6px 0"><span class="muted f12">${l}</span><input id="mc_${id}" type="${type || "text"}" value="${esc(v || "")}" style="width:100%;padding:9px;border-radius:8px;border:1px solid #666;background:var(--surface,#222);color:var(--text,#fff)"></label>`;
  const folders = [...new Set((await mcAll()).map(x => x.folder).filter(Boolean).concat(MC_FOLDERS.map(f => f[0]), ["Other"]))].sort();
  const estimate = () => { const m = mcRenewMonths($("#mc_lib").value, lib), i = $("#mc_issued").value;
    $("#mcest").innerHTML = m ? (i ? `Usual renewal: every ${m % 12 ? m + " months" : m / 12 + " year" + (m > 12 ? "s" : "")}. ${textBtn("Use estimate: " + mcFmt(mcAddMonths(i, m)), () => { $("#mc_expires").value = mcAddMonths(i, m); c.expEst = true; })}` : `Usual renewal: every ${m / 12} years. Enter the issue date to estimate the expiry.`) : ""; };
  main().innerHTML = backRow(isNew ? "Check and save" : "Edit cert") +
    (c.scanned ? `<div class="panel" style="border-left:4px solid #2FBF71"><div class="f13"><b>Detected:</b> ${esc(c.detected || "a cert not in the ODEX library")} · <b>filed in:</b> ${esc(c.folder || "Other")}</div><div class="muted f12">Filled in from the scan: check every field before saving (scans can misread).</div></div>` : isNew ? `<div class="warn">Couldn't read text from this file. Fill in the details.</div>` : "") +
    `<div class="panel">${c.type && c.type.startsWith("image") && c.file ? `<img src="${URL.createObjectURL(c.file)}" style="max-width:100%;max-height:220px;border-radius:8px;display:block;margin:0 auto 8px">` : c.file ? `<div class="muted">${ic("picture_as_pdf")} ${esc(c.fileName || "PDF")}</div>` : ""}` +
    `<label class="f13" style="display:block;margin:6px 0"><span class="muted f12">Which certification (from the ODEX library)</span><select id="mc_lib" style="width:100%;padding:9px;border-radius:8px;background:var(--surface,#222);color:var(--text,#fff)">` +
    `<option value="">Other / not in the library</option>${lib.slice().sort((a, b) => a.name.localeCompare(b.name)).map(x => `<option value="${esc(x.id)}"${x.id === c.libId ? " selected" : ""}>${esc(x.name)}</option>`).join("")}</select></label>` +
    fld("name", "Name on the cert", c.name) + fld("issuer", "Issued by", c.issuer) + fld("num", "Cert / card number", c.num) +
    fld("issued", "Issue / completion date", c.issued, "date") + fld("expires", "Expires / renew by" + (c.expEst ? " (estimate)" : ""), c.expires, "date") +
    `<div id="mcest" class="f12"></div>` +
    `<label class="f13" style="display:block;margin:6px 0"><span class="muted f12">Folder</span><input id="mc_folder" list="mcfolders" value="${esc(c.folder || "")}" style="width:100%;padding:9px;border-radius:8px;border:1px solid #666;background:var(--surface,#222);color:var(--text,#fff)"><datalist id="mcfolders">${folders.map(f => `<option value="${esc(f)}">`).join("")}</datalist></label>` +
    fld("notes", "Notes", c.notes) + `</div>` +
    `<div class="btns">${charged("Save", async () => {
      const v = k => $("#mc_" + k).value.trim();
      Object.assign(c, { libId: v("lib"), name: v("name") || (lib.find(x => x.id === v("lib")) || {}).name || "My certification", issuer: v("issuer"), num: v("num"),
        issued: v("issued"), expires: v("expires"), folder: v("folder"), notes: v("notes") });
      if (!c.expires) c.expEst = false;
      await mcPut(c); go("mycerts");
    }, true)}${textBtn("Cancel", () => history.back())}</div>`;
  $("#mc_lib").onchange = () => { const x = lib.find(y => y.id === $("#mc_lib").value); if (x) { if (!$("#mc_name").value) $("#mc_name").value = x.name; if (!$("#mc_issuer").value) $("#mc_issuer").value = x.issuer; if (!$("#mc_folder").value || $("#mc_folder").value === "Other") $("#mc_folder").value = mcFolder(x.name, x.issuer); } estimate(); };
  $("#mc_issued").oninput = estimate; $("#mc_expires").oninput = () => { c.expEst = false; };
  estimate();
  if (isNew && !c.expires && c.issued) { const m = mcRenewMonths(c.libId, lib); if (m) { $("#mc_expires").value = mcAddMonths(c.issued, m); c.expEst = true; } }
}

// ---- screens ----
function mcCard(c) {
  const thumb = c.file && c.type && c.type.startsWith("image") ? `<img src="${URL.createObjectURL(c.file)}" style="width:54px;height:54px;object-fit:cover;border-radius:8px">` : `<div class="ico">${ic(c.file ? "picture_as_pdf" : "workspace_premium")}</div>`;
  return `<div class="listrow" style="padding:8px;gap:10px" onclick="${on(() => go("mycert", c.id))}">${thumb}<div class="txt"><div class="t">${esc(c.name)}</div>` +
    `<div class="s">${esc([c.issuer, c.expires ? "Renew by " + mcFmt(c.expires) + (c.expEst ? " (est.)" : "") : ""].filter(Boolean).join(" · "))}</div></div>${mcPill(c)}</div>`;
}
async function myCertsScreen() {
  if (!MC_APP()) return mcAppsOnly();
  const all = await mcAll(), st = { sort: LS.get("odex.mcSort", "new"), folder: sessionStorage.getItem("odexMcFolder") || "", q: "" };
  const due = all.filter(c => { const d = mcDays(c.expires); return d != null && d <= 90; });
  const draw = () => {
    let L = all.filter(c => (!st.folder || c.folder === st.folder) && (!st.q || `${c.name} ${c.issuer} ${c.num} ${c.folder} ${c.notes}`.toLowerCase().includes(st.q)));
    L = st.sort === "soon" ? L.sort((a, b) => (a.expires || "9999") < (b.expires || "9999") ? -1 : 1) : st.sort === "az" ? L.sort((a, b) => a.name.localeCompare(b.name)) : L.sort((a, b) => b.added < a.added ? -1 : 1);
    $("#mclist").innerHTML = L.map(mcCard).join("") || `<div class="muted">${all.length ? "Nothing matches." : "No certs yet. Add a photo or PDF of a cert: ODEX reads it and counts down to the renewal."}</div>`;
  };
  const folders = [...new Set(all.map(c => c.folder).filter(Boolean))].sort();
  main().innerHTML = `<div class="muted f13">Your certification cards and certificates, kept only on this device. Add a photo or PDF: ODEX reads it and counts down the days to renewal.</div>` +
    `<div class="btns">${charged("Add a cert (photo or PDF)", () => mcPick(), true)}</div>` +
    (due.length ? `<div class="warn">${due.length} cert${due.length > 1 ? "s" : ""} expired or due within 90 days</div>` : "") +
    (all.length ? `<div class="chips">${[["new", "Newest"], ["soon", "Renews soonest"], ["az", "A–Z"]].map(([k, l]) => `<button class="fchip${st.sort === k ? " on" : ""}" onclick="${on(() => { LS.set("odex.mcSort", k); myCertsScreen(); })}">${l}</button>`).join("")}</div>` +
      (folders.length > 1 ? `<div class="chips">${["", ...folders].map(f => `<button class="fchip${st.folder === f ? " on" : ""}" onclick="${on(() => { sessionStorage.setItem("odexMcFolder", f); myCertsScreen(); })}">${esc(f || "All folders")}</button>`).join("")}</div>` : "") +
      tf({ id: "mcq", label: "Search my certs", icon: "search", value: "" }) : "") +
    `<div id="mclist" style="display:flex;flex-direction:column;gap:6px"></div>` +
    label("Backup") + `<div class="muted f12">Your certs live in this browser only. Clearing browser data deletes them: keep a backup file.</div>` +
    `<div class="btns">${tonal("Download backup", () => mcBackup())}${tonal("Restore from backup", () => mcRestore())}</div>`;
  if ($("#mcq")) $("#mcq").oninput = e => { st.q = e.target.value.toLowerCase(); draw(); };
  draw();
}
async function myCertScreen(id) {
  if (!MC_APP()) return mcAppsOnly();
  const c = await mcGet(id); if (!c) { main().innerHTML = backRow("Not found"); return; }
  const M = await certMeta(), co = c.libId && M.certs[c.libId] ? M.certs[c.libId].courses || [] : [];
  const url = c.file ? URL.createObjectURL(c.file) : "";
  main().innerHTML = backRow(c.name) + `<div class="panel" style="text-align:center">${mcPill(c)}<div class="f13" style="margin-top:6px">${c.expires ? "Renew by " + mcFmt(c.expires) + (c.expEst ? " (estimated from the usual renewal period: check the cert)" : "") : "No expiry date set"}</div></div>` +
    (url ? (c.type.startsWith("image") ? `<img src="${url}" style="max-width:100%;border-radius:10px">` : "") + `<div class="btns"><a class="btn outlined" href="${url}" target="_blank" rel="noopener" download="${esc(c.fileName || c.name)}">${ic("open_in_new")} Open / download</a></div>` : "") +
    panel([["Issued by", c.issuer], ["Number", c.num], ["Issued", mcFmt(c.issued)], ["Folder", c.folder], ["Notes", c.notes]].filter(r => r[1]).map(([l, v]) => `<div class="arc f11 b">${esc(l.toUpperCase())}</div><div class="f14">${esc(v)}</div>`).join("")) +
    (co.length ? label("Renew: training") + co.slice().sort(courseCmp).slice(0, 3).map(x => `<a class="listrow" href="${esc(x.u)}" target="_blank" rel="noopener noreferrer"><div class="txt"><div class="t">${esc(x.t)}</div><div class="s">${esc(x.p)}${x.price != null ? " · $" + (+x.price).toFixed(2) : ""}</div></div>${ic("open_in_new", "arc")}</a>`).join("") : "") +
    `<div class="btns">${tonal("Edit", () => mcEdit(c, false))}${c.libId ? tonal("About this cert", () => go("cert", c.libId)) : ""}${tonal("Replace file (renewed)", () => {
      const inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/*,application/pdf";
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return; c.file = await mcShrink(f); c.type = f.type === "application/pdf" ? "application/pdf" : "image/jpeg"; c.fileName = f.name; c.issued = ""; c.expires = ""; c.expEst = false; await mcPut(c); mcScanAndEditExisting(c, f); };
      inp.click(); })}<button class="btn outlined" style="color:#E53935" onclick="${on(() => dialog("Delete this cert?", "It's removed from this device. Keep a backup if you may need it.", [["Cancel", null], ["Delete", async () => { await mcDel(c.id); go("mycerts"); }, "warn"]]))}">${ic("delete")} Delete</button></div>`;
}
async function mcScanAndEditExisting(c, f) {   // renewed cert: rescan the new file, keep the rest
  const D = await cached("certs", "/api/certs");
  try { const text = f.type === "application/pdf" ? await mcPdfText(c.file) : await mcOcr(c.file); const p = mcParse(text, D.certs); c.issued = p.issued; c.expires = p.expires; c.num = p.num || c.num; c.scanned = true; } catch (e) { c.scanned = false; }
  mcEdit(c, false);
}

// ---- backup / restore (one JSON file with the photos / PDFs inside) ----
async function mcBackup() {
  const all = await mcAll(), b64 = blob => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
  const out = []; for (const c of all) out.push({ ...c, file: c.file ? await b64(c.file) : null });
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify({ odexMyCerts: 1, saved: new Date().toISOString(), certs: out })], { type: "application/json" }));
  a.download = `my-certs-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
}
async function mcRestore() {
  const inp = document.createElement("input"); inp.type = "file"; inp.accept = "application/json,.json";
  inp.onchange = async () => { try { const d = JSON.parse(await inp.files[0].text()); if (!d.odexMyCerts) throw new Error("Not an ODEX My certs backup.");
    for (const c of d.certs) { if (c.file) c.file = await (await fetch(c.file)).blob(); await mcPut(c); }
    dialog("Restored", `${d.certs.length} certs restored.`, [["OK", () => myCertsScreen()]]); } catch (e) { dialog("Restore", esc(e.message), [["OK", null]]); } };
  inp.click();
}

// ---- apps only (owner 11/29: "make the cert upload only for the downloaded windows and apk") ----
// The data would stay on each device either way; the owner chose apps only. The website shows where to get it.
const MC_APP = () => !(typeof ME !== "undefined" && ME.site);   // ME is a script global, not on window
const MC_GET_APPS = "https://github.com/nicewarden/odex/releases/latest";
function mcAppsOnly() {
  main().innerHTML = panel(`<div class="sb">${ic("badge", "arc")} My certs is in the ODEX Windows app</div><div class="f13">Save photos or PDFs of your certifications, let ODEX read them, and get a countdown to each renewal: in the free Windows app. It isn't in the Android app yet.</div>` +
    `<div class="btns"><a class="btn filled" href="${MC_GET_APPS}" target="_blank" rel="noopener">${ic("download")} Get the apps</a></div>`);
}

// ---- integration: Certifications screen card, the library cert's page, Home alert ----
async function myCertsCard() {
  if (!MC_APP()) return panel(`<div class="row"><span class="sb grow">${ic("badge", "arc")} My certs</span><span class="muted f11">Windows app</span></div><div class="muted f12">Save your certs and get renewal countdowns in the ODEX Windows app.</div>`, () => go("mycerts"));
  let all = []; try { all = await mcAll(); } catch (e) { }
  const due = all.filter(c => { const d = mcDays(c.expires); return d != null && d <= 90; });
  return panel(`<div class="row"><span class="sb grow">${ic("badge", "arc")} My certs</span>${due.length ? `<span class="b f12" style="color:#FF8A00">${due.length} due soon</span>` : ""}</div>` +
    `<div class="muted f12">${all.length ? `${all.length} saved on this device · tap to see countdowns` : "Add photos or PDFs of your certs: ODEX reads them and counts down to renewal."}</div>`, () => go("mycerts"));
}
async function myCertForLib(libId, name) {   // on a library cert's page
  if (!MC_APP()) return "";
  let mine = []; try { mine = (await mcAll()).filter(c => c.libId === libId); } catch (e) { }
  return mine.length ? panel(`<div class="row"><span class="sb grow">${ic("badge", "arc")} You have this cert</span>${mcPill(mine[0])}</div>`, () => go("mycert", mine[0].id))
    : `<div class="btns">${tonal("I have this: add my copy", () => mcPick(libId))}</div>`;
}
async function myCertsHomeAlert() {   // Home: only when something is expired or due within 60 days
  if (!MC_APP()) return "";
  let all = []; try { all = await mcAll(); } catch (e) { return ""; }
  const due = all.filter(c => { const d = mcDays(c.expires); return d != null && d <= 60; }).sort((a, b) => a.expires < b.expires ? -1 : 1);
  return due.length ? panel(`<div class="sb" style="color:#FF8A00">${ic("badge")} Certs to renew</div>` + due.slice(0, 3).map(c => `<div class="row f13" style="margin-top:4px"><span class="grow">${esc(c.name)}</span>${mcPill(c)}</div>`).join(""), () => go("mycerts")) : "";
}
