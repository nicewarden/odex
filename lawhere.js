// ---------- The law where you are (owner 11/29: "once you put in your location, it updates whatever law applies ... and all your disclaimer
// information"). The saved site location (weather.js savedLoc) -> country / U.S. state (OpenStreetMap Nominatim reverse geocoding, one request,
// cached per location) -> which workplace-safety law and regulator apply, and the emergency number. Shown at the top of the Law tab, in the
// disclaimer's "Where you are" section, and in the Safety page's short disclaimer. Reference only: the regulator's own site decides.
// country code -> [regulator, main law, website, emergency number]
const COUNTRY_LAW = {
  ca: ["Your province's or territory's OHS regulator (e.g. WorkSafeBC, Ontario Ministry of Labour); federally regulated work: Employment and Social Development Canada", "Provincial / territorial OHS acts; Canada Labour Code Part II for federal work", "https://www.ccohs.ca/", "911"],
  gb: ["Health and Safety Executive (HSE); HSENI in Northern Ireland", "Health and Safety at Work etc. Act 1974", "https://www.hse.gov.uk/", "999 or 112"],
  ie: ["Health and Safety Authority (HSA)", "Safety, Health and Welfare at Work Act 2005", "https://www.hsa.ie/", "112 or 999"],
  au: ["Your state or territory WHS regulator (e.g. SafeWork NSW, WorkSafe Victoria); policy by Safe Work Australia", "Work Health and Safety Act (model WHS laws; Victoria: OHS Act 2004)", "https://www.safeworkaustralia.gov.au/", "000"],
  nz: ["WorkSafe New Zealand", "Health and Safety at Work Act 2015", "https://www.worksafe.govt.nz/", "111"],
  mx: ["Secretaría del Trabajo y Previsión Social (STPS)", "Ley Federal del Trabajo and the NOM-STPS standards", "https://www.gob.mx/stps", "911"],
  de: ["Federal Institute for Occupational Safety and Health (BAuA) and the state labour inspectorates; accident insurers (DGUV)", "Arbeitsschutzgesetz (ArbSchG)", "https://www.baua.de/", "112"],
  fr: ["Inspection du travail (Ministry of Labour)", "Code du travail, Part Four (health and safety at work)", "https://travail-emploi.gouv.fr/", "112"],
  es: ["Instituto Nacional de Seguridad y Salud en el Trabajo (INSST)", "Ley 31/1995 de Prevención de Riesgos Laborales", "https://www.insst.es/", "112"],
  it: ["Ispettorato Nazionale del Lavoro and INAIL", "D.Lgs. 81/2008 (Testo Unico sulla sicurezza)", "https://www.inail.it/", "112"],
  nl: ["Nederlandse Arbeidsinspectie", "Arbeidsomstandighedenwet (Arbowet)", "https://www.nlarbeidsinspectie.nl/", "112"],
  se: ["Arbetsmiljöverket (Swedish Work Environment Authority)", "Arbetsmiljölagen (Work Environment Act)", "https://www.av.se/", "112"],
  no: ["Arbeidstilsynet (Norwegian Labour Inspection Authority)", "Arbeidsmiljøloven (Working Environment Act)", "https://www.arbeidstilsynet.no/", "112 / 113 (ambulance)"],
  dk: ["Arbejdstilsynet (Danish Working Environment Authority)", "Arbejdsmiljøloven (Working Environment Act)", "https://at.dk/", "112"],
  in: ["Directorate General Factory Advice Service & Labour Institutes (DGFASLI) and state labour departments", "Occupational Safety, Health and Working Conditions Code, 2020", "https://dgfasli.gov.in/", "112"],
  sg: ["Ministry of Manpower (MOM)", "Workplace Safety and Health Act 2006", "https://www.mom.gov.sg/", "995 (ambulance) / 999 (police)"],
  my: ["Department of Occupational Safety and Health (DOSH)", "Occupational Safety and Health Act 1994", "https://www.dosh.gov.my/", "999"],
  ph: ["Department of Labor and Employment (DOLE), Bureau of Working Conditions", "Republic Act 11058 and the OSH Standards", "https://www.dole.gov.ph/", "911"],
  jp: ["Ministry of Health, Labour and Welfare (MHLW) and Labour Standards Inspection Offices", "Industrial Safety and Health Act", "https://www.mhlw.go.jp/", "119 (ambulance) / 110 (police)"],
  kr: ["Ministry of Employment and Labor; Korea Occupational Safety and Health Agency (KOSHA)", "Occupational Safety and Health Act", "https://www.kosha.or.kr/", "119 / 112"],
  cn: ["Ministry of Emergency Management and local work safety bureaus", "Work Safety Law of the People's Republic of China", "https://www.mem.gov.cn/", "120 (ambulance) / 119 (fire)"],
  za: ["Department of Employment and Labour", "Occupational Health and Safety Act 85 of 1993; Mine Health and Safety Act for mines", "https://www.labour.gov.za/", "10177 (ambulance) / 112 (mobile)"],
  br: ["Ministério do Trabalho e Emprego (labour inspection)", "Normas Regulamentadoras (NRs) under the CLT", "https://www.gov.br/trabalho-e-emprego/", "192 (ambulance) / 193 (fire)"],
  ae: ["Ministry of Human Resources and Emiratisation and the emirate authority (e.g. Abu Dhabi OSHAD)", "Federal labour law and emirate OSH frameworks", "https://www.mohre.gov.ae/", "998 (ambulance) / 999"],
  sa: ["Ministry of Human Resources and Social Development", "Saudi Labour Law and the national OSH regulations", "https://www.hrsd.gov.sa/", "997 (ambulance) / 911"],
};
const EU = new Set(["at", "be", "bg", "hr", "cy", "cz", "ee", "fi", "gr", "hu", "lv", "lt", "lu", "mt", "pl", "pt", "ro", "sk", "si"]);
const EMERGENCY_DEFAULT = "your local emergency number (112 works on mobile phones in most countries)";

async function lawPlace(loc) {
  const key = "odex.place." + (+loc.lat).toFixed(2) + "," + (+loc.lon).toFixed(2);
  const c = LS.get(key, null); if (c) return c;
  const r = await (await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=5&lat=${(+loc.lat).toFixed(4)}&lon=${(+loc.lon).toFixed(4)}`, { headers: { "Accept-Language": "en" } })).json();
  const a = r.address || {}, iso = a["ISO3166-2-lvl4"] || "";
  const p = { cc: (a.country_code || "").toLowerCase(), country: a.country || "", state: a.state || "", st: iso.startsWith("US-") ? iso.slice(3) : "" };
  if (p.cc) LS.set(key, p);
  return p;
}
// -> { where, lines: [[label, text]], url, sos }
async function lawHere() {
  const loc = savedLoc(); if (!loc) return null;
  let p; try { p = await lawPlace(loc); } catch (e) { return null; }
  if (!p || !p.cc) return null;
  if (p.cc === "us") {
    const si = await cached("states", "/api/states").catch(() => null);
    const plans = (si && si.plans) || {}, st = p.st, raw = plans[st] || "", pub = raw.endsWith("|public"), plan = raw.replace("|public", "");   // library: "|public" = government workers only
    const where = `${p.state || st}, United States`;
    const lines = [["Federal law", "The OSH Act and OSHA's regulations (29 CFR): the rules in ODEX."]];
    if (raw && !pub) lines.push(["State plan", `${p.state} runs its own OSHA-approved State Plan for private and public employers. Its rules must be at least as effective as federal OSHA and may be stricter or different: check the state plan's own rules.`]);
    else if (pub) lines.push(["State plan", `${p.state}'s OSHA-approved State Plan covers state and local government workers. Private employers are covered by federal OSHA.`]);
    else lines.push(["Who enforces", `Federal OSHA covers private employers in ${p.state || "this state"}. State and local government workers aren't covered by federal OSHA here.`]);
    lines.push(["Also", "Mining: MSHA. Federal agencies: 29 CFR 1960. Some states add their own licensing (electrical, plumbing, asbestos, cranes)."]);
    return { where, lines, url: plan || "https://www.osha.gov/stateplans", sos: "911" };
  }
  const c = COUNTRY_LAW[p.cc];
  const where = [p.state, p.country].filter(Boolean).join(", ");
  if (c) return { where, lines: [["Regulator", c[0]], ["Main law", c[1]], ["ODEX's U.S. rules", "ODEX's regulations are U.S. (OSHA). Here your country's law applies and takes priority; use ODEX's hazard, first-aid and planning tools alongside it."]], url: c[2], sos: c[3] };
  if (EU.has(p.cc)) return { where, lines: [["Law", "EU Framework Directive 89/391/EEC on safety and health at work, as put into your country's national law, enforced by the national labour inspectorate."], ["ODEX's U.S. rules", "Here your country's law applies and takes priority."]], url: "https://osha.europa.eu/", sos: "112" };
  return { where, lines: [["Law", "Your country's workplace safety law and labour inspectorate apply and take priority over ODEX's U.S. rules. The ILO's NATLEX database lists each country's laws."]], url: "https://natlex.ilo.org/", sos: EMERGENCY_DEFAULT };
}
function lawHereHtml(L, compact) {
  if (!L) return `<div class="muted f12">Set your site location (Weather or Natural hazards) and ODEX shows the safety law that applies there.</div>`;
  return `<div class="sb f13">Law where you are: ${esc(L.where)}</div>` + L.lines.map(([h, t]) => `<div class="f13"><b>${esc(h)}:</b> ${esc(t)}</div>`).join("") +
    `<div class="f13"><b>Emergency:</b> ${esc(L.sos)}</div>` + (compact ? "" : srcLink("The regulator's site", L.url));
}
// fills an element after the page draws
function lawHereSlot(compact) {
  const id = "lawhere" + Math.random().toString(36).slice(2, 7);
  setTimeout(async () => { const el = document.getElementById(id); if (!el) return; el.innerHTML = lawHereHtml(await lawHere().catch(() => null), compact); }, 0);
  return `<div id="${id}" class="muted f12">Checking the law where you are…</div>`;
}
