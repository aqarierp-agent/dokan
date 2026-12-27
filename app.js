/* دكان — برنامج مخزون وفواتير للمحلات الصغيرة
   كل البيانات محفوظة في متصفحك (localStorage). لا سيرفر ولا تكلفة. */
(function () {
  'use strict';

  var KEY = 'dokan_v1';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- أدوات ---------- */
  function n2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function fmt(n) {
    var v = n2(n);
    return v.toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ج.م';
  }
  function fmt0(n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function dayKey(d) {
    var t = new Date(d);
    return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2);
  }
  function startOfDay(d) { var t = new Date(d); t.setHours(0, 0, 0, 0); return t; }
  function sameDay(a, b) { return dayKey(a) === dayKey(b); }
  function timeStr(ts) {
    return new Date(ts).toLocaleTimeString('ar-EG-u-nu-latn', { hour: '2-digit', minute: '2-digit' });
  }
  function dateStr(d) {
    return new Date(d).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
  function shortDate(d) {
    return new Date(d).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' });
  }
  function weekdayShort(d) {
    return new Date(d).toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'short' });
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  var ICON = {
    box: '<svg viewBox="0 0 24 24"><path d="M4 7.5 12 4l8 3.5v9L12 20l-8-3.5z"/><path d="M4 7.5 12 11l8-3.5M12 11v9"/></svg>',
    cash: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="2.5"/><circle cx="12" cy="12" r="2.6"/></svg>',
    receipt: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
    trend: '<svg viewBox="0 0 24 24"><path d="M4 16l5-5 3 3 6-7"/><path d="M15 7h4v4"/></svg>',
    cart: '<svg viewBox="0 0 24 24"><path d="M3 6h2l2.2 9.5a1.5 1.5 0 0 0 1.5 1.2h8.1a1.5 1.5 0 0 0 1.5-1.1L20 9H6"/><circle cx="9.5" cy="20" r="1.2"/><circle cx="17" cy="20" r="1.2"/></svg>',
    print: '<svg viewBox="0 0 24 24"><path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="7" rx="2"/><path d="M7 16h10v4H7z"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M14 6l4 4"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/></svg>',
    cam: '<svg viewBox="0 0 24 24"><path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/></svg>',
    x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  /* ---------- البيانات التجريبية ---------- */
  var SEED_PRODUCTS = [
    ['كوكاكولا ١ لتر', 'مشروبات', '6221001000019', 42, 18, 25],
    ['بيبسي ١ لتر', 'مشروبات', '6221001000026', 30, 18, 25],
    ['مياه معدنية ١.٥ لتر', 'مشروبات', '6221001000033', 4, 4, 7],
    ['عصير مانجو ١ لتر', 'مشروبات', '6221001000040', 18, 10, 15],
    ['نسكافيه ٢٠٠ جم', 'مشروبات', '6221001000064', 0, 62, 78],
    ['شاي العروسة ٢٥ فتلة', 'بقالة', '6221001000057', 12, 28, 36],
    ['أرز مصري ١ كجم', 'بقالة', '6221001000071', 55, 26, 33],
    ['سكر ١ كجم', 'بقالة', '6221001000088', 60, 29, 36],
    ['زيت عافية ١ لتر', 'بقالة', '6221001000095', 22, 76, 92],
    ['مكرونة ٤٠٠ جم', 'بقالة', '6221001000101', 3, 8, 12],
    ['صلصة طماطم ٣٢٠ جم', 'بقالة', '6221001000118', 34, 6, 9],
    ['عدس ٥٠٠ جم', 'بقالة', '6221001000125', 26, 14, 19],
    ['فول مدمس ٤٠٠ جم', 'بقالة', '6221001000132', 40, 7, 10],
    ['دقيق فاخر ١ كجم', 'بقالة', '6221001000149', 15, 15, 20],
    ['لبن جهينة ١ لتر', 'ألبان', '6221001000156', 9, 31, 39],
    ['جبنة بيضاء ٥٠٠ جم', 'ألبان', '6221001000163', 2, 45, 58],
    ['بيض ٣٠ بيضة', 'ألبان', '6221001000170', 0, 148, 172],
    ['زبدة ٢٥٠ جم', 'ألبان', '6221001000187', 11, 68, 84],
    ['بريل ٥٠٠ مل', 'منظفات', '6221001000194', 28, 18, 25],
    ['كلور ١ لتر', 'منظفات', '6221001000200', 25, 12, 17],
    ['صابون غسيل ٥ قطع', 'منظفات', '6221001000217', 17, 34, 45],
    ['مسحوق غسيل ٤ كجم', 'منظفات', '6221001000224', 6, 165, 195],
    ['معطر أرضيات ١ لتر', 'منظفات', '6221001000231', 0, 22, 30],
    ['توست أبيض', 'مخبوزات', '6221001000248', 14, 12, 17],
    ['بقسماط ٥٠٠ جم', 'مخبوزات', '6221001000255', 20, 9, 13],
    ['شيبسي كبير', 'سناكس', '6221001000262', 48, 6, 10],
    ['بسكويت شاي', 'سناكس', '6221001000279', 36, 5, 8],
    ['شوكولاتة جالاكسي', 'سناكس', '6221001000286', 4, 18, 25]
  ];

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seed() {
    var products = SEED_PRODUCTS.map(function (p, i) {
      return { id: 'p' + (i + 1), name: p[0], cat: p[1], barcode: p[2], qty: p[3], buy: p[4], sell: p[5] };
    });
    var rnd = mulberry32(20261227);
    var invoices = [];
    var no = 1001;
    var now = new Date();
    for (var off = 26; off >= 0; off--) {
      var day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - off);
      var count = 3 + Math.floor(rnd() * 5);
      for (var k = 0; k < count; k++) {
        var items = [];
        var picks = 1 + Math.floor(rnd() * 4);
        var used = {};
        for (var j = 0; j < picks; j++) {
          var idx = Math.floor(rnd() * products.length);
          if (used[idx]) continue;
          used[idx] = 1;
          var pr = products[idx];
          var q = 1 + Math.floor(rnd() * 3);
          items.push({ id: pr.id, name: pr.name, price: pr.sell, buy: pr.buy, qty: q });
        }
        if (!items.length) continue;
        var total = items.reduce(function (s, it) { return s + it.price * it.qty; }, 0);
        var profit = items.reduce(function (s, it) { return s + (it.price - it.buy) * it.qty; }, 0);
        var r = rnd();
        var pay = r < 0.65 ? 'cash' : (r < 0.9 ? 'wallet' : 'credit');
        var hh = 9 + Math.floor(rnd() * 13);
        var mm = Math.floor(rnd() * 60);
        var ts = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hh, mm, 0, 0);
        if (off === 0 && ts > now) ts = new Date(now.getTime() - (5 + k * 7) * 60000);
        invoices.push({ id: 'inv' + no, no: no++, ts: ts.getTime(), items: items, total: n2(total), profit: n2(profit), pay: pay });
      }
    }
    invoices.sort(function (a, b) { return a.ts - b.ts; });
    return { products: products, invoices: invoices, seq: 1001 + invoices.length };
  }

  /* ---------- الحالة والتخزين ---------- */
  var LOW_QTY = 5;   /* حد "قرب يخلص" */

  var S = {
    products: [], invoices: [], seq: 1001,
    cart: [], pay: 'cash',
    posCat: 'الكل', posQ: '', stockQ: '', stockFilter: 'all',
    screen: 'home'
  };

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ products: S.products, invoices: S.invoices, seq: S.seq }));
    } catch (e) { /* ignore quota errors */ }
    updateBell();
  }
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var d = JSON.parse(raw);
        if (d && Array.isArray(d.products) && Array.isArray(d.invoices)) {
          S.products = d.products; S.invoices = d.invoices; S.seq = d.seq || 1001;
          return;
        }
      } catch (e) { /* fall through to seed */ }
    }
    var s = seed();
    S.products = s.products; S.invoices = s.invoices; S.seq = s.seq;
    save();
  }
  function byId(id) { for (var i = 0; i < S.products.length; i++) if (S.products[i].id === id) return S.products[i]; return null; }
  function byBarcode(code) {
    code = String(code || '').trim();
    if (!code) return null;
    for (var i = 0; i < S.products.length; i++) if (S.products[i].barcode === code) return S.products[i];
    return null;
  }
  function stockValue() { return S.products.reduce(function (s, p) { return s + p.qty * p.buy; }, 0); }

  /* ---------- رسم بياني بسيط ---------- */
  var chartSeq = 0;
  function bars(el, data, opts) {
    opts = opts || {};
    chartSeq += 1;
    var gid = 'barGrad' + chartSeq;
    if (!el) return;
    if (!data.length) { el.innerHTML = '<div class="empty">مفيش بيانات بعد</div>'; return; }
    var W = 620, H = opts.height || 200, padT = 22, padB = 26, padX = 6;
    var max = Math.max.apply(null, data.map(function (d) { return d.value; }).concat([1]));
    var step = max / 3;
    var plotH = H - padT - padB;
    var slot = (W - padX * 2) / data.length;
    var bw = Math.min(46, slot * 0.56);
    var out = ['<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" style="height:' + H + 'px">',
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4F46E5"/><stop offset="100%" stop-color="#7C3AED"/></linearGradient></defs>'];
    for (var g = 0; g <= 3; g++) {
      var y = padT + plotH - (plotH * g / 3);
      out.push('<line class="grid-line" x1="0" y1="' + y.toFixed(1) + '" x2="' + W + '" y2="' + y.toFixed(1) + '"/>');
      out.push('<text class="axis" x="' + (W - 2) + '" y="' + (y - 5).toFixed(1) + '" text-anchor="end">' + fmt0(step * g) + '</text>');
    }
    data.forEach(function (d, i) {
      var x = padX + slot * i + (slot - bw) / 2;
      var h = Math.max(3, (d.value / max) * plotH);
      var y = padT + plotH - h;
      out.push('<rect class="' + (d.value ? 'bar' : 'bar-soft') + '" fill="' + (d.value ? 'url(#' + gid + ')' : '#E7E5FB') + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="7"/>');
      if (opts.values && d.value) {
        out.push('<text class="val" x="' + (x + bw / 2).toFixed(1) + '" y="' + (y - 7).toFixed(1) + '" text-anchor="middle">' + fmt0(d.value) + '</text>');
      }
      var every = data.length > 9 ? 2 : 1;
      if (i % every === 0 || i === data.length - 1) {
        out.push('<text class="axis" x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(d.label) + '</text>');
      }
    });
    out.push('</svg>');
    el.innerHTML = out.join('');
  }

  /* ---------- تنبيهات المخزون ---------- */
  function alertsList() {
    var out = [], low = [];
    (S.products || []).forEach(function (p) {
      if (p.qty <= 0) out.push(p);
      else if (p.qty <= LOW_QTY) low.push(p);
    });
    out.sort(function (a, b) { return a.qty - b.qty; });
    low.sort(function (a, b) { return a.qty - b.qty; });
    return { out: out, low: low };
  }

  function updateBell() {
    var dot = $('#bell-dot');
    if (!dot) return;
    var a = alertsList(), n = a.out.length + a.low.length;
    dot.hidden = n === 0;
    dot.textContent = n > 99 ? '99+' : String(n);
    dot.className = 'bell-dot' + (a.out.length ? ' hard' : '');
  }

  function renderAlerts() {
    var pop = $('#alert-pop');
    if (!pop) return;
    var a = alertsList();
    if (!a.out.length && !a.low.length) {
      pop.innerHTML = '<div class="ap-head"><b>تنبيهات المخزون</b></div><div class="ap-empty">المخزون تمام — مفيش أصناف ناقصة</div>';
      return;
    }
    var rows = '';
    a.out.forEach(function (p) {
      rows += '<button class="ap-row" type="button" data-stock="out"><div class="ap-name"><b>' + esc(p.name) + '</b><span>' + esc(p.cat) + '</span></div>' +
        '<span class="badge out">خلص</span></button>';
    });
    a.low.forEach(function (p) {
      rows += '<button class="ap-row" type="button" data-stock="low"><div class="ap-name"><b>' + esc(p.name) + '</b><span>' + esc(p.cat) + '</span></div>' +
        '<span class="badge warn">باقي ' + p.qty + '</span></button>';
    });
    var foot = '';
    if (a.out.length) foot += '<button class="btn btn-soft" type="button" data-stock="out">خلص (' + a.out.length + ')</button>';
    if (a.low.length) foot += '<button class="btn btn-soft" type="button" data-stock="low">قرب يخلص (' + a.low.length + ')</button>';
    pop.innerHTML = '<div class="ap-head"><b>تنبيهات المخزون</b><span>' + (a.out.length + a.low.length) + ' صنف محتاج متابعة</span></div>' +
      rows + (foot ? '<div class="ap-foot">' + foot + '</div>' : '');
  }

  function toggleAlerts(force) {
    var pop = $('#alert-pop');
    if (!pop) return;
    var show = force === undefined ? pop.hidden : force;
    if (show) { renderAlerts(); pop.hidden = false; } else { pop.hidden = true; }
  }

  /* ---------- التنقل ---------- */
  function go(name) {
    S.screen = name;
    $$('.screen').forEach(function (s) { s.classList.toggle('active', s.id === 'screen-' + name); });
    $$('.nav-item').forEach(function (b) { b.classList.toggle('active', b.dataset.go === name); });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toggleAlerts(false);
    updateBell();
    if (name === 'home') renderHome();
    if (name === 'pos') { renderPos(); setTimeout(function () { focusScan(); }, 60); }
    if (name === 'stock') renderStock();
    if (name === 'reports') renderReports();
  }

  /* ---------- الرئيسية ---------- */
  function renderHome() {
    var now = new Date();
    $('#home-date').textContent = dateStr(now);
    var today = S.invoices.filter(function (v) { return sameDay(v.ts, now); });
    var sales = today.reduce(function (s, v) { return s + v.total; }, 0);
    var avg = today.length ? sales / today.length : 0;
    var low = S.products.filter(function (p) { return p.qty <= 5; });
    var out = S.products.filter(function (p) { return p.qty <= 0; });

    $('#home-stats').innerHTML = [
      statCard('مبيعات النهاردة', fmt(sales), 'hero', ICON.cash, today.length + ' فاتورة'),
      statCard('عدد الفواتير', fmt0(today.length), '', ICON.receipt, 'النهاردة'),
      statCard('متوسط الفاتورة', fmt(avg), '', ICON.trend, 'لكل فاتورة'),
      statCard('قيمة المخزون', fmt(stockValue()), '', ICON.box, S.products.length + ' صنف')
    ].join('');

    var days = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      var v = S.invoices.filter(function (x) { return sameDay(x.ts, d); }).reduce(function (s, x) { return s + x.total; }, 0);
      days.push({ label: i === 0 ? 'النهاردة' : weekdayShort(d), value: v });
    }
    bars($('#home-chart'), days, { values: true, height: 210 });
    $('#home-week-total').textContent = 'الإجمالي ' + fmt(days.reduce(function (s, d) { return s + d.value; }, 0));

    var lowSorted = low.slice().sort(function (a, b) { return a.qty - b.qty; }).slice(0, 6);
    $('#home-low').innerHTML = lowSorted.length ? lowSorted.map(function (p) {
      var cls = p.qty <= 0 ? 'out' : 'warn';
      var txt = p.qty <= 0 ? 'خلص' : 'باقي ' + p.qty;
      return '<div class="low-row"><div class="low-name"><b>' + esc(p.name) + '</b><span>' + esc(p.cat) + '</span></div><span class="badge ' + cls + '">' + txt + '</span></div>';
    }).join('') : '<div class="empty">كل الأصناف متوفرة 👌</div>';

    var last = S.invoices.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 6);
    $('#home-inv-count').textContent = today.length ? 'النهاردة ' + today.length + ' فاتورة' : '';
    $('#home-invoices').innerHTML = last.length ? '<table class="tbl"><thead><tr><th>الفاتورة</th><th>الوقت</th><th>الأصناف</th><th>الدفع</th><th>الإجمالي</th><th></th></tr></thead><tbody>' +
      last.map(function (v) {
        return '<tr><td class="name">#' + v.no + '</td><td class="muted">' + (sameDay(v.ts, now) ? timeStr(v.ts) : shortDate(v.ts) + ' · ' + timeStr(v.ts)) + '</td><td>' + v.items.length + ' صنف</td><td><span class="badge pay">' + payName(v.pay) + '</span></td><td class="money">' + fmt(v.total) + '</td><td class="actions"><button class="icon-btn" data-view="' + v.id + '" title="عرض">' + ICON.receipt + '</button></td></tr>';
      }).join('') + '</tbody></table>' : '<div class="empty">مفيش فواتير بعد</div>';
  }

  function statCard(label, val, cls, icon, sub) {
    return '<div class="stat ' + (cls || '') + '"><div class="stat-top"><span class="stat-label">' + label + '</span><span class="stat-ico">' + icon + '</span></div><div class="stat-val num">' + val + '</div>' + (sub ? '<div class="stat-sub">' + sub + '</div>' : '') + '</div>';
  }
  function payName(p) { return p === 'wallet' ? 'محفظة' : p === 'credit' ? 'آجل' : 'كاش'; }

  /* ---------- البيع ---------- */
  function renderPos() {
    $('#pos-invno').textContent = 'فاتورة #' + S.seq;
    var cats = ['الكل'];
    S.products.forEach(function (p) { if (cats.indexOf(p.cat) < 0) cats.push(p.cat); });
    $('#pos-cats').innerHTML = cats.map(function (c) {
      return '<button class="chip' + (S.posCat === c ? ' active' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('');
    renderProducts();
    renderCart();
  }

  function renderProducts() {
    var q = S.posQ.trim().toLowerCase();
    var list = S.products.filter(function (p) {
      var okCat = S.posCat === 'الكل' || p.cat === S.posCat;
      var okQ = !q || p.name.toLowerCase().indexOf(q) >= 0 || (p.barcode || '').indexOf(q) >= 0;
      return okCat && okQ;
    });
    var el = $('#pos-grid');
    if (!list.length) { el.innerHTML = '<div class="empty" style="grid-column:1/-1">مفيش صنف بالاسم ده. تقدر تضيفه من المخزون.</div>'; return; }
    el.innerHTML = list.map(function (p) {
      var dis = p.qty <= 0;
      return '<button class="p-tile' + (dis ? ' disabled' : '') + '" data-add="' + p.id + '" ' + (dis ? 'aria-disabled="true"' : '') + '>' +
        '<span class="plus">+</span>' +
        '<span class="p-cat">' + esc(p.cat) + '</span>' +
        '<span class="p-name">' + esc(p.name) + '</span>' +
        '<span class="p-foot"><span class="p-price num">' + fmt0(p.sell) + ' ج.م</span><span class="p-qty">' + (dis ? 'خلص' : 'متاح ' + p.qty) + '</span></span>' +
        '</button>';
    }).join('');
  }

  function cartTotals() {
    var count = 0, total = 0;
    S.cart.forEach(function (c) {
      var p = byId(c.id); if (!p) return;
      count += c.qty; total += p.sell * c.qty;
    });
    return { count: count, total: n2(total) };
  }

  function renderCart() {
    var el = $('#cart-items');
    if (!S.cart.length) {
      el.innerHTML = '<div class="cart-empty">' + ICON.cart + '<div>الفاتورة فاضية<br><small>امسح باركود أو اضغط على صنف</small></div></div>';
    } else {
      el.innerHTML = S.cart.map(function (c) {
        var p = byId(c.id); if (!p) return '';
        return '<div class="cart-row">' +
          '<div class="ci-main"><div class="ci-name">' + esc(p.name) + '</div><div class="ci-price num">' + fmt0(p.sell) + ' ج.م × ' + c.qty + '</div></div>' +
          '<div class="qty"><button data-q="-" data-id="' + p.id + '">−</button><span class="num">' + c.qty + '</span><button data-q="+" data-id="' + p.id + '">+</button></div>' +
          '<div class="ci-total num">' + fmt0(p.sell * c.qty) + '</div>' +
          '</div>';
      }).join('');
    }
    var t = cartTotals();
    $('#cart-count').textContent = t.count;
    $('#cart-total').textContent = fmt(t.total);
    $('#btn-checkout').textContent = S.cart.length ? 'إتمام البيع · ' + fmt(t.total) : 'إتمام البيع';
  }

  /* ---------- المخزون ---------- */
  function stockStatus(p) {
    if (p.qty <= 0) return { cls: 'out', txt: 'خلص' };
    if (p.qty <= 5) return { cls: 'warn', txt: 'قرب يخلص' };
    return { cls: 'ok', txt: 'متوفر' };
  }

  function renderStock() {
    var low = S.products.filter(function (p) { return p.qty > 0 && p.qty <= 5; }).length;
    var out = S.products.filter(function (p) { return p.qty <= 0; }).length;
    $('#stock-sub').textContent = S.products.length + ' صنف · ' + low + ' قرب يخلص · ' + out + ' خلص';
    var q = S.stockQ.trim().toLowerCase();
    var list = S.products.filter(function (p) {
      var okF = S.stockFilter === 'all' || (S.stockFilter === 'low' && p.qty > 0 && p.qty <= 5) || (S.stockFilter === 'out' && p.qty <= 0);
      var okQ = !q || p.name.toLowerCase().indexOf(q) >= 0 || (p.barcode || '').indexOf(q) >= 0;
      return okF && okQ;
    }).slice().sort(function (a, b) { return a.qty - b.qty; });

    var el = $('#stock-table');
    if (!list.length) { el.innerHTML = '<div class="empty">مفيش أصناف مطابقة</div>'; return; }
    el.innerHTML = '<table class="tbl"><thead><tr><th>الصنف</th><th>الباركود</th><th>الكمية</th><th>سعر الشراء</th><th>سعر البيع</th><th>ربح الوحدة</th><th>الحالة</th><th></th></tr></thead><tbody>' +
      list.map(function (p) {
        var st = stockStatus(p);
        return '<tr><td class="name">' + esc(p.name) + '<span class="sub">' + esc(p.cat) + '</span></td>' +
          '<td class="muted num">' + esc(p.barcode) + '</td>' +
          '<td class="num"><b>' + p.qty + '</b></td>' +
          '<td class="num">' + fmt0(p.buy) + '</td>' +
          '<td class="num">' + fmt0(p.sell) + '</td>' +
          '<td class="num" style="color:var(--green);font-weight:700">' + fmt0(p.sell - p.buy) + '</td>' +
          '<td><span class="badge ' + st.cls + '">' + st.txt + '</span></td>' +
          '<td class="actions"><button class="icon-btn" data-edit="' + p.id + '" title="تعديل">' + ICON.edit + '</button><button class="icon-btn" data-del="' + p.id + '" title="حذف">' + ICON.trash + '</button></td></tr>';
      }).join('') + '</tbody></table>';
  }

  /* ---------- التقارير ---------- */
  function renderReports() {
    var now = new Date();
    var mStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    var monthInv = S.invoices.filter(function (v) { return v.ts >= mStart; });
    var sales = monthInv.reduce(function (s, v) { return s + v.total; }, 0);
    var profit = monthInv.reduce(function (s, v) { return s + v.profit; }, 0);
    $('#rep-month').textContent = now.toLocaleDateString('ar-EG-u-nu-latn', { month: 'long', year: 'numeric' });

    $('#rep-stats').innerHTML = [
      statCard('مبيعات الشهر', fmt(sales), 'hero', ICON.cash, monthInv.length + ' فاتورة'),
      statCard('الأرباح', fmt(profit), '', ICON.trend, 'من الفواتير'),
      statCard('عدد الفواتير', fmt0(monthInv.length), '', ICON.receipt, 'هذا الشهر'),
      statCard('متوسط الفاتورة', fmt(monthInv.length ? sales / monthInv.length : 0), '', ICON.box, 'لكل فاتورة')
    ].join('');

    var days = [];
    for (var i = 13; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      var v = S.invoices.filter(function (x) { return sameDay(x.ts, d); }).reduce(function (s, x) { return s + x.total; }, 0);
      days.push({ label: weekdayShort(d) + ' ' + new Date(d).getDate(), value: v });
    }
    bars($('#rep-chart'), days, { height: 210 });
    $('#rep-14').textContent = 'الإجمالي ' + fmt(days.reduce(function (s, d) { return s + d.value; }, 0));

    var pays = { cash: 0, wallet: 0, credit: 0 };
    monthInv.forEach(function (v) { pays[v.pay] = (pays[v.pay] || 0) + v.total; });
    var pMax = Math.max(pays.cash, pays.wallet, pays.credit, 1);
    $('#rep-pay').innerHTML = ['cash', 'wallet', 'credit'].map(function (k) {
      return '<div class="pay-row"><span class="pr-name">' + payName(k) + '</span><div class="pay-bar"><i style="width:' + ((pays[k] / pMax) * 100).toFixed(1) + '%"></i></div><span class="pr-val">' + fmt(pays[k]) + '</span></div>';
    }).join('');

    var sold = {};
    monthInv.forEach(function (v) {
      v.items.forEach(function (it) {
        if (!sold[it.id]) sold[it.id] = { name: it.name, qty: 0, total: 0 };
        sold[it.id].qty += it.qty;
        sold[it.id].total += it.price * it.qty;
      });
    });
    var top = Object.keys(sold).map(function (k) { return sold[k]; }).sort(function (a, b) { return b.qty - a.qty; }).slice(0, 7);
    $('#rep-top').innerHTML = top.length ? top.map(function (t, i) {
      return '<div class="top-row"><span class="top-rank">' + (i + 1) + '</span><span class="top-name">' + esc(t.name) + '</span><span class="top-qty">' + t.qty + ' وحدة</span></div>';
    }).join('') : '<div class="empty">مفيش مبيعات هذا الشهر</div>';

    var recent = monthInv.slice().sort(function (a, b) { return b.ts - a.ts; }).slice(0, 8);
    $('#rep-inv-count').textContent = monthInv.length + ' فاتورة';
    $('#rep-invoices').innerHTML = recent.length ? '<table class="tbl"><thead><tr><th>الفاتورة</th><th>التاريخ</th><th>الإجمالي</th><th></th></tr></thead><tbody>' +
      recent.map(function (v) {
        return '<tr><td class="name">#' + v.no + '</td><td class="muted">' + shortDate(v.ts) + ' · ' + timeStr(v.ts) + '</td><td class="money">' + fmt(v.total) + '</td><td class="actions"><button class="icon-btn" data-view="' + v.id + '" title="عرض">' + ICON.receipt + '</button></td></tr>';
      }).join('') + '</tbody></table>' : '<div class="empty">مفيش فواتير هذا الشهر</div>';
  }

  /* ---------- السلة ---------- */
  function cartQty(id) {
    var c = S.cart.filter(function (x) { return x.id === id; })[0];
    return c ? c.qty : 0;
  }

  function addToCart(id, qty) {
    qty = qty || 1;
    var p = byId(id);
    if (!p) return false;
    if (p.qty <= 0) { toast('«' + p.name + '» خلص من المخزون', 'err'); return false; }
    var have = cartQty(id);
    if (have + qty > p.qty) { toast('المتاح من «' + p.name + '» ' + p.qty + ' بس', 'err'); return false; }
    if (have) { S.cart.filter(function (x) { return x.id === id; })[0].qty += qty; }
    else S.cart.push({ id: id, qty: qty });
    renderCart();
    return true;
  }

  function setQty(id, qty) {
    var p = byId(id);
    var c = S.cart.filter(function (x) { return x.id === id; })[0];
    if (!p || !c) return;
    if (qty <= 0) { S.cart = S.cart.filter(function (x) { return x.id !== id; }); }
    else if (qty > p.qty) { toast('المتاح ' + p.qty + ' بس', 'err'); c.qty = p.qty; }
    else c.qty = qty;
    renderCart();
  }

  function handleBarcode(code) {
    code = String(code || '').trim();
    if (!code) return;
    var p = byBarcode(code);
    if (p) {
      if (addToCart(p.id)) toast('اتضاف: ' + p.name, 'ok');
      focusScan();
      return;
    }
    var byName = S.products.filter(function (x) { return x.name.trim() === code; })[0];
    if (byName) { addToCart(byName.id); focusScan(); return; }
    toast('الباركود ' + code + ' مش موجود', 'err', {
      action: 'إضافة صنف',
      fn: function () { openProductModal(null, code); }
    });
    focusScan();
  }

  function focusScan() {
    if (S.screen !== 'pos') return;
    if ($('#modal-root').children.length) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
    var el = $('#barcode-input');
    if (el && document.activeElement !== el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
  }

  /* ---------- إتمام البيع ---------- */
  function checkout() {
    if (!S.cart.length) { toast('الفاتورة فاضية — امسح صنف الأول', 'err'); return; }
    var items = [], total = 0, profit = 0, bad = null;
    S.cart.forEach(function (c) {
      var p = byId(c.id);
      if (!p) return;
      if (p.qty < c.qty) { bad = p; return; }
      items.push({ id: p.id, name: p.name, price: p.sell, buy: p.buy, qty: c.qty });
      total += p.sell * c.qty;
      profit += (p.sell - p.buy) * c.qty;
    });
    if (bad) { toast('المخزون مش كافي في «' + bad.name + '»', 'err'); return; }
    if (!items.length) return;
    var crossed = [];
    items.forEach(function (it) {
      var p = byId(it.id);
      var before = p.qty;
      p.qty = Math.max(0, p.qty - it.qty);
      if (before > 0 && p.qty <= 0) crossed.push({ p: p, kind: 'out' });
      else if (before > LOW_QTY && p.qty <= LOW_QTY) crossed.push({ p: p, kind: 'low' });
    });
    var inv = { id: 'inv' + S.seq, no: S.seq, ts: Date.now(), items: items, total: n2(total), profit: n2(profit), pay: S.pay };
    S.seq += 1;
    S.invoices.push(inv);
    save();
    S.cart = [];
    renderPos();
    renderCart();
    showReceipt(inv);
    crossed.forEach(function (c) {
      if (c.kind === 'out') toast('خلص من «' + c.p.name + '» — ضيفه للطلب', 'err');
      else toast('«' + c.p.name + '» قرب يخلص — باقي ' + c.p.qty, '');
    });
  }

  /* ---------- الإيصال ---------- */
  function receiptHtml(inv) {
    var lines = inv.items.map(function (it) {
      return '<div class="r-line"><span class="rn">' + esc(it.name) + ' <span class="rq">× ' + it.qty + '</span></span><span class="num">' + fmt0(it.price * it.qty) + '</span></div>';
    }).join('');
    return '<div class="receipt" id="receipt-print">' +
      '<div class="receipt-head"><b>دكان</b><span>فاتورة بيع</span></div>' +
      '<div class="receipt-meta"><span>فاتورة #' + inv.no + '</span><span>' + shortDate(inv.ts) + ' · ' + timeStr(inv.ts) + '</span></div>' +
      '<div style="padding:6px 0">' + lines + '</div>' +
      '<div class="r-total"><span>الإجمالي</span><b class="num">' + fmt(inv.total) + '</b></div>' +
      '<div class="receipt-meta" style="border-top:1px dashed #D9DCEA;border-bottom:0;padding-top:10px"><span>طريقة الدفع</span><span>' + payName(inv.pay) + '</span></div>' +
      '<div class="receipt-foot">شكرًا لتعاملكم معنا · الفاتورة محفوظة في البرنامج</div>' +
      '</div>';
  }

  function receiptText(inv) {
    var t = ['*فاتورة #' + inv.no + '*', shortDate(inv.ts) + ' · ' + timeStr(inv.ts), ''];
    inv.items.forEach(function (it) { t.push(it.name + ' × ' + it.qty + ' = ' + fmt0(it.price * it.qty) + ' ج.م'); });
    t.push('', 'الإجمالي: ' + fmt(inv.total), 'الدفع: ' + payName(inv.pay));
    return t.join('\n');
  }

  function showReceipt(inv) {
    openModal(
      '<div class="modal-head"><div><h3><span style="color:var(--green)">✓</span> تم البيع</h3><p>فاتورة #' + inv.no + ' اتحفظت والمخزون اتخصم</p></div><button class="close-x" data-close>' + ICON.x + '</button></div>' +
      '<div class="modal-body">' + receiptHtml(inv) +
      '<div class="receipt-actions">' +
      '<button class="btn btn-soft" data-print>' + ICON.print + ' طباعة</button>' +
      '<button class="btn btn-soft" data-wa>واتساب</button>' +
      '</div>' +
      '<div class="modal-actions"><button class="btn btn-primary btn-block" data-new>فاتورة جديدة</button></div>' +
      '<div class="hint" style="text-align:center">الفاتورة ظاهرة في الرئيسية والتقارير فورًا</div>' +
      '</div>'
    );
    var root = $('#modal-root');
    root.querySelector('[data-print]').onclick = function () { window.print(); };
    root.querySelector('[data-wa]').onclick = function () {
      var url = 'https://wa.me/?text=' + encodeURIComponent(receiptText(inv));
      window.open(url, '_blank');
    };
    root.querySelector('[data-new]').onclick = function () { closeModal(); go('pos'); };
  }

  /* ---------- نافذة الصنف ---------- */
  function openProductModal(id, presetBarcode) {
    var p = id ? byId(id) : null;
    var cats = [];
    S.products.forEach(function (x) { if (cats.indexOf(x.cat) < 0) cats.push(x.cat); });
    openModal(
      '<div class="modal-head"><div><h3>' + (p ? 'تعديل صنف' : 'إضافة صنف') + '</h3><p>' + (p ? esc(p.name) : 'اكتب بيانات الصنف') + '</p></div><button class="close-x" data-close>' + ICON.x + '</button></div>' +
      '<div class="modal-body"><div class="form-grid">' +
      '<div class="full"><label class="lbl">اسم الصنف</label><input class="inp" id="f-name" value="' + esc(p ? p.name : '') + '" placeholder="مثال: أرز مصري ١ كجم"></div>' +
      '<div class="full"><label class="lbl">الباركود</label><input class="inp num" id="f-code" value="' + esc(p ? p.barcode : (presetBarcode || '')) + '" placeholder="امسحه بالسكانر أو اكتبه"></div>' +
      '<div><label class="lbl">القسم</label><input class="inp" id="f-cat" value="' + esc(p ? p.cat : (cats[0] || 'بقالة')) + '" list="cats-list"><datalist id="cats-list">' + cats.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></div>' +
      '<div><label class="lbl">الكمية</label><input class="inp num" id="f-qty" type="number" min="0" value="' + (p ? p.qty : 0) + '"></div>' +
      '<div><label class="lbl">سعر الشراء</label><input class="inp num" id="f-buy" type="number" min="0" step="0.5" value="' + (p ? p.buy : '') + '"></div>' +
      '<div><label class="lbl">سعر البيع</label><input class="inp num" id="f-sell" type="number" min="0" step="0.5" value="' + (p ? p.sell : '') + '"></div>' +
      '</div>' +
      '<div class="modal-actions"><button class="btn btn-primary" id="f-save">حفظ</button><button class="btn btn-soft" data-close>إلغاء</button></div>' +
      '</div>'
    );
    setTimeout(function () { var f = $('#f-name'); if (f) f.focus(); }, 50);
    $('#f-save').onclick = function () {
      var name = $('#f-name').value.trim();
      var code = $('#f-code').value.trim();
      var cat = $('#f-cat').value.trim() || 'عام';
      var qty = Math.max(0, Math.round(Number($('#f-qty').value) || 0));
      var buy = Math.max(0, Number($('#f-buy').value) || 0);
      var sell = Math.max(0, Number($('#f-sell').value) || 0);
      if (!name) { toast('اكتب اسم الصنف', 'err'); return; }
      if (!sell) { toast('اكتب سعر البيع', 'err'); return; }
      if (code) {
        var dup = S.products.filter(function (x) { return x.barcode === code && (!p || x.id !== p.id); })[0];
        if (dup) { toast('الباركود مستخدم في «' + dup.name + '»', 'err'); return; }
      }
      if (p) {
        p.name = name; p.barcode = code; p.cat = cat; p.qty = qty; p.buy = buy; p.sell = sell;
        toast('اتعدل: ' + name, 'ok');
      } else {
        S.products.push({ id: uid(), name: name, barcode: code, cat: cat, qty: qty, buy: buy, sell: sell });
        toast('اتضاف: ' + name, 'ok');
      }
      save(); closeModal();
      if (S.screen === 'stock') renderStock();
      if (S.screen === 'pos') { renderPos(); focusScan(); }
      if (S.screen === 'home') renderHome();
    };
  }

  function confirmModal(title, text, okLabel, fn) {
    openModal(
      '<div class="modal-head"><div><h3>' + esc(title) + '</h3><p>' + esc(text) + '</p></div><button class="close-x" data-close>' + ICON.x + '</button></div>' +
      '<div class="modal-body"><div class="modal-actions"><button class="btn btn-danger" id="c-ok">' + esc(okLabel) + '</button><button class="btn btn-soft" data-close>إلغاء</button></div></div>'
    );
    $('#c-ok').onclick = function () { closeModal(); fn(); };
  }

  /* ---------- مودال عام ---------- */
  function openModal(html) {
    var root = $('#modal-root');
    root.innerHTML = '<div class="overlay"><div class="modal">' + html + '</div></div>';
    var ov = root.querySelector('.overlay');
    ov.addEventListener('click', function (e) {
      if (e.target === ov) closeModal();
      var c = e.target.closest ? e.target.closest('[data-close]') : null;
      if (c) closeModal();
    });
  }
  function closeModal() { stopCamera(); $('#modal-root').innerHTML = ''; }

  /* ---------- تنبيه ---------- */
  function toast(msg, type, opts) {
    var root = $('#toast-root');
    var el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.innerHTML = '<span>' + esc(msg) + '</span>' + (opts && opts.action ? '<button class="t-act">' + esc(opts.action) + '</button>' : '');
    if (opts && opts.action) {
      el.querySelector('.t-act').onclick = function () { el.remove(); opts.fn(); };
    }
    root.appendChild(el);
    setTimeout(function () { el.style.transition = 'opacity .25s'; el.style.opacity = '0'; setTimeout(function () { el.remove(); }, 260); }, opts && opts.action ? 5200 : 2400);
  }

  /* ---------- المسح بالكاميرا ---------- */
  var cam = { stream: null, reader: null, timer: null };

  function openCamera() {
    openModal(
      '<div class="modal-head"><div><h3>مسح بالكاميرا</h3><p>وجّه كاميرا الموبايل على الباركود</p></div><button class="close-x" data-close>' + ICON.x + '</button></div>' +
      '<div class="modal-body">' +
      '<div class="cam-box"><video id="cam-video" playsinline muted autoplay></video><div class="cam-frame"></div><div class="cam-hint">ثبّت الباركود جوه المربع</div></div>' +
      '<div class="hint" id="cam-status">بجهّز الكاميرا…</div>' +
      '<div class="field" style="margin-top:12px"><input id="cam-manual" placeholder="أو اكتب الباركود واضغط Enter" autocomplete="off"></div>' +
      '</div>'
    );
    var manual = $('#cam-manual');
    manual.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        var v = manual.value.trim();
        if (v) { onCamCode(v); }
      }
    });
    startCamera();
  }

  function startCamera() {
    var video = $('#cam-video');
    var status = $('#cam-status');
    if (!video) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      status.textContent = 'المتصفح ده مش بيدعم الكاميرا. استخدم سكانر الباركود أو اكتب الرقم.';
      return;
    }
    if ('BarcodeDetector' in window) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
        .then(function (stream) {
          cam.stream = stream;
          video.srcObject = stream;
          var pl = video.play(); if (pl && pl.catch) pl.catch(function () {});
          status.textContent = 'الكاميرا شغالة — قرّب الباركود';
          startNativeDetector(video);
        })
        .catch(function (err) {
          status.textContent = 'مش قادر أفتح الكاميرا (' + (err && err.name ? err.name : 'خطأ') + '). اسمح بالكاميرا من إعدادات المتصفح، أو استخدم السكانر.';
        });
      return;
    }
    loadZxing(video, status);
  }

  function startNativeDetector(video) {
    var det;
    try {
      det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'] });
    } catch (e) { det = new window.BarcodeDetector(); }
    function tick() {
      if (!cam.stream) return;
      det.detect(video).then(function (codes) {
        if (codes && codes.length) { onCamCode(codes[0].rawValue); return; }
        cam.timer = setTimeout(tick, 260);
      }).catch(function () { cam.timer = setTimeout(tick, 420); });
    }
    tick();
  }

  function loadZxing(video, status) {
    if (window.ZXing) { useZxing(video, status); return; }
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js';
    s.onload = function () { useZxing(video, status); };
    s.onerror = function () {
      status.textContent = 'مش قادر أحمّل أداة المسح (محتاج إنترنت). استخدم سكانر الباركود أو اكتب الرقم.';
    };
    document.head.appendChild(s);
  }

  function useZxing(video, status) {
    try {
      var reader = new window.ZXing.BrowserMultiFormatReader();
      cam.reader = reader;
      status.textContent = 'الكاميرا شغالة — قرّب الباركود';
      var pr = reader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } } }, video, function (res) {
        if (res) { onCamCode(res.getText()); }
      });
      if (pr && pr.catch) pr.catch(function (err) {
        status.textContent = 'مش قادر أفتح الكاميرا (' + (err && err.name ? err.name : 'خطأ') + '). اسمح بالكاميرا من إعدادات المتصفح، أو استخدم السكانر.';
      });
    } catch (e) {
      status.textContent = 'المسح بالكاميرا مش متاح على الجهاز ده. استخدم السكانر أو اكتب الرقم.';
    }
  }

  function onCamCode(code) {
    stopCamera();
    $('#modal-root').innerHTML = '';
    handleBarcode(code);
  }

  function stopCamera() {
    if (cam.timer) { clearTimeout(cam.timer); cam.timer = null; }
    if (cam.reader) { try { cam.reader.reset(); } catch (e) {} cam.reader = null; }
    if (cam.stream) {
      try { cam.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
      cam.stream = null;
    }
  }

  /* ---------- تصدير ---------- */
  function exportCsv() {
    var rows = [['الصنف', 'القسم', 'الباركود', 'الكمية', 'سعر الشراء', 'سعر البيع', 'ربح الوحدة']];
    S.products.forEach(function (p) { rows.push([p.name, p.cat, p.barcode, p.qty, p.buy, p.sell, p.sell - p.buy]); });
    var csv = '\ufeff' + rows.map(function (r) {
      return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\n');
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'مخزون-دكان.csv';
    document.body.appendChild(a); a.click(); a.remove();
    toast('تم تصدير ملف المخزون', 'ok');
  }

  /* ---------- الأحداث ---------- */
  function bind() {
    document.addEventListener('click', function (e) {
      var t = e.target;
      var bellBtn = t.closest('#btn-alerts');
      if (bellBtn) { toggleAlerts(); return; }

      var stockBtn = t.closest('[data-stock]');
      if (stockBtn) {
        S.stockFilter = stockBtn.dataset.stock;
        S.stockQ = '';
        var qi = $('#stock-q'); if (qi) qi.value = '';
        $$('#stock-filters .chip').forEach(function (b) { b.classList.toggle('active', b.dataset.filter === S.stockFilter); });
        toggleAlerts(false);
        go('stock');
        return;
      }

      var pop = $('#alert-pop');
      if (pop && !pop.hidden && !t.closest('#alert-pop')) { toggleAlerts(false); }

      var goBtn = t.closest('[data-go]');
      if (goBtn) { go(goBtn.dataset.go); return; }

      var cat = t.closest('[data-cat]');
      if (cat) { S.posCat = cat.dataset.cat; renderPos(); return; }

      var add = t.closest('[data-add]');
      if (add) { addToCart(add.dataset.add); focusScan(); return; }

      var q = t.closest('[data-q]');
      if (q) {
        var id = q.dataset.id;
        var cur = cartQty(id);
        setQty(id, q.dataset.q === '+' ? cur + 1 : cur - 1);
        return;
      }

      var pay = t.closest('[data-pay]');
      if (pay) {
        S.pay = pay.dataset.pay;
        $$('#pay-methods button').forEach(function (b) { b.classList.toggle('active', b === pay); });
        return;
      }

      var filter = t.closest('[data-filter]');
      if (filter) {
        S.stockFilter = filter.dataset.filter;
        $$('#stock-filters .chip').forEach(function (b) { b.classList.toggle('active', b === filter); });
        renderStock();
        return;
      }

      var ed = t.closest('[data-edit]');
      if (ed) { openProductModal(ed.dataset.edit); return; }

      var del = t.closest('[data-del]');
      if (del) {
        var p = byId(del.dataset.del);
        if (!p) return;
        confirmModal('حذف صنف', 'هتحذف «' + p.name + '» من المخزون نهائيًا.', 'حذف', function () {
          S.products = S.products.filter(function (x) { return x.id !== p.id; });
          S.cart = S.cart.filter(function (c) { return c.id !== p.id; });
          save(); renderStock(); renderCart(); toast('اتحذف: ' + p.name, 'ok');
        });
        return;
      }

      var view = t.closest('[data-view]');
      if (view) {
        var inv = S.invoices.filter(function (v) { return v.id === view.dataset.view; })[0];
        if (inv) showReceipt(inv);
        return;
      }
    });

    $('#btn-camera').onclick = openCamera;
    $('#btn-checkout').onclick = checkout;
    $('#btn-clear-cart').onclick = function () {
      if (!S.cart.length) return;
      S.cart = []; renderCart(); toast('اتفرغت الفاتورة');
    };
    $('#pos-search').addEventListener('input', function (e) { S.posQ = e.target.value; renderProducts(); });
    $('#stock-search').addEventListener('input', function (e) { S.stockQ = e.target.value; renderStock(); });
    $('#btn-add-product').onclick = function () { openProductModal(null, ''); };
    $('#btn-export').onclick = exportCsv;
    $('#btn-reset').onclick = function () {
      confirmModal('إعادة تعيين البيانات', 'كل الأصناف والفواتير هترجع للبيانات التجريبية الأصلية.', 'إعادة التعيين', function () {
        try { localStorage.removeItem(KEY); } catch (e) {}
        load(); S.cart = []; renderHome(); renderPos(); renderStock(); renderReports(); updateBell();
        toast('رجعت البيانات التجريبية', 'ok');
      });
    };

    /* سكانر الباركود: بيشتغل زي الكيبورد — بيكتب الرقم وبيدوس Enter */
    var buf = '', lastT = 0, allFast = true;
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') toggleAlerts(false);
      var t = e.target;
      var tag = (t.tagName || '').toLowerCase();
      var isScanInput = t.id === 'barcode-input';

      if (e.key === 'Enter') {
        if (isScanInput) {
          e.preventDefault();
          var v = t.value.trim();
          t.value = '';
          if (v) handleBarcode(v);
          return;
        }
        if (buf.length >= 5 && allFast) {
          e.preventDefault();
          var code = buf; buf = ''; allFast = true; lastT = 0;
          if (S.screen !== 'pos') go('pos');
          handleBarcode(code);
          return;
        }
        buf = ''; allFast = true; lastT = 0;
        return;
      }
      if (e.key && e.key.length === 1 && /[0-9A-Za-z\-]/.test(e.key)) {
        var now = Date.now();
        var gap = lastT ? now - lastT : 0;
        if (gap > 140) { buf = ''; allFast = true; gap = 0; }
        if (gap > 70) allFast = false;
        lastT = now;
        buf += e.key;
        if (buf.length > 40) { buf = buf.slice(-40); }
      } else if (e.key === 'Escape') {
        closeModal();
      }
    });

    /* رجّع المؤشر لخانة الباركود في شاشة البيع (على الكمبيوتر بس) */
    setInterval(function () {
      if (S.screen !== 'pos') return;
      if ($('#modal-root').children.length) return;
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;
      var a = document.activeElement;
      if (!a || a === document.body) focusScan();
    }, 1800);
  }

  /* ---------- تشغيل ---------- */
  function boot() {
    load();
    bind();
    renderHome();
    renderPos();
    renderStock();
    renderReports();
    go('home');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* للتجربة الآلية */
  window.Dokan = {
    state: S, go: go, addToCart: addToCart, handleBarcode: handleBarcode, checkout: checkout,
    setQty: setQty, save: save, load: load, fmt: fmt, totals: cartTotals,
    alerts: alertsList, toggleAlerts: toggleAlerts, updateBell: updateBell
  };
})();
