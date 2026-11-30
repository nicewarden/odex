// ---------- The website keeps itself up to date (owner 11/29: "make sure that auto updates from github by itself without you. same for everything
// else"; "figure out a different way ... where I don't have to do all that"). No GitHub job, no sign-in, no PC: each visitor's browser asks the
// official U.S. government APIs directly (all three allow it: CORS "*") and keeps the answer on the device.
//  - eCFR (ecfr.gov versioner): Title 29 sections amended after the library's date -> an "Amended" banner on that section with a link to the
//    current official text. Checked once a month per device, saved for offline use.
//  - Federal Register (federalregister.gov): OSHA final rules and proposals published after the library's date -> listed on the Law tab.
//  - BLS OEWS (api.bls.gov): worker counts and median pay for any occupation the shipped oews.json lacks, and everything once the data is over a
//    year old (BLS publishes yearly). Kept 30 days. Feeds the trades "Most common" / "Highest pay" lists.
const LU = {
  get(k, maxAgeMs) { const v = LS.get("odex.lu." + k, null); return v && Date.now() - v.t < maxAgeMs ? v.d : null; },
  put(k, d) { LS.set("odex.lu." + k, { t: Date.now(), d }); return d; },
};
async function luLibDate() { const h = await cached("home", "/api/home").catch(() => null); return (h && h.ecfr) || ""; }

// eCFR: { "1926.501": { date, amended } } for sections changed after the library date
async function luAmended() {
  const c = LU.get("ecfr", 30 * 864e5); if (c) return c;   // monthly (owner 11/29)
  const lib = await luLibDate(); if (!lib) return {};
  const after = new Date(new Date(lib).getTime() + 864e5).toISOString().slice(0, 10);
  try {
    const d = await (await fetch(`https://www.ecfr.gov/api/versioner/v1/versions/title-29.json?issue_date%5Bgte%5D=${after}`)).json();
    const out = {};
    (d.content_versions || []).forEach(v => { if (v.type === "section" && !v.removed && (!out[v.identifier] || v.date > out[v.identifier].date)) out[v.identifier] = { date: v.date, amended: v.amendment_date || v.date }; });
    return LU.put("ecfr", out);
  } catch (e) { return {}; }
}
// Federal Register: OSHA rules / proposals after the library date (newest first)
async function luNewRules() {
  const c = LU.get("fr", 30 * 864e5); if (c) return c;
  const lib = await luLibDate(); if (!lib) return [];
  try {
    const u = "https://www.federalregister.gov/api/v1/documents.json?conditions%5Bagencies%5D%5B%5D=occupational-safety-and-health-administration" +
      "&conditions%5Btype%5D%5B%5D=RULE&conditions%5Btype%5D%5B%5D=PRORULE&conditions%5Bpublication_date%5D%5Bgte%5D=" + lib +
      "&per_page=50&order=newest&fields%5B%5D=title&fields%5B%5D=type&fields%5B%5D=publication_date&fields%5B%5D=html_url&fields%5B%5D=citation";
    const d = await (await fetch(u)).json();
    return LU.put("fr", (d.results || []).map(r => ({ t: r.title, type: r.type, date: r.publication_date, url: r.html_url, cite: r.citation })));
  } catch (e) { return []; }
}
// banner for a section page (filled after the page draws)
function luSectionSlot(id) {
  const el = "lus" + Math.random().toString(36).slice(2, 7);
  setTimeout(async () => { const a = (await luAmended())[id], e = document.getElementById(el); if (!e || !a) return;
    e.innerHTML = `<div class="warn f13"><b>Amended ${esc(a.amended)}:</b> eCFR shows a newer version of this section than the text below. ` +
      `${srcLink("Read the current official text", "https://www.ecfr.gov/current/title-29/section-" + id)}</div>`; }, 0);
  return `<div id="${el}"></div>`;
}
// Law tab card: new OSHA rules since the library was built
function luRulesSlot() {
  setTimeout(async () => { const e = document.getElementById("lurules"); if (!e) return; const R = await luNewRules(), lib = await luLibDate();
    e.innerHTML = R.length ? `<div class="sb f13">New OSHA rules and proposals since ${esc(lib)} (Federal Register, checked monthly)</div>` +
      R.slice(0, 8).map(r => `<div class="f13">• ${esc(r.date)} · <b>${esc(r.type)}</b>: ${esc(r.t)} ${srcLink(r.cite || "Federal Register", r.url)}</div>`).join("")
      : `<div class="muted f12">No new OSHA rules or proposals since ${esc(lib || "the library date")} (Federal Register, checked monthly).</div>`; }, 0);
  return `<div id="lurules" class="muted f12">Checking the Federal Register for new OSHA rules…</div>`;
}
// BLS: fill missing occupations (and refresh yearly); returns { emp, wage } merged over the shipped oews.json
async function luJobData(O, codes) {
  const c = LU.get("bls", 30 * 864e5) || { emp: {}, wage: {} };
  const stale = O && O.checked && Date.now() - new Date(O.checked).getTime() > 400 * 864e5;
  const need = codes.filter(s => stale || !(O && O.emp[s] && (O.wage || {})[s]) && !(c.emp[s] && c.wage[s]));
  if (!need.length) return c;
  // 11/29 live test: browsers can't send BLS's batched POST (its server rejects the CORS preflight), but single-series GETs are allowed.
  // Up to 20 series a visit (BLS allows 25 requests a day per address); missing worker counts first, then pay; the rest next visit.
  const sid = (s, t) => "OEUN" + "0000000" + "000000" + s.replace("-", "") + t;
  const jobs = [...need.filter(s => !(O && O.emp[s]) && !c.emp[s]).map(s => [s, "01"]), ...need.filter(s => !((O && O.wage) || {})[s] && !c.wage[s]).map(s => [s, "13"])];
  for (const [s, t] of jobs.slice(0, 20)) {
    try {
      const d = await (await fetch("https://api.bls.gov/publicAPI/v1/timeseries/data/" + sid(s, t))).json();
      if (d.status !== "REQUEST_SUCCEEDED") break;
      const x = (d.Results && d.Results.series || [])[0], q = x && (x.data || []).find(v => /^[\d.]+$/.test(v.value));
      if (q) (t === "13" ? c.wage : c.emp)[s] = Math.round(+q.value);
    } catch (e) { break; }
  }
  return LU.put("bls", c);
}
