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
  const r = await (await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=us&q=" + encodeURIComponent(town))).json();
  if (!r.length) throw new Error(`Couldn't find "${town}". Try "City, ST".`);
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
    ...w.alerts.map(a => ({ k: "p", t: "⚠ " + a })), { k: "p", t: "National Weather Service forecast." });
  printDocs([doc]);
}
