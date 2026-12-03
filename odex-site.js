// ODEX website glue (owner, 11/27: free always-on site, open to the public, no login; screens = the phone app's).
// cache-busting version from this script's own ?v= (bumped every publish), so a new library is never served stale
const ODEX_V = ((document.currentScript && document.currentScript.src.split("v=")[1]) || "").replace(/[^0-9a-z]/gi, "");
// The library, verified answers, search, forms and reports run in this browser: odex-core.js is the apps' own Kotlin code, compiled to
// JavaScript by TeaVM. This file (1) loads the library once, (2) answers the screens' fetch("/api/...") calls with that code, (3) keeps
// each visitor's forms, photos, signatures, company profiles and documents in their own browser (IndexedDB), (4) adds the downloads.
"use strict";
(function () {
  const realFetch = window.fetch.bind(window);
  let readyResolve; const ready = new Promise(r => readyResolve = r);
  const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { "Content-Type": "application/json" } });
  const call = (fn, ...a) => { const f = window[fn]; const r = JSON.parse(typeof f === "function" ? f(...a) : f.call(...a)); if (!r.ok) throw new Error(r.error || "Error"); return r.v; };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- this visitor's files: IndexedDB (stays in this browser only) ----------
  const DB = "odex", STORE = "files";
  const idb = () => new Promise((res, rej) => { const o = indexedDB.open(DB, 1); o.onupgradeneeded = () => o.result.createObjectStore(STORE); o.onsuccess = () => res(o.result); o.onerror = () => rej(o.error); });
  async function loadSaved() {
    try { const db = await idb(); return await new Promise(res => { const q = db.transaction(STORE).objectStore(STORE).get("all"); q.onsuccess = () => res(q.result || "{}"); q.onerror = () => res("{}"); }); }
    catch (e) { return "{}"; }
  }
  let saveTimer = null;
  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try { const dump = JSON.stringify(call("odexDump")); const db = await idb(); db.transaction(STORE, "readwrite").objectStore(STORE).put(dump, "all"); }
      catch (e) { console.warn("ODEX: couldn't save to this browser", e); }
    }, 300);
  }

  // ---------- start-up: load the library (the browser caches it after the first visit) ----------
  async function boot() {
    const cover = document.getElementById("boot");
    try {
      if (typeof window.odexInit === "undefined") window.main([]);   // TeaVM: run the Kotlin main(), which registers the odex* functions
      const [kb, idx] = await Promise.all([realFetch("odex.kb?v=" + ODEX_V).then(r => r.arrayBuffer()), realFetch("search.idx?v=" + ODEX_V).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]);
      try { call("odexTz", Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"); } catch (e) { console.warn("time zone", e); }
      call("odexInit", new Int8Array(kb), idx ? new Int8Array(idx) : null);
      call("odexRestore", await loadSaved());
      readyResolve();
      if (cover) cover.remove();
    } catch (e) {
      if (cover) cover.innerHTML = `<div class="boot-card"><b>ODEX couldn't load</b><p>${esc(e.message || e)}</p><p>Reload the page. If it keeps happening, try another browser.</p></div>`;
      console.error(e);
    }
  }

  // ---------- the screens' API calls, answered here ----------
  window.fetch = async function (input, init) {
    const url = typeof input === "string" ? input : input.url;
    const u = new URL(url, location.href);
    const at = u.pathname.indexOf("/api/");
    // only this site's own /api/ calls are answered here; other servers (the comments server, weather.gov) go out for real
    // (11/28: the comments server's https://...workers.dev/api/comments was being answered "Not found" here, so posting never worked)
    if (at < 0 || u.origin !== location.origin) return realFetch(input, init);
    const path = u.pathname.slice(at);
    await ready;
    try {
      if (path === "/api/login") return json({ ok: true, owner: true });
      if (path === "/api/export/sources") return json(call("odexExportSources"));
      const method = (init && init.method) || "GET";
      if (method === "POST") { const v = call("odexPost", path, (init && init.body) || "{}"); persist(); return json(v); }
      const q = {}; u.searchParams.forEach((v, k) => q[k] = v);
      const v = call("odexGet", path, JSON.stringify(q));
      if (path === "/api/me") { v.owner = true; v.desktop = true; v.site = true; }
      return json(v);
    } catch (e) {
      return json({ error: String(e.message || e) }, /not found/i.test(String(e.message)) ? 404 : 400);
    }
  };

  // photos and signatures live in this browser: images that point at /api/photo are filled in from storage
  const media = f => { try { return call("odexMedia", f) || ""; } catch (e) { return ""; } };
  window.odexMediaUrl = media;
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    if (!n.querySelectorAll) return;
    [n, ...n.querySelectorAll("img")].forEach(img => {
      const s = img.getAttribute && img.getAttribute("src");
      if (s && s.includes("/api/photo?f=")) { const f = new URL(s, location.href).searchParams.get("f"); img.src = media(f) || ""; }
    });
  }))).observe(document.documentElement, { childList: true, subtree: true });

  // library export: the spreadsheet downloads; the PDF opens as a print page (Print -> Save as PDF)
  function download(name, text, type) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  const realOpen = window.open.bind(window);
  window.open = function (url, ...rest) {
    if (typeof url === "string" && url.includes("/api/export")) {
      const u = new URL(url, location.href);
      try {
        const fmt = u.searchParams.get("fmt") || "csv";
        const r = call("odexExport", JSON.stringify({ fmt, all: u.searchParams.get("all") === "1", ids: (u.searchParams.get("ids") || "").split(",").filter(Boolean), types: [], date: new Date().toISOString().slice(0, 10) }));
        if (fmt === "pdf") window.printDocs([r]); else download(r.name, r.csv, "text/csv;charset=utf-8");
      } catch (e) { alert(e.message); }
      return null;
    }
    return realOpen(url, ...rest);
  };

  // ---------- downloads: Windows software and the Android app, from the public GitHub releases ----------
  // Same repo and file names the apps' own update check uses (AppUpdate.kt): ODEX-1.0.15-yellow-no-AI.apk, ODEX-1.0-1.0.15-Windows-Setup.exe
  const REPO = "nicewarden/odex", REL = `https://github.com/${REPO}/releases`;
  let latest = null;
  async function findLatest() {
    if (latest) return latest;
    try {
      const r = await realFetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json(); const pick = rx => (j.assets || []).find(a => rx.test(a.name));
      const apk = pick(/^ODEX-1\.\d+\.\d+-yellow.*\.apk$/i), exe = pick(/^ODEX-1\.0-\d+\.\d+\.\d+-Windows-Setup\.exe$/i);
      latest = { tag: j.tag_name, apk: apk && apk.browser_download_url, apkMb: apk && Math.round(apk.size / 1048576), exe: exe && exe.browser_download_url, exeMb: exe && Math.round(exe.size / 1048576) };
    } catch (e) { latest = {}; }
    return latest;
  }
  const ua = navigator.userAgent, isAndroid = /Android/i.test(ua), isIos = /iPhone|iPad|iPod/i.test(ua), isWin = /Windows/i.test(ua);
  // the website's main page (Ask) starts with the two download buttons (owner 11/27)
  window.SITE_ASK_TOP = () => {
    setTimeout(async () => { const L = await findLatest(); const w = document.getElementById("dlWin"), a = document.getElementById("dlApk");
      if (w && L.exe) w.href = L.exe; if (a && L.apk) a.href = L.apk; });
    // small pill; tapping it opens the download options (owner 11/27: "smaller ... open to the options if clicked")
    return `<details class="getapp" style="align-self:flex-start"><summary class="achip" style="list-style:none;cursor:pointer"><i class="mi s18">&#xf090;</i>&nbsp;Get the app</summary>` +
      `<div class="panel" style="margin-top:6px"><div class="muted f12">Rules, answers and forms work with no internet, and your forms stay on your device. Free.</div><div class="btns">` +
      `<a id="dlWin" class="btn ${isWin ? "charged" : "tonal"}" href="${REL}/latest" rel="noopener"><i class="mi s18">&#xe30c;</i> Windows</a>` +
      `<a id="dlApk" class="btn ${isAndroid ? "charged" : "tonal"}" href="${REL}/latest" rel="noopener"><i class="mi s18">&#xe859;</i> Android</a>` +
      `<a class="btn text" href="#downloads">More</a></div></div></details>`;
  };
  window.SITE_MORE = () => `<div class="label">Get the app</div><div class="listrow" onclick="go('downloads')"><div class="ico"><i class="mi">&#xf090;</i></div><div class="txt"><div class="t">Download ODEX for Windows or Android</div><div class="s">Rules, answers and forms work with no internet; your forms stay on your device</div></div><i class="mi chev">&#xe5cc;</i></div>`;
  async function downloadsView() {
    const L = await findLatest();
    const card = (onv, icon, title, text, href, btn, notes) => `<div class="panel" ${onv ? 'style="outline:2px solid var(--arc)"' : ""}><div class="row" style="gap:10px"><i class="mi arc">&#x${icon};</i><span class="sb f16">${title}</span>${onv ? ' <span class="arc f11 b">FOR THIS DEVICE</span>' : ""}</div>` +
      `<div class="muted f13">${text}</div>${href ? `<div class="btns"><a class="btn ${onv ? "charged" : "tonal"}" href="${href}" rel="noopener">${btn}</a></div>` : ""}<div class="muted f12">${notes}</div></div>`;
    document.getElementById("main").innerHTML =
      `<div class="muted f13">Free. The rules library, verified answers and forms work with no internet, and your forms stay on your device.</div>` +
      `<div class="muted f13">Some features need internet: weather, maps, place lookup, Comments, updates, and course and source links. In the Windows app, so do local wildlife and weather alerts, and loading the My certs card scanner. These features contact outside services, and some send your location (for example, weather).</div>` +
      card(isWin, "e30c", "Windows", "ODEX for Windows 10 / 11 (64-bit). Installs for you only, no admin needed.", L.exe || `${REL}/latest`, L.exe ? `Download for Windows (${L.tag}, ${L.exeMb} MB)` : "Open the downloads page",
        "Windows may say \"Windows protected your PC\" because the setup isn't code-signed: click More info, then Run anyway.") +
      card(isAndroid, "e859", "Android", "ODEX for Android phones and tablets (Android 8 or newer).", L.apk || `${REL}/latest`, L.apk ? `Download the APK (${L.tag}, ${L.apkMb} MB)` : "Open the downloads page",
        "Open the file after it downloads. Android will ask you to allow installs from your browser or Files app: allow it, then Install.") +
      card(isIos, "e32c", "iPhone / iPad", "No App Store app yet. Use this website: tap Share, then Add to Home Screen, and it opens like an app.", "", "", "") +
      `<div class="muted f12">All versions and release notes: <a href="${REL}" target="_blank" rel="noopener">${REL.replace("https://", "")}</a>. The apps tell you when a new version is out.</div>`;
  }
  window.SITE_VIEWS = { downloads: { f: downloadsView, t: () => "Get the app" } };
  boot();
})();
