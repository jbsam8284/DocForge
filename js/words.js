/* DocForge: numbers, rupees in words (Indian style), dates. No page code, so it can be tested with Node. */
(function (root) {
  'use strict';

  var ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  var TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function two(n) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : ''); }
  function three(n) {
    var h = Math.floor(n / 100), r = n % 100, out = [];
    if (h) out.push(ONES[h] + ' Hundred');
    if (r) out.push(two(r));
    return out.join(' ');
  }
  // Whole number in words, Indian grouping: thousand, lakh, crore (crores beyond 99 repeat: "One Hundred Crore").
  function intWords(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return 'Zero';
    var parts = [], crore = Math.floor(n / 1e7), rest = n % 1e7;
    if (crore) parts.push(intWords(crore) + ' Crore');
    var lakh = Math.floor(rest / 1e5); rest %= 1e5;
    var thou = Math.floor(rest / 1e3); rest %= 1e3;
    if (lakh) parts.push(two(lakh) + ' Lakh');
    if (thou) parts.push(two(thou) + ' Thousand');
    if (rest) parts.push(three(rest));
    return parts.join(' ');
  }
  // 123456.5 -> "Rupees One Lakh Twenty-Three Thousand Four Hundred Fifty-Six and Fifty Paise Only"
  function rupeesWords(v) {
    if (!isFinite(v)) return '';
    var neg = v < 0, paiseAll = Math.round(Math.abs(v) * 100), r = Math.floor(paiseAll / 100), p = paiseAll % 100;
    var s = 'Rupees ' + intWords(r) + (p ? ' and ' + two(p) + ' Paise' : '') + ' Only';
    return neg ? 'Minus ' + s : s;
  }

  // 1234567.5 -> "12,34,567.50"
  function inr(v, dp) {
    if (!isFinite(v)) return '';
    dp = dp == null ? 2 : dp;
    var neg = v < 0, s = Math.abs(v).toFixed(dp), i = s.split('.')[0], f = s.split('.')[1];
    var last3 = i.slice(-3), rest = i.slice(0, -3);
    if (rest) last3 = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3;
    return (neg ? '-' : '') + last3 + (f ? '.' + f : '');
  }
  // "₹ 1,23,456.50", "Rs. 500/-", "(200)" -> number; '' -> NaN
  function parseNum(s) {
    if (typeof s === 'number') return s;
    s = String(s == null ? '' : s).trim();
    if (!s) return NaN;
    var neg = /^\(.*\)$/.test(s) || /^-/.test(s);
    s = s.replace(/\/-\s*$/, '').replace(/rs\.?|inr|₹/gi, '').replace(/[^0-9.]/g, '');
    if (!s || s === '.') return NaN;
    var first = s.indexOf('.');
    if (first >= 0) s = s.slice(0, first + 1) + s.slice(first + 1).replace(/\./g, '');
    var n = parseFloat(s);
    return neg ? -n : n;
  }
  function round2(v) { return Math.round((v + (v >= 0 ? 1e-9 : -1e-9)) * 100) / 100; }

  var ORD = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
  // "1", "1st", "I" -> "First"; anything else is kept as typed.
  function rankWord(s) {
    var t = String(s == null ? '' : s).trim(), m = t.match(/^(\d{1,2})(st|nd|rd|th)?$/i);
    if (m && +m[1] >= 1 && +m[1] <= 10) return ORD[+m[1]];
    var rom = { i: 1, ii: 2, iii: 3, iv: 4, v: 5 }[t.toLowerCase()];
    if (rom && t === t.toUpperCase()) return ORD[rom];
    return t;
  }

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function valid(y, m, d) { var dt = new Date(Date.UTC(y, m - 1, d)); return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d; }
  // Returns {y, m, d} or null. Reads 2026-11-14, 14/11/2026, 14-11-26, 14.11.2026, 14 Nov 2026, Nov 14, 2026, and spreadsheet day numbers.
  function parseDate(s) {
    if (s instanceof Date) return { y: s.getFullYear(), m: s.getMonth() + 1, d: s.getDate() };
    var t = String(s == null ? '' : s).trim(), m;
    if (!t) return null;
    if ((m = t.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?:[T ].*)?$/))) return valid(+m[1], +m[2], +m[3]) ? { y: +m[1], m: +m[2], d: +m[3] } : null;
    if ((m = t.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2}|\d{4})$/))) {
      var y = +m[3]; if (y < 100) y += y < 70 ? 2000 : 1900;
      return valid(y, +m[2], +m[1]) ? { y: y, m: +m[2], d: +m[1] } : null; // day first, as used in India
    }
    var mi = function (w) { w = w.toLowerCase().slice(0, 3); for (var i = 0; i < 12; i++) if (MONTHS[i].toLowerCase().slice(0, 3) === w) return i + 1; return 0; };
    if ((m = t.match(/^(\d{1,2})(?:st|nd|rd|th)?[\s\-\/.]+([A-Za-z]{3,9})[\s\-\/.,]+(\d{4})$/)) && mi(m[2])) return valid(+m[3], mi(m[2]), +m[1]) ? { y: +m[3], m: mi(m[2]), d: +m[1] } : null;
    if ((m = t.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})$/)) && mi(m[1])) return valid(+m[3], mi(m[1]), +m[2]) ? { y: +m[3], m: mi(m[1]), d: +m[2] } : null;
    if (/^\d{5}(\.\d+)?$/.test(t) && +t > 20000 && +t < 80000) { // spreadsheet day number (days since 30 Dec 1899)
      var dt = new Date(Date.UTC(1899, 11, 30) + Math.floor(+t) * 864e5);
      return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
    }
    return null;
  }
  function fmtDate(s, style) {
    var p = parseDate(s);
    if (!p || style === 'asis') return String(s == null ? '' : s).trim();
    if (style === 'dmy') return pad(p.d) + '/' + pad(p.m) + '/' + p.y;
    if (style === 'dmy-dash') return pad(p.d) + '-' + pad(p.m) + '-' + p.y;
    if (style === 'dmy-dot') return pad(p.d) + '.' + pad(p.m) + '.' + p.y;
    if (style === 'mdy-long') return MONTHS[p.m - 1] + ' ' + p.d + ', ' + p.y;
    return p.d + ' ' + MONTHS[p.m - 1] + ' ' + p.y;
  }
  function isoDate(s) { var p = parseDate(s); return p ? p.y + '-' + pad(p.m) + '-' + pad(p.d) : ''; }
  function todayIso() { var n = new Date(); return n.getFullYear() + '-' + pad(n.getMonth() + 1) + '-' + pad(n.getDate()); }
  // Length of service from one date to another, counting the last day: "3 years and 4 months".
  function service(a, b) {
    var p = parseDate(a), q = parseDate(b);
    if (!p || !q) return '';
    var end = new Date(Date.UTC(q.y, q.m - 1, q.d + 1));
    var months = (end.getUTCFullYear() - p.y) * 12 + (end.getUTCMonth() + 1 - p.m), days = end.getUTCDate() - p.d;
    if (days < 0) { months -= 1; days += new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 0)).getUTCDate(); }
    if (months < 0) return '';
    var y = Math.floor(months / 12), mo = months % 12, out = [];
    if (y) out.push(y + (y === 1 ? ' year' : ' years'));
    if (mo) out.push(mo + (mo === 1 ? ' month' : ' months'));
    if (!y && !mo) out.push(days + (days === 1 ? ' day' : ' days'));
    return out.join(' and ');
  }

  var W = { intWords: intWords, rupeesWords: rupeesWords, inr: inr, parseNum: parseNum, round2: round2, rankWord: rankWord,
    parseDate: parseDate, fmtDate: fmtDate, isoDate: isoDate, todayIso: todayIso, service: service, MONTHS: MONTHS };
  if (typeof module !== 'undefined' && module.exports) module.exports = W; else root.DFWords = W;
})(this);
