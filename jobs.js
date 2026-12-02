// Job model, BS 7671 max Zs lookups, and conversion of a job into a Fluke 167x project.
(function (g) {
  // Devices offered in the app. bsEN strings match what the tester/TruTest use.
  const DEVICES = {
    '88-2': { label: 'BS 88-2 fuse (gG)', bsEN: 'BS 88 (gG) P2/6', typeUk: '', short: '88-2', type: 'gG' },
    '60898-B': { label: 'MCB Type B (BS EN 60898)', bsEN: 'BS EN 60898', typeUk: 'B', short: '60898', type: 'B' },
    '60898-C': { label: 'MCB Type C (BS EN 60898)', bsEN: 'BS EN 60898', typeUk: 'C', short: '60898', type: 'C' },
    '60898-D': { label: 'MCB Type D (BS EN 60898)', bsEN: 'BS EN 60898', typeUk: 'D', short: '60898', type: 'D' },
    '61009-B': { label: 'RCBO Type B (BS EN 61009)', bsEN: 'BS EN 61009-1', typeUk: 'B', short: '61009', type: 'B' },
    '61009-C': { label: 'RCBO Type C (BS EN 61009)', bsEN: 'BS EN 61009-1', typeUk: 'C', short: '61009', type: 'C' },
    'other': { label: 'Other (enter max Zs)', bsEN: '', typeUk: '', short: '', type: '' }
  };
  // BS 7671 Table 41.2 (fuses, 0.4 s) — BS 88-2 gG systems E and G.
  const T412_88 = { 2: 33.1, 4: 15.6, 6: 7.80, 10: 4.65, 16: 2.43, 20: 1.68, 25: 1.29, 32: 0.99, 40: 0.75, 50: 0.57, 63: 0.42 };
  // Table 41.3 (circuit-breakers, 0.4 s and 5 s): Zs = 230 x 0.95 / Ia, Ia = 5/10/20 x In.
  const mult = { B: 5, C: 10, D: 20 };
  function maxZs(devKey, rating, disc) {
    const d = DEVICES[devKey]; const In = parseFloat(rating); if (!d || !In) return '';
    if (devKey === '88-2') { return String(disc) === '0.4' && T412_88[In] ? T412_88[In].toFixed(2) : ''; }
    const m = mult[d.typeUk]; if (!m) return '';
    if (d.typeUk === 'D' && String(disc) !== '0.4') return '';
    return (230 * 0.95 / (m * In)).toFixed(2);
  }
  function kindOf(name) {
    if (/earth|rod/i.test(name)) return 'Earth rod';
    if (/socket|heater|thermostat|light|switch|spare|gateway|cms|control/i.test(name)) return 'Pillar';
    if (/^s\d/i.test(name) || /^TS\d/i.test(name)) return 'Sign';
    if (/^b\d|bollard/i.test(name)) return 'Bollard';
    if (/^fp|pillar/i.test(name)) return 'Feeder pillar';
    return 'Column';
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function newJob(certType = 'EIC') {
    const today = new Date().toLocaleDateString('en-GB');
    return {
      kind: 'tester-eic-job', version: 1, id: uid(), certType, status: 'Set up', created: Date.now(),
      code: String(300000 + Math.floor(Math.random() * 99999)), name: '', certNo: '',
      client: { name: 'MASON STREET FURNITURE (604342000)', address: 'UNIT2 GORE ONG FARM, AIRFIELD ROAD, PODINGTON, NORTHAMPTONSHIRE', postcode: 'NN29 7XA', phone: '01234 781530' },
      install: { address: '', extent: '', type: 'New installation' },
      people: { designer1: '', constructor: 'MSF', inspector: '', supervisor: '', date: today, nextYears: '' },
      supply: { earthing: 'TN-C-S (PME)', acdc: 'AC', conductors: '1p, 2 Wire', uo: '230/400', freq: '50', ipf: '', ze: '', supplyBs: '88', supplyType: '3', supplyRating: '100', supplyBc: '33' },
      particulars: { distributor: true, electrode: false, electrodeType: '', electrodeLocation: '', ra: '', maxDemand: '', earthMat: 'Copper', earthCsa: '16', bondMat: 'Copper', bondCsa: '10', bonds: '' },
      mainSwitch: { location: 'Feeder Pillar', bs: '60947-2', poles: '', rating: '', voltage: '230', device: 'MCCB', setting: '', bc: '' },
      inspections: { '1.0': '✓', '2.0': 'N/A', '3.0': '✓', '4.0': '✓', '5.0': '✓', '6.0': '✓', '7.0': '✓', '8.0': '✓', '9.0': '✓', '10.0': '✓', '11.0': '✓', '12.0': 'N/A', '13.0': '✓', '14.0': 'N/A' },
      comments: '', sendMode: 'circuits', defaults: { disc: '0.4', wiring: 'G', ref: 'D', bc: '80' },
      boards: [], results: null, resultsAt: null, sentAt: null
    };
  }
  function newBoard(n) { return { name: n || 'FP1', location: '', suppliedFrom: 'DNO', phases: '1-phase 2-wires', system: 'TN-C-S', dev: '60898-B', rating: '', bc: '', spd: 'T2', ways: [] }; }
  function newWay(job, n) { const d = job.defaults; return { name: String(n), dev: '88-2', rating: '10', bc: d.bc, maxZs: maxZs('88-2', 10, d.disc), wiring: d.wiring, ref: d.ref, live: '10', cpc: '10', desc: '', points: [] }; }

  // Template test slots exactly as the tester stores them.
  const DB_TESTS = [['Loop No Trip', 'Zdb'], ['Checkmark', 'Correct Polarity'], ['Checkmark', 'Phase sequence'], ['Checkmark', 'Correct SPD'], ['Other', 'Other']];
  const CT_TESTS = [['Continuity', 'R1 (Line)'], ['Continuity', 'Rn (Neutral)'], ['Continuity', 'R2 (CPC)'], ['Continuity', '(R1 + R2)'], ['Continuity', '(R2)'], ['Insulation Resistance', 'Live - Live'], ['Insulation Resistance', 'Live - Earth'], ['Checkmark', 'Correct Polarity'], ['Loop No Trip', 'Zs'], ['RCD Time', 'Disconnection Time'], ['Checkmark', 'Test button'], ['AFDD', 'AFDD test button'], ['Other', 'Other']];
  const slots = list => list.map(([f, c]) => ({ function: f, templateColumnName: c, results: [] }));
  const addr = (street, city, pc, person, phone) => ({ addressId: '', street: street || '', city: city || '', postalCode: pc || '', country: '', gpsData: '', contactPerson: person || '', email: '', phone: phone || '', fax: '' });
  const pdev = (devKey, rating, bc, zs) => { const d = DEVICES[devKey] || DEVICES.other; return { protectiveDeviceRoe: { typeRoe: '', nrOfPhases: '', currentRating: '' }, protectiveDeviceUk: { typeUk: d.typeUk, ratedCurrent: String(rating || ''), bsEN: d.bsEN, breakingCap: String(bc || ''), maxPermittedZs: String(zs || '') } }; };

  const QDESC = ['Equipment: single phase', 'Equipment: three phase', 'Sub-main: single phase', 'Sub-main: three phase', 'Garage', 'Shower', 'Lighting', 'Power - radial', 'Power - ring', 'Water heater', 'SPARE'];
  const refQ = r => /^\d{1,2}\.\d{1,2}$/.test(String(r || '')) ? String(r) : '';
  function circuitFor(job, w, code, name, desc, pts) {
    return {
      code: String(code), name: String(name).slice(0, 20), circuitId: '', lastUpdateTimestamp: 0,
      circuitDescription: {
        circuitNumber: String(code), locationTagCircuit: { locationTagName: '', locationTagDescription: '' },
        protectiveDevice: pdev(w.dev, w.rating, '', w.maxZs),
        rcd: { rcdRoe: { typeRoe: '', nominalCurrent: '', nominalTripCurrent: '' }, rcdUk: { bsEN: w.rcdBs || '', typeUk: w.rcdType || '', rating: w.rcdRating || '', rcdIdeltaN: w.rcdIdn || '' } },
        conductor: { conductorRoe: { typeRoe: '', numberOfWires: '', cpcMm2: '' }, conductorUk: { typeUk: /^[A-H]$/.test(w.wiring || '') ? w.wiring : '', refMethod: refQ(w.ref), numberOfPoints: '', liveMm2: String(w.live || ''), cpcMm2: String(w.cpc || '') } },
        description: QDESC.includes(desc) ? desc : ''
      },
      circuitTextNotes: [], circuitTests: [], testPoints: []
    };
  }
  // mode 'points': ways as circuits with columns as test points. mode 'circuits': one circuit per column/sign, named "way-point".
  function circuitsFor(job, b) {
    if (job.sendMode === 'circuits') {
      const out = []; let n = 1;
      b.ways.forEach(w => { const pts = w.points.length ? w.points : [{ name: '' }]; pts.forEach(p => { out.push(circuitFor(job, w, n++, p.name ? `${w.name}-${p.name}` : w.name, w.desc, 1)); }); });
      return out;
    }
    return b.ways.map((w, wi) => { const c = circuitFor(job, w, wi + 1, w.name, w.desc, w.points.length); c.testPoints = w.points.map((p, pi) => ({ code: String(pi + 1), name: String(p.name).slice(0, 20), testPointId: '', lastUpdateTimestamp: 0, testPointTextNotes: [], testPointTests: [] })); return c; });
  }
  const CERT_TYPE = { EIC: 'Installation', EICR: 'Condition report', MW: 'Minor works' };

  function toProject(job) {
    return {
      projectCode: String(job.code), projectName: String(job.name || 'Job').replace(/[^\w .\-]/g, '').slice(0, 30), projectId: '',
      inspectionTemplateReference: 'BS7671-2022', region: 'United_Kingdom',
      creationDate: job.created || Date.now(), lastUpdateTimestamp: 0, lastUpdateMeasurementTimestamp: 0,
      projectDescription: { projectDescriptionId: '', certificateType: CERT_TYPE[job.certType] || 'Installation', status: 'Open', orderNo: job.certNo || '' },
      client: { code: 'Default', name: 'Default', clientId: '1', lastUpdateTimestamp: 0, address: addr('', '', '', '', '') },
      site: { code: 'Default', name: 'Default', siteId: '1', lastUpdateTimestamp: 0, address: addr('', '', '', '', '') },
      visualChecks: { lastUpdateTimestamp: 0, predefined: [], custom: [] },
      distributionBoards: job.boards.map((b, bi) => ({
        code: String(bi + 1), name: b.name, distributionBoardId: '', lastUpdateTimestamp: 0,
        distributionBoardDescription: { distributionNumber: '', suppliedFrom: String(b.suppliedFrom || '').replace(/[^\w .\-\/]/g, '').slice(0, 20), systemType: b.system || 'TN-C-S', nrOfPhases: b.phases || '1-phase 2-wires', distributionBoardProtectiveDevice: pdev(b.dev, b.rating, '', b.maxZs || maxZs(b.dev, b.rating, '0.4')), locationTagDistributionBoard: { locationTagName: '', locationTagDescription: '' } },
        spd: { T1: /T1/.test(b.spd || ''), T2: /T2/.test(b.spd || ''), T3: /T3/.test(b.spd || '') },
        distributionBoardTextNotes: [], distributionBoardTests: [],
        circuits: circuitsFor(job, b)
      }))
    };
  }
  async function toProjectFile(job) {
    const rec = { data: { version: '1.0.0', projects: [toProject(job)] } };
    return g.FlukeAvro.writeContainer(g.FLUKE_SCHEMA, [rec]);
  }
  // Parse "1.7, 1.1, S1" into points
  const parsePoints = s => String(s || '').split(/[,\n]+/).map(x => x.trim()).filter(Boolean).map(n => ({ name: n, kind: kindOf(n) }));

  // Storage
  const KEY = 'testerEicJobs';
  function loadJobs() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function saveJobs(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
  // Accepts a job JSON from Claude (possibly partial) and fills gaps from a new job.
  function normalise(j) {
    const base = newJob(j.certType || 'EIC');
    const out = Object.assign(base, j, { id: j.id || base.id });
    for (const k of ['client', 'install', 'people', 'supply', 'particulars', 'mainSwitch', 'inspections', 'defaults']) out[k] = Object.assign({}, base[k], j[k] || {});
    out.boards = (j.boards || []).map(b => {
      const nb = Object.assign(newBoard(b.name), b);
      nb.ways = (b.ways || []).map((w, i) => {
        const nw = Object.assign(newWay(out, w.name || i + 1), w);
        nw.points = (w.points || []).map(p => typeof p === 'string' ? { name: p, kind: kindOf(p) } : Object.assign({ kind: kindOf(p.name) }, p));
        if (!w.maxZs) nw.maxZs = maxZs(nw.dev, nw.rating, out.defaults.disc);
        return nw;
      });
      return nb;
    });
    return out;
  }
  g.FlukeJobs = { DEVICES, maxZs, kindOf, newJob, newBoard, newWay, toProject, toProjectFile, parsePoints, loadJobs, saveJobs, normalise, CERT_TYPE };
})(typeof window !== 'undefined' ? window : globalThis);
