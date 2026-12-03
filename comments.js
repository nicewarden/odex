// ODEX comments (owner 11/28): "a comments box in the more menu ... comments library and people can vote on comments to push them to the
// top of the list so i can prioritize those updates ... automatically flag and remove any comments with vulgar or offensive language from
// public view only to viewable by me. making my versions of the app that are downloaded be the admin versions."
// Server: tools/comments-worker (Cloudflare Worker + D1, free). The offensive-language filter runs THERE, so it can't be skipped here.
// Admin: the owner's own builds carry assets/web/admin.key (gitignored, never in the public copy / website). With it the list also shows the
// hidden comments (with the reason) and Make public / Hide / Delete. Everyone else only ever receives public comments from the server.
"use strict";
const COMMENTS_API = "https://odex-comments.odex-safety.workers.dev";   // set after `wrangler deploy` (tools/comments-worker)
Object.assign(ICONS, { forum: "e0bf", thumb_up: "e8dc", visibility: "e8f4", visibility_off: "e8f5", send: "e163" });
ROUTES.comments = { f: commentsScreen, t: () => "Comments", gap: 8 };

const CM = {
  key: null, sort: "top",
  voter() { let v = localStorage.getItem("odexVoter"); if (!v) { v = crypto.getRandomValues(new Uint32Array(4)).join("-"); localStorage.setItem("odexVoter", v); } return v; },
  voted() { try { return new Set(JSON.parse(localStorage.getItem("odexVoted") || "[]")); } catch { return new Set(); } },
  markVoted(id) { const s = CM.voted(); s.add(id); localStorage.setItem("odexVoted", JSON.stringify([...s])); },
  async adminKey() {
    if (CM.key !== null) return CM.key;
    CM.key = "";
    try { const r = await fetch("admin.key", { cache: "no-store" }); if (r.ok) CM.key = (await r.text()).trim(); } catch { /* public build: no key */ }
    return CM.key;
  },
  async call(path, method = "GET", body, extra) {
    const key = await CM.adminKey();
    const r = await fetch(COMMENTS_API + path, { method, headers: { "Content-Type": "application/json", ...(key ? { "X-ODEX-Admin": key } : {}), ...(extra || {}) },
      body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `Server error ${r.status}`);
    return j;
  },
};

async function commentsScreen() {
  const ready = !COMMENTS_API.includes("REPLACE");
  main().innerHTML =
    panel(`<div class="sb f16">${ic("forum")} Suggest an update</div>
      <div class="muted f13">Ideas, fixes and requests for ODEX. Comments are public. Vote for the ones you want most: the top of the list is what gets built first.
      Offensive language is hidden automatically.</div>
      <textarea id="cmText" rows="4" maxlength="1000" placeholder="Your comment or idea" style="width:100%;margin-top:8px"></textarea>
      <input id="cmName" maxlength="40" placeholder="Name (optional)" style="width:100%">
      <div class="btns"><button class="btn" id="cmSend">${ic("send")} Post comment</button></div><div id="cmMsg" class="muted f13"></div>`) +
    `<div class="btns" id="cmSort"></div><div id="cmList" class="col gap8"></div>`;
  if (!ready) { $("#cmList").innerHTML = panel(`<div class="muted">Comments aren't switched on yet.</div>`); return; }
  $("#cmSend").onclick = async () => {
    const text = $("#cmText").value.trim(), name = $("#cmName").value.trim();
    if (text.length < 3) { $("#cmMsg").textContent = "Please write a little more."; return; }
    $("#cmSend").disabled = true; $("#cmMsg").textContent = "Posting…";
    try {
      const r = await CM.call("/api/comments", "POST", { text, name });
      $("#cmText").value = ""; $("#cmMsg").textContent = r.review ? "Thanks. Your comment was received." : "Thanks! Your comment is posted.";
      await drawComments();
    } catch (e) { $("#cmMsg").textContent = e.message; }
    $("#cmSend").disabled = false;
  };
  await drawComments();
}

async function drawComments() {
  const list = $("#cmList"); if (!list) return;
  $("#cmSort").innerHTML = [["top", "Top votes"], ["new", "Newest"]].map(([k, l]) =>
    `<button class="btn ${CM.sort === k ? "" : "tonal"}" onclick="${on(() => { CM.sort = k; drawComments(); })}">${l}</button>`).join("");
  let data;
  try { data = await CM.call("/api/comments"); } catch (e) { list.innerHTML = panel(`<div class="muted">Couldn't load comments (${esc(e.message)}). Check the internet connection.</div>`); return; }
  let cs = data.comments || [];
  if (CM.sort === "new") cs = cs.slice().sort((a, b) => String(b.created).localeCompare(String(a.created)));
  const voted = CM.voted();
  const admin = !!data.admin;
  const hiddenN = cs.filter(c => c.status === "hidden").length;
  list.innerHTML = (admin ? panel(`<div class="arc sb">${ic("shield")} Admin view</div><div class="muted f13">${hiddenN} hidden comment(s) are shown to you only, marked in red.</div>`) : "") +
    (cs.length ? cs.map(c => {
      const hidden = c.status === "hidden";
      const when = String(c.created || "").slice(0, 10);
      const vote = hidden ? "" : `<button class="btn ${voted.has(c.id) ? "" : "tonal"}" title="Vote" onclick="${on(async () => {
        if (CM.voted().has(c.id)) return;
        try { const r = await CM.call(`/api/comments/${c.id}/vote`, "POST", { voter: CM.voter() }); CM.markVoted(c.id); c.votes = r.votes; drawComments(); }
        catch (e) { alert(e.message); }
      })}">${ic("thumb_up")} ${c.votes}</button>`;
      const adminBtns = admin ? `<div class="btns">${hidden
          ? tonal("Make public", async () => { await CM.call(`/api/comments/${c.id}/status`, "POST", { status: "public" }); drawComments(); })
          : tonal("Hide", async () => { await CM.call(`/api/comments/${c.id}/status`, "POST", { status: "hidden" }); drawComments(); })}${
          tonal("Delete", async () => { if (confirm("Delete this comment for good?")) { await CM.call(`/api/comments/${c.id}`, "DELETE"); drawComments(); } })}</div>` : "";
      // 11/28 (owner): swipe left to reveal Delete; deleting asks for the owner's PIN (checked by the comments server)
      return `<div class="cmwrap" data-id="${c.id}" style="position:relative;overflow:hidden;border-radius:16px">
        <button class="cmdel" style="position:absolute;right:0;top:0;bottom:0;width:96px;border:0;background:#E53935;color:#fff;font:600 14px Roboto,sans-serif;cursor:pointer">${ic("delete")}<br>Delete</button>
        <div class="panel cmcard" style="position:relative;touch-action:pan-y;transition:transform .18s;${hidden ? "border:2px solid #E53935" : ""}">
        ${hidden ? `<div class="f12 sb" style="color:#E53935">${ic("visibility_off")} HIDDEN FROM PUBLIC: ${esc(c.reason || "")}</div>` : ""}
        <div style="white-space:pre-wrap">${esc(c.text)}</div>
        <div class="row" style="align-items:center;gap:10px;justify-content:space-between"><div class="muted f12">${esc(c.name || "Anonymous")} · ${esc(when)}</div>${vote}</div>
        ${adminBtns}</div></div>`;
    }).join("") : panel(`<div class="muted">No comments yet. Be the first.</div>`));
  list.querySelectorAll(".cmwrap").forEach(wireSwipe);
}

// swipe a comment card left (finger or mouse drag) to show Delete; tap elsewhere or swipe right to close
function wireSwipe(wrap) {
  const card = wrap.querySelector(".cmcard"); let x0 = null, dx = 0, open = false;
  const set = v => { card.style.transform = `translateX(${v}px)`; };
  card.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; x0 = e.clientX; dx = 0; card.style.transition = "none"; });
  card.addEventListener("pointermove", e => { if (x0 == null) return; dx = e.clientX - x0; set(Math.min(0, Math.max(-110, (open ? -96 : 0) + dx))); });
  const end = () => { if (x0 == null) return; card.style.transition = "transform .18s"; x0 = null;
    open = open ? dx > -10 && dx < 40 : dx < -50; if (Math.abs(dx) < 4 && open) open = false; set(open ? -96 : 0); };
  card.addEventListener("pointerup", end); card.addEventListener("pointercancel", end); card.addEventListener("pointerleave", end);
  wrap.querySelector(".cmdel").onclick = () => pinDelete(wrap.dataset.id);
}
function pinDelete(id) {
  let pin = "";
  const bg = dialog("Delete this comment?", `<div class="f13">Enter your PIN to delete it for good.</div>` +
    `<input id="cmPin" type="password" inputmode="numeric" autocomplete="off" maxlength="12" style="width:100%;margin-top:8px;padding:10px;font-size:18px;letter-spacing:6px;border-radius:10px;border:1px solid #666;background:var(--surface,#222);color:var(--text,#fff)">`,
    [["Delete", async () => {
      try { await CM.call(`/api/comments/${id}`, "DELETE", undefined, { "X-ODEX-Pin": pin }); await drawComments(); }
      catch (e) { dialog("Not deleted", esc(e.message), [["OK", null]]); }
    }], ["Cancel", null]]);
  const el = bg.querySelector("#cmPin"); el.oninput = () => { pin = el.value; }; setTimeout(() => el.focus(), 50);
}
