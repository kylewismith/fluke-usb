// Minimal Avro object-container reader (null / deflate codecs) for Fluke 167x project files.
(function (g) {
  async function inflateRaw(bytes) {
    const ds = new DecompressionStream('deflate-raw');
    const out = new Response(new Blob([bytes]).stream().pipeThrough(ds));
    return new Uint8Array(await out.arrayBuffer());
  }
  function Reader(buf) { this.b = buf; this.p = 0; }
  Reader.prototype.long = function () {
    let n = 0n, shift = 0n, byte;
    do { byte = this.b[this.p++]; n |= BigInt(byte & 0x7f) << shift; shift += 7n; } while (byte & 0x80);
    const v = (n >> 1n) ^ -(n & 1n);
    return Number(v);
  };
  Reader.prototype.bytes = function () { const len = this.long(); const s = this.b.subarray(this.p, this.p + len); this.p += len; return s; };
  Reader.prototype.string = function () { return new TextDecoder().decode(this.bytes()); };
  Reader.prototype.fixed = function (n) { const s = this.b.subarray(this.p, this.p + n); this.p += n; return s; };

  function decode(r, schema, named, ns) {
    if (typeof schema === 'string') {
      switch (schema) {
        case 'null': return null;
        case 'boolean': return r.b[r.p++] === 1;
        case 'int': case 'long': return r.long();
        case 'float': { const v = new DataView(r.b.buffer, r.b.byteOffset + r.p, 4).getFloat32(0, true); r.p += 4; return v; }
        case 'double': { const v = new DataView(r.b.buffer, r.b.byteOffset + r.p, 8).getFloat64(0, true); r.p += 8; return v; }
        case 'bytes': return r.bytes();
        case 'string': return r.string();
        default: {
          const t = named[schema] || named[(ns ? ns + '.' : '') + schema];
          if (!t) throw new Error('Unknown Avro type ' + schema);
          return decode(r, t, named, ns);
        }
      }
    }
    if (Array.isArray(schema)) { const i = r.long(); return decode(r, schema[i], named, ns); }
    const t = schema.type;
    if (t === 'record' || t === 'error') {
      const o = {};
      for (const f of schema.fields) o[f.name] = decode(r, f.type, named, schema.namespace || ns);
      return o;
    }
    if (t === 'array') {
      const out = [];
      for (;;) { let c = r.long(); if (c === 0) break; if (c < 0) { c = -c; r.long(); } for (let i = 0; i < c; i++) out.push(decode(r, schema.items, named, ns)); }
      return out;
    }
    if (t === 'map') {
      const out = {};
      for (;;) { let c = r.long(); if (c === 0) break; if (c < 0) { c = -c; r.long(); } for (let i = 0; i < c; i++) { const k = r.string(); out[k] = decode(r, schema.values, named, ns); } }
      return out;
    }
    if (t === 'enum') return schema.symbols[r.long()];
    if (t === 'fixed') return r.fixed(schema.size);
    return decode(r, t, named, ns);
  }
  function register(schema, named, ns) {
    if (!schema || typeof schema !== 'object') return;
    if (Array.isArray(schema)) { schema.forEach(s => register(s, named, ns)); return; }
    if (['record', 'error', 'enum', 'fixed'].includes(schema.type) && schema.name) {
      const n = schema.namespace || ns;
      named[schema.name] = schema; if (n) named[n + '.' + schema.name] = schema;
      if (schema.fields) schema.fields.forEach(f => register(f.type, named, n));
    } else if (schema.type === 'array') register(schema.items, named, ns);
    else if (schema.type === 'map') register(schema.values, named, ns);
  }
  async function readContainer(bytes) {
    bytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (!(bytes[0] === 0x4f && bytes[1] === 0x62 && bytes[2] === 0x6a && bytes[3] === 1)) throw new Error('Not a Fluke project file (Avro header missing)');
    const r = new Reader(bytes); r.p = 4;
    const meta = decode(r, { type: 'map', values: 'bytes' }, {}, '');
    const td = new TextDecoder();
    const schema = JSON.parse(td.decode(meta['avro.schema']));
    const codec = meta['avro.codec'] ? td.decode(meta['avro.codec']) : 'null';
    const sync = r.fixed(16);
    const named = {}; register(schema, named, '');
    const records = [];
    while (r.p < bytes.length) {
      const count = r.long(); const size = r.long();
      let block = bytes.subarray(r.p, r.p + size); r.p += size; r.fixed(16);
      if (codec === 'deflate') block = await inflateRaw(block);
      else if (codec !== 'null') throw new Error('Unsupported codec ' + codec);
      const br = new Reader(block);
      for (let i = 0; i < count; i++) records.push(decode(br, schema, named, ''));
    }
    return { schema, records };
  }
  g.FlukeAvro = { readContainer };
})(typeof window !== 'undefined' ? window : globalThis);

// ---- Writer ----
(function (g) {
  function W() { this.parts = []; this.len = 0; }
  W.prototype.push = function (u8) { this.parts.push(u8); this.len += u8.length; };
  W.prototype.byte = function (b) { this.push(new Uint8Array([b])); };
  W.prototype.long = function (v) {
    let n = BigInt(v); n = (n << 1n) ^ (n >> 63n); n = BigInt.asUintN(64, n);
    const out = []; do { let b = Number(n & 0x7fn); n >>= 7n; if (n) b |= 0x80; out.push(b); } while (n);
    this.push(new Uint8Array(out));
  };
  W.prototype.bytes = function (u8) { this.long(u8.length); this.push(u8); };
  W.prototype.string = function (s) { this.bytes(new TextEncoder().encode(String(s ?? ''))); };
  W.prototype.out = function () { const o = new Uint8Array(this.len); let p = 0; for (const x of this.parts) { o.set(x, p); p += x.length; } return o; };
  function register(schema, named, ns) {
    if (!schema || typeof schema !== 'object') return;
    if (Array.isArray(schema)) { schema.forEach(s => register(s, named, ns)); return; }
    if (['record', 'enum', 'fixed'].includes(schema.type) && schema.name) {
      const n = schema.namespace || ns; named[schema.name] = schema; if (n) named[n + '.' + schema.name] = schema;
      if (schema.fields) schema.fields.forEach(f => register(f.type, named, n));
    } else if (schema.type === 'array') register(schema.items, named, ns);
    else if (schema.type === 'map') register(schema.values, named, ns);
  }
  // Writes value according to schema; missing fields get empty defaults.
  function enc(w, schema, v, named) {
    if (typeof schema === 'string') {
      switch (schema) {
        case 'null': return;
        case 'boolean': w.byte(v ? 1 : 0); return;
        case 'int': case 'long': w.long(Number.isFinite(+v) ? Math.trunc(+v) : 0); return;
        case 'string': w.string(v == null ? '' : v); return;
        case 'bytes': w.bytes(v || new Uint8Array(0)); return;
        default: return enc(w, named[schema], v, named);
      }
    }
    if (schema.type === 'record') { for (const f of schema.fields) enc(w, f.type, v ? v[f.name] : undefined, named); return; }
    if (schema.type === 'array') { const a = Array.isArray(v) ? v : []; if (a.length) { w.long(a.length); a.forEach(x => enc(w, schema.items, x, named)); } w.long(0); return; }
    if (schema.type === 'map') { const ks = Object.keys(v || {}); if (ks.length) { w.long(ks.length); ks.forEach(k => { w.string(k); enc(w, schema.values, v[k], named); }); } w.long(0); return; }
    throw new Error('Unsupported schema type in writer: ' + JSON.stringify(schema).slice(0, 60));
  }
  async function deflateRaw(u8) {
    const cs = new CompressionStream('deflate-raw');
    return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(cs)).arrayBuffer());
  }
  async function writeContainer(schema, records, codec = 'deflate') {
    const named = {}; register(schema, named, '');
    const body = new W(); records.forEach(r => enc(body, schema, r, named));
    let block = body.out(); if (codec === 'deflate') block = await deflateRaw(block);
    const sync = new Uint8Array(16); (g.crypto || require('crypto').webcrypto).getRandomValues(sync);
    const w = new W(); w.push(new Uint8Array([0x4f, 0x62, 0x6a, 1]));
    const te = new TextEncoder();
    w.long(2); w.string('avro.codec'); w.bytes(te.encode(codec)); w.string('avro.schema'); w.bytes(te.encode(JSON.stringify(schema))); w.long(0);
    w.push(sync); w.long(records.length); w.long(block.length); w.push(block); w.push(sync);
    return w.out();
  }
  g.FlukeAvro.writeContainer = writeContainer;
})(typeof window !== 'undefined' ? window : globalThis);
