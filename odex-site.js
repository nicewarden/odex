// ODEX website glue (owner, 11/27: free always-on site, open to the public, no login).
// The library, verified answers, search, forms and reports run in this browser: odex-core.js is the apps' own Kotlin code, compiled
// to JavaScript by TeaVM. This file (1) loads the library once, (2) answers the page's fetch("/api/...") calls with that code,
// (3) keeps each visitor's forms in their own browser (IndexedDB), (4) turns "Open PDF" / exports into a printable page or a download,
// and (5) switches between a phone layout and a computer layout.
"use strict";
(function () {
  const realFetch = window.fetch.bind(window);
  let ready, readyResolve; ready = new Promise(r => readyResolve = r);
  const json = (v, status = 200) => new Response(JSON.stringify(v), { status, headers: { "Content-Type": "application/json" } });
  const call = (fn, ...a) => { const f = window[fn]; const r = JSON.parse(typeof f === "function" ? f(...a) : f.call(...a)); if (!r.ok) throw new Error(r.error || "Error"); return r.v; };

  // ---------- phone or computer ----------
  const isPhone = () => window.matchMedia("(max-width: 820px)").matches || (window.matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) < 820);
  function layout() { document.documentElement.classList.toggle("phone", isPhone()); document.documentElement.classList.toggle("computer", !isPhone()); }
  layout(); window.addEventListener("resize", layout);

  // ---------- this visitor's saved forms: IndexedDB (stays in this browser only) ----------
  const DB = "odex", STORE = "files";
  function idb() { return new Promise((res, rej) => { const o = indexedDB.open(DB, 1); o.onupgradeneeded = () => o.result.createObjectStore(STORE); o.onsuccess = () => res(o.result); o.onerror = () => rej(o.error); }); }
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

  // ---------- start-up: load the library (cached by the browser after the first visit) ----------
  async function boot() {
    const cover = document.getElementById("boot");
    if (typeof window.odexInit !== "function") window.main([]);   // TeaVM: run the Kotlin main(), which registers the odex* functions
    try {
      const [kb, idx] = await Promise.all([realFetch("odex.kb").then(r => r.arrayBuffer()), realFetch("search.idx").then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)]);
      call("odexInit", new Int8Array(kb), idx ? new Int8Array(idx) : null);
      call("odexRestore", await loadSaved());
      readyResolve();
      if (cover) cover.remove();
    } catch (e) {
      if (cover) cover.innerHTML = `<div class="boot-card"><b>ODEX couldn't load</b><p>${String(e.message || e)}</p><p>Reload the page. If it keeps happening, try another browser.</p></div>`;
      console.error(e);
    }
  }

  // ---------- the page's API calls, answered here ----------
  window.fetch = async function (input, init) {
    const url = typeof input === "string" ? input : input.url;
    const u = new URL(url, location.href);
    const at = u.pathname.indexOf("/api/");
    if (at < 0) return realFetch(input, init);
    const path = u.pathname.slice(at);
    await ready;
    try {
      if (path === "/api/login") return json({ ok: true, owner: true });
      if (path === "/api/locate") return json({ ok: false, error: "Allow location for this site in your browser, or drop the pin by hand." });
      if (path === "/api/export/sources") return json(call("odexExportSources"));
      const method = (init && init.method) || "GET";
      if (method === "POST") {
        const v = call("odexPost", path, (init && init.body) || "{}");
        persist();
        return json(v);
      }
      const q = {}; u.searchParams.forEach((v, k) => q[k] = v);
      const v = call("odexGet", path, JSON.stringify(q));
      if (path === "/api/me") { v.owner = true; v.desktop = true; v.site = true; v.update = "Public website · works in any browser · your forms stay in this browser"; }
      return json(v);
    } catch (e) {
      return json({ error: String(e.message || e) }, /not found/i.test(String(e.message)) ? 404 : 400);
    }
  };

  // ---------- printable page (forms and library PDFs): the browser's Print -> "Save as PDF" makes the PDF ----------
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function media(f) { try { return call("odexMedia", f) || ""; } catch (e) { return ""; } }
  function printDoc(doc) {
    const w = window.open("", "_blank");
    if (!w) { alert("Your browser blocked the new tab. Allow pop-ups for this site, then try again."); return; }
    const body = doc.blocks.map(b => {
      switch (b.k) {
        case "h": return `<h2>${esc(b.t)}</h2>`;
        case "f": return `<div class="f"><b>${esc(b.l)}</b><span>${esc(b.v)}</span></div>`;
        case "p": return `<p>${esc(b.t)}</p>`;
        case "t": return `<table><tr>${b.h.map(h => `<th>${esc(h)}</th>`).join("")}</tr>${b.r.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;
        case "i": { const src = media(b.f); return src ? `<figure><img src="${src}"><figcaption>Photo ${b.n}${b.c ? ": " + esc(b.c) : ""}</figcaption></figure>` : `<p class="m">Photo ${b.n}: ${esc(b.c)}</p>`; }
        case "s": { const src = media(b.f); return `<div class="sig">${src ? `<img src="${src}">` : ""}<div><b>${esc(b.name)}</b> ${esc(b.role)}<br><span class="m">Signed ${esc(b.time)} · ${esc(String(b.hash).slice(0, 16))}</span></div></div>`; }
        default: return "";
      }
    }).join("");
    w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(doc.fileName.replace(/\.pdf$/, ""))}</title><style>
      @page { size: letter; margin: 14mm 12mm 16mm 12mm; }
      body { font: 10pt/1.4 Arial, sans-serif; color: #111; margin: 0; }
      .bar { background: #000; color: #fff; padding: 10px 14px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      .bar b { font-size: 13pt; } .bar div { font-size: 8.5pt; }
      .tip { background: #fff8d0; border: 1px solid #e6c200; padding: 8px 12px; margin: 10px 0; font-size: 10pt; }
      @media print { .tip { display: none; } }
      h1 { font-size: 16pt; margin: 14px 0 2px; } h2 { font-size: 12.5pt; border-bottom: 1px solid #ccc; padding-bottom: 3px; margin: 16px 0 6px; }
      .f { display: grid; grid-template-columns: 34% 1fr; gap: 8px; padding: 2px 0; } p { margin: 4px 0; white-space: pre-wrap; }
      table { border-collapse: collapse; width: 100%; margin: 4px 0 8px; page-break-inside: auto; } th, td { border: 1px solid #bbb; padding: 3px 5px; text-align: left; vertical-align: top; font-size: 9pt; }
      th { background: #eee; -webkit-print-color-adjust: exact; print-color-adjust: exact; } tr { page-break-inside: avoid; }
      figure { margin: 8px 0; page-break-inside: avoid; } figure img { max-width: 100%; max-height: 330px; } figcaption, .m { color: #555; font-size: 8.5pt; }
      .sig { display: flex; gap: 12px; align-items: center; margin: 6px 0; } .sig img { height: 60px; }
      .own { display: flex; gap: 12px; align-items: center; margin: 0 0 8px; } .own img { max-height: 54px; max-width: 160px; } .own b { font-size: 13pt; }
    </style></head><body>
      ${(() => { const p = profile(); return p && p.onPdf !== false && (p.logo || p.company) ? `<div class="own">${p.logo ? `<img src="${p.logo}">` : ""}<div><b>${esc(p.company || "")}</b><div class="m">${esc([p.name, p.phone, p.email].filter(Boolean).join(" · "))}</div></div></div>` : ""; })()}
      <div class="bar"><b>${esc(doc.title)}</b><div>${esc(doc.subtitle)}</div></div>
      <div class="tip">To save it as a PDF: Print, then choose <b>Save as PDF</b> (or Microsoft Print to PDF) as the printer. On a phone: Share or Print, then Save as PDF.</div>
      <h1>${esc(doc.title)}</h1>${body}
      <script>setTimeout(() => print(), 400)<\/script></body></html>`);
    w.document.close();
  }
  function download(name, text, type) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  function handleApiLink(href) {
    const u = new URL(href, location.href);
    const path = u.pathname.slice(u.pathname.indexOf("/api/"));
    if (path === "/api/pdf") { printDoc(call("odexReport", u.searchParams.get("id"))); return true; }
    if (path === "/api/export") {
      const fmt = u.searchParams.get("fmt") || "csv";
      const req = { fmt, all: u.searchParams.get("all") === "1", ids: (u.searchParams.get("ids") || "").split(",").filter(Boolean),
                    types: (u.searchParams.get("types") || "").split("|").filter(Boolean), date: new Date().toISOString().slice(0, 10) };
      const r = call("odexExport", JSON.stringify(req));
      if (fmt === "pdf") printDoc(r); else download(r.name, r.csv, "text/csv;charset=utf-8");
      return true;
    }
    if (path === "/api/doc") { alert("Purchased documents are kept in the phone app, not on the public website."); return true; }
    return false;
  }
  const realOpen = window.open.bind(window);
  window.open = function (url, ...rest) { if (typeof url === "string" && url.includes("/api/")) { try { if (handleApiLink(url)) return null; } catch (e) { alert(e.message); return null; } } return realOpen(url, ...rest); };
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    const href = a.getAttribute("href");
    if (href && href.includes("/api/")) { e.preventDefault(); try { handleApiLink(href); } catch (err) { alert(err.message); } }
  }, true);

  // ---------- images the page asks the API for (photos, signatures): fill them from this browser's storage ----------
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    if (!n.querySelectorAll) return;
    [n, ...n.querySelectorAll("img")].forEach(img => {
      const s = img.getAttribute && img.getAttribute("src");
      if (s && s.includes("/api/photo?f=")) { const f = new URL(s, location.href).searchParams.get("f"); img.src = media(f) || ""; }
    });
  }))).observe(document.documentElement, { childList: true, subtree: true });

  // ---------- phone layout: bottom tabs + "More" menu built from the same menu the computer layout shows ----------
  function phoneNav() {
    const nav = document.getElementById("nav"); if (!nav || document.getElementById("tabbar")) return;
    const pick = ["ask", "forms", "sds", "map"];
    const icons = { ask: "🔎", forms: "📝", sds: "⚠️", map: "📍" };
    const names = { ask: "Ask", forms: "Forms", sds: "SDS", map: "Map" };
    const bar = document.createElement("nav"); bar.id = "tabbar";
    bar.innerHTML = pick.map(v => `<a data-tab="${v}"><span>${icons[v]}</span>${names[v]}</a>`).join("") + `<a data-tab="more"><span>☰</span>More</a>`;
    document.body.appendChild(bar);
    const sheet = document.createElement("div"); sheet.id = "moresheet"; sheet.className = "hidden";
    sheet.innerHTML = `<div class="sheet-card"><b>All sections</b>${[...nav.querySelectorAll("a")].map(a => `<a data-tab="${a.dataset.v}">${a.textContent}</a>`).join("")}</div>`;
    document.body.appendChild(sheet);
    const go = v => { location.hash = v; sheet.classList.add("hidden"); };
    bar.addEventListener("click", e => { const t = e.target.closest("[data-tab]"); if (!t) return; if (t.dataset.tab === "more") sheet.classList.toggle("hidden"); else go(t.dataset.tab); });
    sheet.addEventListener("click", e => { const t = e.target.closest("[data-tab]"); if (t) go(t.dataset.tab); else if (e.target === sheet) sheet.classList.add("hidden"); });
    const mark = () => { const v = (location.hash.slice(1) || "ask").split("/")[0]; bar.querySelectorAll("a").forEach(a => a.classList.toggle("on", a.dataset.tab === v || (a.dataset.tab === "more" && !pick.includes(v) && v !== "form"))); };
    window.addEventListener("hashchange", mark); mark();
  }
  document.addEventListener("DOMContentLoaded", phoneNav);

  // ---------- optional profile ("sign in to save your details"): kept in THIS browser; Backup file moves it to another device ----------
  const P_KEY = "odex-profile";
  const profile = () => { try { return JSON.parse(localStorage.getItem(P_KEY) || "null"); } catch (e) { return null; } };
  const setProfile = p => { if (p) localStorage.setItem(P_KEY, JSON.stringify(p)); else localStorage.removeItem(P_KEY); profileChip(); };
  function profileChip() {
    const foot = document.getElementById("side-foot"); if (!foot) return;
    let c = document.getElementById("pchip");
    if (!c) { c = document.createElement("div"); c.id = "pchip"; c.className = "profile-chip"; c.onclick = () => location.hash = "profile"; foot.parentNode.insertBefore(c, foot); }
    const p = profile();
    c.innerHTML = p ? `${p.logo ? `<img src="${p.logo}" alt="">` : "👤"}<div><b>${esc(p.name || "My profile")}</b><div class="muted small">${esc(p.company || "Signed in on this browser")}</div></div>`
                    : `👤 <div><b>Sign in (optional)</b><div class="muted small">Save your name, logo and details</div></div>`;
  }
  document.addEventListener("DOMContentLoaded", profileChip);

  const FIELDS = [["name", "Your name"], ["title", "Job title / role"], ["company", "Company"], ["phone", "Phone"], ["email", "Email"], ["site", "Usual job site / address"]];
  async function profileView() {
    const p = profile() || {};
    const m = document.getElementById("main");
    m.innerHTML = `<h1>My profile</h1>
      <p class="muted">Optional. ODEX works for everyone with no sign-in. A profile lets ODEX fill your details into forms and put your logo and company on the PDFs you make.
      It is saved <b>only in this browser on this device</b>, never sent anywhere. To use it on another device, save a backup file here and open it there.</p>
      <div class="grid2"><div class="panel">
        ${FIELDS.map(([k, l]) => `<div class="field"><label>${l}</label><input data-p="${k}" value="${esc(p[k] || "")}"></div>`).join("")}
        <div class="field"><label>Logo (shown on your PDFs)</label>${p.logo ? `<img class="logo-prev" id="lprev" src="${p.logo}">` : `<div class="muted small" id="lprev">No logo yet</div>`}
          <input type="file" id="logo" accept="image/png,image/jpeg,image/webp"> ${p.logo ? `<button class="ghost" id="nologo">Remove logo</button>` : ""}</div>
        <div class="field"><label><input type="checkbox" id="onpdf" style="width:auto" ${p.onPdf !== false ? "checked" : ""}> Put my logo and company at the top of PDFs</label></div>
        <div class="toolbar"><button id="psave">${profile() ? "Save" : "Save and sign in"}</button>${profile() ? `<button class="danger" id="pout">Sign out (forget profile)</button>` : ""}<span class="saved" id="pmsg"></span></div>
      </div><div class="panel"><h3>Backup and move to another device</h3>
        <p class="muted small">One file with your profile, logo and every form you filled in on this browser (photos and signatures included).</p>
        <div class="toolbar"><button class="ghost" id="bk">Save backup file</button><label class="btn ghost" style="display:inline-block">Open backup file<input type="file" id="rs" accept=".json,application/json" class="hidden"></label></div>
        <h3>Erase everything</h3><p class="muted small">Removes your profile and all forms from this browser.</p><button class="danger" id="wipe">Erase this browser's ODEX data</button>
      </div></div>`;
    let logo = p.logo || "";
    const $ = s => m.querySelector(s);
    $("#logo").onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      const img = new Image(); img.onload = () => {   // shrink to max 400 px so it stays small in storage and on the PDF
        const s = Math.min(1, 400 / Math.max(img.width, img.height)); const c = document.createElement("canvas");
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        logo = c.toDataURL("image/png"); $("#lprev").outerHTML = `<img class="logo-prev" id="lprev" src="${logo}">`;
      }; img.src = URL.createObjectURL(f);
    };
    if ($("#nologo")) $("#nologo").onclick = () => { logo = ""; $("#lprev").outerHTML = `<div class="muted small" id="lprev">Logo removed (Save to keep this)</div>`; };
    $("#psave").onclick = () => {
      const n = {}; m.querySelectorAll("[data-p]").forEach(i => n[i.dataset.p] = i.value.trim()); n.logo = logo; n.onPdf = $("#onpdf").checked;
      setProfile(n); $("#pmsg").textContent = "Saved on this browser"; setTimeout(() => profileView(), 600);
    };
    if ($("#pout")) $("#pout").onclick = () => { if (confirm("Forget your profile on this browser? Your forms are kept.")) { setProfile(null); profileView(); } };
    $("#bk").onclick = () => download("ODEX-backup-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify({ odex: 1, profile: profile(), files: call("odexDump") }), "application/json");
    $("#rs").onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      try { const b = JSON.parse(await f.text()); if (!b.odex) throw new Error("Not an ODEX backup file");
        if (b.profile) setProfile(b.profile); call("odexRestore", JSON.stringify(b.files || {})); persist(); alert("Backup opened."); profileView();
      } catch (err) { alert(err.message); }
    };
    $("#wipe").onclick = async () => {
      if (!confirm("Erase your profile and ALL forms saved in this browser? This can't be undone.")) return;
      setProfile(null); try { const db = await idb(); db.transaction(STORE, "readwrite").objectStore(STORE).delete("all"); } catch (e) {}
      location.reload();
    };
  }

  // "Fill my details": fills empty form boxes whose label asks for a name / company / phone / email / site
  const MATCH = [[/\b(company|contractor|employer)\b/i, "company"],
                 [/\b(your name|completed by|filled in by|filled out by|prepared by|inspected by|inspector|reported by)\b/i, "name"],
                 [/\b(job title|position)\b/i, "title"], [/\bphone\b/i, "phone"], [/\be-?mail\b/i, "email"]];
  function fillMine() {
    const p = profile(); if (!p) { location.hash = "profile"; return; }
    let n = 0;
    document.querySelectorAll("#main .field").forEach(fd => {
      const lab = fd.querySelector("label"); const inp = fd.querySelector("input:not([type=checkbox]):not([type=file]), textarea"); if (!lab || !inp || inp.value || inp.disabled) return;
      const hit = MATCH.find(([re]) => re.test(lab.textContent)); const v = hit && p[hit[1]];
      if (v) { inp.value = v; inp.dispatchEvent(new Event("input", { bubbles: true })); inp.dispatchEvent(new Event("change", { bubbles: true })); n++; }
    });
    const s = document.getElementById("saved"); if (s) s.textContent = n ? `Filled ${n} box${n > 1 ? "es" : ""} from your profile` : "No empty boxes matched your profile";
  }
  new MutationObserver(() => {
    const bar = document.querySelector("#main .toolbar"); if (!bar || bar.querySelector("#fillme") || !location.hash.startsWith("#form/")) return;
    const b = document.createElement("button"); b.id = "fillme"; b.className = "ghost"; b.textContent = profile() ? "Fill my details" : "Sign in to fill my details"; b.onclick = fillMine;
    bar.insertBefore(b, bar.children[1] || null);
  }).observe(document.documentElement, { childList: true, subtree: true });

  // ---------- downloads: the Windows software and the Android app, from the project's GitHub releases ----------
  // Same public repo and file names the apps' own update check uses (AppUpdate.kt): ODEX-1.0.15-yellow-no-AI.apk, ODEX-1.0-1.0.15-Windows-Setup.exe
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
  async function downloadsView() {
    const L = await findLatest();
    const ua = navigator.userAgent; const android = /Android/i.test(ua), ios = /iPhone|iPad|iPod/i.test(ua), win = /Windows/i.test(ua);
    const card = (on, icon, title, text, href, btn, notes) => `<div class="panel" ${on ? 'style="outline:2px solid var(--arc)"' : ""}><div class="big">${icon}</div><h3>${title}${on ? ' <span class="tag">FOR THIS DEVICE</span>' : ""}</h3>
      <div class="muted">${text}</div>${href ? `<a class="btn" href="${href}" rel="noopener">${btn}</a>` : ""}<div class="small muted">${notes}</div></div>`;
    document.getElementById("main").innerHTML = `<h1>Get the ODEX apps</h1>
      <p class="muted">Same library, answers and forms as this website, but they work with no internet at all and keep everything on your device. Free.</p>
      <div class="dl">
        ${card(win, "🖥️", "Windows", "ODEX for Windows 10 / 11 (64-bit). Installs for you only, no admin needed.", L.exe || `${REL}/latest`, L.exe ? `Download for Windows (${L.tag}, ${L.exeMb} MB)` : "Open the downloads page",
          "Windows may say \"Windows protected your PC\" because the setup isn't code-signed: click More info, then Run anyway.")}
        ${card(android, "📱", "Android", "ODEX for Android phones and tablets (Android 8 or newer).", L.apk || `${REL}/latest`, L.apk ? `Download the APK (${L.tag}, ${L.apkMb} MB)` : "Open the downloads page",
          "Open the file after it downloads. Android will ask you to allow installs from your browser or Files app: allow it, then Install.")}
        ${card(ios, "🍎", "iPhone / iPad", "No App Store app yet. Use this website: tap Share, then Add to Home Screen, and it opens like an app.", "", "", "")}
        ${card(!android && !ios && !win, "🌐", "Any computer or phone", "This website works in any up-to-date browser. Your forms stay in that browser.", "#ask", "Use ODEX here", "")}
      </div>
      <p class="small muted">All versions and release notes: <a href="${REL}" target="_blank" rel="noopener">${REL.replace("https://", "")}</a></p>`;
  }

  window.SITE_VIEWS = { profile: profileView, downloads: downloadsView };
  boot();
})();
