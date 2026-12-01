// Renders the MSF Electrical Installation Certificate (5 pages) from a job + tester project.
(function (g) {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ED = 'contenteditable="true"';
  const box = (v, w) => `<span class="bx" ${ED}${w ? ` style="min-width:${w}px"` : ''}>${esc(v)}</span>`;
  const chk = on => `<span class="ck">${on ? '✓' : ''}</span>`;
  const cell = (v, cls = '') => `<td class="${cls}" ${ED}>${esc(v)}</td>`;
  const fl = (v, bad) => `<td class="${bad ? 'fail' : ''}" ${ED}>${esc(v)}</td>`;
  const PER = 17;
  const pad = rows => { const o = rows.slice(); while (o.length < PER) o.push(null); return o; };
  const AMD = 'BS 7671:2018, amended to 15/10/2026';

  function head(cert, title) {
    return `<div class="shead"><div class="brand">MSF</div><div class="stitle">${title || 'ELECTRICAL INSTALLATION CERTIFICATE'}</div><div class="certno">Certificate No. <span ${ED}>${esc(cert)}</span></div></div>`;
  }
  const foot = (pg, tot) => `<div class="pgno">PAGE ${pg} / ${tot}</div>`;

  function page1(j, tot) {
    const p = j.people, t = j.install.type || '';
    const sig = (label, name, date, img) => `<table class="f sig"><tr><td class="lbl">Signature:</td><td class="sg">${img ? `<img src="${esc(img)}" alt="">` : ''}</td><td class="lbl">Date:</td><td ${ED}>${esc(date)}</td><td class="lbl">Name (IN CAPITALS):</td><td ${ED}>${esc(String(name || '').toUpperCase())}</td><td class="role">${label}</td></tr></table>`;
    const dep = `<div class="row l">Details of departures from BS 7671 (Regulations 120.3, 133.1.2, 133.1.3 and 133.5): <span ${ED}>None</span></div>`;
    return `<section class="sheet">${head(j.certNo)}
    <table class="f"><tr><th class="lav l" style="width:32%">SECTION A: DETAILS OF THE CLIENT</th><td class="l" ${ED}>${esc([j.client.name, j.client.address, j.client.postcode].filter(Boolean).join(', '))}</td></tr>
    <tr><th class="lav l">SECTION B: INSTALLATION DETAILS</th><td class="l"><b>INSTALLATION ADDRESS</b> &nbsp; <span ${ED}>${esc(j.install.address)}</span></td></tr>
    <tr><th class="l">Extent of installation covered by this Certificate:</th><td class="l" ${ED}>${esc(j.install.extent)}</td></tr>
    <tr><td colspan="2">New installation ${chk(/new/i.test(t))} &nbsp;&nbsp;&nbsp; Addition ${chk(/addition/i.test(t))} &nbsp;&nbsp;&nbsp; Alteration ${chk(/alteration/i.test(t))}</td></tr></table>
    <div class="band2">SECTION C : CERTIFICATION SIGNATORIES</div>
    <div class="band3">FOR DESIGN</div>
    <p class="decl">I/We, being the person(s) responsible for the design of the electrical installation (as indicated by my/our signatures below), particulars of which are described above, having exercised reasonable skill and care when carrying out the design, hereby CERTIFY that the design work for which I/we have been responsible is to the best of my/our knowledge and belief in accordance with ${AMD} except for the departures, if any, detailed as follows:</p>
    ${dep}<div class="row l">Details of permitted exceptions (Regulation 411.3.3). Where applicable, a suitable risk assessment(s) must be attached to this Certificate. <span ${ED}></span> &nbsp; Risk assessment attached ${chk(false)}</div>
    <p class="decl">The extent of liability of the signatory or signatories is limited to the work described above as the subject of this Certificate. For the DESIGN of the installation:</p>
    ${sig('Designer 1', p.designer1, p.designer1 ? p.date : '')}
    <div class="band3">FOR CONSTRUCTION</div>
    <p class="decl">I, being the person responsible for the construction of the electrical installation (as indicated by my signature below), particulars of which are described above, having exercised reasonable skill and care when carrying out the construction hereby CERTIFY that the construction work for which I have been responsible is to the best of my knowledge and belief in accordance with ${AMD} except for the departures, if any, detailed as follows:</p>
    ${dep}<p class="decl">The extent of liability of the signatory or signatories is limited to the work described above as the subject of this Certificate. For CONSTRUCTION of the installation:</p>
    ${sig('Constructor', p.constructor, p.date)}
    <div class="band3">FOR INSPECTION AND TESTING</div>
    <p class="decl">I, being the person responsible for the inspection &amp; testing of the electrical installation (as indicated by my signature below), particulars of which are described above, having exercised reasonable skill and care when carrying out the inspection &amp; testing hereby CERTIFY that the work for which I have been responsible is to the best of my knowledge and belief in accordance with ${AMD} except for the departures, if any, detailed as follows:</p>
    ${dep}${sig('Inspector', p.inspector, p.date, p.inspectorSig)}
    <div class="band3">THE RESULTS OF THE INSPECTION AND TESTING REVIEWED BY THE QUALIFIED SUPERVISOR</div>
    ${sig('Qualified Supervisor', p.supervisor, p.supervisor ? p.date : '')}
    <div class="band2">SECTION D : NEXT INSPECTION</div>
    <div class="row">I/We, the designer(s), recommend that this installation is further inspected and tested after an interval of not more than ${box(p.nextYears, 60)} years</div>
    ${foot(1, tot)}</section>`;
  }

  function page2(j, tot) {
    const s = j.supply, pa = j.particulars, p = j.people, c = j.client;
    const person = (role, name, forWho) => `<tr><th rowspan="3" class="lav" style="width:90px">${role}</th><td class="lbl">Name:</td><td class="l" ${ED}>${esc(name)}</td><td class="lbl">For/on behalf of:</td><td class="l" colspan="3" ${ED}>${esc(forWho)}</td></tr>
      <tr><td class="lbl">Address:</td><td class="l" colspan="5" ${ED}>${esc(name ? c.address : '')}</td></tr>
      <tr><td></td><td></td><td class="lbl">Postcode:</td><td ${ED}>${esc(name ? c.postcode : '')}</td><td class="lbl">Telephone No:</td><td ${ED}>${esc(name ? c.phone : '')}</td></tr>`;
    const ea = ['TN-C', 'TN-S', 'TN-C-S (PME)', 'TN-C-S (PNB)', 'TT', 'IT'];
    const lc = ['1p, 2 Wire', '2p, 3 Wire', '3p, 3 Wire', '3p, 4 Wire'];
    return `<section class="sheet">${head(j.certNo)}
    <div class="band2">SECTION E: PARTICULARS OF SIGNATORIES IN SECTION C</div>
    <table class="f">${person('Designer 1', p.designer1, p.designer1 ? c.name : '')}${person('Constructor', p.constructor, c.name)}${person('Inspector', p.inspector, c.name)}</table>
    <div class="band2">SECTION F: SUPPLY CHARACTERISTICS AND EARTHING ARRANGEMENTS</div>
    <table class="f"><tr><th class="lav">Earthing arrangements</th><th class="lav">Number and type of live conductors</th><th class="lav">Nature of supply parameters</th><th class="lav">Supply protective device</th></tr>
    <tr><td class="l">${ea.map(e => `<div class="kv">${e} ${chk(s.earthing === e)}</div>`).join('')}</td>
    <td class="l"><div class="kv">AC ${chk(s.acdc !== 'DC')} &nbsp; DC ${chk(s.acdc === 'DC')}</div>${lc.map(e => `<div class="kv">${e} ${chk(s.conductors === e)}</div>`).join('')}<div class="kv">Confirmation of supply polarity ${chk(true)}</div></td>
    <td class="l"><div class="kv">Nominal voltage U/Uo ${box(s.uo)} V</div><div class="kv">Nominal frequency f ${box(s.freq)} Hz</div><div class="kv">Prospective fault current Ipf ${box(s.ipf)} kA</div><div class="kv">External earth fault loop impedance Ze ${box(s.ze)} Ω</div><div class="kv">Other sources of supply ${chk(false)}</div></td>
    <td class="l"><div class="kv">BS (EN) ${box(s.supplyBs)}</div><div class="kv">Type ${box(s.supplyType)}</div><div class="kv">Rated current ${box(s.supplyRating)} A</div><div class="kv">Breaking capacity ${box(s.supplyBc)} kA</div></td></tr></table>
    <div class="band2">SECTION G: PARTICULARS OF INSTALLATION REFERRED TO IN THIS CERTIFICATE</div>
    <table class="f"><tr><th class="lav">Means of earthing</th><th class="lav" colspan="2">Earth electrode</th><th class="lav">Maximum demand</th></tr>
    <tr><td class="l"><div class="kv">Distributor's facility ${chk(pa.distributor)}</div><div class="kv">Installation earth electrode ${chk(pa.electrode)}</div></td>
    <td class="l"><div class="kv">Earth electrode type ${box(pa.electrodeType, 120)}</div><div class="kv">Earth electrode location ${box(pa.electrodeLocation, 160)}</div></td>
    <td class="l"><div class="kv">Resistance/impedance Ra/Ze ${box(pa.ra)} Ω</div></td>
    <td class="l"><div class="kv">Maximum demand (load) ${box(pa.maxDemand)} kVA/A</div></td></tr></table>
    <div class="band2" style="font-weight:700">Main Protective Conductors</div>
    <table class="f"><tr><td class="l">Earthing conductor — Material ${box(pa.earthMat)} csa ${box(pa.earthCsa, 50)} mm² &nbsp; Connection/continuity verified ${chk(true)}</td></tr>
    <tr><td class="l">Main protective bonding conductors — Material ${box(pa.bondMat)} csa ${box(pa.bondCsa, 50)} mm² &nbsp; Connection/continuity verified ${chk(true)}</td></tr>
    <tr><td class="l">Bonded to: water ${chk(/water/i.test(pa.bonds))} &nbsp; gas ${chk(/gas/i.test(pa.bonds))} &nbsp; oil ${chk(/oil/i.test(pa.bonds))} &nbsp; structural steel ${chk(/steel/i.test(pa.bonds))} &nbsp; lightning protection ${chk(/lightning/i.test(pa.bonds))} &nbsp; Other ${box(pa.bonds.replace(/water|gas|oil|steel|lightning|,/gi, '').trim(), 160)}</td></tr></table>
    ${foot(2, tot)}</section>`;
  }

  const INSP = [['1.0', 'Condition of consumers intake equipment (Visual inspection only)'], ['2.0', 'Parallel of switched alternative sources of supply'], ['3.0', 'Protective measure : Automatic Disconnection of Supply (ADS)'], ['4.0', 'Basic protection'], ['5.0', 'Protective measures other than ADS'], ['6.0', 'Additional protection'], ['7.0', 'Distribution equipment'],
    ['8.0', 'Circuits (Distribution and Final)'], ['9.0', 'Isolation and switching'], ['10.0', 'Current - using equipment (permanently connected)'], ['11.0', 'Identification and notices'], ['12.0', 'Location(s) containing a bath or shower'], ['13.0', 'Other special installations of locations'], ['14.0', "Prosumer's low voltage electrical installation(s)"]];
  function page3(j, tot, nBoards) {
    const m = j.mainSwitch, ins = j.inspections;
    const irow = ([n, d]) => `<td>${n}</td><td class="l">${esc(d)}</td><td ${ED}>${esc(ins[n] || '')}</td>`;
    return `<section class="sheet">${head(j.certNo)}
    <div class="band2">Main Switch ( Isolation device / Switch-fuse / Circuit-breaker / RCD etc.)</div>
    <table class="f"><tr><td class="l" style="width:32%"><div class="kv">Location ${box(m.location, 140)}</div><div class="kv">BS (EN) ${box(m.bs)}</div><div class="kv">No of poles ${box(m.poles)}</div><div class="kv">Current rating ${box(m.rating)} A</div><div class="kv">Voltage rating ${box(m.voltage)} V</div></td>
    <td class="l"><b>If overcurrent protective device</b><div class="kv">Device type MCCB/ACB/Fuse/Other ${box(m.device)}</div><div class="kv">Device rating/setting ${box(m.setting)} A</div><div class="kv">Breaking capacity ${box(m.bc)} kA</div></td>
    <td class="l"><b>If RCD main switch</b><div class="kv">RCD Type ${box('N/A')}</div><div class="kv">Rated residual operating current ${box('')} mA</div><div class="kv">Rated time delay ${box('')} ms</div><div class="kv">Measured operating time ${box('')} ms</div></td></tr></table>
    <div class="band2">SECTION H: SCHEDULE OF INSPECTIONS</div>
    <table class="f"><tr><th>Item No.</th><th>Description</th><th style="width:60px">Outcome ✓ / N/A</th><th>Item No.</th><th>Description</th><th style="width:60px">Outcome ✓ / N/A</th></tr>
    ${INSP.slice(0, 7).map((a, i) => `<tr>${irow(a)}${irow(INSP[i + 7])}</tr>`).join('')}</table>
    <div class="band2">SECTION I : COMMENTS ON EXISTING INSTALLATION (in the case of an addition or alteration see Regulation 644.1.2):</div>
    <div class="cmt" ${ED}>${esc(j.comments)}</div>
    <div class="band2">SECTION J: SCHEDULES</div>
    <div class="row">${box('0', 40)} Continuation sheet(s) for Section(s) &nbsp; ${box('1', 40)} Schedule(s) of inspection &nbsp; ${box(String(nBoards), 40)} Schedule(s) of Circuit Details and Schedule(s) of Test Results</div>
    <div class="row">The schedule(s) and continuation sheet(s) listed are part of this document and this certificate is valid only when they are attached to it.</div>
    ${foot(3, tot)}</section>`;
  }

  function pageDetails(j, b, jb, rows, startNo, pg, tot) {
    const i = b.info;
    return `<section class="sheet">${head(j.certNo)}
    <div class="band2">SCHEDULE OF CIRCUIT DETAILS</div>
    <div class="hdr"><div><b>DB/CU reference</b>${box(i.name)}</div><div><b>Location</b>${box(i.location || (jb && jb.location) || i.name)}</div><div><b>Supplied from</b>${box(i.suppliedFrom || (jb && jb.suppliedFrom))}</div>
      <div><b>Distribution circuit OCPD: BS(EN)</b>${box(i.ocpdBs || (jb && (FlukeJobs.DEVICES[jb.dev] || {}).short))}</div><div><b>Type</b>${box(i.ocpdType || (jb && (FlukeJobs.DEVICES[jb.dev] || {}).type))}</div><div><b>Rating/Setting (A)</b>${box(i.ocpdRating || (jb && jb.rating))}</div>
      <div><b>SPD Type(s)</b>${box((jb && jb.spd) || 'N/A')}</div><div><b>RCD BS(EN)</b>${box('N/A')}</div><div><b>Rated residual operating current (mA)</b>${box('N/A')}</div></div>
    <div class="band2">CIRCUIT DETAILS</div>
    <table class="f"><thead>
      <tr><th rowspan="3" class="v">Circuit number</th><th rowspan="3" style="width:250px">Phase and Way, Circuit description, Column/Sign/Lantern<br>Asset No.</th><th colspan="5">Conductor details</th><th colspan="6">Overcurrent protective device</th><th colspan="4">RCD</th></tr>
      <tr><th rowspan="2" class="v">Type of wiring</th><th rowspan="2" class="v">Reference method</th><th rowspan="2" class="v">Number of points served</th><th colspan="2">csa</th><th rowspan="2" class="v">BS (EN)</th><th rowspan="2" class="v">Type</th><th rowspan="2" class="v">Rating (A)</th><th rowspan="2" class="v">Breaking capacity (kA)</th><th rowspan="2" class="v">Maximum permitted Zs (Ω)</th><th rowspan="2" class="v">Disconnection time (s)</th><th rowspan="2" class="v">BS (EN)</th><th rowspan="2" class="v">Type</th><th rowspan="2" class="v">IΔn (mA)</th><th rowspan="2" class="v">Rating (A)</th></tr>
      <tr><th class="v">Live (mm²)</th><th class="v">CPC (mm²)</th></tr></thead><tbody>
      ${pad(rows).map((r, k) => r ? `<tr><td>${startNo + k}</td>${cell(r.desc, 'l')}${cell(r.wiring)}${cell(r.ref)}${cell(r.points)}${cell(r.live)}${cell(r.cpc)}${cell(r.ocpdBs)}${cell(r.ocpdType)}${cell(r.rating)}${cell(r.bc)}${cell(r.maxZs)}${cell(r.disc)}${cell(r.rcdBs)}${cell(r.rcdType)}${cell(r.rcdIdn)}${cell(r.rcdRating)}</tr>` : `<tr><td>&nbsp;</td>${`<td ${ED}></td>`.repeat(16)}</tr>`).join('')}
    </tbody></table>
    <div class="sfoot"><span>A Thermoplastic insulated/sheathed cables · B Thermoplastic cables in metallic conduit · C Thermoplastic cables in non-metallic conduit · O Other</span></div>${foot(pg, tot)}</section>`;
  }
  function pageResults(j, b, rows, startNo, pg, tot, s) {
    const i = b.info;
    return `<section class="sheet">${head(j.certNo)}
    <div class="band2">SCHEDULE OF TEST RESULTS</div>
    <div class="hdr"><div><b>DB/CU reference</b>${box(i.name)}</div><div><b>Zdb (Ω)</b><span class="bx ${i.zdbFail ? 'fail' : ''}" ${ED}>${esc(i.zdb)}</span></div><div><b>Calibration expiry</b>${box(s.cal)}</div>
      <div><b>Correct polarity</b>${box(i.polarity)}</div><div><b>Ipf (kA)</b>${box(i.ipf)}</div><div><b>Multifunction</b>${box(s.serial)}</div>
      <div><b>Phase sequence</b>${box('N/A')}</div><div><b>Operational status confirmed</b>${box('✓')}</div><div><b>Tested by</b>${box(String(j.people.inspector || '').toUpperCase())}</div></div>
    <div class="band2">TEST RESULTS</div>
    <table class="f"><thead>
      <tr><th rowspan="2" class="v">Circuit number</th><th colspan="2">Continuity</th><th colspan="4">Insulation resistance (MΩ)</th><th rowspan="2" class="v">Polarity</th><th rowspan="2" class="v">Earth electrode resistance (Ω)</th><th rowspan="2" class="v">Measured voltage (V)</th><th>Zs (Ω)</th><th colspan="2">RCD</th><th>AFDD</th><th rowspan="2" style="width:330px">Remarks, include details of circuits and/or installed equipment vulnerable to damage when testing</th></tr>
      <tr><th class="v">(R1 + R2) (Ω)</th><th class="v">R2 (Ω)</th><th class="v">Test voltage (V)</th><th class="v">Live - Neutral</th><th class="v">Live - Earth</th><th class="v">Neutral - Earth</th><th class="v">Maximum measured</th><th class="v">Disconnection time (ms)</th><th class="v">Test button operation</th><th class="v">Test button (if available)</th></tr>
    </thead><tbody>
      ${pad(rows).map((r, k) => r ? `<tr><td>${startNo + k}</td>${fl(r.r1r2, r.r1r2Fail)}${cell(r.r2)}${cell(r.tv)}${fl(r.irLN, r.irFail)}${fl(r.irLE, r.irFail)}${cell(r.irNE)}${cell(r.polarity)}${cell(r.earthRes)}${cell(r.voltage)}${fl(r.zs, r.zsFail)}${fl(r.rcdTime, r.rcdFail)}${cell(r.testBtn)}${cell(r.afdd)}${cell(r.remarks, 'l')}</tr>` : `<tr><td>&nbsp;</td>${`<td ${ED}></td>`.repeat(14)}</tr>`).join('')}
    </tbody></table>
    <div class="sfoot"><span>D Thermoplastic cables in metallic trunking · E Thermoplastic cables in non-metallic trunking · F Thermoplastic SWA · G Thermosetting SWA</span></div>${foot(pg, tot)}</section>`;
  }

  // project: Fluke project object (results pulled, or built from the job). s: {serial, cal}
  function render(job, project, s) {
    const m = FlukeModel.build(project, { disconnection: job.defaults.disc, wiring: job.defaults.wiring, refMethod: job.defaults.ref, breakingCap: job.defaults.bc });
    const sched = [];
    m.boards.forEach(b => {
      const jb = job.boards.find(x => x.name === b.info.name);
      for (let i = 0; i < b.rows.length; i += PER) sched.push([b, jb, b.rows.slice(i, i + PER), i + 1]);
    });
    const tot = 3 + sched.length * 2;
    let html = page1(job, tot) + page2(job, tot) + page3(job, tot, m.boards.length);
    let pg = 4;
    sched.forEach(([b, jb, rows, start]) => { html += pageDetails(job, b, jb, rows, start, pg++, tot); html += pageResults(job, b, rows, start, pg++, tot, s); });
    const fails = [];
    m.boards.forEach(b => b.rows.forEach(r => { if (r.zsFail || r.r1r2Fail || r.irFail || r.rcdFail) fails.push(b.info.name + ' ' + r.desc); }));
    if (m.boards.some(b => b.info.zdbFail)) fails.push('Zdb');
    return { html, fails, lines: m.boards.reduce((a, b) => a + b.rows.length, 0), pages: tot };
  }
  g.FlukeCert = { render };
})(typeof window !== 'undefined' ? window : globalThis);
