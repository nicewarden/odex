// ---------- Noble gases (owner 12/02: "create a specific section for Nobel gases, include all know scientific information and charts and all
// phenomon associated with all of them when subjected to temp, pressure, electrical magnetic etc forces"; "curate the information to be the
// normal periodic table stuff, the normal stuff, the phenomonons and whatever physical affecting information like what would be used for
// calculations"; "include all wild and outlandish claims too especially those from 1950 and before from old books"; "create an expanded
// library button at the bottom of each one"; "include links to all original sources at the bottom of each piece of information";
// "i want all the information wether you believe it true or not"; "no label based on what later science found").
// Data: noblegases.json (tools/noble_gases.py: NIH PubChem + NIST WebBook fluid data; phenomena quoted from public-domain U.S. government
// text or summarized with the link) and noblebooks.json (tools/noble_history.py: books and journals of 1950 and earlier, Internet Archive).
ROUTES.noble = { f: nobleScreen, t: () => "Noble gases", gap: 8 };
ROUTES.noblegas = { f: nobleGasScreen, t: a => ((NG || { gases: [] }).gases.find(g => g.s === a) || {}).n ? NG.gases.find(g => g.s === a).n + ": expanded library" : "Expanded library", gap: 8 };
let NG = null;
const NGB = {};   // one book file per gas (noblebooks_He.json ...), loaded only when that gas's expanded library opens
const ngVer = () => ((document.querySelector('script[src*="app.js?v="]') || {}).src || "").split("v=")[1] || "1";
const ngData = async () => NG || (NG = await (await fetch("noblegases.json?v=" + ngVer())).json());
const ngBooks = async g => NGB[g] || (NGB[g] = await (await fetch(`noblebooks_${g}.json?v=` + ngVer())).json());
const ngNum = (x, d = 3) => x == null || x === "" || isNaN(+x) ? "" : (+x).toLocaleString("en-US", { maximumSignificantDigits: d });
const ngC = k => (k - 273.15).toFixed(k < 100 ? 2 : 1);
const ngSrc = list => (list || []).length ? `<div class="muted f11" style="padding-top:4px">Sources:</div>` + list.map(([l, u]) => srcLink(l, u)).join("") : "";
const ngAbout = (f, s) => f.a === "all" || f.a.split(",").includes(s);
const ngTopics = ["Temperature", "Pressure", "Electrical", "Magnetic", "Radiation", "Chemistry", "Body and safety", "Where it comes from"];

// one quantity across the gases: single-series bars, values on hover and in the tables (dataviz: one series, no legend, title names it)
function ngBars(title, unit, rows, src, ref) {
  const max = Math.max(...rows.map(r => r[1]), ref ? ref[1] : 0);
  return `<div class="panel"><div class="b f14">${esc(title)}</div><div class="muted f12">${esc(unit)}</div><div class="ngbars" role="img" aria-label="${esc(title)}">` +
    rows.map(([n, v, s]) => `<div class="ngrow" title="${esc(n)}: ${esc(ngNum(v, 4))} ${esc(unit)}"><span class="ngl">${esc(s)}</span><span class="ngtrack">` +
      `<span class="ngbar" style="width:${Math.max(1, v / max * 100).toFixed(1)}%"></span>${ref ? `<span class="ngref" style="left:${(ref[1] / max * 100).toFixed(1)}%"></span>` : ""}</span>` +
      `<span class="ngv">${esc(ngNum(v, 4))}</span></div>`).join("") + `</div>` +
    (ref ? `<div class="muted f11">Dashed line: ${esc(ref[0])} (${esc(ngNum(ref[1], 4))})</div>` : "") + ngSrc(src) + `</div>`;
}

function ngStyle() {
  if (document.getElementById("ngcss")) return;
  const s = document.createElement("style"); s.id = "ngcss";
  s.textContent = `.ngtiles{display:flex;flex-wrap:wrap;gap:8px}.ngtile{width:64px;height:64px;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer;color:#111;font-weight:800;border:1px solid #555}
.ngtile span{font-size:10px;font-weight:600}.ngtile b{font-size:22px}.ngbars{display:flex;flex-direction:column;gap:6px;margin-top:6px}.ngrow{display:grid;grid-template-columns:28px 1fr 64px;align-items:center;gap:8px}
.ngl{font-weight:800}.ngtrack{position:relative;height:14px}.ngbar{display:block;height:14px;background:var(--arc,#FFD60A);border-radius:0 4px 4px 0}.ngref{position:absolute;top:-3px;bottom:-3px;border-left:2px dashed #9aa}
.ngv{text-align:right;font-variant-numeric:tabular-nums}.ngt{width:100%;border-collapse:collapse}.ngt td,.ngt th{border-bottom:1px solid #333;padding:4px 6px;text-align:left;vertical-align:top;font-size:13px}
.ngt th{color:var(--muted,#9aa);font-weight:600}.ngq{border-left:3px solid var(--arc,#FFD60A);padding:4px 10px;margin:6px 0;font-style:italic}.ngcalc input,.ngcalc select{padding:8px;border-radius:8px;border:1px solid #666;background:var(--surface,#222);color:var(--text,#fff);font-size:15px;width:100%}
.ngcalc .row{gap:8px}.ngsent{border-bottom:1px solid #333;padding:6px 0}`;
  document.head.appendChild(s);
}

function ngFact(f) {
  return `<div style="padding:6px 0;border-bottom:1px solid #333">${f.x ? `<div class="f13">${esc(f.x)}</div>` : ""}${f.q ? `<div class="ngq f13">“${esc(f.q)}”</div>` : ""}${ngSrc(f.src)}</div>`;
}
function ngHist(h) {
  return `<div style="padding:6px 0;border-bottom:1px solid #333"><div class="b f13">${esc(h.t)}</div><div class="ngq f13">“${esc(h.q)}”</div>` +
    `<div class="muted f12">${h.by ? esc(h.by) + ", " : ""}<i>${esc(h.book)}</i>, ${esc(h.y)}</div>` + ngSrc([["Open the page in the scanned book (Internet Archive)", h.u], ["The whole book", h.book_u]]) + `</div>`;
}

// the properties of one gas, as used in calculations (every value from the data file, with its sources)
function ngProps(g, all) {
  const p = g.pc, r = [];
  const add = (k, v) => { if (v !== "" && v != null) r.push([k, v]); };
  add("Atomic number", g.z); add("Atomic weight", p.AtomicWeight + " g/mol"); add("Electron configuration", p.ElectronConfiguration);
  add("First ionization energy", p.IonizationEnergy ? p.IonizationEnergy + " eV" : ""); add("Year discovered", p.YearDiscovered);
  add("Melting point (PubChem)", p.MeltingPoint ? `${p.MeltingPoint} K (${ngC(+p.MeltingPoint)} °C)${g.s === "He" ? ": only under pressure (first done by Keesom, 1926)" : ""}` : "");
  add("Boiling point at 1 atm", g.nbp ? `${g.nbp.T} K (${ngC(g.nbp.T)} °C)` : p.BoilingPoint ? `${p.BoilingPoint} K (${ngC(+p.BoilingPoint)} °C)` : "");
  if (g.crit) add("Critical point", `${ngNum(g.crit.T, 5)} K (${ngC(g.crit.T)} °C), ${ngNum(g.crit.P, 4)} MPa (${ngNum(g.crit.P * 145.038, 4)} psia)`);
  if (g.low) add(g.low.what[0].toUpperCase() + g.low.what.slice(1), `${ngNum(g.low.T, 5)} K, ${ngNum(g.low.P * 1000, 4)} kPa`);
  add("Relative density (air = 1, ideal gas)", g.sg); add("Specific gas constant R", g.Rs ? g.Rs + " J/(kg·K)" : "");
  const t = (g.gas || {})[all ? "0" : "15"];
  if (t) {
    add(`Gas density at ${all ? 0 : 15} °C, 1 atm`, ngNum(t.rho, 5) + " kg/m³"); add("cp / cv", `${ngNum(t.cp, 5)} / ${ngNum(t.cv, 5)} J/(kg·K)`); add("γ = cp/cv", t.gamma);
    add("Speed of sound", ngNum(t.c, 4) + " m/s"); add("Viscosity", ngNum(t.mu, 4) + " µPa·s"); add("Thermal conductivity", ngNum(t.k, 4) + " W/(m·K)");
    add("Joule-Thomson coefficient", ngNum(t.jt, 4) + " K/MPa" + (t.jt < 0 ? " (warms when throttled)" : " (cools when throttled)"));
  }
  if (g.nbp) { add("Liquid density at the boiling point", ngNum(g.nbp.rhoL, 5) + " kg/m³"); add("Heat of vaporization", ngNum(g.nbp.hvap, 4) + " kJ/kg");
    if (g.nbp.exp15) add("Liquid → gas at 15 °C, 1 atm", "1 : " + g.nbp.exp15); }
  if (g.cname) add("Glow in a discharge tube", g.cname);
  return `<table class="ngt">${r.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(String(v))}</td></tr>`).join("")}</table>`;
}

async function nobleScreen() {
  ngStyle();
  const D = await ngData(), G = D.gases, nist = G.filter(g => g.gas && g.gas["15"]);
  const nistSrc = [["NIST Chemistry WebBook: Thermophysical Properties of Fluid Systems", "https://webbook.nist.gov/chemistry/fluid/"]];
  const pcSrc = [["NIH PubChem periodic table", "https://pubchem.ncbi.nlm.nih.gov/periodic-table/"]];
  let h = `<div class="muted f13">Helium, neon, argon, krypton, xenon, radon and oganesson: periodic-table data, the properties used in calculations, how they behave under temperature, pressure, electricity, magnetism and radiation, safety, and claims from books of 1950 and earlier. Tap a gas.</div>` +
    `<div class="ngtiles">${G.map(g => `<div class="ngtile" style="background:${g.color || "#888"}" onclick="${on(() => document.getElementById("ng-" + g.s).scrollIntoView({ behavior: "smooth" }))}"><span>${g.z}</span><b>${esc(g.s)}</b><span>${esc(g.n)}</span></div>`).join("")}</div>` +
    `<div class="muted f11">Tile color: the glow of the gas in a discharge tube (radon and oganesson: none shown).</div>`;
  // charts
  h += ngBars("Boiling point at 1 atm", "kelvin (K)", G.filter(g => g.nbp || g.pc.BoilingPoint).map(g => [g.n, g.nbp ? g.nbp.T : +g.pc.BoilingPoint, g.s]), nistSrc.concat(pcSrc));
  h += ngBars("Density compared with air", "air = 1 (ideal gas, from atomic weight)", G.filter(g => g.sg && g.s !== "Og").map(g => [g.n, g.sg, g.s]), pcSrc, ["air", 1]);
  h += ngBars("First ionization energy", "electronvolts (eV)", G.filter(g => g.pc.IonizationEnergy).map(g => [g.n, +g.pc.IonizationEnergy, g.s]), pcSrc);
  h += ngBars("Liquid-to-gas expansion", "volumes of gas (15 °C, 1 atm) from one volume of liquid at its boiling point", nist.filter(g => g.nbp && g.nbp.exp15).map(g => [g.n, g.nbp.exp15, g.s]), nistSrc);
  h += ngBars("Speed of sound at 15 °C, 1 atm", "metres per second", nist.map(g => [g.n, g.gas["15"].c, g.s]), nistSrc.concat([["NASA Glenn: speed of sound (air)", "https://www.grc.nasa.gov/www/k-12/airplane/sound.html"]]), ["air at 15 °C", 340.3]);
  h += ngBars("Thermal conductivity at 15 °C, 1 atm", "W/(m·K)", nist.map(g => [g.n, g.gas["15"].k, g.s]), nistSrc);
  // calculator
  h += `<div class="panel ngcalc"><div class="b f14">Calculator: gas at your conditions</div><div class="muted f12">Ideal-gas law (ρ = P·M / R·T). Good away from the critical point; for real-gas values use NIST below.</div>` +
    `<div class="row" style="margin-top:6px"><select id="ngg">${G.filter(g => g.M && g.s !== "Og").map(g => `<option value="${g.s}">${esc(g.n)}</option>`).join("")}</select></div>` +
    `<div class="row" style="margin-top:6px"><div class="grow"><div class="muted f12">Temperature (°C)</div><input id="ngt" type="number" value="15"></div><div class="grow"><div class="muted f12">Pressure (kPa, absolute)</div><input id="ngp" type="number" value="101.325"></div></div>` +
    `<div class="row" style="margin-top:6px"><div class="grow"><div class="muted f12">Liquid volume (litres, optional)</div><input id="ngl" type="number" value=""></div></div><div id="ngout" class="f14" style="padding-top:8px"></div>` +
    ngSrc(nistSrc.concat(pcSrc)) + `</div>`;
  // phenomena
  h += `<div class="label">What happens under temperature, pressure, electricity, magnetism and radiation</div>`;
  ngTopics.forEach(t => { const fs = D.facts.filter(f => f.t === t); if (fs.length) h += panel(`<div class="arc b f14">${esc(t)}</div>` + fs.map(ngFact).join("")); });
  // the gases
  h += `<div class="label">Each gas</div>`;
  G.forEach(g => {
    h += `<div class="panel" id="ng-${g.s}"><div class="row" style="gap:10px;align-items:center"><div class="ngtile" style="background:${g.color || "#888"};cursor:default"><span>${g.z}</span><b>${esc(g.s)}</b></div><div class="b f18">${esc(g.n)}</div></div>` +
      ngProps(g, false) + ngSrc(g.links) +
      `<div class="btns">${charged("Expanded library", () => go("noblegas", g.s), true)}${g.cname || g.s === "Rn" ? tonal("Hazards & first aid (" + g.n + ")", () => api("/api/chemlist?q=" + encodeURIComponent(g.n)).then(l => l[0] && go("chem", l[0].i))) : ""}</div></div>`;
  });
  // books of 1950 and earlier
  h += `<div class="label">From books and journals, 1950 and earlier</div>` + panel(`<div class="muted f12">Quoted from the scanned pages, word for word. Each gas's expanded library also lists every sentence about it in these books.</div>` + D.history.map(ngHist).join(""));
  main().innerHTML = h;
  const calc = () => {
    const g = G.find(x => x.s === $("#ngg").value), T = +$("#ngt").value + 273.15, P = +$("#ngp").value * 1000, L = +$("#ngl").value;
    if (!g || !(T > 0) || !(P > 0)) { $("#ngout").innerHTML = `<span class="muted">Enter a temperature above absolute zero and a pressure.</span>`; return; }
    const rho = P * g.M / 1000 / (8.314462618 * T);
    let o = `<b>${esc(g.n)}</b>: density ${ngNum(rho, 4)} kg/m³ · ${ngNum(rho / (P * 28.9647 / 1000 / (8.314462618 * T)), 4)}× air · specific volume ${ngNum(1 / rho, 4)} m³/kg`;
    if (g.crit && T < g.crit.T * 1.5) o += `<div class="warn f12">Near or below its critical temperature (${ngNum(g.crit.T, 5)} K): the ideal-gas value can be off; check NIST.</div>`;
    if (L > 0) o += g.nbp ? `<div>${ngNum(L, 4)} L of liquid → ${ngNum(L / 1000 * g.nbp.rhoL / rho * 1000, 4)} L of gas at these conditions (${ngNum(g.nbp.rhoL / rho, 4)} : 1)</div>` : `<div class="muted">No liquid density in the data for ${esc(g.n)}.</div>`;
    $("#ngout").innerHTML = o;
  };
  ["#ngg", "#ngt", "#ngp", "#ngl"].forEach(id => $(id).oninput = calc); calc();
}

// everything collected for one gas (owner: "an expanded library button at the bottom of each one ... a full library of all the information")
async function nobleGasScreen(sym) {
  ngStyle();
  const D = await ngData(), g = D.gases.find(x => x.s === sym);
  if (!g) { main().innerHTML = panel("Not found"); return; }
  let h = `<div class="row" style="gap:10px;align-items:center"><div class="ngtile" style="background:${g.color || "#888"};cursor:default"><span>${g.z}</span><b>${esc(g.s)}</b></div><div class="b f18">${esc(g.n)}</div></div>`;
  h += panel(`<div class="arc b f14">Periodic table data (NIH PubChem, every field)</div><table class="ngt">${Object.entries(g.pc).filter(([, v]) => v !== "").map(([k, v]) => `<tr><th>${esc(k.replace(/([a-z])([A-Z])/g, "$1 $2"))}</th><td>${esc(v)}</td></tr>`).join("")}</table>` + ngSrc(g.links.slice(0, 1)));
  if (g.gas) {
    const T = Object.keys(g.gas);
    h += panel(`<div class="arc b f14">Gas at 1 atm (NIST)</div><div style="overflow-x:auto"><table class="ngt"><tr><th></th>${T.map(t => `<th>${t} °C</th>`).join("")}</tr>` +
      [["Density (kg/m³)", "rho", 5], ["cp (J/(kg·K))", "cp", 5], ["cv (J/(kg·K))", "cv", 5], ["γ = cp/cv", "gamma", 5], ["Speed of sound (m/s)", "c", 4], ["Viscosity (µPa·s)", "mu", 4], ["Thermal conductivity (W/(m·K))", "k", 4], ["Joule-Thomson (K/MPa)", "jt", 4]]
        .map(([l, k, d]) => `<tr><th>${esc(l)}</th>${T.map(t => `<td>${ngNum(g.gas[t][k], d)}</td>`).join("")}</tr>`).join("") + `</table></div>` + ngSrc(g.links.slice(1)));
  }
  h += panel(`<div class="arc b f14">Properties for calculations</div>` + ngProps(g, true) + ngSrc(g.links));
  const fs = D.facts.filter(f => ngAbout(f, g.s));
  if (fs.length) h += panel(`<div class="arc b f14">Phenomena</div>` + ngTopics.map(t => fs.filter(f => f.t === t).map(f => `<div class="muted f12" style="padding-top:6px">${esc(t)}</div>` + ngFact(f)).join("")).join(""));
  const hs = D.history.filter(x => x.g === "all" || x.g.split(",").includes(g.s));
  if (hs.length) h += panel(`<div class="arc b f14">From books and journals, 1950 and earlier</div>` + hs.map(ngHist).join(""));
  h += `<div id="ngall"></div>`;
  main().innerHTML = h;
  // every sentence about this gas in the old books: loaded only here (about 0.7 MB)
  const el = $("#ngall");
  el.innerHTML = panel(`<div class="muted">Loading every sentence about ${esc(g.n)} in the books…</div>`);
  try {
    if (g.s === "Og") { el.innerHTML = panel(`<div class="muted f13">Oganesson was made long after 1950, so no book of 1950 or earlier mentions it.</div>`); return; }
    const B = await ngBooks(g.s), S = B.s || [];
    if (!S.length) { el.innerHTML = panel(`<div class="muted f13">No sentences about ${esc(g.n)} in the downloaded books of 1950 and earlier.</div>`); return; }
    const link = (b, s) => `https://archive.org/details/${B.books[b][0]}?q=` + encodeURIComponent('"' + (s.match(/[A-Za-z]{3,}/g) || []).slice(0, 6).join(" ") + '"');
    // owner 12/03: "all claims for each gas, in order of strongest first" (the file is stored strongest first); "Oldest first" re-sorts
    let oldest = false;
    const draw = f => { const q = f.trim().toLowerCase(), base = oldest ? S.slice().sort((a, b) => (+B.books[a[0]][3] || 9999) - (+B.books[b[0]][3] || 9999)) : S,
      list = q ? base.filter(([, s]) => s.toLowerCase().includes(q)) : base;
      $("#ngsl").innerHTML = `<div class="muted f12">${list.length} of ${S.length} sentences</div>` + list.slice(0, 400).map(([b, s]) => `<div class="ngsent"><div class="f13">“${esc(s)}”</div>` +
        `<div class="muted f11">${esc(B.books[b][2] || "")}${B.books[b][2] ? ", " : ""}<i>${esc(B.books[b][1])}</i>, ${esc(B.books[b][3])}</div>${srcLink("Open the page (Internet Archive)", link(b, s))}</div>`).join("") +
        (list.length > 400 ? `<div class="muted f12">Showing 400: type a word to narrow them down.</div>` : ""); };
    el.innerHTML = panel(`<div class="arc b f14">Every claim about ${esc(g.n)} in the books (${S.length})</div><div class="muted f12">Strongest claims first. As the scanned text reads (it can have scanning errors).</div>` +
      `<div class="btns"><button class="btn tonal" id="ngsort">Oldest first</button></div>` +
      tf({ id: "ngf", label: "Find a word", icon: "search", value: "" }) + `<div id="ngsl"></div>`);
    $("#ngf").oninput = e => draw(e.target.value);
    $("#ngsort").onclick = () => { oldest = !oldest; $("#ngsort").textContent = oldest ? "Strongest first" : "Oldest first"; draw($("#ngf").value); };
    draw("");
  } catch (e) { el.innerHTML = panel(`<div class="muted">Couldn't load the books (no connection?).</div>`); }
}
