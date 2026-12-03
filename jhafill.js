// Fillable one-page JHA PDF (owner 12/02: "try to make an osha compliant JHA that prints on 1 page"; "if its gonna be smaller than 12 point
// font on a print then figure something else out"; "put the extra details on the later pages so they can be selected and deselected to
// print but you can print a 1 page compliant fillable pdf").
// - Made in the browser with pdf-lib (MIT, vendor/pdf-lib.min.js, shipped with ODEX: no internet needed). Every field can be typed into
//   in any PDF reader; a filled JHA starts with its own text in the fields.
// - Contents: the elements of OSHA Publication 3071 (job, each step, its hazards, controls best first) + required PPE, permits and the
//   29 CFR 1910.132(d)(2) certification of hazard assessment, and signatures. All text is 12 pt or larger.
// - The blank one is one page. A filled one continues on page 2+ when it needs to (owner 12/02: "a fillable pdf or electronically app filled one
//   doesnt need to be 1 page"), with the table header repeated, never in smaller type.
(function () {
  const FS = 12, LH = 14.2, M = 36, PW = 612, PH = 792;
  const loadLib = () => window.PDFLib ? Promise.resolve() : new Promise((res, rej) => {
    const s = document.createElement("script"); s.src = "vendor/pdf-lib.min.js?v=1.17.1"; s.onload = res; s.onerror = () => rej(new Error("Couldn't load the PDF maker"));
    document.head.appendChild(s);
  });

  // what the JHA printout (Reports.kt jha, or the blank one in forms.js) says, by label and section
  function read(doc) {
    const o = { f: {}, rows: [], sign: [], cert: "", notes: "" };
    let sec = "";
    for (const b of doc.blocks || []) {
      if (b.k === "h") { sec = b.t; continue; }
      if (/^Attachment/.test(sec)) continue;
      if (b.k === "f") { const k = (/^Review/.test(sec) && b.l === "Date") ? "Review date" : b.l; if (/^Review/.test(sec) && !(k in KNOWN)) o.sign.push([b.l, "", b.v]); else o.f[k] = b.v; }
      else if (b.k === "t" && b.h.includes("Job step")) { const ix = n => b.h.indexOf(n);
        o.rows = o.rows.concat(b.r.map(r => ({ n: r[ix("#")] || "", step: r[ix("Job step")] || "", haz: r[ix("Hazards")] || "", ctl: r[ix("Controls (best first)")] || "", rb: r[ix("Risk before → after")] || "", ra: "" }))
          .filter(r => [r.step, r.haz, r.ctl, r.rb].some(v => String(v).trim()))); }
      else if (b.k === "t" && /^Other hazards/.test(b.h[0])) o.rows = o.rows.concat(b.r.map(r => ({ n: "•", step: "", haz: r[0] || "", ctl: r[1] || "", rb: "", ra: "" })));
      else if (b.k === "p" && /^Certification of hazard assessment/.test(b.t)) o.cert = b.t;
      else if (b.k === "p" && /^Review/.test(sec)) o.notes = b.t;
      else if (b.k === "s") o.sign.push([b.name, b.role, "Signed " + b.time]);
    }
    Object.keys(o.f).forEach(k => { if (/^_{6,}$/.test(String(o.f[k]).trim())) o.f[k] = ""; });   // hand-fill lines -> empty fields
    return o;
  }
  const KNOWN = { "Reviewed / certified by": 1, "Review date": 1 };

  async function bytes(doc) {
    await loadLib();
    const { PDFDocument, StandardFonts, rgb } = window.PDFLib;
    const pdf = await PDFDocument.create();
    pdf.setTitle(doc.title || "Job Hazard Analysis"); pdf.setCreator(""); pdf.setProducer("");   // PDF no-identity rule: no app name
    const font = await pdf.embedFont(StandardFonts.Helvetica), bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const form = pdf.getForm(), grey = rgb(0.45, 0.45, 0.45);
    const okc = {}, clean = s => [...String(s == null ? "" : s).replace(/[→⇒]/g, "->").replace(/[≤]/g, "<=").replace(/[≥]/g, ">=").replace(/[•·]/g, m => m)]
      .map(ch => { if (ch === "\n") return ch; if (!(ch in okc)) { try { font.widthOfTextAtSize(ch, FS); okc[ch] = true; } catch { okc[ch] = false; } } return okc[ch] ? ch : "?"; }).join("");
    const wrap = (s, w, f = font) => { const out = []; for (const para of clean(s).split("\n")) { let line = "";
        for (const word of para.split(/\s+/)) { const t = line ? line + " " + word : word; if (f.widthOfTextAtSize(t, FS) <= w || !line) line = t; else { out.push(line); line = word; } }
        out.push(line); } return out; };
    const o = read(doc);
    let page, y, nField = 0;
    const newPage = () => { page = pdf.addPage([PW, PH]); y = PH - M; };
    const text = (s, x, yy, f = font, size = FS) => page.drawText(clean(s), { x, y: yy, size, font: f });
    const need = h => { if (y - h < M) { newPage(); return true; } return false; };
    const field = (name, x, top, w, h, value, multi) => {
      const tf = form.createTextField(name + "_" + (nField++)); if (multi) tf.enableMultiline();
      tf.setText(clean(value || "")); tf.addToPage(page, { x, y: top - h, width: w, height: h, font, borderWidth: 0.6, borderColor: grey, backgroundColor: rgb(1, 1, 1) });
      tf.setFontSize(FS); };
    const lines = (s, w) => Math.max(1, wrap(s, w).length);
    newPage();
    // title
    text(doc.title || "Job Hazard Analysis", M, y - 16, bold, 16); y -= 22;
    text("Format: OSHA Publication 3071 (job steps, hazards, controls) + 29 CFR 1910.132(d)(2) certification", M, y - 12); y -= 20;
    // job information: label + field rows
    const W = PW - 2 * M;
    const row1 = (label, key, def) => { const v = o.f[key] || def || "", lw = 112, h = Math.max(18, lines(v, W - lw - 6) * LH + 4);
      need(h + 4); text(label, M, y - 13, bold); field(key.replace(/\W+/g, "_"), M + lw, y, W - lw, h, v, h > 18); y -= h + 4; };
    const row2 = (l1, k1, l2, k2) => { const half = (W - 10) / 2, lw = 86; need(22);
      text(l1, M, y - 13, bold); field(k1.replace(/\W+/g, "_"), M + lw, y, half - lw, 18, o.f[k1], false);
      text(l2, M + half + 10, y - 13, bold); field(k2.replace(/\W+/g, "_"), M + half + 10 + lw, y, half - lw, 18, o.f[k2], false); y -= 22; };
    row1("Job / task", "Job / task"); row1("Location", "Location / project");
    row2("Date", "Date", "Prepared by", "Prepared by"); row2("Crew", "Crew", "Equipment", "Tools / equipment");
    if (o.f["Work"] || o.f["Conditions"]) row1("Work", "Work", [o.f["Work"], o.f["Conditions"]].filter(Boolean).join(" · "));
    row1("Emergency", "Emergency", "Call 911 first. Hospital / ER: ");
    if (o.f["Weather (NWS)"]) row1("Weather", "Weather (NWS)");
    y -= 4;
    // steps, hazards, controls
    const cols = [["#", 22], ["Job step", 104], ["Hazards", 148], ["Controls (best first)", 186], ["Risk B->A", 80]];
    const head = () => { let x = M; need(LH * 2 + 6); cols.forEach(([t, w]) => { page.drawRectangle({ x, y: y - 18, width: w, height: 18, color: rgb(0.9, 0.9, 0.9), borderColor: grey, borderWidth: 0.6 });
      text(t, x + 3, y - 13, bold); x += w; }); y -= 18; };
    head();
    // blank rows to write in: 8 on a blank JHA, 4 more after a filled one's rows (owner 12/02: only the blank one has to fit one page)
    const rows = o.rows.slice(); while (rows.length < (o.rows.length ? o.rows.length + 4 : 8)) rows.push({ n: "", step: "", haz: "", ctl: "", rb: "", ra: "" });
    rows.forEach((r, i) => {
      const h = Math.max(2, lines(r.step, cols[1][1] - 6), lines(r.haz, cols[2][1] - 6), lines(r.ctl, cols[3][1] - 6), lines(r.rb, cols[4][1] - 6)) * LH + 6;
      if (need(h)) head();
      let x = M; page.drawRectangle({ x, y: y - h, width: cols[0][1], height: h, borderColor: grey, borderWidth: 0.6 }); text(r.n || String(i + 1), x + 4, y - 14); x += cols[0][1];
      [["step", r.step], ["haz", r.haz], ["ctl", r.ctl]].forEach(([k, v], j) => { field(`s${i + 1}_${k}`, x, y, cols[j + 1][1], h, v, true); x += cols[j + 1][1]; });
      field(`s${i + 1}_risk`, x, y, cols[4][1], h, r.rb, true);
      y -= h; });
    y -= 4; need(LH * 2);
    for (const l of wrap("Controls, best first: Elimination, Substitution, Engineering, Administrative, PPE. Risk = likelihood x severity (1 to 5 each), before / after controls.", W)) { text(l, M, y - 12); y -= LH; }
    y -= 4;
    row1("Required PPE", "Required PPE");
    row1("Permits / training", "Training, permits, plans and inspections");
    if (o.f["Also check (spotted in your notes)"]) row1("Also check", "Also check (spotted in your notes)");
    // review, certification, signatures
    y -= 2; row2("Certified by", "Reviewed / certified by", "Date", "Review date");
    const cert = o.cert || "Certification of hazard assessment (29 CFR 1910.132(d)(2)): the person above certifies that the workplace and work described on this page were evaluated for hazards on the date shown.";
    const cl = wrap(cert, W); need(cl.length * LH + 4); cl.forEach(l => { text(l, M, y - 12); y -= LH; }); y -= 4;
    const sc = [["Name", 150], ["Role / company", 140], ["Signature", 150], ["Date", 100]];
    const sigHead = () => { let x = M; need(18 + 24); sc.forEach(([t, w]) => { page.drawRectangle({ x, y: y - 18, width: w, height: 18, color: rgb(0.9, 0.9, 0.9), borderColor: grey, borderWidth: 0.6 }); text(t, x + 3, y - 13, bold); x += w; }); y -= 18; };
    sigHead();
    const signers = o.sign.slice(); while (signers.length < Math.max(4, o.sign.length + 1)) signers.push(["", "", ""]);
    signers.forEach((s, i) => { if (need(24)) sigHead(); let x = M;
      [s[0], s[1], s[2] && /^Signed /.test(s[2]) ? s[2] : "", ""].forEach((v, j) => { field(`sign${i + 1}_${["name", "role", "sig", "date"][j]}`, x, y, sc[j][1], 24, v, false); x += sc[j][1]; });
      y -= 24; });
    form.updateFieldAppearances(font);
    return { bytes: await pdf.save(), pages: pdf.getPageCount(), fields: form.getFields().length };
  }

  async function download(doc) {
    try {
      const r = await bytes(doc);
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([r.bytes], { type: "application/pdf" }));
      a.download = String(doc.fileName || "Job-Hazard-Analysis.pdf").replace(/\.pdf$/i, "") + "-fillable.pdf";
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      return r.pages;
    } catch (e) { console.error(e); alert("Couldn't make the fillable PDF: " + e.message); }
  }
  window.odexFillableJhaBytes = bytes;   // used by the print page and the tests
  window.odexFillableJha = download;
})();
