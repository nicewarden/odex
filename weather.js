// ======================= weather for the form's day (owner 11/27) =======================
// "for jha and other forms where weather would be useful or required ... automatically get the weather for that day and auto fill the form
// with it even for printed versions, have it ask if youd like to pick a pin on the map or enter a town".
// Same as the app's Weather.kt: National Weather Service (api.weather.gov, U.S. government, public domain) forecast periods for the form's
// date + active alerts. A typed town goes through OpenStreetMap's Nominatim place search (occasional lookups a person asks for, credited
// "© OpenStreetMap contributors", as its usage policy requires). Saved in the form (_wx), so it prints in the PDF.
"use strict";
const WX_FORMS = ["jha", "risk", "eewp", "inv"], WX_CATS = ["permit", "inspect", "incident", "plan", "jha"];
async function wxEligible(key) { if (WX_FORMS.includes(key)) return true; const e = (await catalog()).find(x => x.key === key); return !!e && WX_CATS.includes(e.cat); }
async function nwsForecast(lat, lon, date) {
  const p = `${(+lat).toFixed(4)},${(+lon).toFixed(4)}`;
  const pt = await (await fetch(`https://api.weather.gov/points/${p}`)).json();
  if (!pt.properties) throw new Error("The National Weather Service covers U.S. locations only.");
  const rel = (pt.properties.relativeLocation || {}).properties || {};
  const place = [rel.city, rel.state].filter(Boolean).join(", ");
  const fc = await (await fetch(pt.properties.forecast)).json();
  let alerts = [];
  try { alerts = [...new Set(((await (await fetch(`https://api.weather.gov/alerts/active?point=${p}`)).json()).features || []).map(f => f.properties.headline || f.properties.event).filter(Boolean))]; } catch (e) {}
  const periods = (fc.properties || {}).periods || [];
  let day = periods.filter(x => String(x.startTime).startsWith(date)); if (!day.length) day = periods.slice(0, 2);
  const lines = day.map(x => { const pop = x.probabilityOfPrecipitation && x.probabilityOfPrecipitation.value;
    return `${x.name}: ${x.temperature}°${x.temperatureUnit}, wind ${x.windSpeed} ${x.windDirection}, ${x.shortForecast}` + (pop != null ? `, ${pop}% chance of rain/snow` : ""); });
  const temps = day.map(x => x.temperature).filter(t => typeof t === "number");
  const flags = [temps.some(t => t >= 80) && "heat", temps.some(t => t <= 40) && "cold", temps.some(t => t <= 32) && "freezing", ...alerts.map(a => a.toLowerCase())].filter(Boolean).join(" ");
  return { date: day.length ? String(day[0].startTime).slice(0, 10) : date, at: place, lines, alerts, flags };
}
async function townToPoint(town) {
  const r = await (await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(town), { headers: { "Accept-Language": "en" } })).json();
  if (!r.length) throw new Error(`Couldn't find "${town}". Try a street address, a city and state, or a postcode.`);
  return [+r[0].lat, +r[0].lon, r[0].display_name.split(",").slice(0, 2).join(",")];
}
function pinPicker() {   // a small map to drop a pin; resolves [lat, lon] or null
  return new Promise(res => {
    const p0 = LS.get("odexPin", null);
    let pick = p0 ? [p0.lat, p0.lon] : null;
    const bg = dialog("Drop a pin for the weather", `<div id="wxmap" style="height:340px;border-radius:12px"></div><div class="muted f11" id="wxpin">Tap the map where the work is. Map data © OpenStreetMap contributors.</div>`,
      [["Cancel", () => res(null)], ["Use this pin", () => res(pick)]]);
    setTimeout(() => {
      if (!window.L) return;
      const m = L.map(bg.querySelector("#wxmap")).setView(pick || [39.5, -98.35], pick ? 13 : 4);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap contributors" }).addTo(m);
      L.Icon.Default.imagePath = "leaflet/images/";
      let mk = pick ? L.marker(pick).addTo(m) : null;
      m.on("click", e => { pick = [e.latlng.lat, e.latlng.lng]; mk ? mk.setLatLng(e.latlng) : (mk = L.marker(e.latlng).addTo(m));
        bg.querySelector("#wxpin").textContent = `📍 ${pick[0].toFixed(5)}, ${pick[1].toFixed(5)}`; });
      setTimeout(() => m.invalidateSize(), 150);
    }, 50);
  });
}
// the work location, asked once and then used everywhere (owner 11/27: "once you enter a location you dont have to do it anymore")
const savedLoc = () => LS.get("odex.wxLoc", null);
async function weatherAt(loc, date) {
  const w = await nwsForecast(loc.lat, loc.lon, date);
  w.key = `${date}|${(+loc.lat).toFixed(3)},${(+loc.lon).toFixed(3)}`; w.ll = `${(+loc.lat).toFixed(5)}, ${(+loc.lon).toFixed(5)}`; if (!w.at) w.at = loc.label || "";
  return w;
}
// the saved location's forecast without asking; asks only the first time (or when force = "change location")
async function askWeather(date, force) {
  const loc = savedLoc();
  if (loc && !force) { try { return await weatherAt(loc, date); } catch (e) { dialog("Weather", esc(e.message || "Couldn't get the weather."), [["OK", null]]); return null; } }
  return askWhere(date);
}
function askWhere(date) {
  return new Promise(res => {
    const run = async how => {
      try {
        let pt = null, label = "";
        if (how === "pin") pt = await pinPicker();
        else if (how === "gps") pt = await new Promise(r => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => r([p.coords.latitude, p.coords.longitude]), () => r(null), { timeout: 10000 }) : r(null));
        else if (how === "town") {
          const t = await new Promise(r => { const b = dialog("Town for the weather", tf({ id: "wxtown", label: "Town, state (e.g. Joplin, MO)" }), [["Cancel", () => r("")], ["Get weather", () => r(b.querySelector("#wxtown").value)]]);
            setTimeout(() => b.querySelector("#wxtown").focus(), 50); });
          if (!t.trim()) return res(null);
          const g = await townToPoint(t); pt = [g[0], g[1]]; label = g[2];
        }
        if (!pt) return res(null);
        const loc = { lat: pt[0], lon: pt[1], label };
        const w = await weatherAt(loc, date);
        loc.label = label || w.at; LS.set("odex.wxLoc", loc);   // remembered for every form from now on
        res(w);
      } catch (e) { dialog("Weather", esc(e.message || "Couldn't get the weather."), [["OK", null]]); res(null); }
    };
    dialog("Where is the work?", `<div class="f13">ODEX fills in the National Weather Service forecast on your forms (it prints in the PDF). Pick the work location once; every form uses it after that. You can change it any time from a form's weather line.</div>`,
      [["Pick a pin on the map", () => run("pin")], ["Enter a town", () => run("town")], ["Use my location", () => run("gps")], ["Not now", () => res(null)]]);
  });
}
// local date (toISOString is UTC: in the evening it is already tomorrow)
const localToday = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
const formDate = d => (d.date && /^\d{4}-\d{2}-\d{2}$/.test(d.date)) ? d.date : localToday();
// asked once per form, right after it opens (JHA, risk, EEWP, investigation, permits, inspections, incidents, plans)
// measured rain, last 24 hours, at the nearest NWS observation station (EPA CGP 4.7.1: "rain gauge or weather station readings that triggered
// the inspection"). Sums the hourly precipitation the station reports; returns null when the station reports none.
async function nwsRain24(lat, lon) {
  const pt = await (await fetch(`https://api.weather.gov/points/${(+lat).toFixed(4)},${(+lon).toFixed(4)}`)).json();
  const sts = await (await fetch(pt.properties.observationStations)).json();
  const st = (sts.features || [])[0]; if (!st) return null;
  const id = st.properties.stationIdentifier, start = new Date(Date.now() - 24 * 3600e3).toISOString();
  const obs = await (await fetch(`https://api.weather.gov/stations/${id}/observations?start=${encodeURIComponent(start)}`)).json();
  const hours = new Map();
  for (const f of obs.features || []) { const v = (f.properties.precipitationLastHour || {}).value; if (v == null) continue;
    const h = f.properties.timestamp.slice(0, 13); hours.set(h, Math.max(hours.get(h) || 0, v)); }
  if (!hours.size) return { id, name: st.properties.name, inches: null };
  const mm = [...hours.values()].reduce((a, b) => a + b, 0);
  return { id, name: st.properties.name, inches: Math.round(mm / 25.4 * 100) / 100 };
}
async function rainFill(d) {
  if (F.form.key !== "tpl:insp-swppp" || String(d.rain || "").trim()) return false;
  const loc = savedLoc(); if (!loc) return false;
  try {
    const r = await nwsRain24(loc.lat, loc.lon); if (!r) return false;
    const when = new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
    d.rain = r.inches == null ? `NWS station ${r.id} (${r.name}): no hourly rain reported in the 24 hours before ${when}. Check your site rain gauge.`
      : `NWS station ${r.id} (${r.name}): ${r.inches.toFixed(2)} in of rain in the 24 hours before ${when}` +
        (r.inches >= 0.25 ? ". 0.25 in or more: a storm-event inspection is due within 24 hours (CGP 4.2.2)." : ". Under the 0.25 in storm trigger.");
    return true;
  } catch (e) { console.warn("rain", e); return false; }
}
async function formWeatherPrompt() {
  const d = F.data;
  if (await rainFill(d)) changed(true);
  if (window.natFill && await natFill(d, F.form.key)) changed(true);   // 11/29: natural hazards of the saved location
  if (d._wx) { if (wxAutofill(d)) changed(true); return; }
  if (d._wxAsked || !(await wxEligible(F.form.key))) return;
  d._wxAsked = true; changed(false);
  const w = await askWeather(formDate(d));
  if (w) { d._wx = w; wxAutofill(d); changed(true); }
}
// weather line: "Update" re-reads the forecast for the saved place; "Change location" picks a new one (and remembers it)
async function getWeather(force) { const w = await askWeather(formDate(F.data), force); if (w) { F.data._wx = w; wxAutofill(F.data); changed(true); } }

// ---------- fill what the weather can fill (owner 11/27: "automatically fill what it can for said plan based on known knowledge about that
// plan and the current conditions ... for all forms where it can be"). Only empty boxes; nothing typed is overwritten. Guidance values
// are OSHA / NIOSH (public domain): heat index bands from the OSHA-NIOSH Heat Safety Tool; NIOSH cold-stress and heat-stress criteria.
function wxAutofill(d) {
  const w = d._wx; if (!w) return false;
  const t = F.template, flds = t ? t.secs.flatMap(s => s.f) : [];
  const temps = (w.lines || []).map(l => +(l.match(/: (-?\d+)°/) || [])[1]).filter(n => !isNaN(n));
  const hi = temps.length ? Math.max(...temps) : null, lo = temps.length ? Math.min(...temps) : null;
  const winds = (w.lines || []).map(l => (l.match(/wind ([^,]+)/) || [])[1]).filter(Boolean);
  const sky = (w.lines || []).map(l => l.split(", ").slice(2).join(", ")).filter(Boolean);
  const when = `${w.date}${w.at ? ", " + w.at : ""}`;
  w.aid = hazAid(w.alerts, hi, lo);   // first aid for the forecast's heat / cold and every alert (printed by Reports.kt)
  const summary = `Forecast ${when}: ${hi != null ? `high ${hi}°F` : ""}${lo != null && lo !== hi ? `, low ${lo}°F` : ""}${winds.length ? `; wind ${winds.join(" / ")}` : ""}${sky.length ? `; ${sky[0]}` : ""}` +
    ((w.alerts || []).length ? `. Alerts: ${w.alerts.join("; ")}` : "") + " (National Weather Service)";
  let n = 0;
  const put = (k, v) => { if (v && !String(d[k] ?? "").trim()) { d[k] = v; n++; } };
  const key = F.form.key.replace("tpl:", "");
  // plan-specific: what the plan needs, from the forecast + OSHA / NIOSH guidance
  if (key === "plan-heat") {
    put("trigger", `Heat index 80°F or higher (OSHA-NIOSH Heat Safety Tool): extra water, shade and rest; 91°F+ adds scheduled breaks and a buddy system; 103°F+ high risk. ${summary}`);
    put("monitor", "Site supervisor reads the heat index at the start of the shift and every 2 hours (OSHA-NIOSH Heat Safety Tool app or NWS forecast) and tells the crew the level.");
    put("breaks", "Under 91°F: water every 15-20 min, rest in shade as needed. 91-103°F: 15-min shade breaks every hour, 1 cup (8 oz) of water every 15-20 min. 103-115°F: 15-min breaks every 30-45 min, move heavy work to early hours. Over 115°F: stop non-essential work. New and returning workers acclimatize over 7-14 days (start at 20% of a full day).");
    put("cooling", "Cold-water / ice-water immersion tub ready on site; ice, cold wet towels and shade at the cooling station. Heat stroke: call 911 and cool immediately.");
  }
  if (key === "plan-cold") put("trigger", `Air temperature 40°F or below, wind chill 32°F or below, or any wet work in the cold (NIOSH cold stress). ${summary}`);
  if (key === "inc-heatcold") put("temp", summary);
  if (key === "permit-wind" || key === "permit-critical-lift") { put("wind_now", `Forecast wind ${winds.join(" / ") || "n/a"} (${when}). Check the anemometer before lifting / climbing.`); put("wind", `Forecast ${winds.join(" / ") || "n/a"} (${when})`); }
  if (key === "plan-lift" || key === "permit-critical-lift") put("weather", summary);
  // any form: boxes that ask for the weather, forecast or conditions
  for (const f of flds) {
    if (!["text", "long"].includes(f.k)) continue;
    const l = (f.l || "").toLowerCase();
    if (/weather|forecast|conditions/.test(l) && !/limit/.test(l)) put(f.id, summary);
    else if (/temperature/.test(l)) put(f.id, summary);
  }
  // the work location, if the form asks and it's still empty
  const loc = savedLoc();
  if (loc && loc.label) { if (flds.some(f => f.id === "location")) put("location", loc.label); if (WX_FORMS.includes(F.form.key) && F.form.key !== "inv") put("location", loc.label); }
  return n > 0;
}
// blank JHA to print, with the weather for today when wanted
async function printBlankJha() {
  const doc = blankJha();
  const w = await askWeather(localToday());   // the saved location; asks only the first time
  if (w) doc.blocks.splice(0, 0, { k: "h", t: "Weather" + (w.at ? " · " + w.at : "") + " · " + w.date }, ...w.lines.map(l => ({ k: "p", t: l })),
    ...w.alerts.map(a => ({ k: "p", t: "⚠ " + a })), ...wxAidOf(w).map(a => ({ k: "p", t: "First aid: " + a })), { k: "p", t: "National Weather Service forecast." });
  printDocs([doc]);
}

// ---------- first aid / response for every hazard filled in from the location (owner 11/29: "make sure there is first aid information for all
// hazards that autopopulate from location and other hazards"). ODEX's short summary of CDC, NIOSH, OSHA, NWS and FEMA guidance (U.S.
// government, public domain). Matched against NWS alert headlines and the forecast high / low; used by the form weather card, the PDF
// (Reports.kt prints _wx.aid) and natural.js (alerts + flood).
const HAZ_AID = [
  [/excessive heat|extreme heat|heat advisory|heat warning|heat watch/i, "HEAT", "Heat stroke (confused, hot skin, passed out, seizure): call 911, cool the person right away with cold water or an ice-water tub, or cold wet towels and ice on head, neck, armpits and groin; stay with them. Heat exhaustion (heavy sweat, dizzy, nausea, cramps): move to shade or A/C, loosen clothes, sip water, cool wet cloths; get care if it's not better in an hour or gets worse. (CDC / NIOSH)"],
  [/wind chill|extreme cold|cold weather|freeze|frost|winter|blizzard|ice storm|snow|sleet/i, "COLD", "Hypothermia (shivering, confusion, slurred speech, drowsy): call 911, get the person into a warm dry place, remove wet clothes, warm the chest, neck, head and groin first with blankets or skin-to-skin; warm sweet drinks only if fully awake; no alcohol. Frostbite (white or grayish, numb skin): get warm, don't rub it, warm in warm (not hot) water, no heating pads or fire, don't walk on frostbitten feet if you can avoid it, and don't thaw it if it could refreeze. (CDC / NIOSH)"],
  [/thunderstorm|lightning/i, "LIGHTNING", "When thunder roars, go indoors: stop outdoor, crane, aerial and tower work and get into a building or hard-topped vehicle; wait 30 minutes after the last thunder. A lightning victim carries no charge and is safe to touch: call 911, start CPR and use an AED if they aren't breathing. (NWS / CDC)"],
  [/tornado/i, "TORNADO", "Tornado: get to the lowest floor, interior room of a sturdy building, away from windows; trailers and vehicles are not safe. After: stay away from downed power lines (treat every line as energized) and leaking gas, stop bleeding with firm pressure, don't move a badly hurt person unless they're in danger, call 911. (NWS / CDC)"],
  [/hurricane|tropical storm|storm surge/i, "HURRICANE", "Hurricane / tropical storm: secure or remove loose materials, lower booms, follow evacuation orders. After: flood water and downed lines are the main killers; generators outdoors only, far from doors and windows (carbon monoxide). (NWS / CDC)"],
  [/flood|flash flood|high water|storm surge/i, "FLOOD", "Flood: Turn around, don't drown. Never drive or walk into flood water: 6 inches can knock you down, 12 inches can float a car. Flood water can be energized by downed lines and is contaminated: wash skin and any wound with soap and clean water, get care for wounds that get red, hot or swollen, and check tetanus shots. (NWS / CDC)"],
  [/high wind|wind advisory|extreme wind|gale/i, "WIND", "High wind: stop crane lifts, aerial lifts and work at height that exceed the equipment's wind limits; tie down materials and panels. Treat any downed line as energized: keep away and call 911 / the utility. (OSHA)"],
  [/air quality|smoke|wildfire smoke|particulate/i, "SMOKE", "Smoke / poor air: move work indoors or reschedule heavy outdoor work; a fitted NIOSH-approved N95 respirator cuts exposure. Call 911 for chest pain, trouble breathing or a severe asthma attack. (CDC / EPA)"],
  [/red flag|fire weather|fire warning|wildfire/i, "FIRE", "Fire weather: no outdoor hot work without a permit, fire watch and extinguisher; park equipment off dry grass; know two ways out. Burns: cool with cool (not ice-cold) running water, cover loosely with a clean dressing; call 911 for large, deep, face, hand or airway burns. (CDC / OSHA)"],
  [/dust storm|blowing dust/i, "DUST", "Dust storm: pull aside, stay alive: stop driving and equipment, turn off lights, foot off the brake; get inside. Dust in the eyes: rinse with clean water, don't rub. (NWS)"],
  [/tsunami/i, "TSUNAMI", "Tsunami: move to high ground or inland at once, on foot if you can; don't return until officials say it's safe. (NWS)"],
  [/carbon monoxide|generator/i, "CO", "Carbon monoxide (headache, dizziness, nausea, confusion): get everyone into fresh air, call 911; never run generators or engines indoors or near openings. (CDC)"],
];
function hazAid(alerts, hi, lo) {
  const out = [], seen = new Set();
  const add = (tag, line) => { if (!seen.has(tag)) { seen.add(tag); out.push(line); } };
  for (const a of alerts || []) for (const [re, tag, line] of HAZ_AID) if (re.test(a)) add(tag, line);
  if (hi != null && hi >= 80) add("HEAT", HAZ_AID[0][2]);    // OSHA-NIOSH Heat Safety Tool: heat index 80°F+ starts precautions
  if (lo != null && lo <= 40) add("COLD", HAZ_AID[1][2]);    // NIOSH cold stress
  return out;
}
const hazAidByTag = tag => (HAZ_AID.find(x => x[1] === tag) || [])[2] || "";
function wxAidOf(w) {   // aid for a saved forecast (older saved forms have no w.aid)
  if (!w) return [];
  if (w.aid) return w.aid;
  const temps = (w.lines || []).map(l => +(l.match(/: (-?\d+)°/) || [])[1]).filter(n => !isNaN(n));
  return hazAid(w.alerts, temps.length ? Math.max(...temps) : null, temps.length ? Math.min(...temps) : null);
}
// photo icon for a first-aid line (photos.js), keyed by its HAZ_AID tag
function aidPhoto(line, size = 36) {
  const x = HAZ_AID.find(h => h[2] === line); if (!x || !window.hzPhoto) return "";
  const T = { HEAT: "Extreme heat", COLD: "Extreme cold", LIGHTNING: "Lightning", TORNADO: "Tornado", HURRICANE: "Hurricane / tropical storm", FLOOD: "Flooding", WIND: "High wind",
    SMOKE: "Smoke / poor air quality", FIRE: "Wildfire / fire weather", DUST: "Dust storm", TSUNAMI: "Tsunami", CO: "Carbon monoxide" };
  return hzPhoto("wx:" + x[1].toLowerCase(), { t: T[x[1]] || x[1], aid: [line] }, size);
}


// ---------- Settings > Location (owner 11/29: "I want to be able to use my location or set an address, type in coordinates, or pick a pin on a
// map, and it will use that location for all of the app's auto population features ... all in one tab of settings"). One saved site
// (odex.wxLoc) feeds weather on forms, natural hazards, trade hazards, the law where you are and the emergency number.
async function setSiteLocation(how) {
  try {
    let pt = null, label = "";
    if (how === "gps") pt = await new Promise(r => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => r([p.coords.latitude, p.coords.longitude]), () => r(null), { timeout: 12000, enableHighAccuracy: true }) : r(null));
    else if (how === "pin") pt = await pinPicker();
    else if (how === "addr") {
      const t = await new Promise(r => { const b = dialog("Site address", tf({ id: "locaddr", label: "Street address, city, or postcode (any country)" }), [["Cancel", () => r("")], ["Find", () => r(b.querySelector("#locaddr").value)]]);
        setTimeout(() => b.querySelector("#locaddr").focus(), 50); });
      if (!t.trim()) return;
      const g = await townToPoint(t); pt = [g[0], g[1]]; label = g[2];
    } else if (how === "coords") {
      const t = await new Promise(r => { const b = dialog("Coordinates", tf({ id: "loccoord", label: "Latitude, longitude (e.g. 30.2672, -97.7431)" }), [["Cancel", () => r("")], ["Use these", () => r(b.querySelector("#loccoord").value)]]);
        setTimeout(() => b.querySelector("#loccoord").focus(), 50); });
      if (!t.trim()) return;
      const m = t.match(/(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)/);
      const la = m ? +m[1] : NaN, lo = m ? +m[2] : NaN;
      if (!(la >= -90 && la <= 90 && lo >= -180 && lo <= 180)) { dialog("Coordinates", "Enter latitude then longitude in decimal degrees, for example <b>30.2672, -97.7431</b>.", [["OK", null]]); return; }
      pt = [la, lo];
    }
    if (!pt) { if (how === "gps") dialog("Location", "This device didn't share its location. Allow location for this site in the browser, or pick a pin or type an address.", [["OK", null]]); return; }
    const loc = { lat: +(+pt[0]).toFixed(5), lon: +(+pt[1]).toFixed(5), label };
    if (!loc.label && window.lawPlace) { try { const p = await lawPlace(loc); loc.label = [p.state, p.country].filter(Boolean).join(", "); } catch (e) {} }
    if (!loc.label) loc.label = `${loc.lat}, ${loc.lon}`;
    LS.set("odex.wxLoc", loc);
    route();
  } catch (e) { dialog("Location", esc(e.message || "Couldn't set the location."), [["OK", null]]); }
}
function siteLocationPanel() {
  const loc = savedLoc();
  return `<div class="sb">Site location</div><div class="muted f12">One location for the whole app: weather on forms, natural hazards (wildlife, plants, flood), trade hazards, the law where you are and the emergency number. Change it any time.</div>` +
    (loc ? `<div class="f13" style="margin-top:4px">${ic("place", "arc")} <b>${esc(loc.label || "Saved site")}</b> <span class="muted">${(+loc.lat).toFixed(5)}, ${(+loc.lon).toFixed(5)}</span></div>`
         : `<div class="f13 muted" style="margin-top:4px">No site set yet.</div>`) +
    `<div class="chips wrap" style="margin-top:6px">${chip("Use my location", () => setSiteLocation("gps"))}${chip("Enter an address", () => setSiteLocation("addr"))}` +
    `${chip("Type coordinates", () => setSiteLocation("coords"))}${chip("Pick a pin on the map", () => setSiteLocation("pin"))}` +
    `${loc ? chip("Clear", () => { LS.set("odex.wxLoc", null); route(); }) : ""}</div>`;
}
