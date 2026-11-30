// ---------- Natural hazards for a location (owner 11/29) ----------
// "once a location is selected it provides information on the main page and in forms where it makes sense like jha and environmental on
// dangerous or endangered animal insect and reptile species for that area, add this as a tool too where you can drop a pin on a map or enter
// a location and get all information needed for natural environmental hazards"; "include medical first aid response information for all
// poisonous and venomous stuff"; "include plants that are dangerous"; "i want this to autopopulate based on location".
// Sources (all free and browser-allowed):
//   - dangerous wildlife / insects / reptiles / plants seen within 50 km: GBIF.org occurrence data (CC0 / CC BY), one faceted query;
//     the species list, hazards and first aid: wildlife.json (tools/wildlife.py; first aid = ODEX's summary of CDC / NIOSH guidance)
//   - federally listed (endangered / threatened) species, critical habitat, migratory birds, wetlands, refuges, field office: USFWS IPaC
//   - flood zone: FEMA National Flood Hazard Layer   - active alerts: National Weather Service
// The location is the one saved for weather (odex.wxLoc), so entering it once fills Home, the forms and this tool.
// Results are cached per location for 14 days. Never a substitute for a biologist's survey or an ESA consultation (said on screen).

ROUTES.nature = { f: natureScreen, t: () => "Natural hazards", gap: 8 };
let WILD = null;
const wildData = async () => WILD || (WILD = await (await fetch("wildlife.json")).json());
const NAT_FACET = { SPECIES: "speciesKey", GENUS: "genusKey", FAMILY: "familyKey", ORDER: "orderKey" };
const natKey = l => "odex.nat3." + (+l.lat).toFixed(2) + "," + (+l.lon).toFixed(2);

async function gbifNear(loc, W) {
  const fc = {};
  for (let i = 0; i < W.species.length; i += 60) {   // 11/29: chunks of 60 taxa per request (the family safety net made one URL too long)
    const q = new URLSearchParams({ limit: "0", geoDistance: `${(+loc.lat).toFixed(4)},${(+loc.lon).toFixed(4)},50km`, occurrenceStatus: "PRESENT", year: "1990,2100", facetLimit: "1000" });
    W.species.slice(i, i + 60).forEach(s => q.append("taxonKey", s.k));
    // wild records only: no zoo / ranch animals (LIVING_SPECIMEN) or fossils
    ["HUMAN_OBSERVATION", "MACHINE_OBSERVATION", "OBSERVATION", "PRESERVED_SPECIMEN", "MATERIAL_SAMPLE", "OCCURRENCE"].forEach(b => q.append("basisOfRecord", b));
    Object.values(NAT_FACET).forEach(f => q.append("facet", f));
    const d = await (await fetch("https://api.gbif.org/v1/occurrence/search?" + q)).json();
    (d.facets || []).forEach(f => { const m = fc[f.field] = fc[f.field] || {}; f.counts.forEach(c => { m[c.name] = Math.max(m[c.name] || 0, c.count); }); });
  }
  const field = r => ({ SPECIES: "SPECIES_KEY", GENUS: "GENUS_KEY", FAMILY: "FAMILY_KEY", ORDER: "ORDER_KEY" })[r] || "SPECIES_KEY";   // GBIF's facet names
  return W.species.map((s, i) => [i, ((fc[field(s.r)] || {})[String(s.k)]) || 0]).filter(x => x[1] >= 2);   // 2+ records, so one stray report doesn't list a species
}
async function ipacAt(loc) {
  const d = 0.005, lat = +loc.lat, lon = +loc.lon;
  const poly = { type: "Polygon", coordinates: [[[lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d], [lon - d, lat - d]]] };
  const r = await (await fetch("https://ipac.ecosphere.fws.gov/location/api/resources", { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ "location.footprint": JSON.stringify(poly), timeout: 10, apiVersion: "1.0.0", includeOtherFwsResources: true, includeCrithabGeometry: false }) })).json();
  const R = r.resources || {};
  const listed = Object.values(R.populationsBySid || {}).map(x => { const p = x.population || {};
    return { n: p.optionalCommonName || p.shortName, s: p.optionalScientificName, st: p.listingStatusName, g: p.groupName, u: p.speciesProfileUrl, ch: !!x.crithabInFootprint }; });
  const fo = (R.fieldOffices || [])[0];
  return { listed, crit: (R.crithabs || []).length, birds: (R.migbirds || []).map(b => (b.phenologySpecies || {}).commonName).filter(Boolean),
    wet: [...new Set(((R.wetlands || {}).items || []).map(w => (w.attributes || {}).WETLAND_TYPE).filter(Boolean))],
    refuges: ((R.refuges || {}).items || []).length, office: fo ? `${fo.officeName}, ${fo.formattedPhone || ""}` : "" };
}
async function floodAt(loc) {
  const u = "https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query?" + new URLSearchParams({ geometry: `${loc.lon},${loc.lat}`,
    geometryType: "esriGeometryPoint", inSR: "4326", spatialRel: "esriSpatialRelIntersects", outFields: "FLD_ZONE,ZONE_SUBTY,SFHA_TF", returnGeometry: "false", f: "json" });
  const a = ((await (await fetch(u)).json()).features || [])[0];
  return a ? { z: a.attributes.FLD_ZONE, sub: a.attributes.ZONE_SUBTY || "", sfha: a.attributes.SFHA_TF === "T" } : { z: "", none: true };
}
async function alertsAt(loc) {
  const d = await (await fetch(`https://api.weather.gov/alerts/active?point=${(+loc.lat).toFixed(4)},${(+loc.lon).toFixed(4)}`)).json();
  return [...new Set((d.features || []).map(f => f.properties.headline).filter(Boolean))];
}
async function natHazards(loc, force) {
  const k = natKey(loc), c = LS.get(k, null);
  if (c && !force && Date.now() - c.t < 14 * 864e5) return c;
  const W = await wildData();
  const [g, i, f, a] = await Promise.allSettled([gbifNear(loc, W), ipacAt(loc), floodAt(loc), alertsAt(loc)]);
  const r = { t: Date.now(), at: loc.label || "", lat: +loc.lat, lon: +loc.lon, near: g.status === "fulfilled" ? g.value : null,
    ipac: i.status === "fulfilled" ? i.value : null, flood: f.status === "fulfilled" ? f.value : null, alerts: a.status === "fulfilled" ? a.value : [] };
  if (r.near || r.ipac) LS.set(k, r);
  return r;
}
const NAT_COL = ["", "#FFD60A", "#FF8A00", "#E53935"];
function natDedupe(list) {
  return list.filter(b => { const kids = list.filter(x => x !== b && (x.up || []).includes(b.k)); if (!kids.length) return true;
    const sum = kids.reduce((t, x) => t + x.cnt, 0); if (sum >= b.cnt * 0.9) return false;
    b.n = "Other " + b.n.charAt(0).toLowerCase() + b.n.slice(1); b.cnt -= sum; return true; });   // keep the rest as "Other ..."
}
const natSpecies = (r, W) => natDedupe((r.near || []).map(([i, n]) => Object.assign({ cnt: n }, W.species[i]))).sort((a, b) => b.lvl - a.lvl || b.cnt - a.cnt);

// short lines for forms and the PDF (Reports.kt natureLine prints "_nat")
async function natLines(r) {
  const W = await wildData(), L = [], sp = natSpecies(r, W);
  if (sp.length) for (const g of ["Reptile", "Spider", "Scorpion", "Insect", "Mammal", "Bird", "Amphibian", "Plant", "Marine"]) {
    const x = sp.filter(s => s.g === g); if (x.length) L.push(`${g === "Insect" ? "Insects & ticks" : g + "s"}: ${x.map(s => s.n).join(", ")}`);
  }
  if (sp.length) {   // the first aid itself travels with the form, one line per kind of injury (owner 11/29)
    const FA_T = { snake: "Snakebite", coral: "Coral snake bite", lizard: "Gila monster bite", widow: "Black widow bite", recluse: "Brown recluse bite", scorpion: "Scorpion sting",
      sting: "Bee / wasp sting", fireant: "Fire ant stings", tick: "Tick bite", mosquito: "Mosquito bites", caterpillar: "Caterpillar sting", kissing: "Kissing bug bite",
      contact: "Poison ivy / oak / sumac", photo: "Hogweed / wild parsnip sap", ingest: "Poisonous plant eaten", nettle: "Nettle sting", spines: "Spines / thorns",
      pollen: "Pollen / asthma", attack: "Large animal attack", rabies: "Possible rabies (bat, raccoon, skunk)", jelly: "Jellyfish / man o' war sting", spine: "Stingray / lionfish spine", gator: "Alligator / crocodile" };
    for (const k of [...new Set(sp.map(s => s.fa))]) if (W.fa[k]) L.push(`FIRST AID, ${FA_T[k] || k}: ${W.fa[k].join(" ")}`);
    L.push(W.poison + ". Serious signs: call 911. Full cards: ODEX Tools > Natural hazards.");
  }
  if (r.ipac) {
    if (r.ipac.listed.length) L.push("Federally listed species that may be present (USFWS IPaC): " + r.ipac.listed.map(s => `${s.n} (${s.st})`).join(", ") + ". Before clearing, tree cutting or ground disturbance, check with USFWS" + (r.ipac.office ? ": " + r.ipac.office : "") + ".");
    if (r.ipac.crit) L.push(`Critical habitat in the area (${r.ipac.crit}): ESA consultation may be required.`);
    if (r.ipac.birds.length) L.push(`Migratory birds of concern (${r.ipac.birds.length}): check for active nests before clearing or demolition (Migratory Bird Treaty Act).`);
    if (r.ipac.wet.length) L.push("Mapped wetlands / water: " + r.ipac.wet.join(", ") + ". Keep sediment and spills out; permits may apply (Clean Water Act 404).");
  }
  if (r.flood && r.flood.z) L.push(`FEMA flood zone ${r.flood.z}${r.flood.sfha ? " (Special Flood Hazard Area)" : ""}.` + (r.flood.sfha ? " FIRST AID / RESPONSE: " + hazAidByTag("FLOOD") : ""));
  (r.alerts || []).forEach(a => L.push("ALERT: " + a));
  hazAid(r.alerts).forEach(a => L.push("FIRST AID / RESPONSE: " + a));
  return L;
}
// forms: JHA, plans, permits, inspections and environmental forms get the natural hazards of the saved location (autopopulated, once per form)
const NAT_FORMS = /^(jha|risk|eewp|tpl:(plan-|permit-|insp-swppp|insp-msgp|insp-spcc|insp-dewater|log-swppp|inc-spill|insp-site|insp-hw))/;
async function natFill(d, key) {
  if (d._nat || d._natAsked || !NAT_FORMS.test(key || "")) return false;
  const loc = savedLoc(); if (!loc) return false;
  d._natAsked = true;
  try { const r = await natHazards(loc); const lines = await natLines(r); if (!lines.length) return false; d._nat = { at: r.at, lines }; return true; }
  catch (e) { console.warn("nature", e); return false; }
}

// one species card: hazard, where, first aid
function natSpeciesCard(s, W, open) {
  const id = "ns" + s.k, col = NAT_COL[s.lvl];
  return `<div class="panel" style="border-left:5px solid ${col};padding:10px 12px"><div class="row click" onclick="${on(() => { const e = $("#" + id); e.style.display = e.style.display === "none" ? "block" : "none"; })}">` +
    hzPhoto("sp:" + s.s, { t: s.n, why: s.note, aid: W.fa[s.fa] }) + `<div class="grow" style="margin-left:10px"><div class="b">${esc(s.n)} <span class="muted f11"><i>${esc(s.s)}</i></span></div><div class="f11" style="color:${col}">${["", "Caution", "Dangerous", "Very dangerous"][s.lvl]} · ${esc(s.g)}${s.cnt ? ` · ${s.cnt.toLocaleString("en-US")} records within 50 km` : ""}</div></div>${ic("medical_services", "arc")}</div>` +
    `<div id="${id}" style="display:${open ? "block" : "none"};margin-top:6px"><div class="f13">${esc(s.note)}</div><div class="b f12" style="color:#FF6B6B;margin-top:6px">FIRST AID</div>` +
    (W.fa[s.fa] || []).map(l => `<div class="f13">• ${esc(l)}</div>`).join("") + `<div class="muted f11" style="margin-top:4px">${esc(W.poison)} · 911 for serious signs</div></div></div>`;
}
function natSplitHtml(sp, W, full) {
  const row = list => full ? list.map(s => natSpeciesCard(s, W)).join("")
    : `<div class="f13" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:4px 12px">${list.slice(0, 10).map(s => `<div class="row" style="gap:6px;align-items:center;min-width:0">${hzPhoto("sp:" + s.s, { t: s.n, why: s.note, aid: W.fa[s.fa] }, 24) || `<span style="color:${NAT_COL[s.lvl]}">●</span>`}<span class="one" style="min-width:0">${esc(s.n)}</span></div>`).join("")}${list.length > 10 ? `<div class="muted">+${list.length - 10} more</div>` : ""}</div>`;
  const wild = sp.filter(s => s.g !== "Plant"), plants = sp.filter(s => s.g === "Plant");
  const top = full ? 6 : 5;   // the most dangerous / most recorded first; everything else one tap away
  const part = (list, t) => list.length ? `<div class="sb f13" style="margin-top:6px">${t} (${list.length})</div>` +
    (full ? row(list.slice(0, top)) : `<div class="f13" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:4px 12px">${list.slice(0, top).map(s => `<div class="row" style="gap:6px;align-items:center;min-width:0">${hzPhoto("sp:" + s.s, { t: s.n, why: s.note, aid: W.fa[s.fa] }, 24) || `<span style="color:${NAT_COL[s.lvl]}">●</span>`}<span class="one" style="min-width:0">${esc(s.n)}</span></div>`).join("")}</div>`) +
    (list.length > top ? `<details><summary class="arc f13" style="cursor:pointer;margin:4px 0">Show all ${list.length}</summary><div style="max-height:420px;overflow:auto;display:flex;flex-direction:column;gap:6px;padding-right:4px">${list.slice(top).map(s => natSpeciesCard(s, W)).join("")}</div></details>` : "") : "";
  return part(wild, "Wildlife: animals, reptiles, insects, spiders, marine") + part(plants, "Plants");
}
function natSummaryHtml(r, W, full, fits) {
  const sp = natSpecies(r, W).filter(s => !fits || fits(s)), ip = r.ipac;
  let h = "";
  if (r.alerts && r.alerts.length) h += r.alerts.map(a => `<div class="warn">⚠ ${esc(a)}</div>`).join("") + natAidHtml(hazAid(r.alerts));
  h += `<div class="label">Natural hazards nearby: wildlife and plants</div>`;
  h += r.near == null ? `<div class="muted">Wildlife records couldn't be loaded (no connection?). Try again.</div>`
    : sp.length ? natSplitHtml(sp, W, full)
    : `<div class="muted">None of ODEX's ${W.species.length} dangerous species have records within 50 km. That doesn't prove they're absent.</div>`;
  h += `<div class="label">Protected species & habitat (USFWS)</div>`;
  if (!ip) h += `<div class="muted">The USFWS service didn't answer. Try again later, or use ipac.ecosphere.fws.gov.</div>`;
  else {
    h += ip.listed.length ? ip.listed.map(s => `<div class="f13">• <b>${esc(s.n)}</b> <span class="muted">(${esc(s.st)}${s.ch ? ", critical habitat here" : ""})</span>${full && s.u ? ` <a href="${esc(s.u)}" target="_blank" rel="noopener">profile</a>` : ""}</div>`).join("")
      : `<div class="f13">No federally listed species flagged for this spot.</div>`;
    if (ip.crit) h += `<div class="f13">Critical habitat areas: ${ip.crit}</div>`;
    if (ip.birds.length) h += `<div class="f13">Migratory birds of concern: ${ip.birds.length}${full ? ": " + esc(ip.birds.join(", ")) : ""}. Check for active nests before clearing.</div>`;
    if (ip.wet.length) h += `<div class="f13">Mapped wetlands / water: ${esc(ip.wet.join(", "))}</div>`;
    if (ip.office && full) h += `<div class="muted f12">USFWS field office: ${esc(ip.office)}</div>`;
  }
  if (r.flood) h += `<div class="label">Flood</div><div class="f13">${r.flood.z ? `FEMA flood zone <b>${esc(r.flood.z)}</b>${r.flood.sfha ? " · Special Flood Hazard Area" : ""}` : "No FEMA flood zone mapped at this spot."}</div>` + (r.flood.sfha ? natAidHtml([hazAidByTag("FLOOD")]) : "");
  return h;
}
// Home: a compact card for the saved location (fills in after the page shows)
async function natCard() {
  const loc = savedLoc(); if (!loc) return "";
  setTimeout(async () => { const el = $("#natcard"); if (!el) return;
    try { const r = await natHazards(loc), W = await wildData(); el.innerHTML = natSummaryHtml(r, W, false) + textBtn("First aid & details", () => go("nature")); }
    catch (e) { el.innerHTML = `<div class="muted">Couldn't load natural hazards.</div>`; } }, 0);
  return panel(`<div class="row"><span class="sb grow">${ic("forest", "arc")} Natural hazards · ${esc(loc.label || "your location")}</span></div><div id="natcard" class="muted f13">Loading wildlife, plants and protected species…</div>`, () => go("nature"));
}
// Tools > Natural hazards: drop a pin or type a place; full species cards with first aid
async function natureScreen() {
  const W = await wildData(); let loc = savedLoc();
  main().innerHTML = `<div class="muted f13">Drop a pin or search a place. Uses the same location as weather, so your forms fill in too.</div>` +
    `<div class="row" style="gap:6px">${tf({ id: "natq", label: "City, address or ZIP", icon: "search", value: "" })}${textBtn("Find", () => natFind())}</div>` +
    `<div id="natmap" style="height:260px;border-radius:12px;margin:6px 0"></div><div id="natout"></div>` +
    `<div class="muted f11">${esc(W.source)} Protected species: U.S. Fish & Wildlife Service IPaC. Flood: FEMA NFHL. Alerts: National Weather Service. ` +
    `For planning and safety awareness only: not a biological survey, an ESA consultation or medical advice. Emergencies: 911.</div>`;
  const m = L.map("natmap").setView(loc ? [loc.lat, loc.lon] : [39.5, -98.35], loc ? 10 : 4);
  L.Icon.Default.imagePath = "leaflet/images/";
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap contributors" }).addTo(m);
  let pin = loc ? L.marker([loc.lat, loc.lon]).addTo(m) : null;
  const show = async (l, force) => {
    loc = l; LS.set("odex.wxLoc", l);   // the one saved location: weather, forms and this tool
    if (pin) pin.setLatLng([l.lat, l.lon]); else pin = L.marker([l.lat, l.lon]).addTo(m);
    $("#natout").innerHTML = `<div class="muted">Checking wildlife, plants, protected species and flood zone…</div>`;
    const r = await natHazards(l, force), j = await myTradeJob().catch(() => null);
    const forMe = j && sessionStorage.getItem("odexNatMine") !== "0", X = j ? tradeExposure(j) : null;
    $("#natout").innerHTML = `<div class="sb">${esc(l.label || `${(+l.lat).toFixed(4)}, ${(+l.lon).toFixed(4)}`)}</div>` +
      (j ? `<div class="chips wrap">${chip((forMe ? "" : "✓ ") + "All species", () => { sessionStorage.setItem("odexNatMine", "0"); show(l); })}${chip((forMe ? "✓ " : "") + "For my trade: " + j.t, () => { sessionStorage.setItem("odexNatMine", "1"); show(l); })}</div>` : "") +
      natSummaryHtml(r, W, true, forMe ? s => speciesFits(s, X) : null) +
      textBtn("Refresh", () => show(l, true));
  };
  m.on("click", e => show({ lat: +e.latlng.lat.toFixed(5), lon: +e.latlng.lng.toFixed(5), label: `Pin ${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}` }));
  window.natFind = async () => {
    const q = $("#natq").value.trim(); if (!q) return;
    try { const g = await townToPoint(q);   // the weather picker's geocoder (weather.js)
      m.setView([g[0], g[1]], 11); show({ lat: +(+g[0]).toFixed(5), lon: +(+g[1]).toFixed(5), label: g[2] || q });
    } catch (e) { $("#natout").innerHTML = `<div class="muted">${esc(e.message || "Place not found.")} Try a city and state, or drop a pin.</div>`; }
  };
  if (loc) show(loc);
}

function natAidHtml(lines) { return (lines || []).map(a => `<div class="f13 row" style="border-left:3px solid #E53935;padding-left:8px;margin:4px 0;gap:8px;align-items:flex-start">${aidPhoto(a)}<div><b>First aid / response:</b> ${esc(a)}</div></div>`).join(""); }

// ---------- natural hazards by trade (owner 11/29: "integrate the natural hazards that would occur for each trade or job the same way that
// you have with the SDS items"). Like chemicals by industry: each trade gets exposure tags from its category, industry, hazards and title;
// each species and weather hazard says which exposures meet it. Trade page: "Natural hazards on this job" (near the saved site when there is
// one); Natural hazards map: a "For my trade" filter.
const NAT_EXPO = { out: "Outdoors", brush: "Brush & vegetation", height: "Heights & structures", water: "Water & marine", under: "Crawlspaces, vaults & storage", remote: "Remote & wildlife country" };
function tradeExposure(j) {
  const t = (j.t + " " + (j.a || []).join(" ")).toLowerCase(), tr = j.tr || [], i = j.i || [], X = new Set();
  const h = tr.includes("*") ? [] : (j.h || []);   // general trades carry a default hazard list (heat, cold...): judge them by title and industry
  const has = (arr, re) => arr.some(x => re.test(x));
  if (h.some(k => ["heat", "cold", "traffic", "caveins", "powerline", "drowning"].includes(k)) || has(tr, /utility|telecom|crane|excavat|roofing|marine|blast|wind|environment/i) ||
      (has(i, /agri|forest|oil|mining|utilit|construction/i) && /field|outdoor|site|line|road|pav|survey|land|farm|fenc|ground|pipe|tower|roof|crane|operator|labor|excavat|concrete|iron|mason|solar|wind/.test(t))) X.add("out");
  if (/landscap|arbor|tree|forest|logg|vegetat|right[- ]of[- ]way|survey|fenc|farm|ranch|agri|park|ground|garden|mow|clearance|wildland|environment|biolog|pipeline|line(man|worker)|locat|solar|wind|rail|road|pest|exterminat/.test(t) ||
      has(tr, /environment|excavat|utility|wind/i)) X.add("brush");
  if (has(tr, /roofing|telecom|wind|steel/i) || (X.has("out") && h.some(k => ["fall6", "scaffold"].includes(k)))) X.add("height");   // indoor ladders don't count
  if (h.includes("drowning") || h.includes("diving") || has(tr, /marine/i) || /marine|dock|diver|fish|boat|port|offshore|dredg|bridge|wastewater|sewer|water|lifeguard|ship/.test(t)) X.add("water");
  if (h.includes("confined") || has(tr, /mechanical|confined|demolition|excavat/i) || /crawl|vault|pest|exterminat|plumb|hvac|electrician|insulat|demol|warehouse|locator|meter|maint|janitor|custod|mover/.test(t)) X.add("under");
  if (has(i, /oil|mining|forest|utilit|agri/i) || /survey|forest|logg|ranch|pipeline|wildland|line(man|worker)|geolog|biolog|seismic|guide/.test(t)) X.add("remote");
  if (["brush", "water", "remote", "height"].some(k => X.has(k))) X.add("out");   // these are at least partly outside; crawlspaces alone can be indoor
  return X;
}
function SPECIES_EXPO(s) {
  const f = s.fa, g = s.g;
  if (g === "Marine" || f === "gator" || f === "boxjelly" || f === "paralytic") return ["water"];
  if (g === "Plant") return ["brush"];
  if (f === "attack") return ["remote"];
  if (f === "rabies") return ["under", "remote", "out"];
  if (["snake", "coral", "elapid", "lizard"].includes(f)) return ["brush", "under", "out"];
  if (["widow", "recluse", "scorpion", "spider", "funnel", "centipede", "kissing"].includes(f)) return ["under", "brush"];
  if (f === "sting") return ["height", "brush", "out"];
  if (["fireant", "tick", "vector", "mosquito", "caterpillar", "blister"].includes(f)) return ["brush", "out"];
  if (f === "toxskin") return ["brush", "water"];
  return ["out"];
}
const speciesFits = (s, X) => SPECIES_EXPO(s).some(e => X.has(e));
async function myTradeJob() { const m = typeof myTrade === "function" && myTrade(); if (!m) return null; const M = await certMeta(); return (M.jobs || []).find(x => x.t === m.t) || null; }

// trade page section; fills in after the page draws (wildlife records need the network)
function natTradeSlot(j) {
  const X = tradeExposure(j);
  setTimeout(async () => {
    const el = document.getElementById("nattrade"); if (!el) return;
    const W = await wildData(), loc = savedLoc();
    if (!X.size) { el.innerHTML = `<div class="muted f13">Mostly indoor work: few natural hazards. Spiders and scorpions in storage areas, and weather on the way to work, still apply.</div>`; return; }
    let h = `<div class="chips wrap">${[...X].map(k => `<span class="chip">${esc(NAT_EXPO[k])}</span>`).join("")}</div>`;
    if (loc) {
      try { const r = await natHazards(loc), sp = natSpecies(r, W).filter(s => speciesFits(s, X));
        h += `<div class="muted f12">Recorded within 50 km of ${esc(loc.label || "your site")} that this work runs into${sp.length ? ` (${sp.length})` : ""}:</div>` +
          (sp.length ? natSplitHtml(sp, W, true) : `<div class="muted f13">None of ODEX's ${W.species.length} dangerous species have records nearby. That doesn't prove they're absent.</div>`) +
          natAidHtml(hazAid(r.alerts));
      } catch (e) { h += `<div class="muted">Couldn't load wildlife records (no connection?).</div>`; }
    } else {
      const fit = W.species.filter(s => speciesFits(s, X)).sort((a, b) => b.lvl - a.lvl);
      const ex = [...fit.filter(s => s.g !== "Plant").slice(0, 6), ...fit.filter(s => s.g === "Plant").slice(0, 4)];   // both groups (owner 11/29)
      h += `<div class="muted f12">Examples worldwide (set your site to see what actually lives there):</div>` + natSplitHtml(ex, W, true);
    }
    if (X.has("out")) h += `<div class="muted b f12" style="margin-top:6px">Weather on this job</div>` +
      ["HEAT", "COLD", "LIGHTNING", ...(X.has("height") ? ["WIND"] : []), ...(X.has("water") ? ["FLOOD"] : []), ...((X.has("brush") || X.has("remote")) ? ["SMOKE"] : [])].map(t => natAidHtml([hazAidByTag(t)])).join("");
    h += `<div class="btns">${textBtn(loc ? "Open the natural hazards map" : "Set your site location", () => go("nature"))}</div>`;
    el.innerHTML = h;
  }, 0);
  return `<div id="nattrade" class="muted f13">Loading natural hazards for this work…</div>`;
}
