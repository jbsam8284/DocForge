/* DocForge: reading spreadsheets. CSV and pasted rows, and Excel .xlsx files read in the browser
   (the .xlsx file is a zip; it is opened with the browser's own DecompressionStream). No page code, so it can be tested with Node. */
(function (root) {
  'use strict';

  // ---------- CSV and pasted rows ----------
  function guessDelim(text) {
    var line = text.split(/\r?\n/).filter(function (l) { return l.trim(); })[0] || '';
    var best = ',', bestN = 0;
    ['\t', ',', ';', '|'].forEach(function (d) { var n = line.split(d).length - 1; if (n > bestN) { best = d; bestN = n; } });
    return best;
  }
  function parseCSV(text, delim) {
    text = String(text || '').replace(/^﻿/, '');
    delim = delim || guessDelim(text);
    var rows = [], row = [], cell = '', q = false, i = 0, c;
    while (i < text.length) {
      c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i += 2; continue; } q = false; i++; continue; }
        cell += c; i++; continue;
      }
      if (c === '"' && cell === '') { q = true; i++; continue; }
      if (c === delim) { row.push(cell); cell = ''; i++; continue; }
      if (c === '\r') { i++; continue; }
      if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; i++; continue; }
      cell += c; i++;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  // First non-empty row is the header. Empty rows are dropped; columns without a name get one.
  function toTable(grid) {
    grid = (grid || []).map(function (r) { return r.map(function (v) { return v == null ? '' : String(v).trim(); }); })
      .filter(function (r) { return r.some(function (v) { return v !== ''; }); });
    if (!grid.length) return { cols: [], rows: [] };
    var head = grid[0], width = 0;
    grid.forEach(function (r) { width = Math.max(width, r.length); });
    while (width > 0 && !head[width - 1] && grid.slice(1).every(function (r) { return !r[width - 1]; })) width--;
    var used = {}, cols = [];
    for (var j = 0; j < width; j++) {
      var n = (head[j] || 'Column ' + (j + 1)).replace(/[{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Column ' + (j + 1), base = n, k = 2;
      while (used[n.toLowerCase()]) n = base + ' ' + (k++);
      used[n.toLowerCase()] = 1; cols.push(n);
    }
    var rows = grid.slice(1).map(function (r) { var o = []; for (var j = 0; j < width; j++) o.push(r[j] || ''); return o; });
    return { cols: cols, rows: rows };
  }
  function toCSV(cols, rows) {
    var safe = function (v) {
      var s = v == null ? '' : String(v);
      if (/^[=+\-@\t\r]/.test(s) && !/^-?\d/.test(s)) s = "'" + s;
      return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    return '﻿' + [cols].concat(rows).map(function (r) { return r.map(safe).join(','); }).join('\r\n');
  }

  // ---------- Excel .xlsx ----------
  function u16(b, o) { return b[o] | (b[o + 1] << 8); }
  function u32(b, o) { return (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0; }
  function unzipIndex(buf) {
    var b = new Uint8Array(buf), end = -1;
    for (var i = b.length - 22; i >= Math.max(0, b.length - 66000); i--) if (u32(b, i) === 0x06054b50) { end = i; break; }
    if (end < 0) throw new Error('not a zip');
    var n = u16(b, end + 10), off = u32(b, end + 16), files = {};
    for (var k = 0; k < n; k++) {
      if (u32(b, off) !== 0x02014b50) throw new Error('bad zip');
      var method = u16(b, off + 10), csize = u32(b, off + 20), nlen = u16(b, off + 28), xlen = u16(b, off + 30), clen = u16(b, off + 32), lho = u32(b, off + 42);
      var name = new TextDecoder().decode(b.subarray(off + 46, off + 46 + nlen));
      files[name] = { method: method, csize: csize, lho: lho };
      off += 46 + nlen + xlen + clen;
    }
    return { b: b, files: files };
  }
  function readEntry(z, name) {
    var f = z.files[name];
    if (!f) return Promise.resolve(null);
    var b = z.b, o = f.lho;
    if (u32(b, o) !== 0x04034b50) return Promise.reject(new Error('bad zip'));
    var start = o + 30 + u16(b, o + 26) + u16(b, o + 28), data = b.subarray(start, start + f.csize);
    if (f.method === 0) return Promise.resolve(new TextDecoder().decode(data));
    if (f.method !== 8 || typeof DecompressionStream === 'undefined') return Promise.reject(new Error('unsupported'));
    var stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Response(stream).text();
  }
  function unxml(s) {
    return String(s || '').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, function (m, e) {
      e = e.toLowerCase();
      if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1));
      return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e];
    });
  }
  function attr(tag, name) { var m = tag.match(new RegExp('\\s' + name + '="([^"]*)"')); return m ? unxml(m[1]) : null; }
  function textOf(xml) { var out = '', re = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>|<t\s*\/>/g, m; while ((m = re.exec(xml))) out += unxml(m[1] || ''); return out; }
  function colIndex(ref) { var m = /^([A-Z]+)/.exec(ref || ''), n = 0; if (!m) return -1; for (var i = 0; i < m[1].length; i++) n = n * 26 + m[1].charCodeAt(i) - 64; return n - 1; }
  var DATE_IDS = { 14: 1, 15: 1, 16: 1, 17: 1, 18: 0, 19: 0, 20: 0, 21: 0, 22: 1, 27: 1, 30: 1, 36: 1, 45: 0, 46: 0, 47: 0, 50: 1, 57: 1 };
  function dateStyles(stylesXml) {
    var custom = {}, out = [];
    if (!stylesXml) return out;
    var re = /<numFmt\s[^>]*>/g, m;
    while ((m = re.exec(stylesXml))) {
      var code = (attr(m[0], 'formatCode') || '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, '').toLowerCase();
      custom[attr(m[0], 'numFmtId')] = /[dy]/.test(code) || /m{3,}/.test(code);
    }
    var xfs = (stylesXml.match(/<cellXfs[\s\S]*?<\/cellXfs>/) || [''])[0], re2 = /<xf\s[^>]*?(\/>|>)/g;
    while ((m = re2.exec(xfs))) { var id = +attr(m[0], 'numFmtId'); out.push(DATE_IDS[id] === 1 || custom[String(id)] === true); }
    return out;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function serialToIso(v) {
    var d = new Date(Date.UTC(1899, 11, 30) + Math.round(v * 864e5));
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function numText(v) {
    var n = +v;
    if (!isFinite(n)) return v;
    return String(Math.abs(n) < 1e15 ? +n.toPrecision(12) : n);
  }
  // Reads the first sheet (or the sheet named) into a grid of strings. Resolves { grid, sheet, sheets }.
  function readXlsx(buf, wantSheet) {
    var z;
    try { z = unzipIndex(buf); } catch (e) { return Promise.reject(e); }
    return Promise.all(['xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/sharedStrings.xml', 'xl/styles.xml'].map(function (n) { return readEntry(z, n); })).then(function (r) {
      var wb = r[0] || '', rels = r[1] || '', sst = [], dstyles = dateStyles(r[3]);
      if (r[2]) { var re = /<si>([\s\S]*?)<\/si>|<si\s*\/>/g, m; while ((m = re.exec(r[2]))) sst.push(textOf(m[1] || '')); }
      var sheets = [], reS = /<sheet\s[^>]*>/g, ms;
      while ((ms = reS.exec(wb))) sheets.push({ name: attr(ms[0], 'name'), rid: attr(ms[0], 'r:id'), hidden: /state="(hidden|veryHidden)"/.test(ms[0]) });
      var pick = sheets.filter(function (s) { return s.name === wantSheet; })[0] || sheets.filter(function (s) { return !s.hidden; })[0] || sheets[0];
      var path = 'xl/worksheets/sheet1.xml';
      if (pick) {
        var rm = rels.match(new RegExp('<Relationship\\s[^>]*Id="' + pick.rid + '"[^>]*>'));
        var tgt = rm ? attr(rm[0], 'Target') : null;
        if (tgt) path = tgt.charAt(0) === '/' ? tgt.slice(1) : 'xl/' + tgt.replace(/^\.\//, '');
      }
      return readEntry(z, path).then(function (xml) {
        if (xml == null) throw new Error('no sheet');
        var grid = [], reR = /<row\b[^>]*>([\s\S]*?)<\/row>/g, mr;
        while ((mr = reR.exec(xml))) {
          var rowTag = mr[0].slice(0, mr[0].indexOf('>') + 1), rn = +attr(rowTag, 'r') || grid.length + 1, row = [];
          var reC = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, mc;
          while ((mc = reC.exec(mr[1]))) {
            var tag = '<c' + mc[1] + '>', body = mc[2] || '', t = attr(tag, 't'), s = +attr(tag, 's') || 0, ci = colIndex(attr(tag, 'r'));
            if (ci < 0) ci = row.length;
            var vm = body.match(/<v>([\s\S]*?)<\/v>/), v = vm ? unxml(vm[1]) : '', out;
            if (t === 's') out = sst[+v] || '';
            else if (t === 'inlineStr') out = textOf(body);
            else if (t === 'b') out = v === '1' ? 'TRUE' : 'FALSE';
            else if (t === 'str' || t === 'e') out = v;
            else if (v !== '' && dstyles[s]) out = serialToIso(+v);
            else out = v === '' ? '' : numText(v);
            while (row.length < ci) row.push('');
            row[ci] = out;
          }
          while (grid.length < rn - 1) grid.push([]);
          grid[rn - 1] = row;
        }
        return { grid: grid, sheet: pick ? pick.name : 'Sheet1', sheets: sheets.filter(function (s) { return !s.hidden; }).map(function (s) { return s.name; }) };
      });
    });
  }

  var X = { parseCSV: parseCSV, toTable: toTable, toCSV: toCSV, readXlsx: readXlsx, guessDelim: guessDelim };
  if (typeof module !== 'undefined' && module.exports) module.exports = X; else root.DFSheet = X;
})(this);
