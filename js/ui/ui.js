// Gränssnittet: ikoner, ljud, menyer, paneler, toppraden, bildslingan samt pek och tangentbord.

/* ============================================================================
   EGENDESIGNADE VEKTORIKONER (SVG)
   ============================================================================ */
function svgIcon(name, size = 20) {
  const s = size;
  const map = {
    gold: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#fbbf24" stroke="#b45309" stroke-width="2"/><path d="M12 6.5v11M9.5 9.5c0-1.1 1.1-2 2.5-2s2.5.9 2.5 2-1.1 1.8-2.5 2-2.5.9-2.5 2 1.1 2 2.5 2 2.5-.9 2.5-2" stroke="#78350f" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    sword: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M20 3l-1 5-9 9-3-3 9-9 4-2Z" fill="#e2e8f0" stroke="#1e293b" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 13l7 7M7 17l-3 3" stroke="#b45309" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    archer: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M7 3c9 2 11 16 0 18" stroke="#92400e" stroke-width="2.6" stroke-linecap="round"/><path d="M7 3v18" stroke="#475569" stroke-width="1"/><path d="M3 12h16M16 9l4 3-4 3" stroke="#166534" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    happy: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" fill="#fbbf24" stroke="#78350f" stroke-width="1.8"/><circle cx="9" cy="10" r="1.4" fill="#2a2015"/><circle cx="15" cy="10" r="1.4" fill="#2a2015"/><path d="M8 14.5c1 1.6 2.4 2.4 4 2.4s3-.8 4-2.4" stroke="#2a2015" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    wheat: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 22V7" stroke="#a16207" stroke-width="2" stroke-linecap="round"/><g fill="#eab308" stroke="#854d0e" stroke-width="1"><ellipse cx="12" cy="4.5" rx="2.3" ry="3.4"/><ellipse cx="8" cy="9" rx="2.2" ry="3.6" transform="rotate(-38 8 9)"/><ellipse cx="16" cy="9" rx="2.2" ry="3.6" transform="rotate(38 16 9)"/><ellipse cx="8" cy="14.5" rx="2.2" ry="3.6" transform="rotate(-38 8 14.5)"/><ellipse cx="16" cy="14.5" rx="2.2" ry="3.6" transform="rotate(38 16 14.5)"/></g></svg>`,
    bread: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M4 14c0-3.8 3.6-6.5 8-6.5s8 2.7 8 6.5v3.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V14Z" fill="#d97706" stroke="#78350f" stroke-width="1.8"/><path d="M9 8.2v4.3M15 8.2v4.3" stroke="#fef3c7" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    mats: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="3" y="13" width="11" height="6" rx="2" fill="#b45309" stroke="#78350f" stroke-width="1.6"/><polygon points="11,13 16,5 21,13 19,19 13,19" fill="#94a3b8" stroke="#475569" stroke-width="1.6"/></svg>`,
    wood: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="3" y="8" width="18" height="8" rx="4" fill="#b45309" stroke="#78350f" stroke-width="1.8"/><circle cx="17" cy="12" r="2.2" fill="#fde68a"/></svg>`,
    stone: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="5,18 3.5,11 9,5 17,6 20.5,12 18,18" fill="#94a3b8" stroke="#334155" stroke-width="1.8"/><path d="M9 5l1 7-5 1M17 6l-2 6 5.5 0" stroke="#e2e8f0" stroke-width="1.2"/></svg>`,
    pop: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="9" cy="8.5" r="3.2" fill="#38bdf8" stroke="#0369a1" stroke-width="1.6"/><path d="M3.5 18.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5" fill="#38bdf8" stroke="#0369a1" stroke-width="1.6"/><circle cx="16.5" cy="9.5" r="2.4" fill="#7dd3fc" stroke="#0369a1" stroke-width="1.4"/><path d="M14.5 18.5c.3-2.1 1.9-3.6 3.8-3.6 1.8 0 3.1 1.4 3.2 3.6" fill="#7dd3fc" stroke="#0369a1" stroke-width="1.4"/></svg>`,
    season: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="8.5" fill="#1e293b" stroke="#93c5fd" stroke-width="1.8"/><path d="M12 7v5l3.5 2" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/></svg>`,
    build: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M14.5 4.5l5 5-9.5 9.5H5v-5l9.5-9.5Z" fill="#fbbf24" stroke="#78350f" stroke-width="1.8"/><path d="M12.5 6.5l5 5" stroke="#78350f" stroke-width="1.8"/></svg>`,
    next: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 5l9 7-9 7V5Z" fill="#f8fafc"/><path d="M15 6h4v12h-4z" fill="#93c5fd"/></svg>`,
    crown: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 18l2-10 5 4 2-6 2 6 5-4 2 10H3Z" fill="#fbbf24" stroke="#92400e" stroke-width="1.8" stroke-linejoin="round"/><rect x="3" y="18" width="18" height="2.5" rx="1" fill="#f59e0b"/></svg>`,
    check: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="#052e16" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    warehouse: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="2,10 12,4 22,10" fill="#a16207" stroke="#422006" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 10v10M20 10v10" stroke="#422006" stroke-width="2"/><circle cx="9" cy="17" r="3" fill="#d6a35c" stroke="#422006" stroke-width="1.4"/><rect x="13" y="14" width="6" height="6" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.4"/></svg>`,
    granary: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="3,10 12,3 21,10" fill="#c2410c" stroke="#7c2d12" stroke-width="1.6" stroke-linejoin="round"/><rect x="5" y="10" width="14" height="7" fill="#fde68a" stroke="#78350f" stroke-width="1.6"/><path d="M7 17v4M12 17v4M17 17v4" stroke="#475569" stroke-width="2.2"/></svg>`,
    barracks: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 3l14 14M19 3L5 17" stroke="#cbd5e1" stroke-width="2.6" stroke-linecap="round"/><path d="M3.5 15.500l5 5M20.500 15.500l-5 5" stroke="#92400e" stroke-width="2.6" stroke-linecap="round"/></svg>`,
    townhouse: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="1,11 7,5 17,5 23,11" fill="#c2410c" stroke="#7c2d12" stroke-width="1.6" stroke-linejoin="round"/><rect x="3" y="11" width="18" height="9" fill="#fef3c7" stroke="#422006" stroke-width="1.6"/><path d="M9 11v9M15 11v9M3 15.5h18" stroke="#422006" stroke-width="1.3"/></svg>`,
    manor: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="2,9 7,3 12,9" fill="#475569" stroke="#1e293b" stroke-width="1.5" stroke-linejoin="round"/><polygon points="9,12 15.500,5 22,12" fill="#475569" stroke="#1e293b" stroke-width="1.5" stroke-linejoin="round"/><rect x="3" y="9" width="8" height="11" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.5"/><rect x="11" y="12" width="10" height="8" fill="#fde68a" stroke="#1e293b" stroke-width="1.5"/><path d="M14.500 20v-3.500h3V20" fill="#78350f"/></svg>`,
    treasury: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="3" y="9" width="18" height="11" rx="1.5" fill="#92400e" stroke="#422006" stroke-width="1.7"/><path d="M3 10c0-4 3-6 9-6s9 2 9 6" fill="#b45309" stroke="#422006" stroke-width="1.7"/><path d="M3 11.500h18" stroke="#422006" stroke-width="1.5"/><circle cx="12" cy="14.500" r="3" fill="#fbbf24" stroke="#78350f" stroke-width="1.4"/></svg>`,
    lodge: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M13 9.500 4.500 19.500" stroke="#92400e" stroke-width="3.2" stroke-linecap="round"/><path d="M10.500 5.500 14 3l7 7-2.500 3.500-3-1.500-3.500-3.500z" fill="#94a3b8" stroke="#334155" stroke-width="1.7" stroke-linejoin="round"/></svg>`,
    // === KRONA-JARN START: SVG ===
    charcoal: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><ellipse cx="12" cy="17" rx="8" ry="3.2" fill="#3f2a1d" stroke="#1c1008" stroke-width="1.6"/><path d="M5 16c1-6 4-10 7-10s6 4 7 10" fill="#5a3a28" stroke="#1c1008" stroke-width="1.6"/><path d="M10 7c.4-2 1.2-3.5 2-3.5s1.6 1.5 2 3.5" fill="#6b4428" stroke="#1c1008" stroke-width="1.4"/><path d="M11 4.2c.2-1.4.8-2.2 1-2.2s.8.8 1 2.2" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    ironmine: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="2,20 7,8 12,14 16,7 22,20" fill="#9a4a3a" stroke="#4a1c14" stroke-width="1.8"/><path d="M8 20v-6h8v6" fill="#1e1410" stroke="#4a1c14" stroke-width="1.6"/><path d="M14 5l5 4" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    smithy: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M4 19V10l8-5 8 5v9H4Z" fill="#cbd5e1" stroke="#334155" stroke-width="1.7"/><path d="M4 10l8 5 8-5" stroke="#334155" stroke-width="1.5"/><rect x="9" y="13" width="6" height="6" fill="#7c2d12" stroke="#431407" stroke-width="1.4"/><path d="M12 11v2" stroke="#f97316" stroke-width="2" stroke-linecap="round"/></svg>`,
    iron: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="4" y="8" width="16" height="8" rx="1.5" fill="#b45309" stroke="#7c2d12" stroke-width="1.8"/><path d="M7 8v8M12 8v8M17 8v8" stroke="#fed7aa" stroke-width="1.4"/></svg>`,
    tools: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M8 4l2 2-6 6-2-2 6-6Z" fill="#94a3b8" stroke="#1e293b" stroke-width="1.5"/><path d="M14 8l8 8-3 3-8-8" fill="#b45309" stroke="#7c2d12" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
    weapons: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M20 3l-1 5-9 9-3-3 9-9 4-2Z" fill="#e2e8f0" stroke="#1e293b" stroke-width="1.6" stroke-linejoin="round"/><path d="M4 13l7 7" stroke="#b45309" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    armor: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 3l8 3v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-3Z" fill="#94a3b8" stroke="#1e293b" stroke-width="1.7"/><path d="M12 7v10M8 11h8" stroke="#e2e8f0" stroke-width="1.5"/></svg>`,
    cowpasture: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M6.500 8C3.500 8 2 6 2.500 3.500 4 5 5.500 5.500 8 5.800M17.500 8c3 0 4.500-2 4-4.500C20 5 18.500 5.500 16 5.800" fill="#f5ecd6" stroke="#3b2415" stroke-width="1.4" stroke-linejoin="round"/><path d="M7 6.500c3-1.500 7-1.500 10 0l-1 8.500H8L7 6.500Z" fill="#8f4526" stroke="#3b2415" stroke-width="1.6" stroke-linejoin="round"/><rect x="7" y="14" width="10" height="7" rx="3.300" fill="#e3b7a4" stroke="#3b2415" stroke-width="1.6"/><circle cx="9.500" cy="10.500" r="1" fill="#15100c"/><circle cx="14.500" cy="10.500" r="1" fill="#15100c"/><circle cx="10.300" cy="17.500" r=".9" fill="#7a4a3a"/><circle cx="13.700" cy="17.500" r=".9" fill="#7a4a3a"/></svg>`,
    tannery: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 21V3.500M21 21V3.500M1.500 5h21M1.500 19h21" stroke="#6b3f1d" stroke-width="2" stroke-linecap="round"/><path d="M10.500 6.500h3l.5 2 3.500-1 .5 2.500-2.500 1.500.3 2.500 2.200 1.500-1.500 2-2.500-1-2 1-2-1-2.500 1L6 15.500 8.200 14l.3-2.500L6 10l.5-2.500 3.500 1 .5-2Z" fill="#b5743f" stroke="#3b2415" stroke-width="1.4" stroke-linejoin="round"/></svg>`,
    hides: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M10 2.500h4l.8 3L20 4l1 3.500-3.500 2.500.5 5 3 3-2.500 3-3.500-2-3 1.500-3-1.500-3.500 2L3 18l3-3 .5-5L3 7.500 4 4l5.200 1.500.8-3Z" fill="#e3cba2" stroke="#3b2415" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
    leather: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M10 2.500h4l.8 3L20 4l1 3.500-3.500 2.500.5 5 3 3-2.500 3-3.500-2-3 1.500-3-1.500-3.500 2L3 18l3-3 .5-5L3 7.500 4 4l5.200 1.500.8-3Z" fill="#a35f33" stroke="#3b2415" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
    // === KRONA-JARN END: SVG ===
    road: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="3" fill="#b45309" stroke="#78350f" stroke-width="1.8"/><path d="M12 6v4M12 14v4" stroke="#fde68a" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    stoneroad: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="3" fill="#94a3b8" stroke="#1e293b" stroke-width="1.8"/><path d="M12 6v4M12 14v4" stroke="#f8fafc" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    house: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="3,12 12,4 21,12" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.8" stroke-linejoin="round"/><rect x="6" y="12" width="12" height="8" fill="#fde68a" stroke="#78350f" stroke-width="1.6"/><rect x="10.2" y="15" width="3.6" height="5" fill="#92400e"/></svg>`,
    farm: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="14" rx="2" fill="#65a30d" stroke="#365314" stroke-width="1.8"/><path d="M3 10h18M3 15h18M8 5v14M16 5v14" stroke="#bef264" stroke-width="1.4"/></svg>`,
    mill: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="7,20 9.5,10 14.5,10 17,20" fill="#e2e8f0" stroke="#334155" stroke-width="1.8"/><path d="M6 5l12 12M18 5L6 17" stroke="#fbbf24" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="11" r="2" fill="#334155"/></svg>`,
    bakery: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M4 19v-7a8 8 0 0 1 16 0v7H4Z" fill="#f59e0b" stroke="#78350f" stroke-width="1.8"/><path d="M9 19v-4a3 3 0 0 1 6 0v4" fill="#fef3c7"/></svg>`,
    // === KRONA-MAT START: SVG ===
    fishery: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M4 12c4-5 8-5 12 0-4 5-8 5-12 0Z" fill="#38bdf8" stroke="#0c4a6e" stroke-width="1.7"/><path d="M16 12l5-3v6l-5-3Z" fill="#0ea5e9" stroke="#0c4a6e" stroke-width="1.5"/><circle cx="8" cy="12" r="1.2" fill="#0c4a6e"/></svg>`,
    orchard: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 21V11" stroke="#92400e" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="9" r="6.2" fill="#4d7c0f" stroke="#365314" stroke-width="1.6"/><circle cx="9.2" cy="8.2" r="1.5" fill="#dc2626"/><circle cx="14" cy="10" r="1.4" fill="#ef4444"/><circle cx="12.5" cy="6.5" r="1.2" fill="#f87171"/></svg>`,
    teamster: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 8h13l5-3" stroke="#422006" stroke-width="2" stroke-linecap="round"/><rect x="3" y="8" width="13" height="5.500" fill="#b9803a" stroke="#422006" stroke-width="1.6"/><circle cx="9.500" cy="16" r="5" fill="#d6a35c" stroke="#422006" stroke-width="1.8"/><path d="M9.500 11v10M4.500 16h10" stroke="#422006" stroke-width="1.4"/><circle cx="6.500" cy="6" r="2.200" fill="#e3d4ae" stroke="#422006" stroke-width="1.3"/><circle cx="11.500" cy="6" r="2.200" fill="#e3d4ae" stroke="#422006" stroke-width="1.3"/></svg>`,
    stable: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M7 21c0-5 .5-7 2.500-9L5 14.500 3 12l6-6.500 1-3 2.500 2.500C17 6 20 10 20 21z" fill="#8a5a34" stroke="#2f2018" stroke-width="1.6" stroke-linejoin="round"/><path d="M12.500 5C17 6 20 10 20 21h-3.500c0-6-1-10-4-13z" fill="#2f2018"/><circle cx="9.500" cy="8" r=".9" fill="#f8fafc"/></svg>`,
    pasture: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><ellipse cx="12" cy="14" rx="6.5" ry="4.2" fill="#f8fafc" stroke="#334155" stroke-width="1.6"/><circle cx="17.2" cy="12.2" r="2.4" fill="#e2e8f0" stroke="#334155" stroke-width="1.4"/><path d="M7 18v2.5M11 18.5V21M13.5 18.5V21M17 17.5v2.5" stroke="#334155" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    well: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M6 16V8M18 16V8" stroke="#6b3f1d" stroke-width="2.200"/><path d="M2.500 9 12 2l9.500 7h-19Z" fill="#a8713d" stroke="#3b2a17" stroke-width="1.500" stroke-linejoin="round"/><path d="M12 9v2.500" stroke="#3b2a17" stroke-width="1.200"/><path d="M9.800 11.500h4.400l-.6 3.500h-3.200l-.6-3.500Z" fill="#d19a5b" stroke="#3b2a17" stroke-width="1"/><path d="M4 15.500h16V22H4z" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.500"/><path d="M4 18.700h16M9 15.500v3.200M15 15.500v3.200M12 18.700V22" stroke="#64748b" stroke-width="1.100"/></svg>`,
    fish: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 12c5-6 10-6 14 0-4 6-9 6-14 0Z" fill="#7dd3fc" stroke="#0369a1" stroke-width="1.7"/><path d="M17 12l5-4v8l-5-4Z" fill="#0ea5e9" stroke="#0369a1" stroke-width="1.5"/><circle cx="8" cy="11.2" r="1.15" fill="#0c4a6e"/></svg>`,
    apples: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 21c-5.2-1.2-7-6-6.2-10.2C6.6 7 10 6.2 12 8c2-1.8 5.4-1 6.2 2.8C19 15 16.8 19.8 12 21Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="1.7"/><path d="M12 8c0-3 2-5 4.5-5" stroke="#365314" stroke-width="1.8" stroke-linecap="round"/><path d="M12 8c1.2-2 3.2-2.6 4.2-1.4" fill="#4d7c0f"/></svg>`,
    meat: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M4 14c0-5 4-9 9-9 4 0 7 2.2 8 6-3 1-5 3-6 6-4 0-8-1.2-11-3Z" fill="#fca5a5" stroke="#9f1239" stroke-width="1.7"/><path d="M13 5.2c2 .2 4 1.4 5 3.4" stroke="#fecdd3" stroke-width="1.5" stroke-linecap="round"/><circle cx="8.5" cy="12.5" r="1.1" fill="#9f1239"/></svg>`,
    health: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 20s-7.5-4.6-9.2-9.2C1.4 7.4 3.6 4 7.2 4 9.2 4 10.7 5 12 6.6 13.3 5 14.8 4 16.8 4c3.6 0 5.8 3.4 4.4 6.8C19.5 15.4 12 20 12 20Z" fill="#e11d48" stroke="#9f1239" stroke-width="1.7"/></svg>`,
    // === KRONA-MAT END: SVG ===
    lumber: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="12,3 5,13 19,13" fill="#22c55e" stroke="#14532d" stroke-width="1.6"/><rect x="10.2" y="13" width="3.6" height="7" fill="#92400e"/><path d="M16 17l4 3" stroke="#e2e8f0" stroke-width="2" stroke-linecap="round"/></svg>`,
    quarry: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="2,19 8,7 13,13 17,8 22,19" fill="#64748b" stroke="#1e293b" stroke-width="1.8"/><path d="M15 4l5 5" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    tavern: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M7 6h10v11a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V6Z" fill="#d97706" stroke="#78350f" stroke-width="1.8"/><path d="M17 9h2.5a2 2 0 0 1 0 4H17" stroke="#d97706" stroke-width="2"/><path d="M7 9.5h10" stroke="#fef08a" stroke-width="2"/></svg>`,
    market: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 10l2-5h14l2 5H3Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.6"/><rect x="5" y="10" width="14" height="9" fill="#fef3c7" stroke="#78350f" stroke-width="1.6"/><path d="M9 5v5M15 5v5" stroke="#fef3c7" stroke-width="1.6"/></svg>`,
    // === KRONA-STAD START: SVG ===
    brewery: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="4" y="8" width="16" height="12" rx="1.5" fill="#e8d5a8" stroke="#5a3418" stroke-width="1.7"/><path d="M4 12h16" stroke="#5a3418" stroke-width="1.5"/><path d="M3 8l9-4 9 4" fill="#c4553a" stroke="#7c2d12" stroke-width="1.6"/><ellipse cx="9" cy="16" rx="2.4" ry="3" fill="#b45309" stroke="#78350f" stroke-width="1.4"/><ellipse cx="15" cy="16" rx="2.4" ry="3" fill="#b45309" stroke="#78350f" stroke-width="1.4"/></svg>`,
    church: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 20V10l6-4 6 4v10H3Z" fill="#cbd5e1" stroke="#334155" stroke-width="1.7"/><rect x="15" y="4" width="6" height="16" fill="#94a3b8" stroke="#1e293b" stroke-width="1.6"/><path d="M14 4h8v3h-3V4h-2v3h-3V4Z" fill="#64748b" stroke="#1e293b" stroke-width="1.3"/><path d="M18 2v4M16 4h4" stroke="#fbbf24" stroke-width="1.8" stroke-linecap="round"/><path d="M7 20v-4h4v4" fill="#78350f"/></svg>`,
    infirmary: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 20V11l9-6 9 6v9H3Z" fill="#fef3c7" stroke="#78350f" stroke-width="1.7"/><path d="M3 11l9-6 9 6" fill="#c4553a" stroke="#7c2d12" stroke-width="1.6"/><path d="M12 13v6M9 16h6" stroke="#a12f25" stroke-width="2.2" stroke-linecap="round"/></svg>`,
    firehouse: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 8h14l-2 13H7L5 8Z" fill="#a8713d" stroke="#5a3418" stroke-width="1.7" stroke-linejoin="round"/><ellipse cx="12" cy="8" rx="7" ry="2" fill="#46a8e0" stroke="#5a3418" stroke-width="1.4"/><path d="M5.500 8C6 1 18 1 18.500 8" stroke="#4b5563" stroke-width="1.5"/><path d="M12 19c-2.400 0-3.600-1.500-3.600-3.300 0-2 2.100-2.700 2.400-4.700 2 .8 4.800 2.700 4.800 5C15.600 17.700 14.400 19 12 19Z" fill="#f97316" stroke="#b91c1c" stroke-width="1.1"/></svg>`,
    bathhouse: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 13h18v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-3Z" fill="#a8713d" stroke="#5a3418" stroke-width="1.7"/><ellipse cx="12" cy="13" rx="9" ry="2.4" fill="#46a8e0" stroke="#0c4a6e" stroke-width="1.4"/><path d="M8 9c-1.4-1.6 1.4-2.6 0-4.4M12 8.4c-1.4-1.6 1.4-2.6 0-4.4M16 9c-1.4-1.6 1.4-2.6 0-4.4" stroke="#5f9b86" stroke-width="1.7" stroke-linecap="round"/></svg>`,
    harbor: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M2 16h20" stroke="#78350f" stroke-width="2.2"/><path d="M4 16V9h8v7" fill="#d6b17a" stroke="#5a3418" stroke-width="1.6"/><path d="M4 9l4-3 4 3" fill="#c4553a" stroke="#7c2d12" stroke-width="1.5"/><path d="M14 8v8M14 8h6l-1.5 4H14" stroke="#475569" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 19c3-2 5 2 8 0s5 2 8 0 4 2 6 0" stroke="#0369a1" stroke-width="1.8" fill="none"/></svg>`,
    beer: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M7 8h8v10a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V8Z" fill="#d97706" stroke="#78350f" stroke-width="1.7"/><path d="M15 10h2.6a2.2 2.2 0 0 1 0 4.4H15" stroke="#d97706" stroke-width="1.8"/><path d="M8 6.2c.6-1.4 2-2.2 4-2.2s3.4.8 4 2.2" stroke="#fde68a" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    // === KRONA-STAD END: SVG ===
    wall: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M4 20V8h4v3h3V8h2v3h3V8h4v12H4Z" fill="#94a3b8" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"/></svg>`,
    gate: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 21V8h2V5l1.500-2L8 5v3h8V5l1.500-2L19 5v3h2v13H3Z" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.700" stroke-linejoin="round"/><path d="M8 21v-6a4 4 0 0 1 8 0v6H8Z" fill="#5a3418" stroke="#1e293b" stroke-width="1.500"/><path d="M10.700 12v9M13.300 12v9M8 17h8" stroke="#cbd5e1" stroke-width="1.200"/></svg>`,
    moat: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M2 6h5v13H2zM17 6h5v13h-5z" fill="#94a3b8" stroke="#1e293b" stroke-width="1.700"/><path d="M7 11h10v8H7z" fill="#46a8e0" stroke="#1e293b" stroke-width="1.700"/><path d="M9 14c1-1 2 1 3 0s2 1 3 0" stroke="#e0f2fe" stroke-width="1.500" stroke-linecap="round"/></svg>`,
    tower: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="7" y="7" width="10" height="13" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.8"/><path d="M6 7V4h3v2h2V4h2v2h2V4h3v3H6Z" fill="#94a3b8" stroke="#1e293b" stroke-width="1.5"/><rect x="10.5" y="10" width="3" height="5" rx="1.5" fill="#0f172a"/></svg>`,
    castle: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="4" y="9" width="16" height="11" fill="#e2e8f0" stroke="#334155" stroke-width="1.8"/><path d="M3 9V5h3v2h3V5h2v2h2V5h3v2h3V5h2v4H3Z" fill="#cbd5e1" stroke="#334155" stroke-width="1.6"/><path d="M10 20v-5a2 2 0 0 1 4 0v5" fill="#78350f"/></svg>`,
    save: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 4h11l3 3v13H5V4Z" fill="#38bdf8" stroke="#0c4a6e" stroke-width="1.8"/><rect x="8" y="4" width="7" height="5" fill="#e0f2fe"/><rect x="8" y="13" width="8" height="5" fill="#0f172a"/></svg>`,
    trash: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" stroke="#fca5a5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    wrench: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M14.7 6.3a4.5 4.5 0 0 0-5.9 5.9L4 17l3 3 4.8-4.8a4.5 4.5 0 0 0 5.9-5.9l-2.4 2.4-2.4-2.4 2.2-2Z" fill="#fbbf24" stroke="#78350f" stroke-width="1.6"/></svg>`,
    sound: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="4,9 9,9 15,4 15,20 9,15 4,15" fill="#f8fafc"/><path d="M18 9a4 4 0 0 1 0 6" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/></svg>`,
    soundOff: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="4,9 9,9 15,4 15,20 9,15 4,15" fill="#94a3b8"/><path d="M18 9l4 6M22 9l-4 6" stroke="#f87171" stroke-width="2" stroke-linecap="round"/></svg>`,
    flag: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 20V4" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round"/><path d="M5 5h13l-3 4.5 3 4.5H5V5Z" fill="#38bdf8" stroke="#0369a1" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
    pause: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="6" y="5" width="4.5" height="14" rx="1" fill="currentColor"/><rect x="13.5" y="5" width="4.5" height="14" rx="1" fill="currentColor"/></svg>`,
    play: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M8 5.5v13l12-6.5L8 5.5Z" fill="currentColor"/></svg>`,
    rewind: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M11 6v12L2.5 12 11 6Z" fill="currentColor"/><path d="M21 6v12l-8.5-6L21 6Z" fill="currentColor"/></svg>`,
    forward: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 6v12l8.5-6L3 6Z" fill="currentColor"/><path d="M13 6v12l8.5-6L13 6Z" fill="currentColor"/></svg>`,
    skip1: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M7 6v12l11-6L7 6Z" fill="currentColor"/></svg>`,
    skip2: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M3 6v12l8.5-6L3 6Z" fill="currentColor"/><path d="M13 6v12l8.5-6L13 6Z" fill="currentColor"/></svg>`,
    skip3: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M1.5 6.5v11L8 12 1.5 6.5Z" fill="currentColor"/><path d="M8.5 6.5v11L15 12 8.5 6.5Z" fill="currentColor"/><path d="M15.5 6.5v11L22 12 15.5 6.5Z" fill="currentColor"/></svg>`,
    plus: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    minus: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    grip: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M8 6h8M8 12h8M8 18h8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`,
    prioUp: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M6 14l6-7 6 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    prioDown: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M6 10l6 7 6-7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    // === NYA-BYGGNADER START: ICONS ===
    smokehouse: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 4c-1.6-1 1.4-2.2 0-3.6" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round"/><polygon points="3,13 12,5 21,13" fill="#6b5a4a" stroke="#2a1c10" stroke-width="1.7" stroke-linejoin="round"/><rect x="5.500" y="13" width="13" height="7.500" fill="#a8713d" stroke="#2a1c10" stroke-width="1.6"/><path d="M9 14.500v3.200M12 14.500v4M15 14.500v3.200" stroke="#cbd5e1" stroke-width="2" stroke-linecap="round"/></svg>`,
    saltcellar: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M2.500 20v-6c0-4 4-7 9.500-7s9.500 3 9.500 7v6h-19Z" fill="#b9553a" stroke="#431407" stroke-width="1.7" stroke-linejoin="round"/><path d="M9 20v-4a3 3 0 0 1 6 0v4" fill="#1e293b" stroke="#431407" stroke-width="1.4"/><path d="M6 11c.8-1.600 2-2.600 3.500-3M18 11c-.8-1.600-2-2.600-3.500-3" stroke="#fde68a" stroke-width="1.3" stroke-linecap="round"/><rect x="3.500" y="16.500" width="4" height="3.500" fill="#f8fafc" stroke="#334155" stroke-width="1.3"/><path d="M18.500 3c-1 1 .8 1.800 0 3" stroke="#94a3b8" stroke-width="1.500" stroke-linecap="round"/></svg>`,
    bigwarehouse: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="1,11 9,5 17,11" fill="#a16207" stroke="#422006" stroke-width="1.6" stroke-linejoin="round"/><path d="M2.500 11v9.500M15.500 11v9.500" stroke="#422006" stroke-width="2"/><circle cx="6" cy="17.500" r="2.400" fill="#d6a35c" stroke="#422006" stroke-width="1.3"/><circle cx="10.800" cy="17.500" r="2.400" fill="#d6a35c" stroke="#422006" stroke-width="1.3"/><rect x="17" y="15" width="5.500" height="5.500" fill="#cbd5e1" stroke="#1e293b" stroke-width="1.4"/><path d="M19 20.500V3h3.500M19 4.500l-4 3M22 3v4" stroke="#7c2d12" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    biggranary: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><polygon points="1.500,11 5.500,4 18.500,4 22.500,11" fill="#c2410c" stroke="#7c2d12" stroke-width="1.6" stroke-linejoin="round"/><rect x="3" y="11" width="18" height="6.500" fill="#fde68a" stroke="#78350f" stroke-width="1.6"/><path d="M5 17.500v3.500M9.500 17.500v3.500M14.500 17.500v3.500M19 17.500v3.500" stroke="#475569" stroke-width="2.200"/><rect x="10" y="12.500" width="4" height="5" fill="#92400e" stroke="#78350f" stroke-width="1"/><path d="M8.500 4V2.500M15.500 4V2.500" stroke="#7c2d12" stroke-width="1.800" stroke-linecap="round"/></svg>`,
    cathedral: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 1.500 15 9v11H9V9l3-7.500Z" fill="#cbd5e1" stroke="#334155" stroke-width="1.6" stroke-linejoin="round"/><path d="M9 20v-6.500H2.500V20H9ZM15 20v-6.500h6.500V20H15Z" fill="#e2e8f0" stroke="#334155" stroke-width="1.6" stroke-linejoin="round"/><path d="M10.700 20v-3.200a1.300 1.300 0 0 1 2.600 0V20" fill="#1e293b"/><circle cx="12" cy="11.500" r="1.500" fill="#fbbf24" stroke="#334155" stroke-width="1"/><path d="M5 17v-1.500M19 17v-1.500" stroke="#475569" stroke-width="1.600" stroke-linecap="round"/></svg>`,
    park: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 18v-6" stroke="#6b3f1d" stroke-width="2.600"/><circle cx="12" cy="8" r="6" fill="#4d9a34" stroke="#14532d" stroke-width="1.600"/><path d="M2 17h20M2 20h20" stroke="#a07a48" stroke-width="1.600"/><path d="M4 15.500V21.500M8 15.500V21.500M16 15.500V21.500M20 15.500V21.500" stroke="#6b3f1d" stroke-width="1.700"/><circle cx="6" cy="14.500" r="1.400" fill="#e0436a"/><circle cx="18" cy="14.500" r="1.400" fill="#fbbf24"/></svg>`,
    woodwall: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M2.500 20.500V9l2.200-3.500L6.900 9v11.500M6.900 20.500V8l2.200-3.500L11.300 8v12.500M11.300 20.500V9l2.200-3.500L15.700 9v11.500M15.700 20.500V8l2.200-3.500L20.100 8v12.500M20.100 20.500V9l1.400-2.300" fill="#a8713d" stroke="#3b2210" stroke-width="1.600" stroke-linejoin="round" stroke-linecap="round"/><path d="M2.500 14h19" stroke="#334155" stroke-width="1.800"/></svg>`,
    // === NYA-BYGGNADER END: ICONS ===
    // === TORG START: ICONS ===
    square: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M2.500 7.500 12 3l9.500 4.500v9L12 21l-9.500-4.500v-9Z" fill="#d6cbb0" stroke="#57534e" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.200 5.300v13.400M12 3v18M16.800 5.300v13.400M2.500 12h19" stroke="#8f8a7e" stroke-width="1.1"/><rect x="9" y="10.500" width="6" height="4.500" rx="1" fill="#94a3b8" stroke="#334155" stroke-width="1.4"/><path d="M8.500 8 12 5.500 15.500 8" fill="#8a5a34" stroke="#422006" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.700 8v2.500M14.300 8v2.500" stroke="#422006" stroke-width="1.3"/></svg>`,
    rider: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="6" y="16" width="12" height="5" fill="#cbd5e1" stroke="#334155" stroke-width="1.5"/><path d="M7 15.500 8 11l5-2 2-4.500 4.500 1-.500 2-2.500.300-1 4 3 .700-.700 2.500M8 11l-2.500 3" fill="#5f9b86" stroke="#1f4b3e" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M10.500 9.500V5.500M8 2.500l2.500 4.500" stroke="#1f4b3e" stroke-width="2" stroke-linecap="round"/><path d="M9.200 4.200h2.800l.300-1.900-1 .800-.700-1-.700 1-1-.800.300 1.900Z" fill="#fbbf24"/></svg>`,
    guardian: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><rect x="6.500" y="17.500" width="11" height="4" fill="#cbd5e1" stroke="#334155" stroke-width="1.5"/><path d="M7.500 17.500 8.500 9h7l1 8.500h-9Z" fill="#e2e8f0" stroke="#334155" stroke-width="1.5" stroke-linejoin="round"/><path d="M9.500 8.500V5.200L12 2l2.500 3.200v3.300h-5Z" fill="#f1f5f9" stroke="#334155" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 6.200h4" stroke="#334155" stroke-width="1.4"/><path d="M12 10v7M10 12h4" stroke="#475569" stroke-width="1.6" stroke-linecap="round"/><path d="M15.500 11.500h4.500v3c0 1.500-2.200 3-2.200 3s-2.300-1.500-2.300-3v-3Z" fill="#fbbf24" stroke="#78350f" stroke-width="1.3"/></svg>`,
    bigmarket: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M12 2v18" stroke="#422006" stroke-width="1.6"/><path d="M2 5.500c4 2 7 0 10-3 3 3 6 5 10 3" stroke="#7f1d1d" stroke-width="1.3"/><path d="m1.500 13 1.500-4h7l1.500 4h-10Z" fill="#ef4444" stroke="#7f1d1d" stroke-width="1.5" stroke-linejoin="round"/><path d="m12.500 13 1.500-4h7l1.500 4h-10Z" fill="#3b82f6" stroke="#1e3a8a" stroke-width="1.5" stroke-linejoin="round"/><rect x="2.500" y="15" width="8" height="5.500" fill="#fef3c7" stroke="#78350f" stroke-width="1.5"/><rect x="13.500" y="15" width="8" height="5.500" fill="#fef3c7" stroke="#78350f" stroke-width="1.5"/></svg>`,
    bigbakery: `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M1.500 20v-9L7 4l5.500 7v9h-11Z" fill="#fde68a" stroke="#78350f" stroke-width="1.6" stroke-linejoin="round"/><path d="M.8 11.500 7 3.500l6.200 8" stroke="#c2410c" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/><path d="M12.500 20v-3a5 5 0 0 1 10 0v3h-10Z" fill="#f59e0b" stroke="#78350f" stroke-width="1.6"/><path d="M15.500 20v-2a2 2 0 0 1 4 0v2" fill="#451a03"/><path d="M5 17.500c2.500-1 4-3.500 3.700-4.700-.3-1.100-1.700-.8-1.700.2 0-1-1.400-1.300-1.700-.2C5 14 6.500 16.500 9 17.500" stroke="#92400e" stroke-width="1.4" stroke-linecap="round"/></svg>`,
    // === TORG END: ICONS ===
  };
  return map[name] || map.gold;
}

/* ============================================================================
   LJUDMOTOR (WEB AUDIO)
   ============================================================================ */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  ensure() {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch (e) {
      return null;
    }
  }
  tone(freq, type = 'triangle', dur = 0.12, vol = 0.08, delay = 0) {
    try {
      const ctx = this.ensure();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (e) {}
  }
  click() { this.tone(520, 'sine', 0.06, 0.05); }
  build() {}
  turn() {}
  alert() {}
}

const sound = new SoundEngine();

function bindRecruitButtons(root) {
  root.querySelectorAll('[data-trade]').forEach(btn => btn.addEventListener('click', () => trade(...btn.dataset.trade.split(':'))));
  root.querySelectorAll('[data-boat]').forEach(btn => btn.addEventListener('click', () => buildBoat(btn.dataset.boat)));
  root.querySelector('[data-buy-person]')?.addEventListener('click', buyPerson);
  root.querySelectorAll('[data-recruit]').forEach(btn => btn.addEventListener('click', () => recruit(btn.dataset.recruit)));
  // === KRONA-JARN START: BIND_CRAFT ===
  root.querySelectorAll('[data-gear]').forEach(btn => btn.addEventListener('click', () => buyGear(...btn.dataset.gear.split(',').map(Number))));
  root.querySelectorAll('[data-craft]').forEach(btn => btn.addEventListener('click', () => {
    const [sx, sy, craft] = btn.dataset.craft.split(',');
    const bld = state.tiles[Number(sy)]?.[Number(sx)]?.building;
    if (!bld || bld.type !== 'smithy') return;
    bld.craft = craft;
    sound.click();
    saveGame(true);
    openTileSheet(Number(sx), Number(sy));
    updateUI();
  }));
  root.querySelectorAll('[data-lumber]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [sx, sy, mode] = btn.dataset.lumber.split(',');
      const bld = state.tiles[Number(sy)]?.[Number(sx)]?.building;
      if (!bld || bld.type !== 'lumber') return;
      bld.lumberMode = mode === 'clear' ? 'clear' : 'cycle';
      sound.click();
      saveGame(true);
      openTileSheet(Number(sx), Number(sy));
      updateUI();
    });
  });
  // === KRONA-JARN END: BIND_CRAFT ===
  root.querySelectorAll('[data-wanted]').forEach(btn => btn.addEventListener('click', () => {
    sound.click();
    adjustWanted(...btn.dataset.wanted.split(',').map(Number));
  }));
  root.querySelectorAll('[data-move]').forEach(btn => btn.addEventListener('click', () => {
    sound.click();
    moveJob(...btn.dataset.move.split(',').map(Number));
  }));
  root.querySelectorAll('[data-move-job]').forEach(btn => btn.addEventListener('click', () => {
    sound.click();
    const [id, step] = btn.dataset.moveJob.split(',');
    moveJobGroup(id, Number(step));
  }));
  root.querySelectorAll('[data-job-max]').forEach(btn => btn.addEventListener('click', () => {
    sound.click();
    const [id, delta] = btn.dataset.jobMax.split(',');
    adjustGroupMax(id, Number(delta));
  }));
  root.querySelectorAll('[data-wage]').forEach(btn => btn.addEventListener('click', () => {
    sound.click();
    cycleWage(btn.dataset.wage);
  }));
  root.querySelectorAll('[data-open]').forEach(btn => btn.addEventListener('click', () => {
    sound.click();
    openTileSheet(...btn.dataset.open.split(',').map(Number));
  }));
  bindJobDrag(root);
}

function bindJobDrag(root) {
  const list = root.querySelector('.job-list');
  if (!list) return;
  list.addEventListener('pointerdown', e => {
    if (e.button) return;
    if (e.target.closest('[data-job-max], [data-wage]')) return;
    const fromHandle = e.target.closest('[data-job-drag]');
    if (e.pointerType === 'touch' && !fromHandle) return;
    const row = e.target.closest('.job-row');
    if (!row || !list.contains(row)) return;
    if (fromHandle) e.preventDefault();
    const pointerId = e.pointerId;
    const startX = e.clientX;
    const startY = e.clientY;
    let dragging = false;
    let placeholder = null;
    let offsetX = 0;
    let offsetY = 0;
    const sheet = document.getElementById('sheetModal');

    const placeSlot = y => {
      const items = [...list.querySelectorAll('.job-row, .job-placeholder')];
      for (const item of items) {
        if (item === placeholder) continue;
        const box = item.getBoundingClientRect();
        if (y < box.top + box.height / 2) {
          item.before(placeholder);
          return;
        }
      }
      const last = items.filter(el => el !== placeholder).pop();
      if (last) last.after(placeholder);
    };

    const lift = ev => {
      dragging = true;
      const rect = row.getBoundingClientRect();
      offsetX = ev.clientX - rect.left;
      offsetY = ev.clientY - rect.top;
      placeholder = document.createElement('div');
      placeholder.className = 'job-placeholder';
      placeholder.style.height = rect.height + 'px';
      row.after(placeholder);
      row.classList.add('job-ghost');
      row.style.width = rect.width + 'px';
      row.style.left = rect.left + 'px';
      row.style.top = rect.top + 'px';
      document.body.appendChild(row);
      sheet?.classList.add('job-dragging');
      try { list.setPointerCapture(pointerId); } catch (err) {}
    };

    const onMove = ev => {
      if (ev.pointerId !== pointerId) return;
      if (!dragging) {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) < 8) return;
        ev.preventDefault();
        lift(ev);
      }
      ev.preventDefault();
      row.style.left = (ev.clientX - offsetX) + 'px';
      row.style.top = (ev.clientY - offsetY) + 'px';
      placeSlot(ev.clientY);
      if (sheet) {
        const box = sheet.getBoundingClientRect();
        if (ev.clientY < box.top + 40) sheet.scrollTop -= 14;
        else if (ev.clientY > box.bottom - 40) sheet.scrollTop += 14;
      }
    };

    const onUp = ev => {
      if (ev.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', onMove, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onUp, true);
      try { list.releasePointerCapture(pointerId); } catch (err) {}
      sheet?.classList.remove('job-dragging');
      if (!dragging) return;
      placeholder.replaceWith(row);
      row.classList.remove('job-ghost');
      row.style.cssText = '';
      const ids = [...list.querySelectorAll('.job-row')].map(r => r.dataset.job);
      if (applyVisibleJobOrder(ids)) sound.click();
    };

    window.addEventListener('pointermove', onMove, { capture: true, passive: false });
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);
  });
}

/* ============================================================================
   UI, PLACERINGSBEKRÄFTELSE, BYGGMENY & DETALJPANEL
   ============================================================================ */
let toastTimer = null;
function showToast(msg) {
  if (simQuiet) return;
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
}

function closeAllDrawers() {
  armedFest = null;
  document.getElementById('buildDrawer').classList.remove('open');
  document.getElementById('sheetModal').classList.remove('open');
  document.getElementById('openBuildBtn').classList.remove('active');
  activeSheet = null;
  selectedUnitIds.clear();
  selectedTiles = [];
  pickingGuardBuilding = false;
  document.getElementById('unitPanel').classList.remove('visible');
}

const RES_NAMES = { gold: 'gold', wood: 'wood', stone: 'stone', wheat: 'wheat', bread: 'bread',
  fish: 'fish', apples: 'apples', meat: 'meat', beer: 'beer',
  iron: 'iron', charcoal: 'charcoal', tools: 'tools', weapons: 'weapons', armor: 'armor', hides: 'hides', leather: 'leather'
};
const RES_KEYS = { gold: 'gold', wood: 'wood', stone: 'stone', wheat: 'wheat', bread: 'bread', beer: 'beer',
  iron: 'iron', charcoal: 'charcoal', tools: 'tools', weapons: 'weapons', armor: 'armor'
};

function formatCostTags(cost) {
  return Object.entries(cost || {})
    .filter(([, amount]) => amount > 0)
    .map(([key, amount]) => {
      const cant = state && amount > state[key] ? ' cant' : '';
      return `<span class="cost-tag${cant}" title="${RES_NAMES[key] || key}">${svgIcon(key, 12)} ${amount}</span>`;
    })
    .join('');
}

function withResIcons(text) {
  if (!text) return '';
  return String(text).replace(/([+\-]?\d+(?:[.,]\d+)?)\s*(gold|charcoal|wood|stone|wheat|bread|iron|tools|weapons|armor)/g, (_, n, word) => {
    const key = RES_KEYS[word];
    return `<span class="cost-tag" title="${word}">${svgIcon(key, 12)} ${n}</span>`;
  });
}

const IS_TOUCH = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : false;
const TAP = IS_TOUCH ? 'Tap' : 'Click';
const tapLower = IS_TOUCH ? 'tap' : 'click';

function renderPlacePanel() {
  const panel = document.getElementById('placePanel');
  if (!selectedBuildId || !state) {
    panel.classList.remove('visible');
    return;
  }
  const def = BUILD_DEFS[selectedBuildId];
  panel.classList.add('visible');
  document.getElementById('placeIcon').innerHTML = svgIcon(def.id, 24);
  document.getElementById('placeTitle').firstChild.textContent = def.name;
  const isCastle = def.id === 'castle';
  document.getElementById('placeTitle').firstChild.textContent = isCastle ? 'Place your keep' : def.name;
  document.getElementById('placeCosts').innerHTML = formatCostTags(def.cost);
  document.getElementById('cancelBuildBtn').style.display = isCastle ? 'none' : '';
  document.getElementById('rotateBuildBtn').classList.toggle('show', canRotateType(def.id));

  const confirmBtn = document.getElementById('confirmBuildBtn');
  if (!pendingBuildTile) {
    confirmBtn.textContent = isCastle ? 'Place here' : 'Build here';
    document.getElementById('placeCoords').textContent = '';
    document.getElementById('placeBonus').innerHTML = isCastle
      ? (IS_TOUCH ? 'Tap where your realm begins. Drag to pan the map. Raiders land on the coast.'
                  : 'Click where your realm begins. R rotates the keep. Raiders land on the coast.')
      : (IS_TOUCH ? 'Tap a green tile to choose a spot' : 'Move mouse and click to place · R rotates · Esc cancels');
    document.getElementById('placeBonus').className = 'place-bonus hint';
    confirmBtn.disabled = true;
    return;
  }

  const { x, y } = pendingBuildTile;
  const tile = state.tiles[y][x];
  const valid = canBuildOn(def, tile);
  const affordable = canAfford(def.cost);

  document.getElementById('placeCoords').textContent = `Tile (${x + 1}, ${y + 1})`;
  const bonusEl = document.getElementById('placeBonus');
  bonusEl.innerHTML = isCastle ? 'Your keep will be built here. If you lose it, you lose the game.' : withResIcons(getAdjacencyBonusText(def.id, x, y));
  bonusEl.className = 'place-bonus';

  confirmBtn.disabled = !(valid && affordable);
  const label = isCastle ? 'Place here' : 'Build here';
  if (!confirmBtn.querySelector('svg') || confirmBtn.textContent.trim() !== label) {
    confirmBtn.innerHTML = `${svgIcon('check', 16)} <span>${label}</span>`;
  }
}

function cancelBuildSelection() {
  selectedBuildId = state && !state.castle ? 'castle' : null;
  pendingBuildTile = null;
  pendingBuildRot = 0;
  buildTurned = false;
  renderPlacePanel();
  renderBuildList();
}

function renderBuildList() {
  if (!state) return;
  const list = document.getElementById('buildList');
  const items = Object.values(BUILD_DEFS).filter(d => d.id !== 'castle' && d.cat === activeCategory);
  list.innerHTML = '';

  for (const def of items) {
    const ok = canAfford(def.cost);
    const isSel = selectedBuildId === def.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.id = def.id;
    btn.className = `build-card ${isSel ? 'selected' : ''} ${ok ? '' : 'unaffordable'}`;
    btn.innerHTML = `
      <div class="b-info">
        <div class="b-top">
          <span class="b-name">${def.name}</span>
          <span class="b-yield">${withResIcons(def.yieldText)}</span>
        </div>
        <div class="b-desc">${withResIcons(def.shortDesc)}</div>
        <div class="b-costs">${formatCostTags(def.cost)}${JOBS[def.id] ? `<span class="cost-tag">${svgIcon('pop', 12)} ${JOBS[def.id]} arbetare</span>` : ''}</div>
      </div>
    `;
    btn.prepend(createBuildingPreview(def.id));
    btn.addEventListener('click', () => {
      sound.click();
      if (selectedBuildId === def.id) {
        cancelBuildSelection();
      } else {
        selectedBuildId = def.id;
        pendingBuildRot = 0;
        buildTurned = false;
        if (selectedInspectTile && canBuildOn(def, state.tiles[selectedInspectTile.y][selectedInspectTile.x])) {
          pickBuildTile(selectedInspectTile.x, selectedInspectTile.y);
        } else {
          pendingBuildTile = null;
        }
        closeAllDrawers();
        renderBuildList();
        renderPlacePanel();
        showToast(`${TAP} the map to place ${def.name}`);
      }
    });
    list.appendChild(btn);
  }
}

// Priser hålls till jämna tal: 1-5, sedan 10, 15, 20 …
const niceCost = v => v <= 5 ? Math.max(1, Math.round(v)) : Math.round(v / 5) * 5;
// Träväg kan bli stenväg, allt annat har tre nivåer
function upgradeCost(b) {
  if (b.type === 'road') return { stone: 2 };
  // Trämuren byggs om till en stenmur (kostar som en ny stenmur, ingen ny mur ska bli dyrare)
  if (b.type === 'woodwall') return { stone: 4 };
  if (b.type === 'castle') return b.level === 1
    ? { gold: 60, wood: 20, stone: 20 }
    : { gold: 150, wood: 30, stone: 40 };
  const cost = {};
  for (const [key, v] of Object.entries(BUILD_DEFS[b.type].cost)) if (v) cost[key] = niceCost(v * (b.level + 0.5));
  return cost;
}

function repairBuilding(x, y) {
  ({ x, y } = anchorOf(x, y));
  const b = state.tiles[y][x].building;
  if (!b || b.hp >= b.maxHp || b.build) return;
  if (isBurning(b)) {
    showToast('Put out the fire first');
    return;
  }
  const cost = { wood: 2, stone: 1 };
  if (!canAfford(cost)) {
    showToast('Not enough resources to repair');
    return;
  }
  payCost(cost);
  delete b.fire; // sot och hål i taket lagas
  b.hp = b.maxHp;
  spawnBurst(x, y, '#38bdf8', 12);
  spawnFloatingText(x, y, 'Repaired!', '#7dd3fc');
  sound.build();
  saveGame(true);
  updateUI();
  openTileSheet(x, y);
  showToast('Building repaired');
}

function demolishBuilding(x, y) {
  ({ x, y } = anchorOf(x, y));
  const tile = state.tiles[y][x];
  const b = tile.building;
  if (!b || b.type === 'castle') return;
  const def = BUILD_DEFS[b.type];
  // Man får tillbaka hälften när man river, men inget för det som brinner eller redan brunnit ner
  if (!isRuin(b) && !isBurning(b)) for (const key of ['gold', 'wood', 'stone']) addGoods(key, Math.floor((def.cost[key] || 0) * 0.5), tile);
  salvageGoods(b, tile);
  removeBuildingAt(x, y);
  if (b.build?.was) tile.building = b.build.was; // avbryts porten står vägen eller muren kvar
  recalcPop(state);
  rebuildVillagers(state);
  spawnBurst(x, y, '#94a3b8', 14);
  spawnFloatingText(x, y, 'Demolished', '#cbd5e1');
  sound.click();
  saveGame(true);
  closeAllDrawers();
  updateUI();
  showToast(`${def.name} demolished`);
}

function resourceRate(econ, key) {
  if (key === 'stone') return econ.stoneInc || 0;
  return econ[`${key}Net`] ?? econ[`${key}Inc`] ?? 0;
}
function resourceSheetHtml(key, econ) {
  const r = HUD_RES.find(x => x.key === key);
  if (!r) return '';
  const have = Math.floor(state[key] || 0);
  const cap = state.castle ? storeCap(key) : null;
  const net = resourceRate(econ, key);
  const inc = econ[`${key}Inc`];
  const used = econ[`${key}Used`];
  const sign = n => `${n >= 0 ? '+' : ''}${perSeason(n)}`;
  const grp = hudGroupOf(key);
  const away = goodsOutside(key);
  const awayBox = (label, n) => n >= 0.5 ? `<div class="stat-box"><div class="stat-label">${label}</div><div class="stat-num">${Math.round(n)}</div></div>` : '';
  return `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          <div class="b-icon-box">${svgIcon(r.icon, 24)}</div>
          <div>
            <div class="sheet-title">${r.name}</div>
            <div class="sheet-sub">${RES_BLURB[key] || ''}</div>
          </div>
        </div>
        <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
      </div>
      <div class="stat-grid">
        <div class="stat-box"><div class="stat-label">In all stores</div><div class="stat-num">${have}</div></div>
        <div class="stat-box"><div class="stat-label">Storage cap</div><div class="stat-num">${cap == null ? '–' : cap}</div></div>
        <div class="stat-box"><div class="stat-label">Change/season</div><div class="stat-num ${net >= 0 ? 'pos' : 'neg'}">${sign(net)}</div></div>
        ${inc != null ? `<div class="stat-box"><div class="stat-label">Income/season</div><div class="stat-num pos">${sign(inc)}</div></div>` : ''}
        ${used != null ? `<div class="stat-box"><div class="stat-label">Used/season</div><div class="stat-num neg">-${perSeason(used)}</div></div>` : ''}
        ${awayBox('At producers & workshops', away.piles)}
        ${awayBox('In household pantries', away.homes)}
        ${awayBox('At the market', away.markets)}
      </div>
      ${fullNote([key])}
      ${TRADE_GOODS[key] ? tradeSection([key]) : ''}
      ${grp ? `<button type="button" class="act-btn" id="sheetBackBtn" data-back="${grp.key}">‹ ${grp.name}</button>` : ''}
  `;
}
// Samlingsrutan: varje resurs i gruppen med lager och förändring. Tryck på en rad för detaljer.
function groupSheetHtml(gkey, econ) {
  const g = HUD_GROUPS.find(x => x.key === gkey);
  if (!g) return '';
  const rows = g.members.map(k => {
    const r = HUD_RES.find(x => x.key === k);
    const have = Math.floor(state[k] || 0);
    const cap = state.castle ? storeCap(k) : null;
    const net = resourceRate(econ, k);
    const n = perSeason(net);
    const full = state.castle && isFull(k);
    return `<button type="button" class="group-row" data-res="${k}">
        <span class="group-ico">${svgIcon(r.icon, 20)}</span>
        <span class="group-name">${r.name}</span>
        <span class="group-have ${full ? 'neg' : ''}">${have}${cap == null ? '' : ` / ${cap}`}</span>
        <span class="group-rate ${net >= 0 ? 'pos' : 'neg'}">${net >= 0 ? '+' : ''}${n}</span>
      </button>`;
  }).join('');
  const total = g.members.reduce((n, k) => n + Math.floor(state[k] || 0), 0);
  return `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          <div class="b-icon-box">${svgIcon(g.icon, 24)}</div>
          <div>
            <div class="sheet-title">${g.name}</div>
            <div class="sheet-sub">Total ${total}. Change per season on the right.</div>
          </div>
        </div>
        <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
      </div>
      <div class="group-list">${rows}</div>
      ${g.key === 'food' ? fullNote(g.members) : ''}
  `;
}

// === BOENDE START: JOY_VIEW ===
function setJoyView(on) {
  joyView = Boolean(on) && Boolean(state);
  renderJoyPanel();
}
function joyStats() {
  const homes = homeListOf(state).filter(h => (h.b.folk || []).length > 0);
  let folk = 0, unhappy = 0, sick = 0, homesLow = 0, hp = 0, joy = 0;
  for (const h of homes) {
    const n = h.b.folk.length, j = joyOf(state, h.b);
    folk += n; joy += j * n;
    if (j < CONFIG.balance.leaveBelow) { unhappy += n; homesLow++; }
    for (const r of h.b.folk) { hp += r.hp; if (r.hp < CONFIG.balance.dieBelow) sick++; }
  }
  return { homes: homes.length, folk, unhappy, homesLow, sick, joy: folk ? joy / folk : state.happiness, hp: folk ? hp / folk : state.health };
}
function renderJoyPanel() {
  const el = document.getElementById('joyPanel');
  if (!el) return;
  if (!joyView || !state) { el.classList.remove('show'); return; }
  const st = joyStats();
  const stops = [0, 25, 50, 75, 100].map(v => `${joyCss(v)} ${v}%`).join(', ');
  el.innerHTML = `
    <div class="joy-title"><span>Happiness by home</span><button type="button" class="joy-close" id="joyCloseBtn" aria-label="Close happiness view">&times;</button></div>
    <div class="joy-scale" style="background: linear-gradient(90deg, ${stops})"></div>
    <div class="joy-ends"><span>0</span><span>${CONFIG.balance.leaveBelow} leave</span><span>100</span></div>
    <div class="joy-row"><span>Average</span><b>${Math.round(st.joy)}</b></div>
    <div class="joy-row"><span>Unhappy villagers</span><b class="${st.unhappy ? 'neg' : ''}">${st.unhappy}</b></div>
    <div class="joy-row"><span>Homes below ${CONFIG.balance.leaveBelow}</span><b class="${st.homesLow ? 'neg' : ''}">${st.homesLow} of ${st.homes}</b></div>
    <div class="joy-row"><span>Sick (health below ${CONFIG.balance.dieBelow})</span><b class="${st.sick ? 'neg' : ''}">${st.sick}</b></div>`;
  el.classList.add('show');
  document.getElementById('joyCloseBtn')?.addEventListener('click', () => setJoyView(false));
}
// Mörkrött #7f1d1d till mörkgrönt #14532d över 0-100, blandat i HSL så att mitten inte blir lerig
function joyColorRgb(v) {
  const t = Math.max(0, Math.min(1, v / 100));
  const a = [0, 0.63, 0.30], b = [0.395, 0.62, 0.20]; // H (0-1), S, L
  const h = a[0] + (b[0] - a[0]) * t, s = a[1] + (b[1] - a[1]) * t, l = a[2] + (b[2] - a[2]) * t;
  const f = n => {
    const k = (n + h * 12) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [f(0), f(8), f(4)];
}
function joyCss(v) {
  return 'rgb(' + joyColorRgb(v).map(c => Math.round(c * 255)).join(',') + ')';
}
const SERVICE_NAMES = { church: 'Church', tavern: 'Tavern', bathhouse: 'Bathhouse', food: 'Food in pantry', fuel: 'Warmth in home', beer: 'Beer in pantry', bakery: 'Bakery', bigbakery: 'Great Bakery', tannery: 'Tannery smell', manor: 'Merchant Manor', cathedral: 'Cathedral', park: 'Park', square: 'Town Square', rider: 'Equestrian King', guardian: 'The Guardian' };
// Husrutan: husets glädje, vad som höjer och sänker den, samt de boende och deras hälsa
function houseFolkHtml(b) {
  const B = CONFIG.balance;
  const econ = computeEconomy(state);
  const t = (econ.homeTargets || []).find(x => x.b === b);
  const folk = b.folk || [];
  const joy = joyOf(state, b);
  const sign = n => `${n >= 0 ? '+' : '−'}${Math.abs(Math.round(n * 10) / 10)}`;
  const line = (label, n) => `<div class="why-line"><span>${label}</span><b class="${n >= 0 ? 'pos' : 'neg'}">${sign(n)}</b></div>`;
  let why = '';
  if (t) {
    const S = B.happyScale;
    const tax = taxInfo(state.taxRate);
    const other = S * econ.rawHappy - S * tax.happyDelta;
    why += `<div class="why-line"><span>Base happiness for ${BUILD_DEFS[b.type].name.toLowerCase()}</span><b>${baseJoyOf(b.type)}</b></div>`;
    for (const [type, v] of Object.entries(t.parts || {})) if (v) why += line(SERVICE_NAMES[type] || type, S * v);
    why += line('Tax', S * tax.happyDelta);
    why += line('Season, wages & other', other);
    const linearSum = S * (econ.rawHappy + (t.localHappy || 0));
    const damp = joyGain(econ.rawHappy + (t.localHappy || 0)) - linearSum;
    if (damp < -0.05) why += line('Diminishing returns at high happiness', damp);
    why += `<div class="why-line"><span>Target for this home</span><b>${Math.round(t.joyTarget)}</b></div>`;
  }
  const risk = riskCurve(joy, B.leaveBelow, B.leaveMax);
  const people = folk.map((r, i) => `<div class="why-line"><span>Villager ${i + 1}</span><b class="${r.hp < B.dieBelow ? 'neg' : ''}">health ${Math.round(r.hp)}</b></div>`).join('');
  const avgHp = folk.length ? folk.reduce((n, r) => n + r.hp, 0) / folk.length : 0;
  return `<div class="house-folk">
    <div class="effect-head">Home happiness: ${Math.round(joy)}</div>
    ${why}
    <div class="sheet-sub">${joy < B.leaveBelow
      ? `Below ${B.leaveBelow} happiness: each resident has about a ${(risk * 100).toFixed(1)}% chance per day to leave.`
      : `Above ${B.leaveBelow} happiness: no one is leaving this home.`}</div>
    <div class="effect-head" style="margin-top:8px">Residents ${folk.length}/${(BUILD_DEFS[b.type].popCap || 0) * b.level}${folk.length ? ` · avg health ${Math.round(avgHp)}` : ''}</div>
    ${people || '<div class="sheet-sub">Empty</div>'}
  </div>`;
}
// === BOENDE END: JOY_VIEW ===

function openHudSheet(key) {
  if (!state) return;
  if (key === 'happy') {
    closeAllDrawers();
    setJoyView(!joyView);
    return;
  }
  closeAllDrawers();
  activeSheet = { type: 'hud', key };
  const modal = document.getElementById('sheetModal');
  const econ = computeEconomy(state);

  let html = '';
  if (key === 'gold') {
    const tax = taxInfo(state.taxRate);
    const happyTax = perSeason(tax.happyDelta);
    html = `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          <div class="b-icon-box">${svgIcon('gold', 24)}</div>
          <div>
            <div class="sheet-title">Treasury & tax</div>
            <div class="sheet-sub">${tax.label} (${econ.goldNet >= 0 ? '+' : ''}${perSeason(econ.goldNet)}/season)</div>
          </div>
        </div>
        <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
      </div>
      <div class="stat-grid">
        <div class="stat-box"><div class="stat-label">In treasury</div><div class="stat-num">${Math.floor(state.gold || 0)}</div></div>
        <div class="stat-box"><div class="stat-label">Storage cap</div><div class="stat-num">${state.castle ? storeCap('gold') : '–'}</div></div>
        <div class="stat-box"><div class="stat-label">Taxes (${state.pop} people)</div><div class="stat-num pos">+${perSeason(econ.goldInc)}</div></div>
        <div class="stat-box"><div class="stat-label">Upkeep (soldiers, towers, buildings)</div><div class="stat-num neg">-${perSeason(econ.goldExp - econ.wageExp)}</div></div>
        <div class="stat-box"><div class="stat-label">Wages</div><div class="stat-num neg">-${perSeason(econ.wageExp)}</div></div>
        <div class="stat-box"><div class="stat-label">Happiness from tax</div><div class="stat-num ${happyTax >= 0 ? 'pos' : 'neg'}">${happyTax >= 0 ? '+' : ''}${happyTax}/season</div></div>
      </div>
      ${state.tiles.flat().some(t => t.building?.type === 'treasury' && !t.building.build) ? fullNote(['gold']) : '<div class="sheet-sub neg">No tax is being collected. Build a treasury.</div>'}
      <div class="staff-box">
        <div class="tax-row">
          <button type="button" class="act-btn staff-btn" id="taxDownBtn" ${tax.pct <= 0 ? 'disabled' : ''} aria-label="Lower tax" title="Lower tax">${svgIcon('minus', 18)}</button>
          <div class="tax-mid">${tax.pct}%</div>
          <button type="button" class="act-btn staff-btn" id="taxUpBtn" ${tax.pct >= 50 ? 'disabled' : ''} aria-label="Raise tax" title="Raise tax">${svgIcon('plus', 18)}</button>
        </div>
        <div class="sheet-sub">0–50%, in steps of 5. Higher tax earns more gold and lowers happiness.</div>
      </div>
    `;
  } else if (key === 'pop') {
    const cap = getPopCapacity(state);
    html = `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          <div class="b-icon-box">${svgIcon('pop', 24)}</div>
          <div>
            <div class="sheet-title">Villagers & soldiers</div>
            <div class="sheet-sub">Housing: ${state.pop}/${cap} · Happiness: ${Math.round(state.happiness)} · Health: ${Math.round(state.health == null ? 80 : state.health)}</div>
          </div>
        </div>
        <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
      </div>
      <div class="stat-grid">
        <div class="stat-box"><div class="stat-label">Working in buildings</div><div class="stat-num">${getWorkforce().working}</div></div>
        <div class="stat-box"><div class="stat-label">Soldiers</div><div class="stat-num">${soldierCount()}</div></div>
        <div class="stat-box"><div class="stat-label">Tending households</div><div class="stat-num">${getWorkforce().keepers.length}</div></div>
        <div class="stat-box"><div class="stat-label">Idle</div><div class="stat-num">${getWorkforce().free}</div></div>
        <div class="stat-box"><div class="stat-label">Unstaffed buildings</div><div class="stat-num ${econ.idle.size ? 'neg' : ''}">${econ.idle.size}</div></div>
        <div class="stat-box"><div class="stat-label">Happiness/season</div><div class="stat-num ${econ.happyDelta >= 0 ? 'pos' : 'neg'}">${econ.happyDelta >= 0 ? '+' : ''}${perSeason(econ.happyDelta)}</div></div>
        <!-- === KRONA-MAT START: POP_HEALTH === -->
        <div class="stat-box"><div class="stat-label">Health</div><div class="stat-num ${(state.health == null ? 80 : state.health) < 40 ? 'neg' : ''}">${Math.round(state.health == null ? 80 : state.health)}</div></div>
        <!-- === KRONA-MAT END: POP_HEALTH === -->
        ${(() => { const js = joyStats(); return `
        <div class="stat-box"><div class="stat-label">Unhappy (happiness below ${CONFIG.balance.leaveBelow})</div><div class="stat-num ${js.unhappy ? 'neg' : ''}">${js.unhappy}</div></div>
        <div class="stat-box"><div class="stat-label">Sick (health below ${CONFIG.balance.dieBelow})</div><div class="stat-num ${js.sick ? 'neg' : ''}">${js.sick}</div></div>`; })()}
      </div>
      ${jobOverview()}
      <div class="sheet-sub">${migrationText()}</div>
      <div class="sheet-sub">Happiness moves toward ${Math.round(econ.happyTarget)} and health toward ${Math.round(econ.healthTarget)}. More villagers require more churches, taverns and infirmaries.${econ.heatShort ? ' <b class="neg">Some homes lack wood and charcoal, and people are freezing.</b>' : ''}</div>
      ${personButton()}
      <div class="sheet-sub">Villagers work in buildings and pay taxes. ${finishedBarracks().length ? 'Recruit soldiers at the barracks.' : 'Build a barracks to recruit soldiers.'}</div>
    `;
  } else if (HUD_GROUPS.some(g => g.key === key)) {
    html = groupSheetHtml(key, econ);
  } else if (HUD_RES.some(r => r.key === key)) {
    html = resourceSheetHtml(key, econ);
  } else {
    return;
  }

  modal.innerHTML = html;
  modal.classList.add('open');

  document.getElementById('sheetCloseBtn')?.addEventListener('click', closeAllDrawers);
  modal.querySelectorAll('.group-row').forEach(row => row.addEventListener('click', () => {
    sound.click();
    openHudSheet(row.getAttribute('data-res'));
  }));
  document.getElementById('sheetBackBtn')?.addEventListener('click', e => {
    sound.click();
    openHudSheet(e.currentTarget.getAttribute('data-back'));
  });
  document.getElementById('taxDownBtn')?.addEventListener('click', () => {
    state.taxRate = normalizeTax(taxInfo(state.taxRate).pct - 5);
    sound.click();
    saveGame(true);
    openHudSheet('gold');
    updateUI();
  });
  document.getElementById('taxUpBtn')?.addEventListener('click', () => {
    state.taxRate = normalizeTax(taxInfo(state.taxRate).pct + 5);
    sound.click();
    saveGame(true);
    openHudSheet('gold');
    updateUI();
  });
  bindRecruitButtons(modal);
}

function openTileSheet(x, y) {
  if (!state) return;
  ({ x, y } = anchorOf(x, y));
  closeAllDrawers();
  selectedInspectTile = { x, y };
  const tile = state.tiles[y][x];
  const b = tile.building;
  activeSheet = { type: 'tile', key: `${x},${y}`, x, y };
  const modal = document.getElementById('sheetModal');

  if (!b) {
    const terrainNames = {
      grass: soilName(tile),
      forest: 'Forest',
      mountain: 'Mountain',
      sand: 'Beach',
      water: 'Water',
      bridge: 'Bridge',
      ironhill: 'Iron Hill'
    };
    const clearing = CLEARING[tile.terrain];
    const tooPoor = isRock(tile) && state.gold < CONFIG.mountainCost;
    const chopping = tile.chop;
    const sub = chopping
      ? `${chopStatus(tile)} · ${Math.floor(chopProgress(tile.chop) * 100)}%`
      : tile.moat && tile.terrain === 'water' ? 'Anyone wading here moves slowly. Lay a road across to build a bridge.'
      : tile.terrain === 'water' ? (isDeep(tile) ? 'Deep water. Cannot build here.' : 'Shallow water. Units can wade slowly. Lay a road across to build a bridge.')
      : tile.terrain === 'bridge' ? 'Crossing over water'
      : clearing ? withResIcons(clearing.note)
      : tile.terrain === 'grass' ? `${soilName(tile)} · Wheat field yields +${goods(soilBonus(tile))} wheat per season`
      : 'Open ground ready for building';
    modal.innerHTML = `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          <div class="b-icon-box">${svgIcon(chopping || tile.terrain === 'forest' ? 'wood' : tile.terrain === 'ironhill' ? 'iron' : tile.terrain === 'mountain' ? 'stone' : 'road', 22)}</div>
          <div>
            <div class="sheet-title">${chopping ? 'Forest' : tile.moat && tile.terrain === 'water' ? 'Moat' : (terrainNames[tile.terrain] || 'Land')} · tile (${x + 1}, ${y + 1})</div>
            <div class="sheet-sub">${sub}</div>
          </div>
        </div>
        <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
      </div>
      ${tile.moat && tile.terrain === 'water' ? `<div class="action-row"><button type="button" class="act-btn warn" id="sheetFill" ${canAfford(MOAT_FILL_COST) ? '' : 'disabled'}>${withResIcons(`Fill in (${MOAT_FILL_COST.gold} gold)`)}</button></div>` : ''}
      ${tile.terrain === 'water' || tile.terrain === 'bridge' || chopping ? '' : `<div class="action-row">
        ${clearing
          ? `<button type="button" class="act-btn primary" id="sheetClear" ${tooPoor ? 'disabled' : ''}>${withResIcons(clearing.button)}</button>`
          : `<button type="button" class="act-btn primary" id="sheetOpenBuild">${svgIcon('build', 16)} Open Build menu</button>`}
      </div>`}
    `;
    modal.classList.add('open');
    document.getElementById('sheetCloseBtn').addEventListener('click', closeAllDrawers);
    document.getElementById('sheetClear')?.addEventListener('click', () => {
      if (clearTerrain(x, y)) closeAllDrawers();
    });
    document.getElementById('sheetFill')?.addEventListener('click', () => {
      if (fillMoat(x, y)) closeAllDrawers();
    });
    document.getElementById('sheetOpenBuild')?.addEventListener('click', () => {
      closeAllDrawers();
      document.getElementById('buildDrawer').classList.add('open');
      document.getElementById('openBuildBtn').classList.add('active');
      renderBuildList();
    });
    return;
  }

  const def = BUILD_DEFS[b.type];
  if (isRuin(b)) {
    const cost = ruinCost(b.type);
    modal.innerHTML = `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          <div class="b-icon-box">${svgIcon(b.type, 24)}</div>
          <div>
            <div class="sheet-title">${def.name} burned down</div>
            <div class="sheet-sub">Rebuild for half price, or demolish.</div>
          </div>
        </div>
        <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
      </div>
      <div class="action-row">
        <button type="button" class="act-btn primary" id="rebuildBtn">${svgIcon('wrench', 15)} Rebuild · ${withResIcons(Object.entries(cost).map(([key, n]) => `${n} ${STORE_NAMES[key] || 'gold'}`).join(' · '))}</button>
        <button type="button" class="act-btn danger" id="demBtn">${svgIcon('trash', 15)} Demolish</button>
      </div>
    `;
    modal.classList.add('open');
    document.getElementById('sheetCloseBtn').addEventListener('click', closeAllDrawers);
    document.getElementById('rebuildBtn').addEventListener('click', () => { if (rebuildRuin(x, y)) openTileSheet(x, y); });
    document.getElementById('demBtn').addEventListener('click', () => { demolishBuilding(x, y); closeAllDrawers(); });
    return;
  }
  if (b.build) {
    modal.innerHTML = `
      <div class="sheet-header">
        <div class="sheet-title-wrap">
          <div class="b-icon-box">${svgIcon(b.type, 24)}</div>
          <div>
            <div class="sheet-title">${tile.terrain === 'water' ? 'Bridge' : def.name} under construction</div>
            <div class="sheet-sub">${buildStatus(tile)} · ${Math.floor(buildProgress(b.build) * 100)}%</div>
          </div>
        </div>
        <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
      </div>
      <div class="action-row"><button type="button" class="act-btn warn" id="cancelSiteBtn">${svgIcon('trash', 15)} Cancel build</button></div>
    `;
    modal.classList.add('open');
    document.getElementById('sheetCloseBtn').addEventListener('click', closeAllDrawers);
    document.getElementById('cancelSiteBtn').addEventListener('click', () => { demolishBuilding(x, y); closeAllDrawers(); });
    return;
  }
  const curEff = getBuildingTileEffect(x, y, b.level, state);
  const isRoad = b.type === 'road';

  modal.innerHTML = `
    <div class="sheet-header">
      <div class="sheet-title-wrap">
        <div class="b-icon-box">${svgIcon(b.type, 24)}</div>
        <div>
          <div class="sheet-title">${tile.terrain === 'bridge' ? (b.level > 1 ? 'Stone Bridge' : 'Wood Bridge') : isRoad && b.level > 1 ? 'Stone Road' : def.name}</div>
          <div class="sheet-sub">Tile (${x + 1}, ${y + 1}) · HP ${Math.ceil(b.hp)}/${b.maxHp}</div>
        </div>
      </div>
      <button type="button" class="close-x" id="sheetCloseBtn">&times;</button>
    </div>

    ${isBurning(b) ? `<div class="sheet-sub neg">${fireText(x, y)}</div>` : ''}
    ${JOBS[b.type] ? staffControls(x, y) : ''}
    ${b.type === 'harbor' ? (b.build ? '' : boatSection()) + tradeSection(tradeGoodIds()) : ''}
    ${MARKET_SIZE[b.type] ? festButton(x, y) : ''}

    <div class="effect-compare">
      <div class="effect-card">
        <div class="effect-head">Current effect</div>
        <div class="effect-main pos">${withResIcons(curEff.summary)}</div>
        <div class="effect-sub">${withResIcons(curEff.synergyText)}</div>
      </div>
    </div>

    ${goodsHtml(b)}
    ${HOME_TYPES[b.type] ? houseFolkHtml(b) : ''}
    ${b.type === 'castle' ? personButton() : ''}
    ${b.type === 'barracks' ? `<div class="sheet-sub">${withResIcons(recruitHelp())}</div><div class="action-row">${recruitButtons()}</div>` : ''}
    ${b.type === 'teamster' ? gearHtml(x, y) : ''}
    ${b.type === 'smithy' ? `<div class="sheet-sub">The smith makes ${({ tools: 'tools', weapons: 'weapons', armor: 'armor' }[b.craft || 'tools'])}. Requires iron and charcoal.</div>
      <div class="action-row">
        <button type="button" class="act-btn ${(b.craft || 'tools') === 'tools' ? 'primary' : ''}" data-craft="${x},${y},tools">${svgIcon('tools', 15)} Tools</button>
        <button type="button" class="act-btn ${(b.craft || 'tools') === 'weapons' ? 'primary' : ''}" data-craft="${x},${y},weapons">${svgIcon('weapons', 15)} Weapons</button>
        <button type="button" class="act-btn ${(b.craft || 'tools') === 'armor' ? 'primary' : ''}" data-craft="${x},${y},armor">${svgIcon('armor', 15)} Armor</button>
      </div>` : ''}
    ${b.type === 'lumber' ? `<div class="sheet-sub">${lumberModeOf(b) === 'clear' ? 'Clear-cutting only, more wood. The forest will not grow back.' : 'Fells and replants nearby, keeping the forest thin but alive.'}</div>
      <div class="action-row">
        <button type="button" class="act-btn ${lumberModeOf(b) === 'cycle' ? 'primary' : ''}" data-lumber="${x},${y},cycle">${svgIcon('lumber', 15)} Fell & replant</button>
        <button type="button" class="act-btn ${lumberModeOf(b) === 'clear' ? 'primary' : ''}" data-lumber="${x},${y},clear">${svgIcon('wood', 15)} Clear-cut only</button>
      </div>` : ''}


    <div class="action-row">
      ${b.hp < b.maxHp && !isBurning(b) ? `<button type="button" class="act-btn warn" id="repBtn">${svgIcon('wrench', 15)} Repair</button>` : ''}
      ${b.type !== 'castle' ? `<button type="button" class="act-btn danger" id="demBtn">${svgIcon('trash', 15)} Demolish</button>` : ''}
    </div>
  `;
  bindRecruitButtons(modal);
  bindFestButton(x, y);
  modal.classList.add('open');
  document.getElementById('sheetCloseBtn').addEventListener('click', closeAllDrawers);
  document.getElementById('repBtn')?.addEventListener('click', () => repairBuilding(x, y));
  document.getElementById('demBtn')?.addEventListener('click', () => demolishBuilding(x, y));
}

function foodSeasonsLeft(s, econ) {
  const stock = FOOD_KEYS.reduce((n, key) => { const o = goodsOutside(key, s); return n + (s[key] || 0) + o.piles + o.homes + o.markets; }, 0);
  const used = (econ.breadUsed || 0) + (econ.fishUsed || 0) + (econ.applesUsed || 0) + (econ.meatUsed || 0);
  const made = (econ.breadInc || 0) + (econ.fishInc || 0) + (econ.applesInc || 0) + (econ.meatInc || 0);
  const drain = used - made;
  if (drain <= 0) return Infinity;
  return stock / (drain * CONFIG.seasonDays);
}
function updateWarnBanner(econ) {
  const el = document.getElementById('warnBanner');
  if (!el) return;
  if (!state?.castle) { el.classList.remove('show'); el.replaceChildren(); return; }
  const lines = [];
  const raidInfo = getNextRaidTurnInfo();
  const nEnemies = state.enemies.length;
  const rival = (state.rivalRaids || []).find(r => r.phase !== 'waiting');
  if (rival) {
    lines.push(rival.phase === 'ashore' ? `Soldiers from ${rival.name} attacking` : `Ships from ${rival.name} sighted`);
  } else if (nEnemies > 0) {
    lines.push(nEnemies === 1 ? 'A Victual Brother is attacking' : 'The Victual Brothers are attacking');
  } else if (raidInfo.turnsLeft <= CONFIG.raids.sightTurns) {
    lines.push(`${incomingShips().length ? 'Cogs sighted, Victual Brothers' : 'Victual Brothers'} landing in ${raidDaysText(raidInfo.turnsLeft)}`);
  }
  const stock = (state.bread || 0) + (state.fish || 0) + (state.apples || 0) + (state.meat || 0);
  const extra = (state.fish || 0) + (state.apples || 0) + (state.meat || 0);
  const left = foodSeasonsLeft(state, econ);
  const homes = homeListOf(state);
  const hungry = homes.filter(h => h.b.hungry > 10).length, cold = homes.filter(h => h.b.cold && h.b.folk?.length).length;
  if (stock <= 0 && (econ.dishes || 0) < 0.05) lines.push('Out of food, villagers are starving');
  else if (hungry) lines.push(hungry === 1 ? 'A house has no food in its pantry' : `${hungry} houses have no food in their pantries`);
  else if (Number.isFinite(left) && left <= 2) {
    const n = Math.max(1, Math.round(left));
    const word = n === 1 ? '1 season' : `${n} seasons`;
    lines.push(extra > 0 ? `Food lasts ${word}` : `Bread lasts ${word}`);
  } else if (cold) {
    lines.push(cold === 1 ? 'A house is freezing' : `${cold} houses are freezing`);
  } else if ((state.health == null ? 80 : state.health) < 20) {
    lines.push('Health is low, someone may die or leave next season');
  }
  el.replaceChildren(...lines.map(text => {
    const line = document.createElement('div');
    line.className = 'warn-line';
    line.textContent = text;
    return line;
  }));
  el.classList.toggle('show', lines.length > 0);
}

function updateHud() {
  if (!state) return;
  const econ = computeEconomy(state);
  // Innan borgen står visas platsen den kommer att ge
  const cap = state.castle ? getPopCapacity(state) : BUILD_DEFS.castle.popCap;
  const raidInfo = getNextRaidTurnInfo();

  const HUD_NAMES = Object.fromEntries([
    ...HUD_RES.map(r => [r.id, r.name]),
    ...HUD_GROUPS.map(g => [g.id, g.name]),
    ['Pop', 'Pop'], ['Happy', 'Happiness'], ['Health', 'Health'], ['Season', 'Season']
  ]);
  const show = (key, value, text, change) => {
    const val = document.getElementById(`val${key}`);
    if (!val) return;
    val.textContent = value;
    const chip = val.closest('.hud-chip');
    chip.title = HUD_NAMES[key];
    chip.setAttribute('aria-label', `${HUD_NAMES[key]}: ${value} ${text}`);
    const el = document.getElementById(`sub${key}`);
    el.textContent = text;
    el.className = `hud-sub ${change > 0 ? 'pos' : change < 0 ? 'neg' : ''}`;
  };
  for (const r of HUD_RES) {
    const full = !!state.castle && isFull(r.key);
    show(r.id, String(Math.floor(state[r.key] || 0)), '', 0);
    const chip = document.getElementById(`val${r.id}`)?.closest('.hud-chip');
    if (!chip) continue;
    chip.classList.toggle('full', full);
    chip.classList.remove('lost');
    if (state.castle) chip.title += ` ${Math.floor(state[r.key] || 0)} of ${storeCap(r.key)}`;
  }
  for (const g of HUD_GROUPS) {
    const total = g.members.reduce((n, k) => n + Math.floor(state[k] || 0), 0);
    show(g.id, String(total), '', 0);
    const chip = document.getElementById(`val${g.id}`)?.closest('.hud-chip');
    if (!chip) continue;
    const anyFull = !!state.castle && g.members.some(k => isFull(k));
    chip.classList.toggle('full', anyFull);
    chip.title += ': ' + g.members.map(k => `${HUD_NAMES[HUD_RES.find(r => r.key === k).id]} ${Math.floor(state[k] || 0)}`).join(', ');
  }
  show('Pop', `${state.pop}/${cap}`, `${getWorkforce().free} idle`, 0);
  show('Happy', `${Math.round(state.happiness)}`, '', 0);
  // === KRONA-MAT START: HUD_HEALTH_VAL ===
  show('Health', `${Math.round(state.health == null ? 80 : state.health)}`, '', 0);
  const healthChip = document.getElementById('valHealth')?.closest('.hud-chip');
  if (healthChip) healthChip.classList.toggle('alert', (state.health == null ? 80 : state.health) < 20);
  // === KRONA-MAT END: HUD_HEALTH_VAL ===
  updateWarnBanner(econ);
  show('Season', `${econ.season.name} Y${yearOf(state.turn)}`, '', 0);
  const seasonChip = document.getElementById('chipSeason');
  seasonChip.title = state.enemies.length > 0
    ? `${econ.season.name} · ${state.enemies.length} ${state.enemies.length === 1 ? 'enemy' : 'enemies'}`
    : `${econ.season.name} · raid in ${raidDaysText(raidInfo.turnsLeft)}`;
  if (state.enemies.length > 0 || raidInfo.imminent) seasonChip.classList.add('alert');
  else seasonChip.classList.remove('alert');


  document.getElementById('openBuildBtn').disabled = !state.castle;
  updateClockButtons();
}

function updateUI() {
  if (!state) return;
  updateHud();
  renderUnitPanel();

  if (document.getElementById('buildDrawer').classList.contains('open')) {
    renderBuildList();
  }
  if (selectedBuildId) {
    renderPlacePanel();
  }
}

/* ============================================================================
   ISOMETRISK 2.5D-PROJEKTION & DETALJERAD ARKITEKTUR-RENDERING
   ============================================================================ */
function getViewSize() {
  const rect = canvas.getBoundingClientRect();
  const vw = rect.width > 10 ? rect.width : (window.innerWidth || document.documentElement.clientWidth || 360);
  const vh = rect.height > 10 ? rect.height : (window.innerHeight || document.documentElement.clientHeight || 640);
  return { vw, vh };
}

function centerCamera() {
  window.View3D?.focusMap();
}

function spawnBurst(gx, gy, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const speed = 0.7 + Math.random() * 1.4;
    particles.push({
      gx: gx + 0.5,
      gy: gy + 0.5,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      vz: 1.5 + Math.random() * 1.6,
      z: 0.2,
      life: 0.65 + Math.random() * 0.3,
      color,
      size: 2.5 + Math.random() * 2.2
    });
  }
}

// Räckvidden för den byggnad som är vald eller ska byggas. tiles() ger alla rutor den når, även byggnadens egna.
function getActiveTowerRangeInfo() {
  const info = (type, level, x, y, rot = 0) => {
    const tower = type === 'tower' || type === 'castle';
    // Väderkvarnen och skogshuggaren når en kvadrat, de andra en cirkel
    const square = type === 'mill' ? CONFIG.millRange : type === 'lumber' ? CONFIG.lumberRange : 0;
    const range = square || (tower ? towerRange(type, level) : auraRangeOf({ type, level }));
    if (!range) return null;
    const cells = footprint(x, y, type, rot);
    return {
      key: [type, level, x, y, rot, state.tiles.length].join(),
      color: tower ? '#38bdf8' : type === 'lumber' ? '#86efac' : '#f5d76e',
      tiles: () => square
        ? tilesInChebyshev(x, y, square)
        : state.tiles.flat().filter(t => cells.some(([cx, cy]) => Math.hypot(t.x - cx, t.y - cy) <= range))
    };
  };
  if (pendingBuildTile && selectedBuildId) {
    return info(selectedBuildId, 1, pendingBuildTile.x, pendingBuildTile.y, pendingBuildRot);
  }
  if (!selectedBuildId && selectedInspectTile && state) {
    const at = anchorOf(selectedInspectTile.x, selectedInspectTile.y);
    const b = state.tiles[at.y]?.[at.x]?.building;
    if (b && !b.build) return info(b.type, b.level, at.x, at.y, b.rot);
  }
  return null;
}

// Förhandsbild av en byggnad till byggmenyn
function createBuildingPreview(type) {
  return window.View3D ? window.View3D.preview(type) : document.createElement('canvas');
}

const figureDt = dt => isRunning() ? dt * gameSpeed : 0;

let lastFrame = performance.now();
function loop(now) {
  const rawDt = (now - lastFrame) / 1000;
  lastFrame = now;
  const dt = Number.isFinite(rawDt) ? Math.max(0.001, Math.min(0.05, rawDt)) : 0.016;
  tickGame(dt);
  advanceVisit(dt);
  if (visit?.on) onVisit(() => window.View3D?.render(dt));
  else window.View3D?.render(dt);
  requestAnimationFrame(loop);
}

/* ============================================================================
   PEK- & KNAPPHANTERING
   ============================================================================ */
// Vänsterdrag flyttar kameran; Shift+vänsterdrag ritar markeringsruta; högerdrag vrider kameran
const pointers = new Set();
let tapStart = null;
let dragStart = null;
let rightStart = null;
window.dragSelectBox = null;

canvas.addEventListener('contextmenu', e => e.preventDefault());

canvas.addEventListener('pointerdown', (e) => {
  pointers.add(e.pointerId);
  const isMouse = e.pointerType === 'mouse';
  if (pointers.size === 1 && e.button === 0) {
    tapStart = { x: e.clientX, y: e.clientY, isMouse, shiftKey: e.shiftKey };
    if (isMouse && e.shiftKey && !selectedBuildId && state?.castle) {
      dragStart = { x: e.clientX, y: e.clientY, shiftKey: true };
      if (window.View3D?.controls) window.View3D.controls.enabled = false;
    }
  } else {
    tapStart = null;
    dragStart = null;
    window.dragSelectBox = null;
    if (window.View3D?.controls) window.View3D.controls.enabled = true;
  }
  rightStart = isMouse && pointers.size === 1 && e.button === 2 ? { x: e.clientX, y: e.clientY } : null;
});

window.addEventListener('pointermove', (e) => {
  if (dragStart && !selectedBuildId) {
    if (Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y) > 8) {
      tapStart = null;
      window.dragSelectBox = { x1: dragStart.x, y1: dragStart.y, x2: e.clientX, y2: e.clientY };
    }
  } else if (tapStart && Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) > 8) {
    tapStart = null;
  }

  if (e.pointerType === 'mouse' && selectedBuildId && state && window.View3D && !window.dragSelectBox) {
    const cell = window.View3D.pick(e.clientX, e.clientY);
    if (cell) {
      if (!pendingBuildTile || pendingBuildTile.x !== cell.gx || pendingBuildTile.y !== cell.gy) {
        pickBuildTile(cell.gx, cell.gy);
        renderPlacePanel();
      }
    } else if (pendingBuildTile) {
      pendingBuildTile = null;
      renderPlacePanel();
    }
  }
});

window.addEventListener('pointerup', (e) => {
  pointers.delete(e.pointerId);
  if (window.View3D?.controls) window.View3D.controls.enabled = true;
  const box = window.dragSelectBox;
  const dStart = dragStart;
  const rStart = rightStart;
  const tap = tapStart;
  window.dragSelectBox = null;
  dragStart = null;
  rightStart = null;
  tapStart = null;

  if (box && e.button === 0 && visit?.on) {
    onVisit(() => selectVisitors(getBoxSelection(box).unitIds));
    return;
  }
  if (box && e.button === 0 && state && window.View3D) {
    const sel = getBoxSelection(box);
    if (sel.unitIds.length > 0) {
      selectUnits(sel.unitIds);
      sound.click();
    } else if (sel.buildingTiles.length > 0) {
      if (selectedTiles.length || selectedInspectTile) addTilesToSelection(sel.buildingTiles);
      else selectTileGroup(sel.buildingTiles);
      sound.click();
    } else if (sel.terrainTiles.length > 0) {
      if (selectedTiles.length || selectedInspectTile) addTilesToSelection(sel.terrainTiles);
      else selectTileGroup(sel.terrainTiles);
      sound.click();
    } else {
      selectedUnitIds.clear();
      selectedTiles = [];
      renderUnitPanel();
    }
    return;
  }

  if (e.button === 2 && rStart && Math.hypot(e.clientX - rStart.x, e.clientY - rStart.y) <= 8) {
    if (selectedBuildId && selectedBuildId !== 'castle') {
      sound.click();
      cancelBuildSelection();
    }
    return;
  }

  if (tap && pointers.size === 0) handleTap(tap);
});

window.addEventListener('pointercancel', (e) => {
  pointers.delete(e.pointerId);
  if (window.View3D?.controls) window.View3D.controls.enabled = true;
  tapStart = null;
  dragStart = null;
  rightStart = null;
  window.dragSelectBox = null;
});

window.addEventListener('keydown', (e) => {
  if (e.target?.closest?.('input, textarea')) return;
  if (e.key === 'Escape') {
    if (pickingGuardBuilding) {
      pickingGuardBuilding = false;
      sound.click();
      renderUnitPanel();
    } else if (selectedBuildId && selectedBuildId !== 'castle') {
      sound.click();
      cancelBuildSelection();
    } else if (selectedUnitIds.size > 0 || selectedTiles.length > 0) {
      sound.click();
      selectedUnitIds.clear();
      selectedTiles = [];
      renderUnitPanel();
    }
  }
  if ((e.key === 'r' || e.key === 'R') && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
    e.preventDefault();
    rotateWithR();
  }
});

function handleTap(pt) {
  if (!state || !window.View3D) return;
  if (visit?.on) { onVisit(() => visitTap(pt)); return; }
  const cell = window.View3D.pick(pt.x, pt.y);
  if (cell) {
    if (selectedBuildId) {
      const def = BUILD_DEFS[selectedBuildId];
      const tile = state.tiles[cell.gy][cell.gx];
      if (canBuildOn(def, tile)) {
        if (pt.isMouse) {
          const placed = placeBuilding(cell.gx, cell.gy, selectedBuildId);
          if (placed) {
            if (!selectedBuildId) {
              renderPlacePanel();
            } else if (!canAfford(BUILD_DEFS[selectedBuildId].cost)) {
              cancelBuildSelection();
            } else {
              pickBuildTile(cell.gx, cell.gy);
              renderPlacePanel();
            }
          }
        } else {
          pickBuildTile(cell.gx, cell.gy);
          sound.click();
          renderPlacePanel();
        }
      } else {
        showToast(def.id === 'castle' ? 'The keep must be placed on land, not water or mountains'
          : tile.building ? 'There is already a building here'
          : tile.terrain === 'forest' ? 'Clear the forest first: cancel build and tap it'
          : tile.terrain === 'mountain' ? 'Blast the mountain first: cancel build and tap it'
          : tile.terrain === 'ironhill' ? 'Blast the iron hill first: cancel build and tap it'
          : isRoadBuild(def.id) && isDeep(tile) ? 'Water is too deep for a bridge'
          : isRoadBuild(def.id) && tile.terrain === 'water' ? 'Start the bridge from land'
          : tile.terrain === 'water' || tile.terrain === 'bridge' ? 'Cannot build on water'
          : MINE_TYPES.includes(def.id) && hillFull(tile.x, tile.y) ? `This mountain already has ${MINES_PER_HILL} mines around it`
          : def.id === 'moat' ? 'Moats must be dug on grass'
          : def.id === 'quarry' ? 'Stone quarry must be next to a mountain'
          : def.id === 'ironmine' ? 'Iron mine must be next to an iron hill'
          : def.id === 'lumber' ? `Woodcutter must be within ${CONFIG.lumberRange} tiles of a forest`
          : def.id === 'fishery' ? 'Fishing hut must be next to water'
          : def.id === 'harbor' ? 'Harbor must be next to water'
          : 'Cannot build here');
      }
    } else if (pt.shiftKey && !unitAt(cell.gx, cell.gy) && selectTile(cell.gx, cell.gy, true)) {
      sound.click();
    } else if (!handleUnitTap(pt, cell, Boolean(pt.shiftKey))) {
      openTileSheet(cell.gx, cell.gy);
    }
  } else if (visit && state.castle && !selectedBuildId && window.View3D.overFarIsle(pt.x, pt.y)) {
    sound.click();
    enterVisit();
  } else if (!handleUnitTap(pt, null, Boolean(pt.shiftKey))) {
    closeAllDrawers();
  }
}

function bindHudInspect() {
  document.querySelectorAll('.hud-chip[data-inspect]').forEach(chip => {
    chip.addEventListener('click', () => {
      sound.click();
      openHudSheet(chip.getAttribute('data-inspect'));
    });
  });
}

document.getElementById('unitCloseBtn').addEventListener('click', () => {
  sound.click();
  pickingGuardBuilding = false;
  selectedUnitIds.clear();
  selectedTiles = [];
  renderUnitPanel();
});

// Bekräftelseknappar i placeringspanelen
document.getElementById('rotateBuildBtn').addEventListener('click', () => rotateWithR());
document.getElementById('confirmBuildBtn').addEventListener('click', () => {
  if (!selectedBuildId || !pendingBuildTile) return;
  const { x, y } = pendingBuildTile;
  const placed = placeBuilding(x, y, selectedBuildId);
  if (placed) {
    pendingBuildTile = null;
    if (!selectedBuildId) {
      renderPlacePanel();
    } else if (!canAfford(BUILD_DEFS[selectedBuildId].cost)) {
      cancelBuildSelection();
    } else {
      renderPlacePanel();
    }
  }
});

document.getElementById('cancelBuildBtn').addEventListener('click', () => {
  sound.click();
  cancelBuildSelection();
});

// Nedre meny & byggmeny
document.getElementById('openBuildBtn').addEventListener('click', () => {
  sound.click();
  const drawer = document.getElementById('buildDrawer');
  const willOpen = !drawer.classList.contains('open');
  leaveVisit(); // man bygger hemma
  closeAllDrawers();
  if (willOpen) {
    drawer.classList.add('open');
    document.getElementById('openBuildBtn').classList.add('active');
    renderBuildList();
  }
});

document.getElementById('closeDrawerBtn').addEventListener('click', () => {
  sound.click();
  closeAllDrawers();
});

document.getElementById('pauseBtn').addEventListener('click', () => {
  sound.click();
  setPaused(!paused);
});
document.querySelectorAll('[data-speed]').forEach(btn => {
  btn.addEventListener('click', () => {
    sound.click();
    gameSpeed = Number(btn.dataset.speed);
    setPaused(false);
  });
});
// 1, 2 och 3 väljer halv, normal och dubbel fart
window.addEventListener('keydown', e => {
  const speed = { 1: 0.5, 2: 1, 3: 2 }[e.key];
  if (!speed || e.repeat || e.metaKey || e.ctrlKey || e.altKey || !state || !state.castle || e.target?.closest?.('input, textarea')) return;
  e.preventDefault();
  document.querySelector(`[data-speed="${speed}"]`).click();
});

// Mellanslag pausar på dator
window.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat || !state || !state.castle || e.target.closest('button')) return;
  e.preventDefault();
  setPaused(!paused);
});

document.querySelectorAll('.cat-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    sound.click();
    document.querySelectorAll('.cat-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    activeCategory = tab.getAttribute('data-cat');
    renderBuildList();
  });
});
