/* DocForge engine: fills the templates from the rows of a spreadsheet and builds each page as HTML.
   No page code (only strings), so it can be tested with Node. Uses DFWords and DFData. */
(function (root) {
  'use strict';
  var W = root.DFWords || (typeof require !== 'undefined' ? require('./words.js') : null);
  var D = root.DFData || (typeof require !== 'undefined' ? require('./templates.js') : null);

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ''); }
  function tpl(d) { return D.TEMPLATES.filter(function (t) { return t.id === d.template; })[0] || D.TEMPLATES[D.TEMPLATES.length - 1]; }
  function kindOf(d) { var t = tpl(d); return t.id === 'blank' ? (d.look.layout === 'certificate' ? 'certificate' : 'letter') : t.kind; }
  function fieldsOf(d) { return tpl(d).fields; }
  function colIdx(d, name) { return name == null ? -1 : d.data.cols.indexOf(name); }
  function stateName(code) { var s = D.STATES.filter(function (x) { return x[0] === code; })[0]; return s ? s[1] : ''; }
  function stateCode(text) {
    var t = String(text || '').trim();
    if (!t) return '';
    var m = t.match(/^(\d{1,2})\b/);
    if (m) { var c = (m[1].length === 1 ? '0' : '') + m[1]; if (stateName(c)) return c; }
    var n = norm(t.replace(/\(\d+\)/, ''));
    var hit = D.STATES.filter(function (s) { return norm(s[1]) === n; })[0];
    if (hit) return hit[0];
    var alias = { orissa: '21', pondicherry: '34', newdelhi: '07', nctofdelhi: '07', jk: '01', up: '09', mp: '23', tn: '33', wb: '19', ap: '37', kl: '32', ka: '29', mh: '27' }[n];
    return alias || '';
  }

  // ---------- automatic field matching ----------
  function autoMap(d) {
    var used = {}, map = {};
    fieldsOf(d).forEach(function (f) {
      var cur = d.map[f.k];
      if (f.type === 'heads') return;
      if (cur && cur.c && colIdx(d, cur.c) >= 0) { used[cur.c] = 1; map[f.k] = cur; return; }
      var names = [f.label].concat(f.match || []).map(norm), hit = null;
      d.data.cols.forEach(function (c) { if (!hit && !used[c] && names.indexOf(norm(c)) >= 0) hit = c; });
      if (!hit) d.data.cols.forEach(function (c) { var n = norm(c); if (!hit && !used[c] && n.length > 3 && names.some(function (x) { return x.length > 3 && (n.indexOf(x) >= 0); })) hit = c; });
      if (hit) { used[hit] = 1; map[f.k] = { c: hit }; }
      else map[f.k] = cur && cur.v != null ? { v: cur.v } : {};
    });
    var hf = fieldsOf(d).filter(function (f) { return f.type === 'heads'; })[0];
    if (hf) {
      var cur = (d.map.heads && d.map.heads.cs || []).filter(function (c) { return colIdx(d, c) >= 0; });
      if (!cur.length) cur = guessHeads(d, used);
      map.heads = { cs: cur };
    }
    d.map = map;
    return d;
  }
  function guessHeads(d, used) {
    return d.data.cols.filter(function (c, j) {
      if (used[c]) return false;
      var n = norm(c);
      if (/(no|number|id|ref|reference|year|date|mode|phone|mobile|roll|reg)$/.test(n) || /^(sl|serial)/.test(n)) return false;
      var vals = d.data.rows.map(function (r) { return r[j]; }).filter(function (v) { return String(v || '').trim() !== ''; });
      return vals.length > 0 && vals.every(function (v) { return isFinite(W.parseNum(v)); }) && (/fee|fund|charge|amount|fine|deposit|tuition|rent|cost|total/.test(n) || vals.length > 0);
    }).filter(function (c) { return !/total/.test(norm(c)); });
  }

  // ---------- documents ----------
  // A document is one row, or, for invoices, all rows that share an invoice number.
  function docList(d) {
    var rows = d.data.rows, out = [];
    if (kindOf(d) === 'invoice') {
      var m = d.map.no || {}, j = m.c ? colIdx(d, m.c) : -1, by = {};
      rows.forEach(function (r, i) {
        if (!r.some(function (v) { return String(v || '').trim() !== ''; })) return;
        var key = j >= 0 ? String(r[j] || '').trim() : '#' + i;
        if (j >= 0 && !key) key = '#' + i;
        if (!by[key]) { by[key] = { rows: [], idx: [], key: key }; out.push(by[key]); }
        by[key].rows.push(r); by[key].idx.push(i);
      });
    } else rows.forEach(function (r, i) { if (r.some(function (v) { return String(v || '').trim() !== ''; })) out.push({ rows: [r], idx: [i] }); });
    out.forEach(function (x, n) { x.n = n; x.rec = x.rows[0]; });
    return out;
  }
  function raw(d, rec, k) {
    var m = d.map[k] || {};
    if (m.c != null) { var j = colIdx(d, m.c); return j >= 0 ? String(rec[j] == null ? '' : rec[j]).trim() : ''; }
    if (m.v != null) return String(m.v).trim();
    return '';
  }
  function autoNo(d, n) {
    var s = String((+d.num.start || 0) + n), dg = Math.max(0, Math.min(8, +d.num.digits || 0));
    while (s.length < dg) s = '0' + s;
    return (d.num.prefix || '') + s;
  }
  function fieldValue(d, f, rec, n) {
    var v = raw(d, rec, f.k);
    if (f.type === 'no' && !v && !(d.map[f.k] && d.map[f.k].c)) return autoNo(d, n);
    if (f.type === 'date') return v ? W.fmtDate(v, d.look.dateFmt) : (f.hint && /today/.test(f.hint) ? W.fmtDate(W.todayIso(), d.look.dateFmt) : '');
    if (f.type === 'rank') return W.rankWord(v);
    return v;
  }

  function invoiceCalc(d, doc) {
    var F = function (k, r) { return raw(d, r, k); }, lines = [], bad = [];
    var incl = !!(d.inv && d.inv.inclusive);
    doc.rows.forEach(function (r, i) {
      var item = F('item', r), qtyT = F('qty', r), rateT = F('rate', r), gT = F('gst', r);
      if (!item && !qtyT && !rateT) return;
      var qty = qtyT === '' ? 1 : W.parseNum(qtyT), rate = W.parseNum(rateT), g = gT === '' ? 0 : W.parseNum(gT);
      if (!isFinite(qty) || !isFinite(rate) || !isFinite(g)) bad.push(doc.idx[i]);
      qty = isFinite(qty) ? qty : 0; rate = isFinite(rate) ? rate : 0; g = isFinite(g) ? g : 0;
      var gross = qty * rate, taxable = W.round2(incl ? gross / (1 + g / 100) : gross);
      lines.push({ item: item, hsn: F('hsn', r), qty: qty, unit: F('unit', r), rate: incl ? rate / (1 + g / 100) : rate, taxable: taxable, g: g });
    });
    var seller = d.org.state || '', buyer = stateCode(F('pos', doc.rec)) || stateCode((F('bgstin', doc.rec) || '').slice(0, 2)) || seller;
    var inter = d.inv.tax === 'inter' ? true : d.inv.tax === 'intra' ? false : (seller && buyer && seller !== buyer);
    var rates = {}, taxable = 0;
    lines.forEach(function (l) { taxable += l.taxable; var k = String(l.g); rates[k] = rates[k] || { g: l.g, taxable: 0 }; rates[k].taxable += l.taxable; });
    var groups = Object.keys(rates).map(function (k) { return rates[k]; }).sort(function (a, b) { return a.g - b.g; }), cgst = 0, sgst = 0, igst = 0;
    groups.forEach(function (x) {
      x.taxable = W.round2(x.taxable);
      if (inter) { x.igst = W.round2(x.taxable * x.g / 100); igst += x.igst; }
      else { x.cgst = W.round2(x.taxable * x.g / 200); x.sgst = x.cgst; cgst += x.cgst; sgst += x.sgst; }
    });
    taxable = W.round2(taxable); cgst = W.round2(cgst); sgst = W.round2(sgst); igst = W.round2(igst);
    var total = W.round2(taxable + cgst + sgst + igst), round = 0;
    if (d.inv.roundOff) { round = W.round2(Math.round(total) - total); total = Math.round(total); }
    return { lines: lines, groups: groups, taxable: taxable, cgst: cgst, sgst: sgst, igst: igst, round: round, total: total, inter: inter, buyerState: buyer, bad: bad };
  }
  function receiptCalc(d, doc) {
    var items = [], bad = [], total = 0;
    ((d.map.heads && d.map.heads.cs) || []).forEach(function (c) {
      var j = colIdx(d, c); if (j < 0) return;
      var t = String(doc.rec[j] || '').trim(); if (!t) return;
      var v = W.parseNum(t);
      if (!isFinite(v)) { bad.push(c); return; }
      if (v === 0) return;
      items.push({ label: c, amt: v }); total += v;
    });
    return { items: items, total: W.round2(total), bad: bad };
  }

  // All values that can be filled into the text, by normalised name.
  function values(d, doc) {
    var rec = doc.rec, out = {}, shown = {};
    d.data.cols.forEach(function (c, j) { out[norm(c)] = String(rec[j] == null ? '' : rec[j]).trim(); });
    fieldsOf(d).forEach(function (f) {
      if (f.type === 'heads') return;
      var v = fieldValue(d, f, rec, doc.n);
      out[norm(f.k)] = v;
      var m = d.map[f.k]; if (m && m.c) out[norm(m.c)] = v;
      shown[f.k] = v;
    });
    out.institution = d.org.name || ''; out.organisation = out.organization = out.institution;
    out.place = d.org.place || '';
    out.today = W.fmtDate(W.todayIso(), d.look.dateFmt);
    var t = tpl(d);
    if (t.id === 'experience') out.service = W.service(raw(d, rec, 'from'), raw(d, rec, 'to'));
    var calc = null, k = kindOf(d);
    if (k === 'invoice') calc = invoiceCalc(d, doc);
    if (k === 'receipt') calc = receiptCalc(d, doc);
    if (calc) { out.total = W.inr(calc.total); out.totalwords = W.rupeesWords(calc.total); }
    return { v: out, f: shown, calc: calc };
  }

  // ---------- text with merge fields ----------
  // {{field}} is filled in; [[ ... ]] is left out when a field inside it is empty; **bold**; blank line = new paragraph.
  var FIELD = /\{\{\s*([^{}]+?)\s*\}\}/g;
  function unknownFields(d, text) {
    var known = {}, out = [];
    d.data.cols.forEach(function (c) { known[norm(c)] = 1; });
    fieldsOf(d).forEach(function (f) { known[norm(f.k)] = 1; });
    ['institution', 'organisation', 'organization', 'place', 'today', 'total', 'totalwords', 'service'].forEach(function (k) { known[k] = 1; });
    String(text || '').replace(FIELD, function (m, k) { if (!known[norm(k)] && out.indexOf(k) < 0) out.push(k); return m; });
    return out;
  }
  function fillPlain(text, V) {
    text = String(text || '').replace(/\[\[([\s\S]*?)\]\]/g, function (m, inner) {
      var empty = false; inner.replace(FIELD, function (x, k) { if (!V[norm(k)]) empty = true; return x; });
      return empty ? '' : inner;
    });
    return text.replace(FIELD, function (m, k) { return V[norm(k)] || ''; });
  }
  function fill(text, V, opt) {
    opt = opt || {};
    text = String(text || '').replace(/\[\[([\s\S]*?)\]\]/g, function (m, inner) {
      var empty = false; inner.replace(FIELD, function (x, k) { if (!V[norm(k)]) empty = true; return x; });
      return empty ? '' : inner;
    });
    var parts = [], last = 0;
    text.replace(FIELD, function (m, k, at) {
      parts.push({ t: text.slice(last, at) });
      var key = norm(k), val = V[key];
      parts.push({ f: k, v: val, known: Object.prototype.hasOwnProperty.call(V, key) });
      last = at + m.length; return m;
    });
    parts.push({ t: text.slice(last) });
    var html = parts.map(function (p) {
      if (p.t != null) return esc(p.t);
      if (!p.v) return opt.preview ? '<mark class="miss">' + esc(p.known ? p.f + ' (empty)' : '{{' + p.f + '}}?') + '</mark>' : '';
      return opt.bold ? '<b class="mf">' + esc(p.v) + '</b>' : '<span class="mf">' + esc(p.v) + '</span>';
    }).join('');
    html = html.replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>');
    if (opt.inline) return html.replace(/\n/g, '<br>');
    return html.split(/\n\s*\n/).map(function (p) { return p.trim() ? '<p>' + p.trim().replace(/\n/g, '<br>') + '</p>' : ''; }).join('');
  }

  // ---------- pages ----------
  function pageSize(d) {
    var k = kindOf(d), land = k === 'certificate' && d.look.orient !== 'portrait';
    return { land: land, w: land ? 297 : 210, h: land ? 210 : 297 };
  }
  function assetCss(d) {
    var css = '';
    if (d.org.logo) css += '.lg-logo{background-image:url("' + d.org.logo + '")}';
    (d.org.sign || []).forEach(function (s, i) { if (s && s.img) css += '.lg-s' + i + '{background-image:url("' + s.img + '")}'; });
    return css;
  }
  function pageRule(d) { return '@page{size:A4 ' + (pageSize(d).land ? 'landscape' : 'portrait') + ';margin:0}'; }
  function wm(d) { return d.look.watermark ? '<div class="wm" aria-hidden="true">SAMPLE</div>' : ''; }
  function logo(d, cls) { return d.org.logo ? '<div class="lg lg-logo ' + (cls || '') + '" role="img" aria-label="Logo"></div>' : ''; }
  function cls(d) { return 'pg k-' + kindOf(d) + ' a-' + (d.look.accent || 'navy') + ' f-' + (d.look.font || 'serif') + (pageSize(d).land ? ' land' : ' port'); }
  function signers(d, max) {
    return (d.org.sign || []).slice(0, max).filter(function (s) { return s && (s.name || s.title || s.img); }).map(function (s) {
      var i = d.org.sign.indexOf(s);
      return '<div class="sg">' + (s.img ? '<div class="lg lg-s' + i + ' sg-img"></div>' : '<div class="sg-space"></div>') + '<div class="sg-line"></div>' +
        (s.name ? '<div class="sg-name">' + esc(s.name) + '</div>' : '') + (s.title ? '<div class="sg-title">' + esc(s.title) + '</div>' : '') + '</div>';
    }).join('');
  }
  function headingParts(h) {
    var m = String(h || '').match(/^\s*(certificate|award|diploma)\s+(of|for)\s+(.+)$/i);
    return m ? [m[1], m[2] + ' ' + m[3]] : [h, ''];
  }
  function seal(d) {
    var pts = [];
    for (var i = 0; i < 48; i++) { var a = i / 48 * Math.PI * 2, r = i % 2 ? 41 : 47; pts.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (50 + r * Math.sin(a)).toFixed(1)); }
    return '<svg class="seal" viewBox="0 0 100 140" aria-hidden="true"><path class="rib" d="M30 78 L18 136 L32 126 L42 138 L50 88 Z"/><path class="rib" d="M70 78 L82 136 L68 126 L58 138 L50 88 Z"/>' +
      '<polygon class="star" points="' + pts.join(' ') + '"/><circle class="ring" cx="50" cy="50" r="35"/><circle class="ring2" cx="50" cy="50" r="30"/>' +
      '<path class="mark" d="M50 32 l5.3 11.2 12.2 1.5 -9 8.4 2.3 12.1 -10.8 -6 -10.8 6 2.3 -12.1 -9 -8.4 12.2 -1.5 z"/></svg>';
  }
  function corners() {
    var c = '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M4 56 V14 Q4 4 14 4 H56"/><path d="M12 56 V20 Q12 12 20 12 H56"/><circle cx="20" cy="20" r="3.5"/><path d="M28 28 Q40 20 52 28 M28 28 Q20 40 28 52"/></svg>';
    return '<div class="cn tl">' + c + '</div><div class="cn tr">' + c + '</div><div class="cn bl">' + c + '</div><div class="cn br">' + c + '</div>';
  }

  function certificate(d, doc, X, opt) {
    var V = X.v, T = d.text, hp = headingParts(T.heading), b = d.look.border || 'classic';
    var bopt = { bold: d.look.bold, preview: opt.preview };
    var nameText = X.f.name != null ? X.f.name : '';
    var place = d.org.place;
    return '<div class="' + cls(d) + ' b-' + b + '">' + (b === 'ornate' ? corners() : '') +
      '<div class="frame"><div class="inner">' +
      '<div class="c-meta"><span>' + (X.f.no ? 'No. ' + esc(X.f.no) : '') + '</span><span></span></div>' +
      '<div class="c-top">' + logo(d, 'c-logo') + '<div class="c-org">' + esc(d.org.name) + '</div>' + (d.org.sub ? '<div class="c-sub">' + esc(d.org.sub) + '</div>' : '') + '</div>' +
      '<div class="c-head"><div class="c-h1">' + esc(hp[0]) + '</div>' + (hp[1] ? '<div class="c-h2"><span>' + esc(hp[1]) + '</span></div>' : '') + '</div>' +
      (T.intro ? '<div class="c-intro">' + fill(T.intro, V, { inline: true, preview: opt.preview }) + '</div>' : '') +
      '<div class="c-name">' + (nameText ? esc(nameText) : opt.preview ? '<mark class="miss">name (empty)</mark>' : '&nbsp;') + '</div>' +
      '<div class="c-body">' + fill(T.body, V, bopt) + '</div>' +
      '<div class="c-foot"><div class="c-dp">' + (place ? '<div>Place: ' + esc(place) + '</div>' : '') + '<div>Date: ' + esc(tpl(d).id === 'blank' ? X.f.date : issueDate(d, X)) + '</div></div>' +
      (d.look.seal ? seal(d) : '') + '<div class="c-signs">' + signers(d, 3) + '</div></div>' +
      '</div></div>' + wm(d) + '</div>';
  }
  function issueDate(d, X) {
    // The date printed at the foot of a certificate: a date typed on the Design step, today, or the event's date.
    if (d.look.issue === 'fixed' && W.parseDate(d.look.issueDate)) return W.fmtDate(d.look.issueDate, d.look.dateFmt);
    if (d.look.issue === 'event' && X.f.date && W.parseDate(X.f.date)) return X.f.date;
    return W.fmtDate(W.todayIso(), d.look.dateFmt);
  }
  function letterhead(d) {
    var contact = [d.org.phone ? 'Phone ' + d.org.phone : '', d.org.email, d.org.web].filter(Boolean).map(esc).join(' · ');
    return '<header class="lh">' + logo(d, 'lh-logo') + '<div class="lh-text"><div class="lh-name">' + esc(d.org.name) + '</div>' +
      (d.org.sub ? '<div class="lh-sub">' + esc(d.org.sub) + '</div>' : '') + (d.org.address ? '<div class="lh-addr">' + esc(d.org.address) + '</div>' : '') +
      (contact ? '<div class="lh-contact">' + contact + '</div>' : '') + '</div></header>';
  }
  function letter(d, doc, X, opt) {
    var V = X.v, T = d.text, s = (d.org.sign || [])[0];
    var to = T.to ? fill(T.to, V, { inline: true, preview: opt.preview }) : '';
    return '<div class="' + cls(d) + '">' + letterhead(d) +
      '<div class="l-ref"><span>' + (X.f.no ? 'Ref. No. ' + esc(X.f.no) : '') + '</span><span>Date: ' + esc(X.f.date || W.fmtDate(W.todayIso(), d.look.dateFmt)) + '</span></div>' +
      (to ? '<div class="l-to">' + to + '</div>' : '') +
      (T.heading ? '<h1 class="l-title">' + esc(T.heading) + '</h1>' : '') +
      (T.salutation ? '<p class="l-sal">' + fill(T.salutation, V, { inline: true, preview: opt.preview }) + '</p>' : '') +
      '<div class="l-body">' + fill(T.body, V, { preview: opt.preview, bold: d.look.bold }) + '</div>' +
      '<div class="l-sign">' + (s && (s.name || s.title || s.img) ? (s.img ? '<div class="lg lg-s0 sg-img"></div>' : '<div class="sg-space"></div>') +
        (s.name ? '<div class="sg-name">' + esc(s.name) + '</div>' : '') + (s.title ? '<div class="sg-title">' + esc(s.title) + '</div>' : '') +
        (d.org.name ? '<div class="sg-org">' + esc(d.org.name) + '</div>' : '') : '') + '</div>' +
      (d.org.place ? '<div class="l-place">Place: ' + esc(d.org.place) + '</div>' : '') +
      wm(d) + '</div>';
  }
  function receiptCopy(d, X, label, opt) {
    var V = X.v, T = d.text, c = X.calc, s = (d.org.sign || [])[0], f = X.f;
    var info = [['Name', f.name], ['Class or course', f.course], ['Register No.', f.regno], ['Academic year', f.year]].filter(function (x) { return x[1]; });
    var rows = c.items.map(function (it, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(it.label) + '</td><td class="r">' + W.inr(it.amt) + '</td></tr>'; }).join('') ||
      '<tr><td></td><td>' + (opt.preview ? '<mark class="miss">No fee amounts</mark>' : '') + '</td><td class="r"></td></tr>';
    return '<section class="rc">' + '<div class="rc-head">' + logo(d, 'rc-logo') + '<div class="rc-org"><div class="rc-name">' + esc(d.org.name) + '</div>' +
      (d.org.address ? '<div class="rc-addr">' + esc(d.org.address) + '</div>' : '') +
      ([d.org.phone, d.org.email].filter(Boolean).length ? '<div class="rc-addr">' + esc([d.org.phone, d.org.email].filter(Boolean).join(' · ')) + '</div>' : '') + '</div>' +
      '<div class="rc-title"><div>' + esc(T.heading || 'Receipt') + '</div>' + (label ? '<span class="rc-copy">' + esc(label) + '</span>' : '') + '</div></div>' +
      '<div class="rc-meta"><span>Receipt No. <b>' + esc(f.no || '') + '</b></span><span>Date <b>' + esc(f.date || '') + '</b></span></div>' +
      '<dl class="rc-info">' + info.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' +
      '<table class="rc-table"><thead><tr><th>No.</th><th>Fee</th><th class="r">Amount (₹)</th></tr></thead><tbody>' + rows + '</tbody>' +
      '<tfoot><tr><th></th><th>Total</th><th class="r">' + W.inr(c.total) + '</th></tr></tfoot></table>' +
      '<p class="rc-words">' + esc(W.rupeesWords(c.total)) + '</p>' +
      (f.mode || f.ref ? '<p class="rc-pay">Paid by ' + esc(f.mode || '') + (f.ref ? ' · Reference ' + esc(f.ref) : '') + '</p>' : '') +
      (T.body ? '<div class="rc-body">' + fill(T.body, V, { preview: opt.preview }) + '</div>' : '') +
      '<div class="rc-foot"><div class="rc-note">' + (T.note ? fill(T.note, V, { inline: true, preview: opt.preview }) : '') + '</div>' +
      '<div class="rc-sign">' + (s && s.img ? '<div class="lg lg-s0 sg-img"></div>' : '<div class="sg-space"></div>') + '<div class="sg-line"></div>' +
      (s && s.name ? '<div class="sg-name">' + esc(s.name) + '</div>' : '') + '<div class="sg-title">' + esc(s && s.title || 'Signature') + '</div></div></div>' +
      wm(d) + '</section>';
  }
  function receipt(d, doc, X, opt) {
    var two = +d.look.copies === 2;
    return '<div class="' + cls(d) + (two ? ' two' : '') + '">' + (two ? receiptCopy(d, X, 'Student copy', opt) + '<div class="cut" aria-hidden="true"><span>✂</span></div>' + receiptCopy(d, X, 'Office copy', opt) : receiptCopy(d, X, '', opt)) + '</div>';
  }
  function invoice(d, doc, X, opt) {
    var V = X.v, T = d.text, c = X.calc, f = X.f, s = (d.org.sign || [])[0], o = d.org;
    var bstate = c.buyerState ? stateName(c.buyerState) + ' (' + c.buyerState + ')' : '';
    var lines = c.lines.map(function (l, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(l.item) + '</td><td>' + esc(l.hsn) + '</td><td class="r">' + esc(fmtQty(l.qty)) + (l.unit ? ' ' + esc(l.unit) : '') + '</td>' +
        '<td class="r">' + W.inr(l.rate) + '</td><td class="r">' + W.inr(l.taxable) + '</td><td class="r">' + fmtQty(l.g) + '%</td></tr>';
    }).join('');
    var sumHead = c.inter ? '<th class="r">IGST (₹)</th>' : '<th class="r">CGST (₹)</th><th class="r">SGST (₹)</th>';
    var sum = c.groups.map(function (g) {
      return '<tr><td>' + fmtQty(g.g) + '%</td><td class="r">' + W.inr(g.taxable) + '</td>' + (c.inter ? '<td class="r">' + W.inr(g.igst) + '</td>' :
        '<td class="r">' + W.inr(g.cgst) + ' <small>@' + fmtQty(g.g / 2) + '%</small></td><td class="r">' + W.inr(g.sgst) + ' <small>@' + fmtQty(g.g / 2) + '%</small></td>') + '</tr>';
    }).join('');
    var totals = [['Taxable value', c.taxable]].concat(c.inter ? [['IGST', c.igst]] : [['CGST', c.cgst], ['SGST', c.sgst]]);
    if (d.inv.roundOff && c.round) totals.push(['Round off', c.round]);
    var bank = o.bank && (o.bank.name || o.bank.acc) ? '<div class="iv-bank"><b>Bank details</b><br>' + esc([o.bank.name, o.bank.branch ? o.bank.branch + ' branch' : ''].filter(Boolean).join(', ')) +
      (o.bank.acc ? '<br>Account No. ' + esc(o.bank.acc) : '') + (o.bank.ifsc ? ' · IFSC ' + esc(o.bank.ifsc) : '') + '</div>' : '';
    return '<div class="' + cls(d) + '">' +
      '<header class="iv-head">' + logo(d, 'iv-logo') + '<div class="iv-seller"><div class="iv-name">' + esc(o.name) + '</div>' + (o.sub ? '<div class="iv-sub">' + esc(o.sub) + '</div>' : '') +
      (o.address ? '<div>' + esc(o.address) + '</div>' : '') + ([o.phone, o.email].filter(Boolean).length ? '<div>' + esc([o.phone, o.email].filter(Boolean).join(' · ')) + '</div>' : '') +
      (o.gstin ? '<div><b>GSTIN</b> ' + esc(o.gstin) + '</div>' : '') + (o.state ? '<div>State: ' + esc(stateName(o.state)) + ' (' + esc(o.state) + ')</div>' : '') + '</div>' +
      '<div class="iv-title"><div>' + esc(T.heading || 'Tax Invoice') + '</div><span>Original for recipient</span></div></header>' +
      '<div class="iv-grid"><div class="iv-box"><div class="iv-lbl">Bill to</div><div class="iv-bname">' + (f.buyer ? esc(f.buyer) : opt.preview ? '<mark class="miss">buyer (empty)</mark>' : '') + '</div>' +
      (f.baddr ? '<div>' + esc(f.baddr) + '</div>' : '') + (f.bgstin ? '<div><b>GSTIN</b> ' + esc(f.bgstin) + '</div>' : '') + (bstate ? '<div>State: ' + esc(bstate) + '</div>' : '') + '</div>' +
      '<div class="iv-box"><dl class="iv-dl"><div><dt>Invoice No.</dt><dd>' + esc(f.no) + '</dd></div><div><dt>Invoice date</dt><dd>' + esc(f.date) + '</dd></div>' +
      '<div><dt>Place of supply</dt><dd>' + esc(bstate || stateName(o.state)) + '</dd></div><div><dt>Tax</dt><dd>' + (c.inter ? 'IGST (another state)' : 'CGST and SGST (same state)') + '</dd></div></dl></div></div>' +
      '<table class="iv-items"><thead><tr><th>No.</th><th>Item or service</th><th>HSN/SAC</th><th class="r">Qty</th><th class="r">Rate (₹)</th><th class="r">Taxable value (₹)</th><th class="r">GST</th></tr></thead><tbody>' + lines + '</tbody></table>' +
      '<div class="iv-sums"><div class="iv-left"><table class="iv-tax"><thead><tr><th>GST rate</th><th class="r">Taxable (₹)</th>' + sumHead + '</tr></thead><tbody>' + sum + '</tbody></table>' +
      '<p class="iv-words"><span>Amount in words</span>' + esc(W.rupeesWords(c.total)) + '</p></div>' +
      '<table class="iv-tot"><tbody>' + totals.map(function (t) { return '<tr><td>' + t[0] + '</td><td class="r">' + W.inr(t[1]) + '</td></tr>'; }).join('') +
      '<tr class="grand"><td>Total (₹)</td><td class="r">' + W.inr(c.total) + '</td></tr></tbody></table></div>' +
      '<div class="iv-foot"><div class="iv-terms">' + bank + (T.terms ? '<div><b>Terms</b>' + fill(T.terms, V, { preview: opt.preview }) + '</div>' : '') + '</div>' +
      '<div class="iv-sign"><div>For ' + esc(o.name) + '</div>' + (s && s.img ? '<div class="lg lg-s0 sg-img"></div>' : '<div class="sg-space"></div>') +
      (s && s.name ? '<div class="sg-name">' + esc(s.name) + '</div>' : '') + '<div class="sg-title">' + esc(s && s.title || 'Authorised signatory') + '</div></div></div>' +
      (T.note ? '<p class="iv-note">' + fill(T.note, V, { inline: true, preview: opt.preview }) + '</p>' : '') + wm(d) + '</div>';
  }
  function fmtQty(v) { return isFinite(v) ? (Math.round(v * 1000) / 1000).toLocaleString('en-IN') : ''; }

  function render(d, doc, opt) {
    opt = opt || {};
    var X = values(d, doc), k = kindOf(d);
    if (k === 'certificate') return certificate(d, doc, X, opt);
    if (k === 'receipt') return receipt(d, doc, X, opt);
    if (k === 'invoice') return invoice(d, doc, X, opt);
    return letter(d, doc, X, opt);
  }
  function docTitle(d, doc) {
    var X = values(d, doc), k = kindOf(d);
    var who = k === 'invoice' ? X.f.buyer : X.f.name;
    if (!who) { for (var j = 0; j < d.data.cols.length && !who; j++) who = String(doc.rec[j] || '').trim(); }
    return { no: X.f.no || '', who: who || '(empty row)', total: X.calc ? X.calc.total : null };
  }
  // One HTML file with every page, ready to print.
  function fullHtml(d, docs, css) {
    var pages = docs.map(function (doc) { return render(d, doc, {}); }).join('\n');
    return '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc(d.title) + ' · DocForge</title>' +
      '<style>' + css + '\n' + assetCss(d) + '\n' + pageRule(d) + '</style></head><body class="df-file">' +
      '<div class="file-note">' + esc(docs.length + (docs.length === 1 ? ' document' : ' documents')) + ' from DocForge. To print or save as PDF, press Ctrl+P (⌘P on a Mac), choose A4, ' + (pageSize(d).land ? 'landscape, ' : '') + 'margins None, and turn on background graphics.</div>' +
      '<div class="pages">' + pages + '</div></body></html>';
  }

  // ---------- checks ----------
  function checks(d) {
    var out = [], docs = docList(d), k = kindOf(d), t = tpl(d);
    if (!d.data.rows.length) { out.push({ lv: 'bad', t: 'There are no rows yet. Open a spreadsheet or add rows on the Data step.' }); return out; }
    fieldsOf(d).forEach(function (f) {
      if (f.type === 'heads') {
        if (!(d.map.heads && d.map.heads.cs && d.map.heads.cs.length)) out.push({ lv: 'bad', t: 'Tick the columns that hold fee amounts on the Fields step.' });
        return;
      }
      var m = d.map[f.k] || {};
      if (f.req && !m.c && !(m.v && String(m.v).trim())) { out.push({ lv: 'bad', t: 'Choose a column for “' + f.label + '” on the Fields step, or type one value for all.' }); return; }
      if (f.req && m.c) {
        var empty = [];
        d.data.rows.forEach(function (r, i) { if (r.some(function (v) { return String(v || '').trim(); }) && !raw(d, r, f.k)) empty.push(i + 1); });
        if (empty.length) out.push({ lv: 'warn', t: '“' + f.label + '” is empty in ' + rowList(empty) + '.' });
      }
      if (f.type === 'date' && (m.c || m.v)) {
        var odd = [];
        d.data.rows.forEach(function (r, i) { var v = raw(d, r, f.k); if (v && !W.parseDate(v)) odd.push(i + 1); });
        if (odd.length && d.look.dateFmt !== 'asis' && m.c) out.push({ lv: 'info', t: 'Some dates in “' + f.label + '” could not be read as dates (' + rowList(odd) + '), so they print as typed.' });
      }
    });
    var nf = fieldsOf(d).filter(function (f) { return f.type === 'no'; })[0];
    if (nf) {
      var seen = {}, dup = [];
      docs.forEach(function (doc) { var v = values(d, doc).f[nf.k]; if (v) { if (seen[v] && dup.indexOf(v) < 0) dup.push(v); seen[v] = 1; } });
      if (dup.length && k !== 'invoice') out.push({ lv: 'warn', t: 'The same ' + nf.label.toLowerCase() + ' is used more than once: ' + dup.slice(0, 5).join(', ') + (dup.length > 5 ? ' and ' + (dup.length - 5) + ' more' : '') + '.' });
    }
    var texts = [['heading', 'heading'], ['intro', 'opening line'], ['to', 'address'], ['salutation', 'greeting'], ['body', 'main text'], ['note', 'note'], ['terms', 'terms']];
    texts.forEach(function (x) {
      var u = unknownFields(d, d.text[x[1] === 'heading' ? 'heading' : x[0]]);
      if (u.length) out.push({ lv: 'bad', t: 'The ' + x[1] + ' uses ' + u.map(function (s) { return '{{' + s + '}}'; }).join(', ') + ', which is not a field or a column name.' });
    });
    if (k === 'invoice') {
      var bad = [], long = [], gst = [], badRates = [];
      docs.forEach(function (doc) {
        var X = values(d, doc), c = X.calc;
        bad = bad.concat(c.bad.map(function (i) { return i + 1; }));
        if (c.lines.length > 14) long.push(X.f.no);
        var g = X.f.bgstin; if (g && g.replace(/\s/g, '').length !== 15) gst.push(X.f.no);
        c.lines.forEach(function (l) { if ([0, 0.1, 0.25, 1, 1.5, 3, 5, 6, 7.5, 12, 18, 28, 40].indexOf(l.g) < 0 && badRates.indexOf(l.g) < 0) badRates.push(l.g); });
      });
      if (bad.length) out.push({ lv: 'bad', t: 'Quantity, rate or GST rate is not a number in ' + rowList(bad) + '. Those are counted as 0.' });
      if (gst.length) out.push({ lv: 'warn', t: 'A GSTIN has 15 characters. Check the buyer’s GSTIN on ' + gst.slice(0, 5).join(', ') + '.' });
      if (badRates.length) out.push({ lv: 'warn', t: 'Unusual GST rate: ' + badRates.join('%, ') + '%. Check it.' });
      if (long.length) out.push({ lv: 'info', t: 'Invoice ' + long.join(', ') + ' has many items and may run onto a second page.' });
      if (d.org.gstin && d.org.gstin.replace(/\s/g, '').length !== 15) out.push({ lv: 'warn', t: 'Your GSTIN on the Design step should have 15 characters.' });
      if (!d.org.gstin) out.push({ lv: 'warn', t: 'Add your GSTIN on the Design step.' });
    }
    if (k === 'receipt') {
      var zero = [], nan = [];
      docs.forEach(function (doc) { var c = values(d, doc).calc; if (!c.total) zero.push(doc.idx[0] + 1); if (c.bad.length) nan.push(doc.idx[0] + 1); });
      if (nan.length) out.push({ lv: 'bad', t: 'Some fee amounts are not numbers in ' + rowList(nan) + '. They are left out.' });
      if (zero.length && d.map.heads && d.map.heads.cs.length) out.push({ lv: 'warn', t: 'The total is zero in ' + rowList(zero) + '.' });
    }
    if (d.look.watermark) out.push({ lv: 'info', t: 'Every page is marked SAMPLE. Untick “Mark pages SAMPLE” on the Design step before you print real documents.' });
    if (t.id === 'experience') out.push({ lv: 'info', t: 'An experience certificate speaks for your institution. Read the wording for each person before you sign it.' });
    if (t.id === 'invoice') out.push({ lv: 'info', t: 'Check GST rates and invoice rules with your accountant.' });
    if (!out.some(function (x) { return x.lv !== 'info'; })) out.unshift({ lv: 'ok', t: 'Everything needed is filled in for all ' + docs.length + (docs.length === 1 ? ' document.' : ' documents.') });
    return out;
  }
  function rowList(a) { return (a.length === 1 ? 'row ' : 'rows ') + a.slice(0, 8).join(', ') + (a.length > 8 ? ' and ' + (a.length - 8) + ' more' : ''); }

  var X = { esc: esc, norm: norm, tpl: tpl, kindOf: kindOf, fieldsOf: fieldsOf, autoMap: autoMap, docList: docList, raw: raw, values: values, fill: fill, fillPlain: fillPlain,
    unknownFields: unknownFields, render: render, docTitle: docTitle, fullHtml: fullHtml, assetCss: assetCss, pageRule: pageRule, pageSize: pageSize, checks: checks,
    stateCode: stateCode, stateName: stateName, invoiceCalc: invoiceCalc, receiptCalc: receiptCalc, autoNo: autoNo };
  if (typeof module !== 'undefined' && module.exports) module.exports = X; else root.DFDocs = X;
})(this);
