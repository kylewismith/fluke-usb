// Turns a Fluke 167x project into rows for the MSF EIC schedule pages (4 and 5).
(function (g) {
  const first = (tests, col) => {
    for (const t of tests || []) if (t.templateColumnName === col && t.results && t.results.length) return t.results[0];
    return null;
  };
  const val = r => (r ? String(r.value) : '');
  const isFail = r => !!r && /fail/i.test(r.resultStatus || '');
  const tick = r => (r && /^(true|pass|ok|yes)$/i.test(String(r.value))) ? '✓' : (r && /^false$/i.test(String(r.value)) ? '✗' : '');
  const param = (r, name) => { const p = r && (r.parameters || []).find(x => x.name === name); return p ? p.value : ''; };
  const sub = (r, name) => { const s = r && (r.subResults || []).find(x => x.name === name); return s ? s.value : ''; };
  const notes = arr => (arr || []).map(n => n.textDescription).filter(Boolean).join('; ');

  function bsShort(bs) {
    if (!bs) return '';
    const m88 = bs.match(/88\D*(?:Pt|Part)?\s*(\d)/i);
    if (/\b88\b/.test(bs) && m88) return '88-' + m88[1];
    const m = bs.match(/(6\d{4}(?:-\d)?|3036|1361|3871|1362)/);
    return m ? m[1] : bs;
  }
  function kindOf(name) {
    if (/earth|rod|esrth/i.test(name)) return 'Earth rod';
    if (/socket|heater|thermostat|light|switch|spare|gateway|cms|control/i.test(name)) return 'Pillar';
    if (/^s\d/i.test(name) || /^TS\d/i.test(name)) return 'Sign';
    if (/^b\d|bollard/i.test(name)) return 'Bollard';
    if (/^fp|pillar/i.test(name)) return 'FP';
    return 'Column';
  }
  function irText(r) { if (!r) return ''; let v = val(r); if (r.unitPrefix === 'G') v = v.replace(/^>?/, '>') ; return v.replace(/\.0$/, ''); }

  function boardInfo(db) {
    const d = db.distributionBoardDescription || {};
    const pd = (d.distributionBoardProtectiveDevice || {}).protectiveDeviceUk || {};
    const zdb = first(db.distributionBoardTests, 'Zdb');
    const pol = first(db.distributionBoardTests, 'Correct Polarity');
    let ipf = sub(zdb, 'PEFC');
    return {
      name: db.name, location: (db.locationTagDistributionBoard || {}).locationTagName || '',
      suppliedFrom: d.suppliedFrom || '', ocpdBs: bsShort(pd.bsEN), ocpdType: pd.typeUk || '', ocpdRating: pd.ratedCurrent || '',
      systemType: d.systemType || '', phases: d.nrOfPhases || '',
      zdb: val(zdb), zdbFail: isFail(zdb), ipf, polarity: tick(pol), notes: notes(db.distributionBoardTextNotes)
    };
  }

  function rowsFor(db, opts) {
    const rows = [];
    const bpol = first(db.distributionBoardTests, 'Correct Polarity');
    (db.circuits || []).forEach((c, ci) => {
      const cd = c.circuitDescription || {};
      const pd = (cd.protectiveDevice || {}).protectiveDeviceUk || {};
      const rcd = (cd.rcd || {}).rcdUk || {};
      const cu = (cd.conductor || {}).conductorUk || {};
      let way = c.name || cd.circuitNumber || c.code || String(ci + 1), splitPt = null;
      const mm = String(way).match(/^([^-\s]+)-(.+)$/); if (mm && !(c.testPoints || []).length) { way = mm[1]; splitPt = mm[2]; }
      const ct = c.circuitTests || [];
      const points = (c.testPoints && c.testPoints.length) ? c.testPoints : [splitPt ? { name: splitPt, testPointTests: ct, testPointTextNotes: [] } : null];
      points.forEach(tp => {
        const tt = tp ? tp.testPointTests : ct;
        const pick = col => first(tt, col) || first(ct, col);
        const ll = pick('Live - Live'), le = pick('Live - Earth'), ne = pick('Neutral - Earth');
        const r12 = pick('(R1 + R2)'), r2 = pick('(R2)'), zs = pick('Zs'), rcdT = pick('Disconnection Time');
        const pol = pick('Correct Polarity') || bpol, btn = pick('Test button'), afdd = pick('AFDD test button'), oth = pick('Other');
        const tv = (param(ll || le, 'Test Voltage') || '').replace(/\s*V$/, '');
        const name = tp ? tp.name : (cd.description || '');
        const kind = tp ? kindOf(name) : '';
        const isEarth = kind === 'Earth rod';
        const rcdFitted = !!(rcd.bsEN || rcd.rcdIdeltaN || rcd.rating);
        rows.push({
          way, desc: (`${way}L1 ` + (tp ? ((kind === 'Column' || kind === 'Sign') ? `${kind} ${name}` : name) : (cd.description || ''))).trim(), isEarth,
          wiring: cu.typeUk || opts.wiring || '', ref: cu.refMethod || opts.refMethod || '', points: (tp || splitPt) ? '1' : (cu.numberOfPoints || ''),
          live: cu.liveMm2 || '', cpc: cu.cpcMm2 || '',
          ocpdBs: bsShort(pd.bsEN), ocpdType: /88/.test(pd.bsEN || '') ? 'gG' : (pd.typeUk || ''), rating: pd.ratedCurrent || '',
          bc: pd.breakingCap || opts.breakingCap || '', maxZs: pd.maxPermittedZs || '', disc: opts.disconnection || '',
          rcdBs: rcdFitted ? bsShort(rcd.bsEN) : 'N/A', rcdType: rcdFitted ? (rcd.typeUk || '') : 'N/A',
          rcdIdn: rcdFitted ? (rcd.rcdIdeltaN || '') : 'N/A', rcdRating: rcdFitted ? (rcd.rating || '') : 'N/A',
          r1r2: val(r12), r1r2Fail: isFail(r12), r2: val(r2) || 'N/A', tv: tv || (ll || le ? '500' : ''),
          irLN: irText(ll), irLE: irText(le), irNE: irText(ne), irFail: isFail(ll) || isFail(le) || isFail(ne),
          polarity: tick(pol), earthRes: isEarth ? (val(oth) || sub(zs, 'R earth') || val(zs) || '') : 'N/A', voltage: '',
          zs: isEarth ? 'N/A' : val(zs), zsFail: !isEarth && isFail(zs), pefc: sub(zs, 'PEFC'),
          rcdTime: rcdFitted ? val(rcdT) : 'N/A', rcdFail: isFail(rcdT), testBtn: tick(btn), afdd: afdd ? tick(afdd) : '',
          remarks: [tp ? notes(tp.testPointTextNotes) : '', notes(c.circuitTextNotes)].filter(Boolean).join('; ')
        });
      });
    });
    return rows;
  }

  function build(project, opts) {
    opts = Object.assign({ disconnection: '0.4' }, opts || {});
    const boards = (project.distributionBoards || []).filter(db => (db.circuits || []).length)
      .map(db => ({ info: boardInfo(db), rows: rowsFor(db, opts) }));
    return { name: project.projectName, code: project.projectCode, cert: (project.projectDescription || {}).certificateType || '', boards };
  }
  g.FlukeModel = { build, bsShort, kindOf };
})(typeof window !== 'undefined' ? window : globalThis);
