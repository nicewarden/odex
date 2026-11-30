// Tools > Electrical references (owner 11/28: "include an electrical references in tools that includes stuff like the informative annexes,
// within the legal copyright limits, reworded if needed and allowed").
// Copyright: NFPA 70E (annexes included), the NEC, IEEE and NETA standards are copyrighted: here only their titles, O-DEX's own short
// description of what each part covers, and links to the publisher (NFPA offers free read-only access). No NFPA / IEEE text or tables are
// copied. OSHA rules are U.S. government works (public domain): they open in full in the Law section.

ROUTES.elecref = { f: elecRefScreen, t: () => "Electrical references", gap: 8 };

const NFPA70E_FREE = "https://www.nfpa.org/codes-and-standards/nfpa-70e-standard-development/70e";
// NFPA 70E informative annexes (letters as in recent editions; check your edition). Descriptions are O-DEX's own words.
const ANNEXES_70E = [
  ["A", "Informative publications", "Other standards and documents that the requirements point to, listed so you can find the source behind a rule."],
  ["B", "Informational references", "Further reading: books, guides and papers on electrical safety that are not part of the requirements."],
  ["C", "Limits of approach", "Explains the idea behind the shock approach boundaries: the space around exposed energized parts that unqualified and qualified people stay out of, and why the distance grows with voltage. Use it with the shock risk assessment."],
  ["D", "Incident energy and arc flash boundary calculation methods", "Describes recognized ways to calculate incident energy and the arc flash boundary (including the IEEE 1584 method) so an engineer can produce arc flash labels and choose PPE by calculation rather than by category."],
  ["E", "Electrical safety program", "An outline of what a written electrical safety program should contain: principles, controls, procedures, risk assessment, job briefings, auditing. A starting point for your own program."],
  ["F", "Risk assessment and risk control", "A worked approach to finding electrical hazards, judging likelihood and severity, and choosing controls in hierarchy order (eliminate the energy first; PPE last)."],
  ["G", "Sample lockout/tagout program", "An example lockout / tagout program a company can adapt: responsibilities, the steps to create an electrically safe work condition, and release from lockout."],
  ["H", "Guidance on selection of protective clothing and other PPE", "How to pick arc-rated clothing and PPE for a task, using either the incident-energy method or the PPE category method, and how the pieces work together."],
  ["I", "Job briefing and job safety planning checklist", "A checklist of what to cover before the work: hazards, energy sources, boundaries, PPE, procedures, who does what, and what to do if something goes wrong."],
  ["J", "Energized electrical work permit", "An example permit and flowchart for the rare cases when work must be done energized: why it can't be de-energized, the shock and arc flash assessments, controls and approvals. ODEX's Energized Work Permit form follows the same parts."],
  ["K", "General categories of electrical hazards", "Plain descriptions of shock, arc flash and arc blast: what happens to the body and why each needs its own assessment."],
  ["L", "Typical application of safeguards in the cell line working zone", "Examples of safeguards for electrolytic cell lines (aluminum, chlorine and similar plants), where normal grounding practices don't apply."],
  ["M", "Layering of protective clothing and total system arc rating", "Why layers of arc-rated clothing are rated as a system, and how to use layering to reach the protection a task needs."],
  ["N", "Example industrial procedures for working near overhead lines", "A sample company procedure for vehicles, cranes and people working near overhead power lines: planning, spotters, clearances and contacting the utility."],
  ["O", "Safety-related design requirements", "Ways to design systems so less energized work and lower arc flash energy are needed in the first place (the top of the hierarchy of controls)."],
  ["P", "Aligning with occupational health and safety management standards", "How the electrical safety program fits into a management system such as ANSI/ASSP Z10 or ISO 45001 (plan, do, check, act)."],
  ["Q", "Human performance and workplace electrical safety", "Why people make errors (error traps, overconfidence, distraction) and the tools that catch them before they hurt someone: job briefings, self-checks, peer checks."],
  ["R", "Working with capacitors", "Stored energy in capacitors: the hazard after power is removed, and discharging / grounding before contact."],
];
// OSHA electrical rules (public domain): open in full in Law
const OSHA_ELEC = [
  ["1910.137", "Electrical protective equipment", "Rubber gloves, sleeves, blankets: classes, testing intervals, care (general industry and T&D)."],
  ["1910.269", "Electric power generation, transmission and distribution", "Utility work: training, job briefings, minimum approach distance tables, grounding, arc flash."],
  ["1910.303", "Electrical: general requirements", "Equipment approval, working space, guarding of live parts, marking."],
  ["1910.331", "Safety-related work practices: scope", "Who the work practices apply to (qualified and unqualified persons)."],
  ["1910.332", "Training", "Which employees need electrical safety training and what qualified persons must know."],
  ["1910.333", "Selection and use of work practices", "De-energize first; lockout and tagout of electrical equipment; working near exposed energized parts and overhead lines."],
  ["1910.334", "Use of equipment", "Portable equipment, cords, test instruments, overcurrent devices."],
  ["1910.335", "Safeguards for personnel protection", "PPE, insulated tools, barriers, signs and attendants."],
  ["1910.147", "Control of hazardous energy (lockout/tagout)", "The general lockout / tagout program (non-electrical energy and equipment)."],
  ["1926.404", "Construction wiring design and protection", "GFCIs or an assured equipment grounding program on construction sites."],
  ["1926.416", "Construction: general safety requirements", "Protection from energized parts and overhead lines on construction sites."],
  ["1926.417", "Construction: lockout and tagging of circuits", "Deactivated circuits tagged and locked on construction sites."],
  ["1926.950", "Construction: power transmission and distribution (Subpart V)", "Construction of lines and substations; the rules match 1910.269."],
  ["1926.960", "Subpart V: working on or near exposed energized parts", "Minimum approach distances, insulation, arc flash protection for line construction."],
];
const CONSENSUS = [   // in the library's standards list (title, purpose, publisher link)
  ["nfpa70e", "NFPA 70E: electrical safety in the workplace"], ["nfpa70", "NFPA 70: National Electrical Code (NEC)"], ["nfpa-70b", "NFPA 70B: electrical equipment maintenance"],
  ["ieee-1584", "IEEE 1584: arc flash calculations"], ["ieee-c2", "NESC (IEEE C2): utility lines and stations"], ["ieee-1048", "IEEE 1048: protective grounding of power lines"],
  ["ieee-516", "IEEE 516: maintenance on energized power lines"], ["neta-ats", "ANSI/NETA ATS and MTS: acceptance and maintenance testing"],
];

async function elecRefScreen() {
  const charts = await cached("charts", "/api/charts/all");
  const ec = charts.filter(c => ["mad-ac", "shock", "arcflash", "power-lines"].includes(c.id));
  const annex = ([L, t, x]) => { const id = "anx" + L;
    return panel(`<div class="row"><span class="arc b" style="width:28px">${esc(L)}</span><span class="sb grow">${esc(t)}</span>${ic("expand_more", "chev")}</div>` +
      `<div id="${id}" class="hidden" style="display:none;margin-top:6px"><div class="f13">${esc(x)}</div>` +
      `<div class="muted f11" style="margin-top:4px">Summary in ODEX's own words. The annex itself is NFPA's copyrighted text: read it free (read-only, sign-in) at nfpa.org.</div></div>`,
      () => { const e = document.getElementById(id); const o = e.style.display === "none"; e.style.display = o ? "block" : "none"; e.classList.toggle("hidden", !o); }); };
  main().innerHTML =
    `<div class="muted f13">Electrical safety references in one place. OSHA rules open in full (public domain). NFPA, IEEE and NETA standards are copyrighted: ODEX gives each part's title, a short description in its own words, and the publisher's link.</div>` +
    label("NFPA 70E informative annexes") +
    `<div class="muted f12">The annexes are guidance, not requirements. Letters follow recent editions; check the edition your site uses.</div>` +
    ANNEXES_70E.map(annex).join("") +
    `<div class="btns">${srcLink("Read NFPA 70E free (read-only) at nfpa.org", NFPA70E_FREE)}</div>` +
    listRow("ODEX's NFPA 70E guides", "Plain-language guides: program, training, safe work condition, shock and arc flash, PPE, OSHA's 70E letters", "electric_bolt", () => go("nfpa70e")) +
    listRow("Energized Electrical Work Permit", "The form, with the same parts as the 70E sample permit", "assignment", () => go("formlist", "eewp")) +
    label("Electrical charts") + ec.map(c => chartView(c, false)).join("") +
    label("OSHA electrical rules (full text)") +
    OSHA_ELEC.map(([s, t, x]) => listRow(`§ ${s} ${t}`, x, "gavel", () => go("section", s))).join("") +
    label("Consensus standards (title, purpose, publisher link)") +
    CONSENSUS.map(([id, t]) => listRow(t, "Open for what it covers and the publisher's page", "library_books", () => go("std", id))).join("");
}
window.elecRefScreen = elecRefScreen;
