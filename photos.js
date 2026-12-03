// Hazard example photos (owner 11/29: "include example photos for all hazards in all areas they appear as little icons ... click on full
// screen with the information regarding the hazard (including natural hazards) hovering over the hazard in translucent word bubble";
// "round the corners of the photo icons to match the apps theme").
// photos.json + photos/*.jpg come from tools/hazard_photos.py: free-licence Wikimedia Commons photos only, credit + licence shown.
// Keys: "sp:<scientific name>" (wildlife.json species), "scan:<rule family>" (spotted hazards), "wx:<tag>" (weather.js HAZ_AID).
let PHOTOS = null;
fetch("photos.json?v=1").then(r => r.ok ? r.json() : {}).then(j => { PHOTOS = j; document.querySelectorAll(".hzph[data-k]").forEach(fillPhotoSlot); }).catch(() => { PHOTOS = {}; });
const PH_INFO = {};   // key -> { t, why, aid } registered by whoever draws the icon
// spotted-hazard rule id -> photo family (asb-tsi -> asb, lead-paint -> lead)
const scanPhotoKey = id => "scan:" + (/^asb-/.test(id) ? "asb" : /^lead-/.test(id) ? "lead" : id);

// a small rounded thumbnail; empty until photos.json loads, and nothing at all if that hazard has no free photo
function hzPhoto(key, info, size = 44) {
  if (info) PH_INFO[key] = info;
  const slot = `<span class="hzph" data-k="${esc(key)}" data-s="${size}" style="display:inline-flex;flex:none;vertical-align:middle"></span>`;
  if (PHOTOS && !PHOTOS[key]) return "";
  return slot;
}
function fillPhotoSlot(el) {
  const k = el.dataset.k, p = PHOTOS && PHOTOS[k], s = +el.dataset.s || 44;
  if (!p) { el.remove(); return; }
  el.innerHTML = `<img src="${esc(p.f)}" alt="Example photo" loading="lazy" style="width:${s}px;height:${s}px;object-fit:cover;border-radius:${Math.round(s * 0.28)}px;border:1px solid rgba(255,255,255,.25);cursor:zoom-in;box-shadow:0 1px 4px rgba(0,0,0,.4)">`;
  el.firstChild.onclick = ev => { ev.stopPropagation(); photoViewer(k); };
}
// fill slots drawn after photos.json arrived
new MutationObserver(() => { if (PHOTOS) document.querySelectorAll(".hzph[data-k]:empty").forEach(fillPhotoSlot); }).observe(document.documentElement, { childList: true, subtree: true });

// full screen: the photo, the hazard's information in a translucent bubble over it, credit + licence underneath
function photoViewer(key) {
  const p = PHOTOS[key], info = PH_INFO[key] || {};
  const aid = [].concat(info.aid || []).filter(Boolean);
  const bg = document.createElement("div");
  bg.style.cssText = "position:fixed;inset:0;z-index:200;background:rgba(0,0,0,.92);display:flex;flex-direction:column;align-items:center;justify-content:center";
  bg.innerHTML = `<div style="position:relative;width:100vw;height:90vh;display:flex;align-items:center;justify-content:center">
      <img src="${esc(p.f)}" alt="" style="max-width:100vw;max-height:90vh;object-fit:contain;border-radius:20px">
      <div class="phbubble" title="Tap to hide or show" style="position:absolute;left:50%;bottom:2%;transform:translateX(-50%);width:min(560px,92vw);max-height:45%;overflow:auto;cursor:pointer;transition:opacity .2s;background:rgba(20,20,28,.55);
        -webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.25);border-radius:22px;padding:14px 16px;color:#fff;font:14px/1.4 Roboto,sans-serif">
        <div style="font-weight:700;font-size:17px">${esc(info.t || p.page || "Hazard")}</div>
        ${info.why ? `<div style="margin-top:4px">${esc(info.why)}</div>` : ""}
        ${aid.length ? `<div style="margin-top:8px;font-weight:700;color:#FF8A80">FIRST AID / RESPONSE</div>` + aid.map(a => `<div>• ${esc(a)}</div>`).join("") : ""}
      </div>
      <button aria-label="Close" style="position:absolute;top:10px;right:10px;width:42px;height:42px;border-radius:50%;border:0;background:rgba(0,0,0,.55);color:#fff;font-size:22px;cursor:pointer">✕</button>
    </div>
    <div style="color:#bbb;font:11px Roboto,sans-serif;margin-top:8px;text-align:center;padding:0 12px">Example photo: ${esc(p.page || "")} · ${esc(p.credit)} · ${esc(p.lic)} (resized) ·<a href="${esc(p.src)}" target="_blank" rel="noopener" style="color:#9cf">Wikimedia Commons</a></div>`;
  const close = () => { bg.remove(); document.removeEventListener("keydown", esc_); };
  const esc_ = e => { if (e.key === "Escape") close(); };
  const bub = bg.querySelector(".phbubble");
  bg.onclick = e => {
    if (e.target.closest(".phbubble")) { bub.style.opacity = bub.style.opacity === "0.08" ? "1" : "0.08"; return; }   // tap the bubble: see the whole photo
    if (e.target === bg || e.target.tagName === "BUTTON" || e.target.tagName === "IMG" || e.target === bg.firstElementChild) close(); };
  document.addEventListener("keydown", esc_);
  document.body.appendChild(bg);
}
