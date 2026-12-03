// Fills MSF's own Electrical Installation Certificate PDF (MSF-OP-EC-001, Issue 1.1, 13 pages)
// by writing values at measured positions. Coordinates are PDF points from the top-left (as measured).
(function (g) {
  const H = 595.32;
  // [x0, top, x1, bottom] boxes
  const CERT = { 1: [727, 75, 827, 102], 2: [680, 67, 826, 93], 3: [684, 67, 821, 94] };
  const certBox = pg => CERT[pg] || (pg % 2 === 0 ? [692, 68, 804, 96] : [720, 68, 823, 96]);
  const DET_COLS = [[14.5, 42.5], [42.5, 268.5], [268.5, 296.5], [296.5, 324.5], [324.5, 353.5], [353.5, 381.5], [381.5, 409.5], [409.5, 494.5], [494.5, 522.5], [522.5, 550.5], [550.5, 578.5], [578.5, 606.5], [606.5, 635.5], [635.5, 719.5], [719.5, 747.5], [747.5, 776.5], [776.5, 804.5]];
  const RES_COLS = [[14.5, 42.5], [42.5, 71], [71, 99], [99, 127], [127, 155], [155, 183], [183, 212], [212, 240], [240, 268], [268, 296], [296, 324], [324, 353], [353, 381], [381, 409], [409, 822]];
  const ROW_H = 13.92;
  // page groups: [details page, results page, first row top, rows]
  const GROUPS = [[4, 5, 292.9, 17], [6, 7, 235.0, 21], [8, 9, 235.0, 21], [10, 11, 235.0, 21], [12, 13, 235.0, 21]];
  const CAPACITY = GROUPS.reduce((a, x) => a + x[3], 0);
  const RES_TICK_X = { polarity: 220.7, testBtn: 361.7, afdd: 389.9 };

  async function fill(templateBytes, job, project, settings) {
    const { PDFDocument, StandardFonts, rgb } = g.PDFLib;
    const doc = await PDFDocument.load(templateBytes);
    const pages = doc.getPages();
    if (pages.length < 13) throw new Error('This is not the 13-page MSF certificate (Issue 1.1).');
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
        const ink = rgb(0.05, 0.1, 0.4);
    const clean = s => String(s ?? '').replace(/[✓✔]/g, 'Y').replace(/[✗✘]/g, 'X').replace(/Ω/g, 'ohm').replace(/[^\x20-\x7E£°±µ]/g, '');
    // write text inside a box, shrinking to fit; align 'c' or 'l'
    function put(pg, box, text, align = 'c', max = 8, f = font) {
      const t = clean(text); if (!t) return;
      const [x0, top, x1, bot] = box; const w = x1 - x0 - 3; const h = bot - top;
      let size = Math.min(max, h - 2);
      while (size > 4 && f.widthOfTextAtSize(t, size) > w) size -= 0.25;
      let s = t; while (f.widthOfTextAtSize(s, size) > w && s.length > 1) s = s.slice(0, -1);
      const tw = f.widthOfTextAtSize(s, size);
      const x = align === 'c' ? x0 + (x1 - x0 - tw) / 2 : x0 + 2;
      const y = H - (top + (h + size * 0.7) / 2);
      pages[pg - 1].drawText(s, { x, y, size, font: f, color: ink });
    }
    // box glyph spans roughly x..x+5, top+1.5..top+9; draw a vector tick inside it
    const tick = (pg, x, top) => { const pgx = pages[pg - 1], o = { thickness: 1.1, color: ink };
      pgx.drawLine(Object.assign({ start: { x: x + 0.9, y: H - top - 0.6 }, end: { x: x + 2.4, y: H - top - 3.8 } }, o));
      pgx.drawLine(Object.assign({ start: { x: x + 2.4, y: H - top - 3.8 }, end: { x: x + 6.2, y: H - top + 3.6 } }, o)); };
    const cover = (pg, x0, top, x1, bot) => pages[pg - 1].drawRectangle({ x: x0, y: H - bot, width: x1 - x0, height: bot - top, color: rgb(1, 1, 1) });
    const ring = (pg, cx, cy) => pages[pg - 1].drawEllipse({ x: cx, y: H - cy, xScale: 10, yScale: 5.2, borderColor: ink, borderWidth: 0.8 });

    const m = g.FlukeModel.build(project, { disconnection: job.defaults.disc, wiring: job.defaults.wiring, refMethod: job.defaults.ref, breakingCap: job.defaults.bc });
    const boards = m.boards;
    if (!boards.length) throw new Error('No circuits to put on the certificate.');
    const rows = []; boards.forEach(b => b.rows.forEach(r => rows.push(Object.assign({ board: b.info.name }, r))));
    const b0 = boards[0].info, jb = job.boards.find(x => x.name === b0.name) || job.boards[0] || {};
    const dev = jb.dev && g.FlukeJobs.DEVICES[jb.dev] || {};
    const p = job.people, s = job.supply, pa = job.particulars, ms = job.mainSwitch;
    const warnings = [];
    if (rows.length > CAPACITY) warnings.push(`Only the first ${CAPACITY} of ${rows.length} lines fit on this form.`);
    if (boards.length > 1) warnings.push(`This form has one board header; lines from ${boards.map(b => b.info.name).join(', ')} are listed together with the board name in each description.`);

    // certificate number on every page
    for (let i = 1; i <= 13; i++) put(i, certBox(i), job.certNo || job.code, 'c', 10, bold);

    // ---- page 1
    [402.5, 484.6, 517.0].forEach(t0 => cover(1, 118.8, t0 + 0.3, 124.8, t0 + 8.8));
    put(1, [272, 102, 827, 116], [job.client.name, job.client.address, job.client.postcode].filter(Boolean).join(', '), 'l');
    put(1, [472, 116, 827, 130], job.install.address, 'l');
    put(1, [272, 144, 827, 165], job.install.extent, 'l', 8);
    const t = job.install.type || '';
    if (/new/i.test(t)) tick(1, 390.8, 169.6); if (/addition/i.test(t)) tick(1, 545.6, 169.6); if (/alteration/i.test(t)) tick(1, 695.7, 169.6);
    [[244, 252, 330], [370, 379, 322], [466, 475, 322]].forEach(([a, b, x]) => put(1, [x, a - 1, 820, b + 1], 'None', 'l'));
    const sigRow = (top, bot, name, withDate, img) => {
      if (name) put(1, [527, top, 727, bot], String(name).toUpperCase(), 'l');
      if (withDate) put(1, [272, top, 372, bot], p.date);
      return img;
    };
    sigRow(298, 316, p.designer1, !!p.designer1);
    sigRow(394, 413, p.constructor, true);
    sigRow(476, 495, p.inspector, true);
    sigRow(509, 527, p.supervisor, !!p.supervisor);
    if (p.inspectorSig) {
      try { const png = await doc.embedPng(p.inspectorSig); const sc = Math.min(96 / png.width, 17 / png.height);
        const signRows = [476]; if (/^(MSF|)$/i.test(String(p.constructor || '').trim()) || p.constructor === p.inspector) signRows.push(394);
        signRows.forEach(t0 => pages[0].drawImage(png, { x: 76, y: H - t0 - 18, width: png.width * sc, height: png.height * sc }));
      } catch (e) { warnings.push('Signature could not be added.'); }
    }
    put(1, [527, 545, 576, 560], p.nextYears);

    // ---- page 2
    const ppl = [[106, p.designer1, p.designer1 ? job.client.name : ''], [188, p.constructor, null], [230, p.inspector, null]];
    ppl.forEach(([top, name, forWho]) => { if (name) put(2, [142, top, 336, top + 14], String(name).toUpperCase(), 'l'); if (forWho) put(2, [436, top, 826, top + 14], forWho, 'l'); });
    const EA = { 'TN-C': 316.3, 'TN-S': 329.9, 'TN-C-S (PME)': 343.4, 'TN-C-S (PNB)': 357.0, 'TT': 370.5, 'IT': 384.5 };
    if (EA[s.earthing]) tick(2, 108.4, EA[s.earthing]);
    if (s.acdc === 'DC') tick(2, 269.9, 316.3); else tick(2, 206.2, 316.3);
    const LC = { '1p, 2 Wire': [206.2, 329.9], '2p, 3 Wire': [206.2, 343.4], '3p, 3 Wire': [206.2, 357.0], '3p, 4 Wire': [206.2, 370.5] };
    if (LC[s.conductors]) tick(2, ...LC[s.conductors]);
    tick(2, 269.9, 384.5); // confirmation of supply polarity
    put(2, [473, 312, 521, 325], s.uo); put(2, [473, 339, 521, 352], s.ipf); put(2, [473, 352, 521, 366], s.ze);
    put(2, [632, 312, 724, 325], s.supplyBs); put(2, [632, 325, 724, 339], s.supplyType); put(2, [632, 339, 724, 352], s.supplyRating); put(2, [632, 352, 724, 366], s.supplyBc);
    if (pa.distributor) tick(2, 165.1, 426.2); if (pa.electrode) tick(2, 165.1, 439.8);
    put(2, [335, 407, 473, 421], pa.electrodeType, 'l'); put(2, [335, 421, 473, 434], pa.electrodeLocation, 'l'); put(2, [335, 434, 473, 448], pa.ra);
    put(2, [584, 421, 632, 434], pa.maxDemand);
    put(2, [261, 461, 336, 474], pa.earthMat); put(2, [383, 461, 436, 474], pa.earthCsa); if (pa.earthCsa) tick(2, 724.9, 465.9);
    put(2, [261, 474, 336, 488], pa.bondMat); put(2, [383, 474, 436, 488], pa.bondCsa); if (pa.bondCsa) tick(2, 724.9, 479.4);
    const bonds = String(pa.bonds || '');
    if (/water/i.test(bonds)) tick(2, 143.2, 492.8); if (/gas/i.test(bonds)) tick(2, 290.8, 492.8); if (/oil/i.test(bonds)) tick(2, 474.4, 492.8); if (/steel/i.test(bonds)) tick(2, 633.5, 492.8); if (/lightning/i.test(bonds)) tick(2, 143.2, 506.3);
    const other = bonds.replace(/water|gas|oil|structural|steel|lightning|,|and/gi, ' ').trim(); if (other) { tick(2, 290.8, 506.3); put(2, [383, 501, 826, 515], other, 'l'); }

    // ---- page 3
    put(3, [96, 140, 195, 155], ms.location); put(3, [96, 177, 195, 190], ms.bs); put(3, [96, 190, 195, 203], ms.poles);
    put(3, [99, 203, 198, 216], ms.rating); put(3, [99, 216, 198, 230], ms.voltage);
    put(3, [418, 135, 468, 148], ms.device); put(3, [418, 148, 468, 161], ms.setting); put(3, [418, 176, 468, 189], ms.bc);
    const INS = ['1.0', '2.0', '3.0', '4.0', '5.0', '6.0', '7.0'], INS2 = ['8.0', '9.0', '10.0', '11.0', '12.0', '13.0', '14.0'];
    const IY = [289.5, 303.4, 317.2, 331.3, 345.1, 359.0, 373.0];
    INS.forEach((k, i) => { const v = job.inspections[k]; if (v === '✓') tick(3, 383.7, IY[i]); else if (v === 'N/A') ring(3, 414.8, IY[i] + 1); else if (v) put(3, [391, IY[i], 413, IY[i] + 11], v); });
    INS2.forEach((k, i) => { const v = job.inspections[k]; if (v === '✓') tick(3, 777.7, IY[i]); else if (v === 'N/A') ring(3, 808.8, IY[i] + 1); else if (v) put(3, [785, IY[i], 807, IY[i] + 11], v); });
    put(3, [20, 400, 820, 488], job.comments, 'l', 9);
    put(3, [15, 508, 58, 521], '0'); put(3, [259, 508, 309, 521], '1'); put(3, [486, 508, 536, 521], String(boards.length));

    // ---- page 4/5 headers
    put(4, [156, 124, 269, 138], b0.name); put(4, [325, 124, 410, 138], b0.location || jb.location); put(4, [522, 124, 663, 138], b0.suppliedFrom || jb.suppliedFrom);
    put(4, [156, 138, 269, 152], b0.ocpdBs || dev.short); put(4, [325, 138, 410, 152], b0.ocpdType || dev.type); put(4, [522, 138, 663, 152], b0.ocpdRating || jb.rating);
    const spd = String(jb.spd || ''); if (/T1/.test(spd)) tick(4, 185.1, 157.3); if (/T2/.test(spd)) tick(4, 241.5, 157.3); if (/T3/.test(spd)) tick(4, 297.9, 157.3); if (!spd || /N\/A/i.test(spd)) tick(4, 354.3, 157.3);
    put(4, [156, 166, 212, 180], 'N/A'); put(4, [240, 166, 297, 180], 'N/A'); put(4, [353, 166, 410, 180], 'N/A'); put(4, [607, 166, 663, 180], 'N/A');
    put(5, [184, 124, 297, 138], b0.name); put(5, [353, 124, 410, 138], b0.zdb); put(5, [466, 124, 522, 138], b0.ipf);
    put(5, [663, 124, 823, 138], settings.cal); put(5, [663, 138, 823, 152], settings.serial); put(5, [663, 152, 823, 166], String(p.inspector || '').toUpperCase());
    if (b0.polarity === '✓' || rows.some(r => r.polarity === '✓')) tick(5, 269.7, 143.4);
    tick(5, 326.1, 157.3); // operational status confirmed
    for (const [dp, rp] of GROUPS.slice(1)) { put(dp, [156, 110, 269, 124], b0.name); put(rp, [184, 110, 297, 124], b0.name); put(rp, [381, 110, 540, 124], String(p.inspector || '').toUpperCase(), 'l'); }

    // ---- schedule rows
    let n = 0;
    for (const [dp, rp, top0, cnt] of GROUPS) {
      for (let i = 0; i < cnt && n < rows.length && n < CAPACITY; i++, n++) {
        const r = rows[n], top = top0 + i * ROW_H, bot = top + ROW_H;
        const D = (c, v, a) => put(dp, [DET_COLS[c][0], top, DET_COLS[c][1], bot], v, a);
        const desc = boards.length > 1 ? `${r.board} ${r.desc}` : r.desc;
        D(0, String(n + 1)); D(1, desc, 'l'); D(2, r.wiring); D(3, r.ref); D(4, r.points); D(5, r.live); D(6, r.cpc); D(7, r.ocpdBs); D(8, r.ocpdType); D(9, r.rating); D(10, r.bc); D(11, r.maxZs); D(12, r.disc);
        D(13, r.rcdBs); D(14, r.rcdType); D(15, r.rcdIdn); D(16, r.rcdRating);
        const R = (c, v, a) => put(rp, [RES_COLS[c][0], top, RES_COLS[c][1], bot], v, a);
        const boxT = (key, v) => { if (v === '✓') tick(rp, RES_TICK_X[key], top + 5); else if (v) put(rp, [RES_TICK_X[key] + 6, top, RES_TICK_X[key] + 19, bot], v); };
        R(0, String(n + 1)); R(1, r.r1r2); R(2, r.r2); R(3, r.tv); R(4, r.irLN); R(5, r.irLE); R(6, r.irNE); boxT('polarity', r.polarity); R(8, r.earthRes); R(9, r.voltage); R(10, r.zs); R(11, r.rcdTime); boxT('testBtn', r.testBtn); boxT('afdd', r.afdd);
        const fails = [r.r1r2Fail && 'R1+R2', r.irFail && 'IR', r.zsFail && 'Zs', r.rcdFail && 'RCD'].filter(Boolean);
        R(14, [r.remarks, fails.length ? 'FAILED: ' + fails.join(', ') : ''].filter(Boolean).join(' - '), 'l');
      }
    }
    return { bytes: await doc.save(), warnings, lines: Math.min(rows.length, CAPACITY), capacity: CAPACITY };
  }
  g.MsfPdf = { fill };
})(typeof window !== 'undefined' ? window : globalThis);
