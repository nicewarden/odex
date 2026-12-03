// O-DEX tools (owner 11/28: "create a 'tools' option in the 'more' section and include the decibel meter as a tool with the exposure charts for
// sound as a sub option within that decibel meter tool and have a danger level indicator on the decibel meter tool that is giving the live
// reading"; "add to the exposure charts for decibels a button that opens a decibel meter that uses the device mic").
// Limits: OSHA 29 CFR 1910.95 (PEL 90 dBA 8-hour, 5 dB exchange, action level 85 dBA, never over 115 dBA; Table G-16) and NIOSH's REL
// (85 dBA 8-hour, 3 dB exchange; NIOSH 98-126). Both U.S. government, public domain. A phone or laptop microphone is NOT a calibrated sound
// level meter: readings are estimates for awareness, never for OSHA compliance measurements (those need a Type 1/2 meter or a dosimeter).

ROUTES.toolbox = { f: toolboxScreen, t: () => "Tools", gap: 8 };
ROUTES.dbmeter = { f: dbMeterScreen, t: () => "Decibel meter", gap: 8 };

async function toolboxScreen() {
  const home = await cached("home", "/api/home");
  const lim = tab => () => { sessionStorage.setItem("odexLim", tab); go("limits"); };   // the Chemicals / Elements tabs of the exposure-limits screen
  main().innerHTML =
    listRow("Chemicals", `${home.chems} chemicals and agents: exposure limits (OSHA, NIOSH, Cal/OSHA, AEGL), reacts dangerously with, SDS links`, "science", lim("chem")) +
    listRow("Elements", `All ${home.elements} elements: hazards, exposure limits, what they react with`, "apps", lim("el")) +
    listRow("Decibel meter", "Live sound level from your microphone, danger level, safe exposure time, noise charts", "hearing", () => go("dbmeter")) +
    listRow("Noble gases", "Data for calculations, phenomena under temperature, pressure, electricity and magnetism, safety, old books", "air", () => go("noble")) +
    listRow("Natural hazards", "Drop a pin or enter a place: dangerous wildlife, insects, reptiles and plants with first aid, protected species, wetlands, flood zone", "forest", () => go("nature")) +
    listRow("RF exposure calculator", "Antenna power, gain and distance to % of the FCC limit, with a danger level and the safe distance", "wifi_tethering", () => go("rfcalc")) +
    listRow("Electrical references", "NFPA 70E informative annexes (own-words summaries), OSHA electrical rules, approach and arc flash charts, NEC / IEEE / NETA", "electric_bolt", () => go("elecref")) +
    listRow("Calculators", "Injury cost, incident rates, risk matrix", "calculate", () => go("tools")) +
    listRow("Map", "Zoom, drop a pin, find yourself by GPS, start a form at the pin", "map", () => go("map")) +
    listRow("Export library", "Codes and standards to a spreadsheet or PDF: by source, by type, or everything; share to any app", "ios_share", () => go("export"));
}

// ---------- decibel meter ----------
const DB = { stream: null, ctx: null, raf: 0, max: 0, sumE: 0, n: 0, t0: 0, last: 0, hist: [] };
// A-weighting (IEC 61672) in dB at frequency f
function aWeight(f) {
  const f2 = f * f, r = (12194 ** 2 * f2 * f2) / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2));
  return 20 * Math.log10(r) + 2.0;
}
// how long a worker may be exposed at this level (hours), OSHA (90 dBA, 5 dB) and NIOSH (85 dBA, 3 dB)
const oshaHours = L => 8 / 2 ** ((L - 90) / 5), nioshHours = L => 8 / 2 ** ((L - 85) / 3);
const fmtTime = h => h >= 24 ? "no limit in a work day" : h >= 1 ? `${h >= 10 ? Math.round(h) : h.toFixed(1)} h` : h * 60 >= 1 ? `${Math.round(h * 60)} min` : `${Math.max(1, Math.round(h * 3600))} s`;
const DB_LEVELS = [   // [from dBA, color, label, what to do]
  [0, "#2FBF71", "Safe", "No hearing risk at this level."],
  [70, "#9BD14B", "Loud", "Long exposure is annoying; no OSHA limit reached."],
  [80, "#FFD60A", "Getting close", "Approaching the 85 dBA action level. Watch the time spent here."],
  [85, "#FF9F0A", "Hearing protection advised", "At or over the OSHA action level / NIOSH limit (85 dBA, 8-hour average): hearing conservation program, offer protection (1910.95(c))."],
  [90, "#FF6B35", "Over the OSHA limit for a full day", "Over 90 dBA for 8 hours breaks the OSHA PEL: use controls and hearing protection (1910.95(b))."],
  [100, "#FF3B30", "Dangerous", "Damage in well under an hour (NIOSH). Hearing protection required; limit time."],
  [115, "#C1121F", "Extreme: never without protection", "OSHA: exposure to continuous noise over 115 dBA is not allowed (Table G-16)."],
  [140, "#7B0000", "Painful / impulse limit", "Impulse or impact noise should not exceed 140 dB peak (1910.95(b)(1) note)."],
];
const dbLevel = L => DB_LEVELS.filter(x => L >= x[0]).pop();
function dbStop() {
  cancelAnimationFrame(DB.raf); DB.raf = 0;
  if (DB.stream) DB.stream.getTracks().forEach(t => t.stop()); DB.stream = null;
  if (DB.ctx) DB.ctx.close().catch(() => {}); DB.ctx = null;
}
async function dbStart() {
  dbStop();
  try {
    DB.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch (e) { $("#dbmsg").innerHTML = `<div class="warn sb">Microphone not available: ${esc(e.message || e.name)}. Allow the microphone for this page and try again.</div>`; return; }
  DB.ctx = new (window.AudioContext || window.webkitAudioContext)(); await DB.ctx.resume().catch(() => {});
  const src = DB.ctx.createMediaStreamSource(DB.stream), an = DB.ctx.createAnalyser();
  an.fftSize = 4096; an.smoothingTimeConstant = 0; src.connect(an);
  const bins = new Float32Array(an.frequencyBinCount), hz = DB.ctx.sampleRate / an.fftSize;
  const wts = Array.from(bins, (_, i) => i === 0 ? -200 : aWeight(i * hz));
  Object.assign(DB, { max: 0, sumE: 0, n: 0, t0: Date.now(), last: 0, hist: [] });
  let slow = null;
  const tick = () => {
    if (!document.getElementById("dbv")) { dbStop(); return; }   // left the screen: microphone off
    an.getFloatFrequencyData(bins);
    let p = 0; for (let i = 1; i < bins.length; i++) if (bins[i] > -160) p += 10 ** ((bins[i] + wts[i]) / 10);
    const raw = 10 * Math.log10(p || 1e-12) + 8.2 + LS.get("odex.dbCal", 120);   // +8.2: the analyser's window makes the bin sum read 8.2 dB under the true RMS (measured with a 1 kHz sine)
    slow = slow == null ? raw : slow + (raw - slow) * 0.08;   // roughly "slow" (1 s) response
    const L = Math.max(0, slow);
    DB.max = Math.max(DB.max, L); DB.sumE += 10 ** (L / 10); DB.n++;
    const now = Date.now();
    if (now - DB.last > 120) { DB.last = now; dbDraw(L); }
    DB.raf = requestAnimationFrame(tick);
  };
  $("#dbmsg").innerHTML = ""; tick();
}
function dbDraw(L) {
  const lv = dbLevel(L), leq = 10 * Math.log10(DB.sumE / Math.max(1, DB.n)), pct = Math.min(100, L / 140 * 100);
  DB.hist.push(L); if (DB.hist.length > 120) DB.hist.shift();
  const el = $("#dbv"); if (!el) return;
  el.innerHTML = `<div style="text-align:center"><div style="font-size:64px;font-weight:800;line-height:1;color:${lv[1]}">${L.toFixed(0)}<span class="f16"> dBA</span></div>` +
    `<div class="b f16" style="color:${lv[1]};margin-top:4px">${esc(lv[2])}</div><div class="f13" style="margin-top:2px">${esc(lv[3])}</div></div>` +
    `<div style="position:relative;height:18px;border-radius:9px;margin:12px 0 4px;background:linear-gradient(90deg,#2FBF71 0%,#9BD14B 50%,#FFD60A 57%,#FF9F0A 61%,#FF6B35 64%,#FF3B30 71%,#C1121F 82%,#7B0000 100%)">` +
    `<div style="position:absolute;left:calc(${pct}% - 3px);top:-4px;width:6px;height:26px;border-radius:3px;background:#fff;box-shadow:0 0 6px #000"></div></div>` +
    `<div class="f11 muted" style="position:relative;height:14px">${[0, 70, 85, 90, 100, 115, 140].map(v => `<span style="position:absolute;left:${v / 140 * 100}%;transform:translateX(${v === 0 ? 0 : v === 140 ? -100 : -50}%)">${v}</span>`).join("")}</div>` +   // each label at its exact spot on the linear 0-140 bar
    `<svg viewBox="0 0 120 40" preserveAspectRatio="none" style="width:100%;height:46px;margin-top:6px"><polyline fill="none" stroke="${lv[1]}" stroke-width="1" points="${DB.hist.map((v, i) => `${i},${40 - Math.min(40, v / 140 * 40)}`).join(" ")}"/></svg>` +
    `<div class="row" style="justify-content:space-around;margin-top:6px;text-align:center">` +
    `<div><div class="muted f11">AVERAGE (Leq)</div><div class="b f16">${isFinite(leq) ? leq.toFixed(0) : "-"} dBA</div></div>` +
    `<div><div class="muted f11">MAX</div><div class="b f16">${DB.max.toFixed(0)} dBA</div></div>` +
    `<div><div class="muted f11">TIME</div><div class="b f16">${fmtTime((Date.now() - DB.t0) / 3600e3)}</div></div></div>` +
    `<div class="row" style="justify-content:space-around;margin-top:8px;text-align:center">` +
    `<div><div class="muted f11">SAFE TIME AT THIS LEVEL · OSHA</div><div class="b f14">${L < 80 ? "no limit" : fmtTime(oshaHours(L))}</div></div>` +
    `<div><div class="muted f11">NIOSH (stricter)</div><div class="b f14">${L < 75 ? "no limit" : fmtTime(nioshHours(L))}</div></div></div>`;
}
function nioshChart() {
  const rows = [85, 88, 91, 94, 97, 100, 103, 106, 109, 112, 115].map(L => [`${L}`, fmtTime(nioshHours(L))]);
  return panel(`<div class="sb f14">NIOSH recommended limit (REL): 85 dBA for 8 hours, 3 dB exchange</div>` +
    `<div class="muted f12">Each 3 dB louder halves the safe time. Computed from NIOSH's criteria (Publication 98-126).</div>` +
    `<table class="tbl f13" style="width:100%;margin-top:6px"><tr><th style="text-align:left">dBA</th><th style="text-align:left">Max time per day</th></tr>${rows.map(r => `<tr><td>${r[0]}</td><td>${esc(r[1])}</td></tr>`).join("")}</table>`);
}
async function dbMeterScreen() {
  const charts = await cached("charts", "/api/charts/all");
  const noise = charts.filter(c => c.id === "noise");
  main().innerHTML = panel(`<div id="dbv"><div class="muted f13" style="text-align:center;padding:24px 0">Tap Start to measure with this device's microphone.</div></div><div id="dbmsg"></div>` +
      `<div class="row" style="gap:8px;justify-content:center;margin-top:8px">${charged("Start", dbStart)}${tonal("Stop", dbStop)}${textBtn("Reset", () => Object.assign(DB, { max: 0, sumE: 0, n: 0, t0: Date.now(), hist: [] }))}</div>`) +
    `<div class="muted f12">Estimate only: a phone or computer microphone is not a calibrated sound level meter. Use it to spot loud areas; OSHA noise surveys need a Type 1 or 2 meter or a dosimeter (1910.95(d)). Nothing is recorded or sent anywhere.</div>` +
    panel(`<div class="sb f14">Calibrate</div><div class="muted f12">Set for a typical phone microphone (reads on the high side rather than low). If you have a real sound level meter, measure the same sound and set the offset so both read the same.</div>` +
      `<div class="row" style="gap:8px;margin-top:6px">${textBtn("−1 dB", () => dbCal(-1))}<span class="b grow" id="dbcal" style="text-align:center">Offset ${LS.get("odex.dbCal", 120)}</span>${textBtn("+1 dB", () => dbCal(1))}${textBtn("Default", () => dbCal(0, true))}</div>`) +
    label("Noise exposure charts") + noise.map(c => chartView(c, false)).join("") + nioshChart() +
    listRow("OSHA noise rule: 29 CFR 1910.95", "Limits, action level, hearing conservation, testing, protectors", "gavel", () => go("section", "1910.95")) +
    listRow("Hearing Conservation Program", "Start the program / plan form", "assignment", () => newForm("tpl:plan-hearing"));
}
// ---------- RF exposure calculator (owner 11/29: "in tools include an RF meter", "with danger level indicators") ----------
// A phone or browser has no sensor for RF field strength, so a live "RF reading" would be invented. This estimates exposure the FCC way
// instead: power density from transmitter power, antenna gain and distance (FCC OET Bulletin 65, far field, with the 2.56 ground-reflection
// worst case), compared with the FCC maximum permissible exposure limits (47 CFR 1.1310 Table 1, U.S. government, public domain).
ROUTES.rfcalc = { f: rfCalcScreen, t: () => "RF exposure calculator", gap: 8 };
function rfLimit(fMHz, occ) {   // mW/cm2, 47 CFR 1.1310 Table 1 (occupational / controlled, general population / uncontrolled)
  const f = fMHz;
  if (f < 0.3 || f > 100000) return null;
  if (occ) return f <= 3 ? 100 : f <= 30 ? 900 / (f * f) : f <= 300 ? 1.0 : f <= 1500 ? f / 300 : 5;
  return f <= 1.34 ? 100 : f <= 30 ? 180 / (f * f) : f <= 300 ? 0.2 : f <= 1500 ? f / 1500 : 1.0;
}
const RF_LEVELS = [[0, "#2FBF71", "Well below the limit"], [20, "#9BD14B", "Below the limit"], [50, "#FFD60A", "Approaching the limit: keep the distance"],
  [100, "#FF6B35", "OVER the limit: stay back, or power down / lock out before work"], [500, "#C1121F", "Far over the limit: do not approach while transmitting"]];
async function rfCalcScreen() {
  const st = LS.get("odex.rf", { f: 850, p: 40, g: 15, d: 10, unit: "ft" });
  const inp = (k, l, v, step) => `<label class="f13" style="display:flex;align-items:center;gap:8px;margin:4px 0"><span class="grow">${l}</span>` +
    `<input id="rf_${k}" type="number" step="${step}" value="${v}" style="width:120px;padding:8px;border-radius:8px;border:1px solid #666;background:var(--surface,#222);color:var(--text,#fff)"></label>`;
  const charts = await cached("charts", "/api/charts/all");
  main().innerHTML = panel(`<div class="sb f16">Estimate RF exposure</div>` +
      inp("f", "Frequency (MHz)", st.f, "any") + inp("p", "Transmitter power into the antenna (watts)", st.p, "any") + inp("g", "Antenna gain (dBi)", st.g, "any") +
      inp("d", `Distance from the antenna (${st.unit})`, st.d, "any") +
      `<div class="chips" style="margin-top:4px">${["ft", "m"].map(u => `<button class="fchip${st.unit === u ? " on" : ""}" onclick="${on(() => { st.unit = u; LS.set("odex.rf", st); rfCalcScreen(); })}">${u === "ft" ? "Feet" : "Meters"}</button>`).join("")}</div>` +
      `<div id="rfout" style="margin-top:10px"></div>`) +
    `<div class="muted f12">Estimate only: far-field formula with the FCC's worst-case ground reflection (OET Bulletin 65). Close to an antenna (near field), with several transmitters, or for compliance, measure with a calibrated RF survey meter. A phone can't measure RF exposure.</div>` +
    label("RF charts") + charts.filter(c => /^rf/.test(c.id)).map(c => chartView(c, false)).join("") +
    `<div class="btns">${srcLink("FCC exposure limits: 47 CFR 1.1310 (eCFR)", "https://www.ecfr.gov/current/title-47/chapter-I/subchapter-A/part-1/subpart-I/section-1.1310")}</div>` +
    listRow("OSHA radio-frequency radiation: 29 CFR 1910.97", "Read the rule (Law)", "gavel", () => go("section", "1910.97")) +
    listRow("RF Exposure / Antenna Area Work Permit", "Start the permit", "assignment", () => newForm("tpl:permit-rf"));
  const calc = () => {
    const v = k => parseFloat($("#rf_" + k).value);
    Object.assign(st, { f: v("f"), p: v("p"), g: v("g"), d: v("d") }); LS.set("odex.rf", st);
    const out = $("#rfout");
    if (![st.f, st.p, st.g, st.d].every(isFinite) || st.p < 0 || st.d <= 0) { out.innerHTML = `<div class="muted">Fill in all four numbers.</div>`; return; }
    const occ = rfLimit(st.f, true), pub = rfLimit(st.f, false);
    if (occ == null) { out.innerHTML = `<div class="warn">The FCC limits cover 0.3 MHz to 100 GHz (100,000 MHz).</div>`; return; }
    const Rcm = st.d * (st.unit === "ft" ? 30.48 : 100), PmW = st.p * 1000, G = Math.pow(10, st.g / 10);
    const S = 2.56 * PmW * G / (4 * Math.PI * Rcm * Rcm);   // mW/cm2
    const pct = S / occ * 100, pctPub = S / pub * 100;
    const lv = RF_LEVELS.filter(x => pct >= x[0]).pop();
    const safeD = lim => { const r = Math.sqrt(2.56 * PmW * G / (4 * Math.PI * lim)) / (st.unit === "ft" ? 30.48 : 100); return r < 0.1 ? "<0.1" : r.toFixed(r < 10 ? 1 : 0); };
    const bar = Math.min(100, Math.log10(Math.max(pct, 1)) / Math.log10(1000) * 100);
    out.innerHTML = `<div style="text-align:center"><div style="font-size:48px;font-weight:800;line-height:1;color:${lv[1]}">${pct >= 10 ? Math.round(pct) : pct.toFixed(1)}%</div>` +
      `<div class="f13">of the FCC occupational limit</div><div class="b f15" style="color:${lv[1]};margin-top:4px">${esc(lv[2])}</div></div>` +
      `<div style="position:relative;height:16px;border-radius:8px;margin:10px 0 4px;background:linear-gradient(90deg,#2FBF71 0%,#9BD14B 23%,#FFD60A 43%,#FF6B35 67%,#C1121F 90%)">` +
      `<div style="position:absolute;left:calc(${bar}% - 3px);top:-4px;width:6px;height:24px;border-radius:3px;background:#fff;box-shadow:0 0 6px #000"></div></div>` +
      `<div class="f11 muted" style="position:relative;height:14px">${[[1, "1%"], [10, "10%"], [100, "100% limit"], [1000, "1000%"]].map(([x, l]) => `<span style="position:absolute;left:${Math.log10(x) / 3 * 100}%;transform:translateX(${x === 1 ? 0 : x === 1000 ? -100 : -50}%)">${l}</span>`).join("")}</div>` +
      `<div class="f13" style="margin-top:8px">Power density: <b>${S < 0.01 ? S.toExponential(2) : S.toFixed(3)} mW/cm²</b> · occupational limit ${occ.toFixed(3)} · general public limit ${pub.toFixed(3)} (${pctPub >= 10 ? Math.round(pctPub) : pctPub.toFixed(1)}% of it)</div>` +
      `<div class="f13">Distance where it falls to the limit: <b>${safeD(occ)} ${st.unit}</b> (occupational) · <b>${safeD(pub)} ${st.unit}</b> (general public)</div>`;
  };
  ["f", "p", "g", "d"].forEach(k => $("#rf_" + k).oninput = calc); calc();
}

function dbCal(d, reset) { LS.set("odex.dbCal", reset ? 120 : LS.get("odex.dbCal", 120) + d); const e = $("#dbcal"); if (e) e.textContent = "Offset " + LS.get("odex.dbCal", 120); }
window.addEventListener("hashchange", () => { if (!location.hash.includes("dbmeter")) dbStop(); });
