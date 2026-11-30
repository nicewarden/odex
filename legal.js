// ---------- Legal disclaimer (owner 11/29: "create and include a full disclaimer in the settings that protects me from any legal liabilities that
// could result from use of the information in the app or the information being incorrect"; "make the disclaimer obvious at the bottom") ----------
// Full text at the bottom of Settings; a short, always-visible line at the bottom of Home that opens it. Names no person (owner's no-identity rule):
// "the developer of ODEX". Drafted by Claude, not a lawyer: have an attorney review it (governing law: "Where you are" clause, worldwide, owner 11/29).
const LEGAL_UPDATED = "2026-11-29";
const LEGAL = [
  ["Information only: not professional advice", "ODEX provides general safety, regulatory, training, environmental and first-aid information for reference and education only. Nothing in ODEX is legal, engineering, medical, industrial-hygiene, environmental or safety-consulting advice, and using ODEX creates no professional, advisory or other relationship with the developer of ODEX."],
  ["No warranty", "ODEX and everything in it are provided \"AS IS\" and \"AS AVAILABLE\", without warranties of any kind, express or implied, including accuracy, completeness, timeliness, reliability, merchantability, fitness for a particular purpose and non-infringement. Information may be incomplete, out of date or wrong. Regulations, standards, prices and data sources change, and ODEX may not reflect those changes."],
  ["Always check the official source", "The official text of OSHA and other regulations (eCFR, Federal Register, state plans), the purchased consensus standards (for example NFPA, IEEE, ANSI, NETA), manufacturers' instructions, your employer's programs and the authority having jurisdiction always govern. Where ODEX differs from them, they control. Summaries and reworded content in ODEX are not the standards themselves."],
  ["You are responsible for safety and compliance", "Work must be planned, supervised and performed by qualified and competent persons who assess the actual site and conditions. Employers remain fully responsible for compliance with all laws and for the safety of their workers. Do not rely on ODEX as the sole basis for any safety-critical, legal or compliance decision."],
  ["First aid and medical information", "First-aid information is a general summary of public-health guidance and is not medical advice, diagnosis or treatment. In an emergency call 911 (or your local emergency number). U.S. Poison Control: 1-800-222-1222. Get proper first-aid / CPR training."],
  ["Forms, calculators and meters", "Forms are templates: review and adapt them to your site and confirm they meet the requirements that apply to you; ODEX does not guarantee any regulator, owner or court will accept them. The decibel meter, RF exposure calculator and other tools give estimates only; they are not calibrated instruments and must not replace proper monitoring equipment or a qualified person."],
  ["Natural hazards, weather and third-party data", "Weather, alerts, wildlife and plant records, protected-species, wetland and flood information, job statistics, job titles, course links and prices come from third parties (for example the National Weather Service, GBIF, U.S. Fish & Wildlife Service, FEMA, the Bureau of Labor Statistics, O*NET and training providers). The developer does not control them and does not guarantee they are correct, current or available. Wildlife results are not a biological survey or an Endangered Species Act consultation; the absence of a record does not mean a hazard is absent. Links and listings are not endorsements."],
  ["No affiliation", "ODEX is independent. It is not affiliated with, endorsed by or acting for OSHA, MSHA, EPA, the U.S. Department of Labor or any other government agency, or any standards body, certification body or training provider. Names and marks belong to their owners."],
  ["Limitation of liability", "To the fullest extent permitted by law, the developer of ODEX and anyone who contributed to it are not liable for any loss or damage of any kind, including injury, illness, death, property or environmental damage, fines, penalties, citations, lost profits, lost data, or direct, indirect, incidental, special, consequential or punitive damages, arising out of or related to the use of, inability to use, or reliance on ODEX or its information, even if advised of the possibility, and whatever the legal theory (contract, tort including negligence, strict liability or otherwise)."],
  ["Assumption of risk and indemnity", "You use ODEX at your own risk. You agree to defend, indemnify and hold harmless the developer of ODEX and its contributors from any claim, loss, liability or expense (including reasonable attorneys' fees) arising from your use of ODEX, your work, or your violation of these terms or of any law."],
  // 11/29 (owner: "make sure everything within the ODEX app is legal ... preferably in the settings"): privacy, photo licences, open-source
  // notices and trademarks (required by the Apache 2.0 / BSD / Creative Commons / GFDL licences of what ODEX uses, and by privacy law).
  ["Privacy", "ODEX has no accounts, ads, analytics or tracking. What you enter (forms, saved trade, certifications, your site location) stays on your device unless you share or export it. " +
    "Some features send only what they need to public services when you use them: your site's coordinates to the U.S. National Weather Service (weather and alerts), GBIF, the U.S. Fish & Wildlife Service and FEMA (natural hazards and flood zones), and map tiles from OpenStreetMap; page text to Google only if you turn on translation. " +
    "Comments you post go to the ODEX comments server (Cloudflare): your comment, the name you choose (optional) and a one-way scrambled code made from your internet address, used only to limit spam and count one vote per person; the address itself is not stored. Comments are public; offensive ones are hidden automatically. " +
    "The website is hosted on GitHub Pages, which keeps its own server logs under GitHub's privacy statement. ODEX is not directed to children under 13. Questions or removal requests: post a comment or contact the developer through the project page."],
  ["Photos", "Example photos come from Wikimedia Commons. Each is used under its own free licence (public domain, CC0, Creative Commons Attribution or Attribution-ShareAlike, GNU Free Documentation License or Free Art License); " +
    "the author, licence and a link to the original are shown under the photo in full-screen view. ODEX shows them resized and converted to JPEG; the authors do not endorse ODEX. Photos show examples, not your site. Products, logos and brand names that appear in photos belong to their owners."],
  ["Open-source software, fonts and data", "ODEX's own code is released under the MIT License. It uses: the Roboto font (© The Roboto Project Authors, SIL Open Font License 1.1); Material Icons (© Google, Apache License 2.0); Leaflet maps (© Volodymyr Agafonkin and CloudMade, BSD 2-Clause License);" +
    "map data © OpenStreetMap contributors, Open Database License; species records from GBIF.org (CC0 / CC BY); job titles from O*NET 31.0 (U.S. Department of Labor, CC BY 4.0). " +
    "U.S. government works (eCFR, OSHA, NIOSH, CDC, EPA, NWS, FEMA, USFWS, BLS) are public domain. Consensus standards (NFPA, ANSI, IEEE, ASTM and others) are copyrighted by their publishers: ODEX names them and summarizes them in its own words but does not copy them."],
  ["Trademarks", "Names of agencies, standards bodies, certifying organizations, training providers and products are trademarks of their owners and are used only to identify them. Their appearance does not mean they endorse or are affiliated with ODEX."],
  // 11/29 (owner: "the app won't have a home state ... for everybody everywhere, so make sure the governing law covers everywhere")
  // 11/29 (owner): "it's never going to be an app that we charge people for ... it will always remain free"
  ["Free, always", "ODEX is a free, non-commercial, open-source safety and knowledge resource: to help people stay safety compliant, safety knowledgeable and certified, and aware of the hazards around them. " +
    "It is free to use for everyone: no fees, subscriptions, paid features or ads, and it will stay that way. Voluntary donations may be accepted to cover development and publishing costs (such as app store fees); donating is optional and unlocks nothing. " +
    "Links to outside courses and certifications are for information only; ODEX earns nothing from them."],
  ["Where you are: applicable law", "ODEX is a free, worldwide reference with no home state or country. These terms apply under the law of the place where you use ODEX. " +
    "Every disclaimer and limitation here applies to the fullest extent that law allows; where your local law does not allow a part of it (for example, limits on liability for death or personal injury caused by negligence, or consumer rights that cannot be waived), that part applies only as far as permitted and the rest stays in effect. " +
    "Nothing here takes away rights you have under the mandatory laws of your country. ODEX's safety rules are mostly U.S. (OSHA and other U.S. agencies); outside the U.S., your own country's workplace safety laws apply and take priority."],
  ["Acceptance and changes", "By using ODEX you accept this disclaimer. If you do not accept it, do not use ODEX. This disclaimer may change at any time; continued use means you accept the current version. If any part is found unenforceable, the rest stays in effect."],
];
function legalHtml() {
  return `<div id="legal" class="panel" style="border:2px solid #FFD60A;margin-top:18px">` +
    `<div class="b f16" style="color:#FFD60A">⚠ LEGAL DISCLAIMER: READ BEFORE USING ODEX</div><div class="muted f11">Last updated ${LEGAL_UPDATED}</div>` +
    LEGAL.map(([h, t], i) => `<div class="b f13" style="margin-top:8px">${i + 1}. ${esc(h)}</div><div class="f13">${esc(t)}</div>` +
      (/^Where you are/.test(h) && window.lawHereSlot ? `<div style="margin-top:4px;padding:8px;border-left:3px solid #FFD60A">${lawHereSlot(false)}</div>` : "")).join("") + `</div>`;   // 11/29: the law for your saved location
}
// called by route() after each screen draws (app.js)
// first time ODEX opens (owner 11/29: "an information bubble that appears on first time using ODEX ... read the legal disclaimer before using
// ODEX. That way it's the first thing you see ... and if you want to go back into the settings and read it later you can"). Shown until the
// user taps "I understand"; the full text stays at the bottom of Settings.
let legalFirstShown = false;
function legalFirstRun() {
  if (legalFirstShown || LS.get("odex.legalOk", false)) return;
  legalFirstShown = true;
  const full = () => {
    const bg = dialog("Legal disclaimer", `<div style="max-height:62vh;overflow:auto;padding-right:6px;color:var(--text,#fff)">${legalHtml()}</div>`,
      [["I understand", () => LS.set("odex.legalOk", true)]]);
    bg.onclick = null;   // must be read and accepted, not tapped away
  };
  const bg = dialog("Before you use ODEX", `<div class="f14">ODEX is a free safety reference. It is <b>not</b> legal, medical or professional advice; the official rules govern and you are responsible for your safety and compliance.</div>` +
    `<div class="panel click" style="margin-top:10px;border:2px solid #FFD60A;cursor:pointer" onclick="${on(() => { document.querySelectorAll('.dialog-bg').forEach(d => d.remove()); full(); })}">` +
    `<div class="b" style="color:#FFD60A">⚠ Tap to read the legal disclaimer</div><div class="muted f12">Takes a minute. You can read it again any time in Settings.</div></div>`,
    [["Read it", () => full()], ["I understand", () => LS.set("odex.legalOk", true)]]);
  bg.onclick = null;
}
function afterRoute(v, m) {
  legalFirstRun();
  if (v === "safety" && window.lawHere) setTimeout(async () => { const L = await lawHere().catch(() => null); if (L) document.querySelectorAll(".sosnum").forEach(e => e.textContent = L.sos); }, 0);   // emergency number for your location
  if (v === "settings") m.insertAdjacentHTML("beforeend", legalHtml());
  else if (v === "safety") m.insertAdjacentHTML("beforeend", `<div class="f12" style="margin-top:18px;padding:10px 12px;border:1px solid #FFD60A;border-radius:10px">` +
    `<b style="color:#FFD60A">⚠ Disclaimer:</b> ODEX is reference information only, provided as is, with no warranty. It is not legal, medical or professional advice; ` +
    `the official regulations and standards govern, and you are responsible for your safety and compliance. Emergencies: <span class="sosnum">911</span>. ` +
    `<span class="arc b click" onclick="go('settings');setTimeout(()=>{const l=document.getElementById('legal');if(l)l.scrollIntoView()},600)">Read the full disclaimer</span></div>`);
}
