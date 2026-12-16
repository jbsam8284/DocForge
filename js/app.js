/* DocForge app: screens, saving, printing. The engine is docs.js, spreadsheets sheet.js, words and dates words.js, templates templates.js. */
(function () {
  'use strict';

  var W = window.DFWords, X = window.DFSheet, D = window.DFData, E = window.DFDocs, esc = E.esc;
  var STORE = 'df-projects-v1', THEME = 'df-theme';
  var main = document.getElementById('main');
  var STEPS = [['data', 'Data'], ['fields', 'Fields'], ['design', 'Design'], ['preview', 'Preview'], ['print', 'Print']];
  var MAX_ROWS = 5000, MAX_COLS = 40, MAX_CELL = 2000, PAGE_ROWS = 25;
  var IMG_RE = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+\/=]+$/;
  var DATE_FMTS = [['long', '14 November 2026'], ['dmy', '14/11/2026'], ['dmy-dash', '14-11-2026'], ['dmy-dot', '14.11.2026'], ['mdy-long', 'November 14, 2026'], ['asis', 'As typed']];

  // ---------- saving ----------
  var items = load();
  function load() {
    try { var a = JSON.parse(localStorage.getItem(STORE) || '[]'); return Array.isArray(a) ? a.map(clean).filter(Boolean) : []; }
    catch (e) { return []; }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(items)); return true; }
    catch (e) { toast('This device has no room to save more. Use smaller pictures, save the project as a file, or delete an old project.'); return false; }
  }
  var saveTimer = null;
  function touch(d) { d.updated = new Date().toISOString(); clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }
  function find(id) { for (var i = 0; i < items.length; i++) if (items[i].id === id) return items[i]; return null; }
  function uid() { return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4); }
  function copy(o) { return JSON.parse(JSON.stringify(o)); }
  function str(v, max, d) { return typeof v === 'string' ? v.slice(0, max) : (d == null ? '' : d); }
  function pick(v, list, d) { return list.indexOf(v) >= 0 ? v : d; }
  function img(v) { return typeof v === 'string' && v.length < 900000 && IMG_RE.test(v) ? v : ''; }

  function clean(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var t = D.TEMPLATES.filter(function (x) { return x.id === raw.template; })[0] || D.TEMPLATES[D.TEMPLATES.length - 1], d = {};
    d.id = typeof raw.id === 'string' && /^[a-z0-9]{4,20}$/.test(raw.id) ? raw.id : uid();
    d.template = t.id;
    d.title = str(raw.title, 120, t.title) || t.title;
    d.created = str(raw.created, 40, new Date().toISOString()); d.updated = str(raw.updated, 40, d.created);
    d.example = !!raw.example; d.hideExample = !!raw.hideExample;
    var dt = raw.data || {}, cols = (Array.isArray(dt.cols) ? dt.cols : []).slice(0, MAX_COLS).map(function (c, i) { return str(c, 60).replace(/[{}]/g, '').trim() || 'Column ' + (i + 1); });
    var seen = {}; cols = cols.map(function (c) { var n = c, k = 2; while (seen[n.toLowerCase()]) n = c + ' ' + (k++); seen[n.toLowerCase()] = 1; return n; });
    d.data = { cols: cols, rows: (Array.isArray(dt.rows) ? dt.rows : []).slice(0, MAX_ROWS).map(function (r) { r = Array.isArray(r) ? r : []; return cols.map(function (c, j) { return str(r[j] == null ? '' : String(r[j]), MAX_CELL); }); }), source: str(dt.source, 120) };
    d.map = {};
    var m = raw.map || {};
    t.fields.forEach(function (f) {
      var x = m[f.k] || {};
      if (f.type === 'heads') d.map.heads = { cs: (Array.isArray(x.cs) ? x.cs : []).filter(function (c) { return cols.indexOf(c) >= 0; }) };
      else if (typeof x.c === 'string' && cols.indexOf(x.c) >= 0) d.map[f.k] = { c: x.c };
      else if (typeof x.v === 'string') d.map[f.k] = { v: x.v.slice(0, 500) };
      else d.map[f.k] = {};
    });
    var o = raw.org || {}, to = t.org, b = o.bank || {};
    d.org = { name: str(o.name, 150, to.name), sub: str(o.sub, 200, to.sub), address: str(o.address, 300, to.address), phone: str(o.phone, 60, to.phone), email: str(o.email, 120, to.email),
      web: str(o.web, 120, to.web), place: str(o.place, 80, to.place), gstin: str(o.gstin, 20, to.gstin), state: pick(o.state, D.STATES.map(function (s) { return s[0]; }), to.state || '32'),
      bank: { name: str(b.name, 80, to.bank.name), branch: str(b.branch, 80, to.bank.branch), acc: str(b.acc, 40, to.bank.acc), ifsc: str(b.ifsc, 20, to.bank.ifsc) },
      logo: img(o.logo), sign: [] };
    var ss = Array.isArray(o.sign) ? o.sign : to.sign;
    for (var i = 0; i < 3; i++) { var s = ss[i]; if (s) d.org.sign.push({ name: str(s.name, 80), title: str(s.title, 80), img: img(s.img) }); }
    if (!d.org.sign.length) d.org.sign.push({ name: '', title: '', img: '' });
    var tx = raw.text || {}, tt = t.text;
    d.text = {}; ['heading', 'intro', 'to', 'salutation', 'body', 'note', 'terms'].forEach(function (k) { d.text[k] = str(tx[k], k === 'body' ? 6000 : 1500, tt[k] || ''); });
    var lk = raw.look || {}, tl = t.look;
    d.look = { accent: pick(lk.accent, D.ACCENTS.map(function (a) { return a[0]; }), tl.accent || 'navy'), border: pick(lk.border, ['classic', 'ornate', 'simple', 'none'], tl.border || 'classic'),
      font: pick(lk.font, ['serif', 'sans'], tl.font || 'serif'), orient: pick(lk.orient, ['landscape', 'portrait'], tl.orient || 'landscape'),
      seal: typeof lk.seal === 'boolean' ? lk.seal : !!tl.seal, bold: typeof lk.bold === 'boolean' ? lk.bold : !!tl.bold, copies: pick(+lk.copies, [1, 2], tl.copies || 1),
      dateFmt: pick(lk.dateFmt, DATE_FMTS.map(function (x) { return x[0]; }), 'long'), watermark: typeof lk.watermark === 'boolean' ? lk.watermark : false,
      layout: pick(lk.layout, ['letter', 'certificate'], tl.layout || 'letter'), issue: pick(lk.issue, ['event', 'today', 'fixed'], tl.issue || 'event'), issueDate: str(lk.issueDate, 20, tl.issueDate || '') };
    var n = raw.num || {}, tn = t.num;
    d.num = { prefix: str(n.prefix, 40, tn.prefix), start: isFinite(+n.start) && n.start !== '' && n.start != null ? Math.max(0, Math.min(1e9, Math.floor(+n.start))) : tn.start, digits: isFinite(+n.digits) && n.digits !== '' && n.digits != null ? Math.max(0, Math.min(8, Math.floor(+n.digits))) : tn.digits };
    var iv = raw.inv || {}, ti = t.inv || {};
    d.inv = { inclusive: typeof iv.inclusive === 'boolean' ? iv.inclusive : !!ti.inclusive, tax: pick(iv.tax, ['auto', 'intra', 'inter'], ti.tax || 'auto'), roundOff: typeof iv.roundOff === 'boolean' ? iv.roundOff : ti.roundOff !== false };
    var ou = raw.out || {};
    d.out = { which: pick(ou.which, ['all', 'range', 'one'], 'all'), from: Math.max(1, Math.floor(+ou.from) || 1), to: Math.max(0, Math.floor(+ou.to) || 0) };
    d.cur = Math.max(0, Math.floor(+raw.cur) || 0);
    return d;
  }
  function fromTemplate(t) {
    var now = new Date().toISOString(), tb = X.toTable(X.parseCSV(t.sample)), map = {};
    Object.keys(t.fixed || {}).forEach(function (k) { map[k] = { v: t.fixed[k] }; });
    var raw = { id: uid(), template: t.id, title: t.id === 'blank' ? 'New documents' : t.title, created: now, updated: now, example: t.id !== 'blank',
      data: { cols: tb.cols, rows: tb.rows, source: t.id === 'blank' ? '' : 'sample data' }, map: map, org: copy(t.org), text: copy(t.text),
      look: Object.assign(copy(t.look), { watermark: t.id !== 'blank' }), num: copy(t.num), inv: copy(t.inv || {}) };
    return E.autoMap(clean(raw));
  }

  // ---------- formatting and small helpers ----------
  function go(h) { if (location.hash === h) route(); else location.hash = h; }
  function n0(v) { return isFinite(v) ? Math.round(v).toLocaleString('en-IN') : '–'; }
  function plural(n, one, many) { return n0(n) + ' ' + (n === 1 ? one : many); }
  function slug(s) { return (s || 'documents').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'documents'; }
  function dateText(iso) { try { return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } }
  function toast(msg) {
    var t = document.getElementById('toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.timer); toast.timer = setTimeout(function () { t.hidden = true; }, 3800);
  }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type || 'text/plain' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function kindWord(d, n) {
    var k = E.kindOf(d), one = { certificate: 'certificate', letter: 'letter', receipt: 'receipt', invoice: 'invoice' }[k];
    if (d.template === 'experience') one = 'certificate';
    return n === 1 ? one : one + 's';
  }
  function orgLabel(d) { return E.kindOf(d) === 'invoice' ? 'Your business' : 'Your institution'; }
  function check(path, on, label) { return '<label class="check"><input type="checkbox" data-path="' + path + '" data-kind="bool"' + (on ? ' checked' : '') + '> ' + esc(label) + '</label>'; }
  function seg(path, cur, opts) {
    return '<div class="seg" role="group">' + opts.map(function (o) {
      return '<button type="button" data-act="set" data-path="' + path + '" data-val="' + esc(o[0]) + '" data-kind="' + (typeof o[0] === 'number' ? 'num' : 'str') + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + esc(o[1]) + '</button>';
    }).join('') + '</div>';
  }
  function selectEl(path, cur, opts, label, kind) {
    return '<select data-path="' + path + '" data-kind="' + (kind || 'str') + '"' + (label ? ' aria-label="' + esc(label) + '"' : '') + '>' +
      opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(cur) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
  }
  function textIn(path, val, label, opt) {
    opt = opt || {};
    return '<label class="field' + (opt.cls ? ' ' + opt.cls : '') + '"><span>' + esc(label) + '</span>' + (opt.area ? '<textarea data-path="' + path + '" data-kind="str" rows="' + (opt.rows || 3) + '"' + (opt.merge ? ' data-merge="1"' : '') + '>' + esc(val) + '</textarea>' :
      '<input type="' + (opt.type || 'text') + '" data-path="' + path + '" data-kind="' + (opt.kind || 'str') + '" value="' + esc(val) + '"' + (opt.merge ? ' data-merge="1"' : '') + (opt.max ? ' maxlength="' + opt.max + '"' : '') + (opt.ph ? ' placeholder="' + esc(opt.ph) + '"' : '') + '>') +
      (opt.small ? '<small class="muted">' + opt.small + '</small>' : '') + '</label>';
  }
  function tiles(list) {
    return '<div class="tiles">' + list.map(function (t) {
      return '<div class="tile' + (t.cls ? ' ' + t.cls : '') + '"><span class="t-label">' + esc(t.label) + '</span><span class="t-value">' + esc(t.value) + '</span>' + (t.sub ? '<span class="t-sub">' + esc(t.sub) + '</span>' : '') + '</div>';
    }).join('') + '</div>';
  }

  // ---------- styles used by the pages: logo pictures and the paper size ----------
  function setDocStyles(d) {
    var a = document.getElementById('asset-css'), p = document.getElementById('page-rule');
    var css = d ? E.assetCss(d) : '';
    if (a.textContent !== css) a.textContent = css;
    p.textContent = d ? E.pageRule(d) : '';
  }

  // ---------- page preview, scaled to fit ----------
  function pageHtml(d, doc) { return doc ? E.render(d, doc, { preview: true }) : ''; }
  function previewBox(d, doc, id) {
    if (!doc) return '<div class="pv-empty muted">No rows to show yet.</div>';
    return '<div class="pv-wrap" id="' + (id || 'pv') + '"><div class="pv-scale">' + pageHtml(d, doc) + '</div></div>';
  }
  function fitPreviews() {
    document.querySelectorAll('.pv-wrap').forEach(function (w) {
      var s = w.firstElementChild, pg = s && s.firstElementChild;
      if (!pg) return;
      var pw = pg.offsetWidth || 1, scale = Math.min(1, (w.clientWidth - 4) / pw);
      s.style.transform = 'translateX(' + Math.max(0, (w.clientWidth - pw * scale) / 2) + 'px) scale(' + scale + ')';
      w.style.height = Math.ceil(pg.offsetHeight * scale) + 8 + 'px';
    });
  }
  window.addEventListener('resize', function () { clearTimeout(fitPreviews.t); fitPreviews.t = setTimeout(fitPreviews, 80); });

  // ---------- screens ----------
  var current = { d: null, step: null };
  function route() {
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    window.scrollTo(0, 0);
    if (parts[0] === 'p' && parts[1]) {
      var d = find(parts[1]);
      if (!d) { go('#/'); return; }
      var step = STEPS.some(function (s) { return s[0] === parts[2]; }) ? parts[2] : 'data';
      renderItem(d, step);
    } else if (parts[0] === 'about') renderAbout();
    else renderHome();
  }
  function headline(d) {
    var n = E.docList(d).length;
    return plural(n, kindWord(d, 1), kindWord(d, 2)) + ' · ' + plural(d.data.rows.length, 'row', 'rows');
  }
  function renderHome() {
    current.d = null; setDocStyles(null);
    document.title = 'DocForge';
    var list = items.slice().sort(function (a, b) { return a.updated < b.updated ? 1 : -1; }), html = [];
    html.push('<section class="hero"><h1>A hundred certificates, receipts or invoices in one go.</h1>' +
      '<p>Fill a template from your spreadsheet: one row, one document. Check each one, then print them all or save them as a PDF. Totals and amounts in words (lakh, crore) are worked out for you.</p>' +
      '<div class="hero-actions"><button type="button" class="primary" data-act="new" data-t="blank">Start from my spreadsheet</button>' +
      '<button type="button" class="secondary" data-act="import">Open a project file</button></div></section>');
    html.push('<section class="install-banner" id="install-banner" hidden><div><strong>Install DocForge</strong><p>Add it to your home screen. It works without internet.</p></div><button type="button" class="primary" id="install-main">Install app</button></section>');
    if (list.length) {
      html.push('<h2 class="section-title">Your projects</h2><ul class="decision-list">');
      list.forEach(function (d) {
        var t = E.tpl(d);
        html.push('<li class="decision-card"><a href="#/p/' + esc(d.id) + '/data"><strong>' + esc(d.title) + '</strong><span class="muted small">' + esc(t.title) + ' · ' + esc(dateText(d.updated)) + '</span>' +
          '<span class="small res-line">' + esc(headline(d)) + '</span></a><button type="button" class="icon-btn" data-act="delete" data-id="' + esc(d.id) + '" aria-label="Delete ' + esc(d.title) + '" title="Delete">✕</button></li>');
      });
      html.push('</ul>');
    }
    html.push('<h2 class="section-title">Start from a real-life template</h2><ul class="template-grid">');
    D.TEMPLATES.forEach(function (t) {
      html.push('<li><button type="button" class="template" data-act="new" data-t="' + t.id + '"><span class="t-mark" aria-hidden="true">' + esc(t.mark) + '</span><strong>' + esc(t.title) + '</strong><span class="muted small">' + esc(t.blurb) + '</span></button></li>');
    });
    html.push('</ul><p class="footnote">Your spreadsheets and pictures stay on this device. Nothing is sent anywhere. The templates come with invented sample data (Sample Institute, Sample Traders) and every sample page is marked SAMPLE. <a href="#/about">How DocForge works</a></p>');
    main.innerHTML = html.join('');
    refreshInstall();
  }
  function renderAbout() {
    current.d = null; setDocStyles(null);
    document.title = 'How it works · DocForge';
    main.innerHTML = '<article class="prose"><p><a href="#/" class="back">← All projects</a></p><h1>How DocForge works</h1>' +
      '<h2>One row, one document</h2><p>DocForge reads a spreadsheet (CSV from any spreadsheet program, an Excel .xlsx file, or rows pasted from Excel or Google Sheets). The first row holds the column names. Each row after that becomes one certificate, receipt or letter. For invoices, all rows that share an invoice number become one invoice, one row for each item.</p>' +
      '<h2>Fields</h2><p>Each template needs a few facts, such as a name or a date. On the Fields step you choose which column holds each one. DocForge guesses from the column names. A fact that is the same for everyone, such as the name of a seminar, can be typed once instead. Certificate, receipt and reference numbers can be made automatically from a prefix and a starting number.</p>' +
      '<h2>Filling in the text</h2><p>In the wording, a field or column name in double curly brackets, like {{name}} or {{Register No}}, is replaced by its value for each row. Capitals and spaces do not matter. Text in double square brackets, like [[ of {{inst}}]], is left out when a field inside it is empty, so sentences still read well when a column is blank. Two stars make text bold: **like this**. A blank line starts a new paragraph. Extra fields: {{institution}}, {{place}}, {{today}}, and for receipts and invoices {{total}} and {{total_words}}; for experience certificates {{service}}, the length of service.</p>' +
      '<h2>Dates</h2><p>Dates can be typed as 2026-11-14, 14/11/2026, 14-11-26, 14 Nov 2026 or come from Excel as dates. Dates with slashes are read day first, as in India. Choose how they are printed on the Design step. Anything that is not a date is printed as typed.</p>' +
      '<h2>Amounts and words</h2><p>Amounts are shown in Indian style (1,23,456.00) and in words with lakh and crore, for example “Rupees One Lakh Twenty-Three Thousand Four Hundred Fifty-Six and Fifty Paise Only”.</p>' +
      '<h2>GST invoices</h2><p>For each item, the taxable value is quantity × rate (or, if rates include GST, quantity × rate ÷ (1 + GST rate)), rounded to the paisa. Tax is worked out on the total taxable value at each GST rate. When the buyer’s state (from the Place of supply column, or else the first two digits of the buyer’s GSTIN) is your own state, half the GST is CGST and half SGST; otherwise it is IGST. You can also choose one or the other. The total can be rounded to whole rupees, with the round-off shown. DocForge does not check GST rates, HSN or SAC codes, or GSTINs against the GST records; check the rules that apply to you with your accountant.</p>' +
      '<h2>Printing</h2><p>Print sends every page to your browser’s print window, one document a page on A4. Choose “Save as PDF” there to make one PDF of them all. Set margins to None and turn on background graphics. The download is a single web page with every document, which prints the same way on any computer.</p>' +
      '<h2>Your data</h2><p>Projects are kept in this browser’s storage on this device. Save a project as a file to keep a copy or move it to another device. Logos and signature pictures are shrunk before they are kept.</p>' +
      '<p class="muted">The sample institutions, people and GST numbers are invented. Certificates, receipts and invoices you make are your own documents: read them before you sign or send them.</p></article>';
  }
  function itemHeader(d, step) {
    var tabs = STEPS.map(function (s, i) {
      return '<a href="#/p/' + esc(d.id) + '/' + s[0] + '" class="tab' + (s[0] === step ? ' active' : '') + '"' + (s[0] === step ? ' aria-current="page"' : '') + '><span class="n">' + (i + 1) + '</span>' + s[1] + '</a>';
    }).join('');
    return '<div class="dhead"><a href="#/" class="back">← All projects</a>' +
      '<div class="title-row"><input class="title-input" data-path="title" data-kind="str" value="' + esc(d.title) + '" aria-label="Project name" maxlength="120">' +
      '<details class="menu"><summary aria-label="More actions">⋯</summary><div class="menu-list">' +
      '<button type="button" data-act="export">Save project as a file</button><button type="button" data-act="csv">Download the data (CSV)</button>' +
      '<button type="button" data-act="duplicate">Make a copy</button><button type="button" data-act="delete" data-id="' + esc(d.id) + '">Delete</button></div></details></div>' +
      '<nav class="tabs" aria-label="Steps">' + tabs + '</nav></div>' +
      (d.example && !d.hideExample ? '<div class="example-banner" role="note"><p>This is a ready-made example with invented data. Open your own spreadsheet on the Data step and put in your details on Design.</p><div><button type="button" class="link-btn" data-act="hide-example">Hide this</button></div></div>' : '');
  }
  function stepNav(d, step) {
    var i = STEPS.findIndex(function (s) { return s[0] === step; }), prev = STEPS[i - 1], next = STEPS[i + 1];
    return '<div class="step-nav">' + (prev ? '<a class="secondary btn" href="#/p/' + esc(d.id) + '/' + prev[0] + '">← ' + prev[1] + '</a>' : '<span></span>') +
      (next ? '<a class="primary btn" href="#/p/' + esc(d.id) + '/' + next[0] + '">' + next[1] + ' →</a>' : '<span></span>') + '</div>';
  }
  function renderItem(d, step) {
    current.d = d; current.step = step;
    document.title = d.title + ' · DocForge';
    setDocStyles(d);
    main.innerHTML = itemHeader(d, step) + '<div id="step" class="step"></div>' + stepNav(d, step);
    renderStep();
    var act = main.querySelector('.tab.active');
    if (act && act.scrollIntoView) act.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  var STEP_FN = {};
  function renderStep(keepScroll) {
    var el = document.getElementById('step');
    if (!el || !current.d) return;
    var y = window.scrollY;
    el.innerHTML = STEP_FN[current.step](current.d);
    if (keepScroll !== false) window.scrollTo(0, y);
    fitPreviews();
  }

  // ----- Step 1: Data -----
  var gridPage = 0;
  STEP_FN.data = function (d) {
    var t = E.tpl(d), rows = d.data.rows, cols = d.data.cols, pages = Math.max(1, Math.ceil(rows.length / PAGE_ROWS));
    if (gridPage >= pages) gridPage = pages - 1;
    var start = gridPage * PAGE_ROWS, slice = rows.slice(start, start + PAGE_ROWS), docs = E.docList(d);
    var html = '<div class="guide"><p>' + esc(t.guide) + '</p></div>';
    html += '<div class="card"><div class="ov-head"><h2>Your spreadsheet</h2></div>' +
      '<p class="muted">' + (rows.length ? esc(plural(rows.length, 'row', 'rows') + ' and ' + plural(cols.length, 'column', 'columns')) + (d.data.source ? ' · from ' + esc(d.data.source) : '') + '. They make ' + esc(plural(docs.length, kindWord(d, 1), kindWord(d, 2))) + '.' : 'No rows yet. Open a spreadsheet, paste rows, or type them in below.') + '</p>' +
      '<div class="btn-row"><button type="button" class="primary" data-act="open-sheet">Open a spreadsheet (.csv or .xlsx)</button>' +
      '<button type="button" class="secondary" data-act="blank-sheet">Download a spreadsheet to fill in</button></div>' +
      '<details class="own"><summary>Paste rows from Excel or Google Sheets</summary><p class="small muted">Copy the cells, including the row of column names, and paste them here.</p>' +
      '<textarea id="paste-box" rows="5" aria-label="Pasted rows" placeholder="Name&#9;Class&#9;Event"></textarea><div class="btn-row"><button type="button" class="secondary small-btn" data-act="use-paste">Use these rows</button></div></details></div>';
    html += '<div class="card"><div class="ov-head"><h2>Rows</h2><span class="muted small">' + (rows.length > PAGE_ROWS ? esc('Rows ' + (start + 1) + '–' + Math.min(rows.length, start + PAGE_ROWS) + ' of ' + rows.length) : '') + '</span></div>' +
      '<p class="small muted">Change any cell here. Column names can be changed too.</p>' +
      '<div class="table-wrap grid-wrap"><table class="data grid"><thead><tr><th class="rn">#</th>' + cols.map(function (c, j) {
        return '<th><div class="colh"><input class="col-in" data-col="' + j + '" value="' + esc(c) + '" aria-label="Column ' + (j + 1) + ' name" maxlength="60"><button type="button" class="icon-btn mini" data-act="del-col" data-j="' + j + '" aria-label="Remove column ' + esc(c) + '" title="Remove column">✕</button></div></th>';
      }).join('') + '<th></th></tr></thead><tbody>' +
      slice.map(function (r, k) {
        var i = start + k;
        return '<tr><td class="rn">' + (i + 1) + '</td>' + r.map(function (v, j) { return '<td><input class="cell" data-cell="' + i + ',' + j + '" value="' + esc(v) + '" aria-label="Row ' + (i + 1) + ', ' + esc(cols[j]) + '"></td>'; }).join('') +
          '<td><button type="button" class="icon-btn mini" data-act="del-row" data-i="' + i + '" aria-label="Remove row ' + (i + 1) + '" title="Remove row">✕</button></td></tr>';
      }).join('') + '</tbody></table></div>' +
      (pages > 1 ? '<div class="btn-row pager"><button type="button" class="secondary small-btn" data-act="grid-page" data-p="' + (gridPage - 1) + '"' + (gridPage ? '' : ' disabled') + '>← Earlier rows</button><span class="muted small">Page ' + (gridPage + 1) + ' of ' + pages + '</span><button type="button" class="secondary small-btn" data-act="grid-page" data-p="' + (gridPage + 1) + '"' + (gridPage < pages - 1 ? '' : ' disabled') + '>Later rows →</button></div>' : '') +
      '<div class="btn-row"><button type="button" class="secondary small-btn" data-act="add-row">Add a row</button><button type="button" class="secondary small-btn" data-act="add-col">Add a column</button></div></div>';
    return html;
  };

  // ----- Step 2: Fields -----
  STEP_FN.fields = function (d) {
    var cols = d.data.cols, first = E.docList(d)[0], fs = E.fieldsOf(d), used = {}, html = [];
    html.push('<p class="muted">Choose the column that holds each detail. DocForge has guessed from the column names. A detail that is the same on every ' + kindWord(d, 1) + ' can be typed once.</p>');
    html.push('<div class="card"><ul class="field-list">');
    fs.forEach(function (f) {
      var m = d.map[f.k] || {};
      if (f.type === 'heads') {
        var cs = (d.map.heads && d.map.heads.cs) || [];
        cs.forEach(function (c) { used[c] = 1; });
        html.push('<li class="fl-row heads"><div class="fl-label"><strong>' + esc(f.label) + '</strong> <span class="req">needed</span><small class="muted">Tick each column that holds an amount to add up. They are listed on the receipt in this order.</small></div>' +
          '<div class="fl-in heads-list">' + (cols.length ? cols.map(function (c) { return '<label class="check"><input type="checkbox" data-act-change="head" data-c="' + esc(c) + '"' + (cs.indexOf(c) >= 0 ? ' checked' : '') + '> ' + esc(c) + '</label>'; }).join('') : '<span class="muted">No columns yet.</span>') + '</div></li>');
        return;
      }
      if (m.c) used[m.c] = 1;
      var sel = m.c ? 'c:' + m.c : m.v != null ? 'fixed' : '';
      var opts = [['', f.type === 'no' ? 'Number them automatically' : f.req ? 'Choose…' : 'Not used']].concat(cols.map(function (c) { return ['c:' + c, c]; })).concat([['fixed', 'Type one value for all']]);
      var sample = '';
      if (first) { var v = E.values(d, first).f[f.k]; if (v) sample = '<small class="muted">First ' + kindWord(d, 1) + ': ' + esc(v.length > 70 ? v.slice(0, 68) + '…' : v) + '</small>'; }
      var extra = '';
      if (sel === 'fixed') {
        if (f.type === 'state') extra = '<select data-path="map.' + f.k + '.v" data-kind="str" aria-label="' + esc(f.label) + '">' + D.STATES.map(function (s) { return '<option value="' + s[0] + '"' + (String(m.v) === s[0] ? ' selected' : '') + '>' + esc(s[1] + ' (' + s[0] + ')') + '</option>'; }).join('') + '</select>';
        else extra = '<input type="text" data-path="map.' + f.k + '.v" data-kind="str" value="' + esc(m.v) + '" aria-label="' + esc(f.label) + ' for all" maxlength="500"' + (f.type === 'date' ? ' placeholder="For example 14/11/2026"' : '') + '>';
      }
      if (f.type === 'no' && !sel) extra = '<div class="num-row"><label class="own-f">Prefix<input type="text" data-path="num.prefix" data-kind="str" value="' + esc(d.num.prefix) + '" maxlength="40"></label>' +
        '<label class="own-f">First number<input type="number" min="0" data-path="num.start" data-kind="int" value="' + esc(d.num.start) + '"></label><label class="own-f">Digits<input type="number" min="0" max="8" data-path="num.digits" data-kind="int" value="' + esc(d.num.digits) + '"></label></div>';
      html.push('<li class="fl-row"><div class="fl-label"><strong>' + esc(f.label) + '</strong>' + (f.req ? ' <span class="req">needed</span>' : '') + (f.hint ? '<small class="muted">' + esc(f.hint) + '</small>' : '') + '</div>' +
        '<div class="fl-in"><select data-act-change="map" data-k="' + f.k + '" aria-label="Column for ' + esc(f.label) + '">' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === sel ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' + extra + sample + '</div></li>');
    });
    html.push('</ul></div>');
    var other = cols.filter(function (c) { return !used[c]; });
    if (other.length) html.push('<div class="card"><h2>Other columns</h2><p class="small muted">These columns are not used yet. Any of them can go into the wording on the Design step.</p><div class="chips">' + other.map(function (c) { return '<code class="chip">{{' + esc(c) + '}}</code>'; }).join('') + '</div></div>');
    if (E.kindOf(d) === 'invoice') {
      html.push('<div class="card"><h2>Tax</h2><div class="field"><span>Which GST</span>' + seg('inv.tax', d.inv.tax, [['auto', 'From the buyer’s state'], ['intra', 'Always CGST + SGST'], ['inter', 'Always IGST']]) +
        '<small class="muted">From the buyer’s state: CGST and SGST when the place of supply is your own state (set on Design), IGST when it is another state.</small></div>' +
        check('inv.inclusive', d.inv.inclusive, 'Rates already include GST') + check('inv.roundOff', d.inv.roundOff, 'Round the total to whole rupees') + '</div>');
    }
    return html.join('');
  };

  // ----- Step 3: Design -----
  function mergeChips(d) {
    var keys = E.fieldsOf(d).filter(function (f) { return f.type !== 'heads'; }).map(function (f) { return f.k; });
    var extra = ['institution', 'today'];
    if (d.template === 'experience') extra.push('service');
    if (E.kindOf(d) === 'receipt' || E.kindOf(d) === 'invoice') extra.push('total', 'total_words');
    var mapped = {}; E.fieldsOf(d).forEach(function (f) { var m = d.map[f.k]; if (m && m.c) mapped[m.c] = 1; });
    var cols = d.data.cols.filter(function (c) { return !mapped[c]; });
    return '<div class="chip-bar"><span class="small muted">Insert:</span>' + keys.concat(extra).concat(cols).map(function (k) { return '<button type="button" class="chip ins" data-act="insert" data-v="' + esc(k) + '">{{' + esc(k) + '}}</button>'; }).join('') + '</div>';
  }
  function pictureRow(path, val, label, act) {
    return '<div class="pic-row"><div class="pic-box">' + (val ? '<img src="' + esc(val) + '" alt="' + esc(label) + '">' : '<span class="muted small">None</span>') + '</div><div class="btn-row tight">' +
      '<button type="button" class="secondary small-btn" data-act="pick-img" data-path="' + path + '" data-kind-img="' + act + '">' + (val ? 'Change' : 'Add') + ' ' + esc(label.toLowerCase()) + '</button>' +
      (val ? '<button type="button" class="link-btn" data-act="clear-img" data-path="' + path + '">Remove</button>' : '') + '</div></div>';
  }
  STEP_FN.design = function (d) {
    var k = E.kindOf(d), o = d.org, T = d.text, html = [], others = items.filter(function (x) { return x !== d && x.org && x.org.name; });
    html.push('<div class="design-grid"><div class="design-form">');
    // Institution
    html.push('<div class="card"><h2>' + orgLabel(d) + '</h2>' +
      (others.length ? '<label class="field"><span>Copy details from another project</span><select data-act-change="copy-org"><option value="">Choose a project…</option>' + others.map(function (x) { return '<option value="' + esc(x.id) + '">' + esc(x.title + ' (' + x.org.name + ')') + '</option>'; }).join('') + '</select></label>' : '') +
      textIn('org.name', o.name, 'Name', { max: 150 }) + textIn('org.sub', o.sub, k === 'invoice' ? 'What you sell (a line under the name)' : 'Line under the name', { max: 200, small: k === 'invoice' ? '' : 'For example the department, affiliation or motto.' }) +
      textIn('org.address', o.address, 'Address', { max: 300 }) +
      '<div class="form-grid">' + textIn('org.phone', o.phone, 'Phone', { max: 60 }) + textIn('org.email', o.email, 'Email', { max: 120 }) +
      (k === 'invoice' ? '' : textIn('org.web', o.web, 'Website', { max: 120 })) + textIn('org.place', o.place, 'Place (printed near the date)', { max: 80 }) + '</div>' +
      (k === 'invoice' ? '<div class="form-grid">' + textIn('org.gstin', o.gstin, 'Your GSTIN', { max: 20 }) + '<label class="field"><span>Your state</span>' + selectEl('org.state', o.state, D.STATES.map(function (s) { return [s[0], s[1] + ' (' + s[0] + ')']; }), 'Your state') + '</label></div>' +
        '<h3>Bank details for payment</h3><div class="form-grid">' + textIn('org.bank.name', o.bank.name, 'Bank', { max: 80 }) + textIn('org.bank.branch', o.bank.branch, 'Branch', { max: 80 }) +
        textIn('org.bank.acc', o.bank.acc, 'Account number', { max: 40 }) + textIn('org.bank.ifsc', o.bank.ifsc, 'IFSC', { max: 20 }) + '</div>' : '') +
      '<div class="field"><span>Logo</span>' + pictureRow('org.logo', o.logo, 'Logo', 'logo') + '</div></div>');
    // Signatures
    var maxS = k === 'certificate' ? 3 : 1;
    html.push('<div class="card"><h2>' + (maxS > 1 ? 'Who signs' : 'Who signs') + '</h2><p class="small muted">Leave the signature picture empty to sign each printed page by hand.</p>');
    for (var i = 0; i < maxS; i++) {
      var s = o.sign[i];
      if (!s) { if (i === o.sign.length) html.push('<button type="button" class="secondary small-btn" data-act="add-sign">Add another person</button>'); break; }
      html.push('<div class="sign-card"><div class="form-grid">' + textIn('org.sign.' + i + '.name', s.name, 'Name', { max: 80 }) + textIn('org.sign.' + i + '.title', s.title, 'Designation', { max: 80 }) + '</div>' +
        pictureRow('org.sign.' + i + '.img', s.img, 'Signature picture', 'sign') + (i > 0 ? '<button type="button" class="link-btn" data-act="del-sign" data-i="' + i + '">Remove this person</button>' : '') + '</div>');
    }
    html.push('</div>');
    // Wording
    html.push('<div class="card"><h2>Wording</h2><p class="small muted">Words in {{double curly brackets}} are filled in from each row. Text in [[double square brackets]] is left out when a field in it is empty. **Two stars** make text bold.</p>' + mergeChips(d) +
      textIn('text.heading', T.heading, k === 'certificate' ? 'Title (for example “Certificate of Merit”)' : 'Title', { max: 120, merge: true }));
    if (k === 'certificate') html.push(textIn('text.intro', T.intro, 'Opening line (above the name)', { max: 200, merge: true }) + textIn('text.body', T.body, 'Main text (below the name)', { area: true, rows: 4, merge: true }));
    if (k === 'letter') html.push(textIn('text.to', T.to, 'Addressed to (optional)', { area: true, rows: 2, merge: true }) + textIn('text.salutation', T.salutation, 'Greeting', { max: 200, merge: true }) + textIn('text.body', T.body, 'Main text', { area: true, rows: 8, merge: true }));
    if (k === 'receipt') html.push(textIn('text.body', T.body, 'Line below the total', { area: true, rows: 2, merge: true }) + textIn('text.note', T.note, 'Note at the bottom', { max: 300, merge: true }));
    if (k === 'invoice') html.push(textIn('text.terms', T.terms, 'Terms of payment', { area: true, rows: 3, merge: true }) + textIn('text.note', T.note, 'Line at the bottom', { max: 300, merge: true }));
    html.push('</div>');
    // Look
    html.push('<div class="card"><h2>Look</h2>');
    if (d.template === 'blank') html.push('<div class="field"><span>Layout</span>' + seg('look.layout', d.look.layout, [['letter', 'Letter'], ['certificate', 'Certificate']]) + '</div>');
    html.push('<div class="field"><span>Colour</span><div class="swatches" role="group">' + D.ACCENTS.map(function (a) {
      return '<button type="button" class="sw" style="--sw:' + a[2] + '" data-act="set" data-path="look.accent" data-val="' + a[0] + '" data-kind="str" aria-pressed="' + (d.look.accent === a[0]) + '" aria-label="' + a[1] + '" title="' + a[1] + '"></button>';
    }).join('') + '</div></div>');
    if (k === 'certificate') html.push('<div class="field"><span>Border</span>' + seg('look.border', d.look.border, D.BORDERS) + '</div><div class="field"><span>Paper</span>' + seg('look.orient', d.look.orient, [['landscape', 'A4 landscape'], ['portrait', 'A4 portrait']]) + '</div>');
    html.push('<div class="field"><span>Lettering</span>' + seg('look.font', d.look.font, [['serif', 'Classic (serif)'], ['sans', 'Modern (sans serif)']]) + '</div>');
    html.push('<label class="field"><span>Dates</span>' + selectEl('look.dateFmt', d.look.dateFmt, DATE_FMTS, 'Date style') + '</label>');
    if (k === 'certificate' && d.template !== 'blank') html.push('<div class="field"><span>Date at the foot of the certificate</span>' + seg('look.issue', d.look.issue, [['event', 'The event date'], ['today', 'Today'], ['fixed', 'This date']]) +
      (d.look.issue === 'fixed' ? '<input type="date" class="mt" data-path="look.issueDate" data-kind="str" value="' + esc(W.isoDate(d.look.issueDate)) + '" aria-label="Date to print">' : '') + '</div>');
    if (k === 'receipt') html.push('<div class="field"><span>Copies on each page</span>' + seg('look.copies', d.look.copies, [[1, 'One'], [2, 'Two (student and office)']]) + '</div>');
    if (k === 'certificate') html.push(check('look.seal', d.look.seal, 'Add a seal (rosette) at the foot'));
    if (k === 'certificate' || k === 'letter') html.push(check('look.bold', d.look.bold, 'Print the filled-in details in bold'));
    html.push(check('look.watermark', d.look.watermark, 'Mark pages SAMPLE (for trying out; untick for real documents)') + '</div>');
    html.push('</div><div class="design-preview"><div class="card pv-card"><div class="ov-head"><h2>Preview</h2><a class="link-btn" href="#/p/' + esc(d.id) + '/preview">All ' + esc(kindWord(d, 2)) + ' →</a></div>' +
      '<div id="design-pv">' + previewBox(d, E.docList(d)[Math.min(d.cur, Math.max(0, E.docList(d).length - 1))], 'pv-d') + '</div></div></div></div>');
    return html.join('');
  };
  function refreshDesignPreview(d) {
    var el = document.getElementById('design-pv');
    if (!el) return;
    var docs = E.docList(d);
    el.innerHTML = previewBox(d, docs[Math.min(d.cur, Math.max(0, docs.length - 1))], 'pv-d');
    fitPreviews();
  }

  // ----- Step 4: Preview -----
  var search = '';
  STEP_FN.preview = function (d) {
    var docs = E.docList(d);
    if (!docs.length) return '<div class="card"><p>There are no rows yet.</p><p><a class="primary btn" href="#/p/' + esc(d.id) + '/data">Add rows</a></p></div>';
    if (d.cur >= docs.length) d.cur = docs.length - 1;
    var doc = docs[d.cur], list = docs.map(function (x) { var t = E.docTitle(d, x); return [x.n, (x.n + 1) + '. ' + t.who + (t.no ? ' · ' + t.no : '')]; });
    var ch = E.checks(d);
    return '<div class="card checks"><h2>Before you print</h2><ul class="check-list">' + ch.map(function (c) { return '<li class="ck ' + c.lv + '"><span class="ck-dot" aria-hidden="true"></span>' + esc(c.t) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="card"><div class="pv-nav"><button type="button" class="secondary small-btn" data-act="doc" data-n="' + (d.cur - 1) + '"' + (d.cur ? '' : ' disabled') + ' aria-label="Previous">←</button>' +
      '<select data-act-change="doc-pick" aria-label="Choose a ' + kindWord(d, 1) + '">' + list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === d.cur ? ' selected' : '') + '>' + esc(o[1].length > 70 ? o[1].slice(0, 68) + '…' : o[1]) + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="secondary small-btn" data-act="doc" data-n="' + (d.cur + 1) + '"' + (d.cur < docs.length - 1 ? '' : ' disabled') + ' aria-label="Next">→</button></div>' +
      '<div class="search-row mt"><input type="search" id="doc-search" value="' + esc(search) + '" placeholder="Find a name or number" aria-label="Find a ' + kindWord(d, 1) + '"><button type="button" class="secondary small-btn" data-act="find">Find</button></div>' +
      '<p class="small muted pv-count">' + esc(kindWord(d, 1).charAt(0).toUpperCase() + kindWord(d, 1).slice(1) + ' ' + (d.cur + 1) + ' of ' + docs.length) + (doc.idx.length > 1 ? ' · from rows ' + (doc.idx[0] + 1) + '–' + (doc.idx[doc.idx.length - 1] + 1) : ' · row ' + (doc.idx[0] + 1)) + '</p>' +
      previewBox(d, doc, 'pv') + '<p class="small muted">Yellow marks show fields that are empty. They are not printed.</p></div>';
  };

  // ----- Step 5: Print -----
  function chosen(d) {
    var docs = E.docList(d);
    if (d.out.which === 'one') return docs.slice(d.cur, d.cur + 1);
    if (d.out.which === 'range') { var a = Math.max(1, d.out.from), b = d.out.to ? Math.min(docs.length, d.out.to) : docs.length; return docs.slice(a - 1, b); }
    return docs;
  }
  STEP_FN.print = function (d) {
    var docs = E.docList(d), sel = chosen(d), ps = E.pageSize(d), bad = E.checks(d).filter(function (c) { return c.lv === 'bad'; });
    var html = tiles([{ label: kindWord(d, 2).charAt(0).toUpperCase() + kindWord(d, 2).slice(1), value: n0(sel.length), sub: sel.length === docs.length ? 'all of them' : 'of ' + docs.length },
      { label: 'Paper', value: 'A4', sub: ps.land ? 'landscape' : 'portrait' }, { label: 'Each page', value: E.kindOf(d) === 'receipt' && +d.look.copies === 2 ? '2 copies' : '1 ' + kindWord(d, 1), sub: E.kindOf(d) === 'receipt' && +d.look.copies === 2 ? 'student and office' : '' },
      { label: 'Marked SAMPLE', value: d.look.watermark ? 'Yes' : 'No', cls: d.look.watermark ? 'warn' : 'good' }]);
    if (d.look.watermark) html += '<div class="notice"><p>Every page is marked SAMPLE. That is right for trying out, but not for real documents.</p><button type="button" class="secondary small-btn" data-act="no-watermark">Remove the SAMPLE mark</button></div>';
    if (bad.length) html += '<div class="notice bad"><p>' + esc(bad[0].t) + (bad.length > 1 ? ' (and ' + (bad.length - 1) + ' more on the Preview step)' : '') + '</p></div>';
    html += '<div class="card"><h2>Which ' + kindWord(d, 2) + '</h2>' + seg('out.which', d.out.which, [['all', 'All ' + docs.length], ['range', 'From… to…'], ['one', 'Only the one in Preview']]) +
      (d.out.which === 'range' ? '<div class="num-row mt"><label class="own-f">From<input type="number" min="1" max="' + docs.length + '" data-path="out.from" data-kind="int" value="' + d.out.from + '"></label><label class="own-f">To<input type="number" min="1" max="' + docs.length + '" data-path="out.to" data-kind="int" value="' + (d.out.to || docs.length) + '"></label></div>' : '') +
      (d.out.which === 'one' && docs[d.cur] ? '<p class="small muted mt">' + esc(E.docTitle(d, docs[d.cur]).who) + '</p>' : '') +
      '<div class="btn-row"><button type="button" class="primary" data-act="print"' + (sel.length ? '' : ' disabled') + '>Print or save as PDF</button>' +
      '<button type="button" class="secondary" data-act="download-html"' + (sel.length ? '' : ' disabled') + '>Download as one file</button></div>' +
      '<p class="small muted mt">The file is a web page with every ' + kindWord(d, 1) + ' in it. Open it on any computer and print it.</p></div>';
    html += '<div class="card"><h2>In the print window</h2><ol class="tips"><li>For a PDF, choose <strong>Save as PDF</strong> as the printer (on iPhone, tap Share, then Save to Files).</li>' +
      '<li>Paper size <strong>A4</strong>' + (ps.land ? ', layout <strong>Landscape</strong>' : '') + '.</li><li>Margins <strong>None</strong> and scale <strong>100%</strong> (or Default).</li>' +
      '<li>Turn on <strong>Background graphics</strong>, so borders, colours and the logo print.</li><li>Turn off <strong>Headers and footers</strong> if your browser shows them.</li></ol></div>';
    html += '<div class="card"><h2>Keep a copy</h2><p class="small muted">Save the project, with its data, wording and pictures, as a file. Open it later on any device with DocForge.</p><div class="btn-row"><button type="button" class="secondary" data-act="export">Save project as a file</button><button type="button" class="secondary" data-act="csv">Download the data (CSV)</button></div></div>';
    return html;
  };

  // ---------- printing ----------
  function getDocCss() {
    if (getDocCss.css) return Promise.resolve(getDocCss.css);
    return fetch('css/doc.css').then(function (r) { if (!r.ok) throw new Error(); return r.text(); }).then(function (t) { getDocCss.css = t; return t; });
  }
  function printDocs(d) {
    var sel = chosen(d), area = document.getElementById('print-area');
    if (!sel.length) return;
    if (sel.length > 600 && !confirm('Printing ' + sel.length + ' ' + kindWord(d, 2) + ' at once can be slow. Go on?')) return;
    setDocStyles(d);
    area.innerHTML = sel.map(function (doc) { return E.render(d, doc, {}); }).join('');
    document.body.classList.add('printing');
    var done = function () { document.body.classList.remove('printing'); area.innerHTML = ''; window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done);
    setTimeout(function () { window.print(); setTimeout(function () { if (!window.matchMedia('print').matches) done(); }, 1500); }, 60);
  }

  // ---------- input ----------
  function setPath(obj, path, val) {
    var ks = path.split('.'), o = obj;
    for (var i = 0; i < ks.length - 1; i++) { var k = /^\d+$/.test(ks[i]) ? +ks[i] : ks[i]; if (o[k] == null) o[k] = {}; o = o[k]; }
    o[ks[ks.length - 1]] = val;
  }
  function inputValue(t) {
    var kind = t.getAttribute('data-kind');
    if (kind === 'bool') return t.checked;
    if (kind === 'int') { var n = Math.floor(+t.value); return isFinite(n) ? Math.max(0, n) : 0; }
    if (kind === 'num') return +t.value;
    return t.value;
  }
  function afterChange(d, path, final) {
    if (path === 'title') { document.title = d.title + ' · DocForge'; return; }
    if (current.step === 'design') {
      if (/^look\.(issue|layout)$/.test(path) || (path === 'look.issue')) { renderStep(); return; }
      setDocStyles(d); refreshDesignPreview(d); return;
    }
    if (current.step === 'fields') { if (final) renderStep(); return; }
    if (current.step === 'print') { if (final) renderStep(); return; }
  }
  main.addEventListener('input', function (e) {
    var t = e.target, d = current.d;
    if (!d) return;
    if (t.matches('[data-path]') && t.type !== 'checkbox' && t.tagName !== 'SELECT') {
      var path = t.getAttribute('data-path'), v = inputValue(t);
      if (path === 'title') v = String(v).slice(0, 120) || 'Documents';
      setPath(d, path, v); touch(d); afterChange(d, path, false);
    } else if (t.matches('.cell')) {
      var rc = t.getAttribute('data-cell').split(','), r = d.data.rows[+rc[0]];
      if (r) { r[+rc[1]] = t.value.slice(0, MAX_CELL); touch(d); }
    }
  });
  main.addEventListener('change', function (e) {
    var t = e.target, d = current.d;
    if (!d) return;
    if (t.matches('[data-path]')) {
      var path = t.getAttribute('data-path');
      if (t.type === 'checkbox' || t.tagName === 'SELECT' || t.type === 'number' || t.type === 'date') { setPath(d, path, inputValue(t)); touch(d); }
      if (path === 'look.issueDate' || path === 'look.dateFmt' || path === 'org.state') { setDocStyles(d); refreshDesignPreview(d); }
      if (/^(num\.|out\.|map\.)/.test(path)) renderStep();
      else if (current.step === 'design' && t.type === 'checkbox') refreshDesignPreview(d);
      else if (current.step !== 'design') afterChange(d, path, true);
      return;
    }
    if (t.matches('.col-in')) { renameCol(d, +t.getAttribute('data-col'), t.value); return; }
    var act = t.getAttribute('data-act-change');
    if (act === 'map') {
      var k = t.getAttribute('data-k'), v = t.value;
      d.map[k] = v === '' ? {} : v === 'fixed' ? { v: (d.map[k] && d.map[k].v) || '' } : { c: v.slice(2) };
      touch(d); renderStep();
    } else if (act === 'head') {
      var c = t.getAttribute('data-c'), cs = (d.map.heads = d.map.heads || { cs: [] }).cs;
      if (t.checked && cs.indexOf(c) < 0) { cs.push(c); cs.sort(function (a, b) { return d.data.cols.indexOf(a) - d.data.cols.indexOf(b); }); }
      if (!t.checked) d.map.heads.cs = cs.filter(function (x) { return x !== c; });
      touch(d);
    } else if (act === 'doc-pick') { d.cur = +t.value; touch(d); renderStep(); }
    else if (act === 'copy-org') {
      var src = find(t.value);
      if (src) {
        var keep = d.org.sign.length;
        d.org = copy(src.org);
        if (!d.org.sign.length) d.org.sign = [{ name: '', title: '', img: '' }];
        void keep; touch(d); save(); setDocStyles(d); renderStep(); toast('Copied the details from “' + src.title + '”.');
      }
    }
  });
  main.addEventListener('focusin', function (e) { if (e.target.matches('[data-merge]')) lastMerge = e.target; });
  main.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.id === 'doc-search') { e.preventDefault(); findDoc(); }
    if (e.key === 'Enter' && e.target.matches('.col-in')) { e.preventDefault(); e.target.blur(); }
  });
  var lastMerge = null;

  function renameCol(d, j, name) {
    var old = d.data.cols[j];
    name = String(name || '').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!name || name === old) { renderStep(); return; }
    if (d.data.cols.some(function (c, i) { return i !== j && c.toLowerCase() === name.toLowerCase(); })) { toast('There is already a column called “' + name + '”.'); renderStep(); return; }
    d.data.cols[j] = name;
    Object.keys(d.map).forEach(function (k) { var m = d.map[k]; if (m.c === old) m.c = name; if (m.cs) m.cs = m.cs.map(function (c) { return c === old ? name : c; }); });
    touch(d); renderStep();
  }
  function setData(d, tb, source) {
    if (!tb.cols.length) { toast('No rows were found. The first row should hold the column names.'); return; }
    if (tb.cols.length > MAX_COLS) { tb.cols = tb.cols.slice(0, MAX_COLS); tb.rows = tb.rows.map(function (r) { return r.slice(0, MAX_COLS); }); }
    var cut = tb.rows.length > MAX_ROWS;
    d.data = { cols: tb.cols, rows: tb.rows.slice(0, MAX_ROWS).map(function (r) { return r.map(function (v) { return String(v).slice(0, MAX_CELL); }); }), source: String(source || '').slice(0, 120) };
    d.cur = 0; gridPage = 0; d.out.from = 1; d.out.to = 0;
    E.autoMap(d); touch(d); save(); renderStep(false);
    var need = E.fieldsOf(d).filter(function (f) { return f.req && f.type !== 'heads' && !(d.map[f.k] && (d.map[f.k].c || d.map[f.k].v)); });
    toast(plural(d.data.rows.length, 'row', 'rows') + ' read' + (cut ? ' (only the first ' + MAX_ROWS + ' are kept)' : '') + '. ' + (need.length ? 'Choose a column for ' + need.map(function (f) { return '“' + f.label + '”'; }).join(', ') + ' on the Fields step.' : 'Check the Fields step.'));
  }
  function findDoc() {
    var d = current.d, el = document.getElementById('doc-search');
    if (!d || !el) return;
    search = el.value.trim();
    if (!search) return;
    var q = search.toLowerCase(), docs = E.docList(d), n = docs.length;
    for (var s = 1; s <= n; s++) {
      var x = docs[(d.cur + s) % n];
      if (x.rows.some(function (r) { return r.join(' ').toLowerCase().indexOf(q) >= 0; }) || E.docTitle(d, x).no.toLowerCase().indexOf(q) >= 0) { d.cur = x.n; touch(d); renderStep(); var f = document.getElementById('doc-search'); if (f) f.focus(); return; }
    }
    toast('Nothing matches “' + search + '”.');
  }

  // ---------- pictures: shrunk before they are kept ----------
  var pendingImg = null;
  function shrink(file, maxW, maxH) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var s = Math.min(1, maxW / im.naturalWidth, maxH / im.naturalHeight), w = Math.max(1, Math.round(im.naturalWidth * s)), h = Math.max(1, Math.round(im.naturalHeight * s));
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(im, 0, 0, w, h);
        URL.revokeObjectURL(url);
        var out = c.toDataURL('image/png');
        if (out.length > 300000) out = c.toDataURL('image/webp', 0.9);
        if (out.indexOf('data:image/webp') !== 0 && out.length > 300000) out = c.toDataURL('image/jpeg', 0.88);
        res(out);
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('bad image')); };
      im.src = url;
    });
  }
  document.getElementById('img-file').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0], d = current.d, p = pendingImg;
    e.target.value = '';
    if (!f || !d || !p) return;
    if (f.size > 15e6) { toast('That picture is too large. Use one under 15 MB.'); return; }
    shrink(f, p.kind === 'logo' ? 500 : 600, p.kind === 'logo' ? 500 : 220).then(function (url) {
      setPath(d, p.path, img(url)); touch(d); save(); setDocStyles(d); renderStep();
    }).catch(function () { toast('That file could not be read as a picture.'); });
  });

  // ---------- spreadsheets ----------
  document.getElementById('sheet-file').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0], d = current.d;
    e.target.value = '';
    if (!f || !d) return;
    if (f.size > 20e6) { toast('That file is too large. Use one under 20 MB.'); return; }
    if (d.data.rows.length && !confirm('Replace the ' + plural(d.data.rows.length, 'row', 'rows') + ' you have now with “' + f.name + '”?')) return;
    var isX = /\.xlsx$/i.test(f.name), isOld = /\.xls$/i.test(f.name) || /\.ods$/i.test(f.name);
    if (isOld) { toast('Save the file as .xlsx or .csv first (File, Save as, in your spreadsheet program).'); return; }
    var r = new FileReader();
    r.onload = function () {
      if (isX) {
        X.readXlsx(r.result).then(function (res) {
          setData(d, X.toTable(res.grid), f.name + (res.sheets.length > 1 ? ', sheet “' + res.sheet + '”' : ''));
        }).catch(function () { toast('That Excel file could not be read. Save it as CSV in your spreadsheet program and open that instead.'); });
      } else setData(d, X.toTable(X.parseCSV(String(r.result || ''))), f.name);
    };
    r.onerror = function () { toast('That file could not be read.'); };
    if (isX) r.readAsArrayBuffer(f); else r.readAsText(f);
  });
  document.getElementById('import-file').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 12e6) { toast('That file is too large to be a DocForge project.'); return; }
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        if (!data || data.app !== 'DocForge' || !data.project) throw new Error('bad');
        var d = clean(data.project);
        if (!d) throw new Error('bad');
        if (find(d.id)) d.id = uid();
        items.push(d); save(); toast('Opened “' + d.title + '”.'); go('#/p/' + d.id + '/data');
      } catch (err) { toast('That file is not a DocForge project.'); }
    };
    reader.readAsText(file);
  });

  // ---------- clicks ----------
  function closeMenus() { main.querySelectorAll('details.menu[open]').forEach(function (m) { m.open = false; }); }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('details.menu')) closeMenus();
    var btn = e.target.closest('[data-act]');
    if (!btn || btn.tagName === 'SELECT' || btn.tagName === 'INPUT') return;
    var act = btn.getAttribute('data-act'), d = current.d;
    if (act === 'new') {
      var t = D.TEMPLATES.filter(function (x) { return x.id === btn.getAttribute('data-t'); })[0] || D.TEMPLATES[D.TEMPLATES.length - 1];
      var nd = fromTemplate(t); items.push(nd);
      if (!save()) { items.pop(); return; }
      go('#/p/' + nd.id + '/data');
    } else if (act === 'import') document.getElementById('import-file').click();
    else if (act === 'delete') {
      var id = btn.getAttribute('data-id'), it = find(id);
      if (it && confirm('Delete “' + it.title + '”? This cannot be undone.')) { items = items.filter(function (x) { return x.id !== id; }); save(); closeMenus(); go('#/'); }
    } else if (act === 'export' && d) { download(slug(d.title) + '.docforge.json', JSON.stringify({ app: 'DocForge', version: 1, project: d }), 'application/json'); closeMenus(); }
    else if (act === 'csv' && d) { download(slug(d.title) + '-data.csv', X.toCSV(d.data.cols, d.data.rows), 'text/csv;charset=utf-8'); closeMenus(); }
    else if (act === 'duplicate' && d) {
      var cp = clean(copy(d)); cp.id = uid(); cp.title = d.title + ' (copy)'; cp.created = cp.updated = new Date().toISOString();
      items.push(cp); if (!save()) { items.pop(); return; } closeMenus(); go('#/p/' + cp.id + '/data'); toast('Copy made.');
    } else if (act === 'hide-example' && d) { d.hideExample = true; touch(d); var bn = main.querySelector('.example-banner'); if (bn) bn.remove(); }
    else if (act === 'set' && d) {
      var path = btn.getAttribute('data-path'), val = btn.getAttribute('data-val');
      setPath(d, path, btn.getAttribute('data-kind') === 'num' ? Number(val) : val); touch(d);
      if (current.step === 'design' && !/^look\.(issue|layout)$/.test(path)) {
        btn.parentNode.querySelectorAll('[aria-pressed]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        setDocStyles(d); refreshDesignPreview(d);
      } else { setDocStyles(d); renderStep(); }
    }
    else if (act === 'open-sheet') document.getElementById('sheet-file').click();
    else if (act === 'blank-sheet' && d) {
      var t2 = E.tpl(d), sample = X.toTable(X.parseCSV(t2.sample));
      var cols = d.data.cols.length ? d.data.cols : sample.cols;
      download(slug(t2.title) + '-to-fill.csv', X.toCSV(cols, d.example && d.data.rows.length ? d.data.rows.slice(0, 2) : []), 'text/csv;charset=utf-8');
      toast('Open it in Excel or Google Sheets, fill in one row for each ' + kindWord(d, 1) + ', and save it as CSV.');
    } else if (act === 'use-paste' && d) {
      var box = document.getElementById('paste-box'), txt = box ? box.value : '';
      if (!txt.trim()) { toast('Paste some rows first.'); return; }
      if (d.data.rows.length && !confirm('Replace the ' + plural(d.data.rows.length, 'row', 'rows') + ' you have now with the pasted rows?')) return;
      setData(d, X.toTable(X.parseCSV(txt)), 'pasted rows');
    } else if (act === 'grid-page' && d) { gridPage = +btn.getAttribute('data-p'); renderStep(false); var g = main.querySelector('.grid-wrap'); if (g) g.scrollIntoView({ block: 'start' }); }
    else if (act === 'add-row' && d) {
      if (d.data.rows.length >= MAX_ROWS) { toast('A project can hold up to ' + MAX_ROWS + ' rows.'); return; }
      if (!d.data.cols.length) d.data.cols = ['Name'];
      d.data.rows.push(d.data.cols.map(function () { return ''; })); gridPage = Math.floor((d.data.rows.length - 1) / PAGE_ROWS); touch(d); renderStep();
      var cells = main.querySelectorAll('.cell'); if (cells.length) cells[cells.length - d.data.cols.length].focus();
    } else if (act === 'del-row' && d) {
      var i = +btn.getAttribute('data-i'), row = d.data.rows[i];
      if (row && (!row.some(function (v) { return v; }) || confirm('Remove row ' + (i + 1) + '?'))) { d.data.rows.splice(i, 1); if (d.cur >= d.data.rows.length) d.cur = 0; touch(d); renderStep(); }
    } else if (act === 'add-col' && d) {
      if (d.data.cols.length >= MAX_COLS) { toast('A project can hold up to ' + MAX_COLS + ' columns.'); return; }
      var n = 'Column ' + (d.data.cols.length + 1), k2 = d.data.cols.length + 1;
      while (d.data.cols.some(function (c) { return c.toLowerCase() === n.toLowerCase(); })) n = 'Column ' + (++k2);
      d.data.cols.push(n); d.data.rows.forEach(function (r) { r.push(''); }); touch(d); renderStep();
      var hs = main.querySelectorAll('.col-in'); if (hs.length) { hs[hs.length - 1].focus(); hs[hs.length - 1].select(); }
    } else if (act === 'del-col' && d) {
      var j = +btn.getAttribute('data-j'), name = d.data.cols[j];
      if (name != null && confirm('Remove the column “' + name + '” and everything in it?')) {
        d.data.cols.splice(j, 1); d.data.rows.forEach(function (r) { r.splice(j, 1); });
        Object.keys(d.map).forEach(function (k) { var m = d.map[k]; if (m.c === name) d.map[k] = {}; if (m.cs) m.cs = m.cs.filter(function (c) { return c !== name; }); });
        touch(d); renderStep();
      }
    } else if (act === 'pick-img' && d) { pendingImg = { path: btn.getAttribute('data-path'), kind: btn.getAttribute('data-kind-img') }; document.getElementById('img-file').click(); }
    else if (act === 'clear-img' && d) { setPath(d, btn.getAttribute('data-path'), ''); touch(d); setDocStyles(d); renderStep(); }
    else if (act === 'add-sign' && d) { if (d.org.sign.length < 3) { d.org.sign.push({ name: '', title: '', img: '' }); touch(d); renderStep(); } }
    else if (act === 'del-sign' && d) { d.org.sign.splice(+btn.getAttribute('data-i'), 1); touch(d); setDocStyles(d); renderStep(); }
    else if (act === 'insert' && d) {
      var ta = lastMerge && document.body.contains(lastMerge) ? lastMerge : main.querySelector('textarea[data-path="text.body"]');
      if (!ta) return;
      var ins = '{{' + btn.getAttribute('data-v') + '}}', s0 = ta.selectionStart == null ? ta.value.length : ta.selectionStart, s1 = ta.selectionEnd == null ? s0 : ta.selectionEnd;
      ta.value = ta.value.slice(0, s0) + ins + ta.value.slice(s1);
      ta.focus(); try { ta.setSelectionRange(s0 + ins.length, s0 + ins.length); } catch (err) {}
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (act === 'doc' && d) { var docs = E.docList(d), nn = +btn.getAttribute('data-n'); if (nn >= 0 && nn < docs.length) { d.cur = nn; touch(d); renderStep(); } }
    else if (act === 'find') findDoc();
    else if (act === 'no-watermark' && d) { d.look.watermark = false; touch(d); renderStep(); toast('The SAMPLE mark is off.'); }
    else if (act === 'print' && d) printDocs(d);
    else if (act === 'download-html' && d) {
      var sel = chosen(d);
      getDocCss().then(function (css) { download(slug(d.title) + '.html', E.fullHtml(d, sel, css), 'text/html'); })
        .catch(function () { toast('The file could not be made. Try again.'); });
    }
  });

  // ---------- theme ----------
  var themeBtn = document.getElementById('theme');
  function applyTheme(t) {
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme');
    themeBtn.textContent = t === 'light' ? 'Light' : t === 'dark' ? 'Dark' : 'Auto';
    themeBtn.setAttribute('aria-label', 'Theme: ' + themeBtn.textContent + '. Change theme');
  }
  themeBtn.addEventListener('click', function () {
    var cur = localStorage.getItem(THEME) || 'auto', next = cur === 'auto' ? 'light' : cur === 'light' ? 'dark' : 'auto';
    try { localStorage.setItem(THEME, next); } catch (e) {}
    applyTheme(next);
  });
  applyTheme(localStorage.getItem(THEME) || 'auto');

  // ---------- install ----------
  var installPrompt = null, workerReady = !('serviceWorker' in navigator), ua = navigator.userAgent || '';
  var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function isInstalled() { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
  function refreshInstall() {
    var can = !isInstalled() && ((installPrompt !== null && workerReady) || isIOS);
    var banner = document.getElementById('install-banner'), top = document.getElementById('install-top');
    if (banner) banner.hidden = !can;
    if (top) top.hidden = !can || !!banner;
  }
  function startInstall() {
    if (installPrompt) { var p = installPrompt; p.prompt(); p.userChoice.then(function (c) { if (c && c.outcome === 'accepted') installPrompt = null; refreshInstall(); }); return; }
    if (isIOS) { var dlg = document.getElementById('ios-install'); if (dlg && dlg.showModal) dlg.showModal(); else alert('To install: tap Share, then Add to Home Screen.'); }
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installPrompt = e; refreshInstall(); });
  window.addEventListener('appinstalled', function () { installPrompt = null; refreshInstall(); });
  document.addEventListener('click', function (e) { var t = e.target; if (t && (t.id === 'install-main' || t.id === 'install-top')) startInstall(); });
  window.addEventListener('hashchange', function () { refreshInstall(); });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
    navigator.serviceWorker.ready.then(function () { workerReady = true; refreshInstall(); });
  }
  getDocCss().catch(function () {});

  window.addEventListener('hashchange', route);
  route();
})();
