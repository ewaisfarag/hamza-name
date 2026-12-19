(function () {
  'use strict';
  var LS = 'hamza_state_v1';
  var DEFAULT = { stars: 0, acts: {}, letters: {}, gallery: [], listens: 0, names: 0, settings: { voice: true, sfx: true, guide: true } };
  var state = loadState();
  var nav = 0;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function loadState() {
    try {
      var raw = localStorage.getItem(LS);
      if (!raw) return clone(DEFAULT);
      var s = JSON.parse(raw);
      var out = clone(DEFAULT);
      for (var k in s) if (s.hasOwnProperty(k)) out[k] = s[k];
      out.settings = Object.assign(clone(DEFAULT.settings), s.settings || {});
      return out;
    } catch (e) { return clone(DEFAULT); }
  }
  function saveState() { try { localStorage.setItem(LS, JSON.stringify(state)); } catch (e) {} }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var view = $('#view');
  var PRAISE = ['برافو يا حمزة!', 'إنت بطل يا حمزة!', 'أحسنت يا حمزة!', 'عاش يا حمزة!', 'شاطر قوي يا حمزة!'];
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  function ar(v) { return String(v).replace(/[0-9]/g, function (d) { return AR_DIGITS.charAt(+d); }); }
  /* الرقم ٥ في الخط ده بيتشبه بالصفر، فعدد المرات بنكتبه بالكلام */
  var CNT = ['', '', '', 'تلات', 'أربع', 'خمس', 'ست', 'سبع', 'تمن', 'تسع'];
  var ONES = ['', 'واحد', 'اتنين', 'تلاتة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'تمانية', 'تسعة'];
  var TEENS = ['عشرة', 'حداشر', 'اتناشر', 'تلاتاشر', 'أربعتاشر', 'خمستاشر', 'ستاشر', 'سبعتاشر', 'تمنتاشر', 'تسعتاشر'];
  var TENS = ['', 'عشرة', 'عشرين', 'تلاتين', 'أربعين', 'خمسين', 'ستين', 'سبعين', 'تمانين', 'تسعين'];
  function arWords(n) {
    n = Math.round(n);
    if (n <= 0) return 'صفر';
    if (n < 10) return ONES[n];
    if (n < 20) return TEENS[n - 10];
    if (n < 100) {
      var t = Math.floor(n / 10), o = n % 10;
      return o ? ONES[o] + ' و' + TENS[t] : TENS[t];
    }
    return 'أكتر من تسعين';
  }
  function timesWord(n) {
    if (n <= 0) return 'ولا مرة';
    if (n === 1) return 'مرة واحدة';
    if (n === 2) return 'مرتين';
    if (n < 10) return CNT[n] + ' مرات';
    if (n === 10) return 'عشر مرات';
    return arWords(n) + ' مرة';
  }
  function starsPhrase(n) {
    if (n === 1) return 'نجمة واحدة';
    if (n === 2) return 'نجمتين';
    if (n >= 3 && n <= 10) return ar(n) + ' نجوم';
    return ar(n) + ' نجمة';
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function byId(id) { for (var i = 0; i < HAMZA.letters.length; i++) if (HAMZA.letters[i].id === id) return HAMZA.letters[i]; return null; }

  /* شكل الحرف المرسوم (نفس المسار اللي الطفل بيمشي عليه) */
  var _bboxCache = {};
  function letterBBox(L) {
    if (_bboxCache[L.id]) return _bboxCache[L.id];
    var ns = 'http://www.w3.org/2000/svg';
    var tmp = document.createElementNS(ns, 'svg');
    tmp.setAttribute('width', '10'); tmp.setAttribute('height', '10');
    tmp.style.position = 'fixed'; tmp.style.left = '-9999px'; tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    if (L.outline) {
      var op = document.createElementNS(ns, 'path');
      op.setAttribute('d', L.outline); tmp.appendChild(op);
      try {
        var ob = op.getBBox();
        if (ob && ob.width) { minX = ob.x; minY = ob.y; maxX = ob.x + ob.width; maxY = ob.y + ob.height; }
      } catch (e) {}
    }
    L.strokes.forEach(function (d) {
      var pth = document.createElementNS(ns, 'path');
      pth.setAttribute('d', d); tmp.appendChild(pth);
      var len = 0; try { len = pth.getTotalLength(); } catch (e) { len = 0; }
      var n = Math.max(24, Math.round(len));
      for (var i = 0; i <= n; i++) {
        var q = pth.getPointAtLength(len * i / n);
        if (q.x < minX) minX = q.x; if (q.x > maxX) maxX = q.x;
        if (q.y < minY) minY = q.y; if (q.y > maxY) maxY = q.y;
      }
    });
    (L.dots || []).forEach(function (d) {
      var r = (d.r || 6);
      if (d.x - r < minX) minX = d.x - r; if (d.x + r > maxX) maxX = d.x + r;
      if (d.y - r < minY) minY = d.y - r; if (d.y + r > maxY) maxY = d.y + r;
    });
    tmp.remove();
    var pad = 7;
    _bboxCache[L.id] = { x: minX - pad, y: minY - pad, w: (maxX - minX) + pad * 2, h: (maxY - minY) + pad * 2 };
    return _bboxCache[L.id];
  }
  function letterFig(L, opts) {
    opts = opts || {};
    var bb = letterBBox(L);
    var color = opts.color || 'currentColor';
    var sw = opts.sw || 11;
    var paths = L.outline
      ? '<path d="' + L.outline + '" fill="' + color + '" fill-rule="nonzero"/>'
      : L.strokes.map(function (d) {
          return '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + sw + '" stroke-linecap="round" stroke-linejoin="round"/>';
        }).join('');
    var dots = (L.dots || []).map(function (d) {
      return '<circle cx="' + d.x + '" cy="' + d.y + '" r="' + (d.r || 6) + '" fill="' + color + '"/>';
    }).join('');
    return '<svg class="lfig" viewBox="' + bb.x + ' ' + bb.y + ' ' + bb.w + ' ' + bb.h + '" style="height:' + (opts.height || '1em') + ';width:auto" aria-hidden="true">' + paths + dots + '</svg>';
  }

  function later(fn, ms) { var t = nav; return setTimeout(function () { if (t === nav) fn(); }, ms); }
  function sayLetter(L) { AUDIO.say(AUDIO.letterKey(L.id), L.name); }
  var I = window.svgIcon, M = window.MASCOT;

  function renderStars() { var e = $('#starCount'); if (e) e.textContent = ar(state.stars); }
  function addStar(key) {
    state.stars++;
    if (key) state.acts[key] = (state.acts[key] || 0) + 1;
    saveState(); renderStars(); AUDIO.sfx('star');
  }
  var toastT = null;
  function toast(msg, ms) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, ms || 2000);
  }
  var ccv = $('#confetti'), cctx = ccv.getContext('2d'), parts = [], raf = null;
  function sizeConfetti() { ccv.width = window.innerWidth; ccv.height = window.innerHeight; }
  window.addEventListener('resize', sizeConfetti); sizeConfetti();
  function confetti(n) {
    n = n || 70;
    var colors = ['#ff8a3d', '#ffd166', '#ff6b9d', '#4dabf7', '#2f9e44', '#9c36b5'];
    for (var i = 0; i < n; i++) {
      parts.push({ x: ccv.width * (0.15 + Math.random() * 0.7), y: ccv.height * 0.28 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 9, vy: -6 - Math.random() * 9, g: 0.35, r: 4 + Math.random() * 6,
        c: colors[Math.floor(Math.random() * colors.length)], a: 1, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3 });
    }
    if (!raf) loopConfetti();
  }
  function loopConfetti() {
    cctx.clearRect(0, 0, ccv.width, ccv.height);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.x += p.vx; p.y += p.vy; p.vy += p.g; p.a -= 0.008; p.rot += p.vr;
      if (p.a <= 0 || p.y > ccv.height + 40) { parts.splice(i, 1); continue; }
      cctx.save(); cctx.globalAlpha = Math.max(0, p.a); cctx.translate(p.x, p.y); cctx.rotate(p.rot);
      cctx.fillStyle = p.c; cctx.fillRect(-p.r / 2, -p.r / 2, p.r, p.r * 1.4); cctx.restore();
    }
    if (parts.length) { raf = requestAnimationFrame(loopConfetti); }
    else { cctx.clearRect(0, 0, ccv.width, ccv.height); raf = null; }
  }

  var routes = {};
  function go(name, params) {
    nav++;
    AUDIO.stop();
    var tEl = $('#toast'); if (tEl) tEl.classList.remove('on');
    var fn = routes[name] || routes.home;
    view.innerHTML = '';
    fn(view, params || {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('#btnHome').addEventListener('click', function () { AUDIO.sfx('click'); go('home'); });
  $('#btnSound').addEventListener('click', function () {
    state.settings.voice = !state.settings.voice;
    state.settings.sfx = state.settings.voice;
    AUDIO.enabled = state.settings.voice; AUDIO.sfxOn = state.settings.sfx;
    this.style.opacity = state.settings.voice ? 1 : 0.45;
    saveState();
    if (state.settings.voice) AUDIO.speak('الصوت شغال');
  });

  /* ---------- HOME ---------- */
  routes.home = function (host) {
    var items = [
      ['listen', 'listen', '#ff8a3d', 'اسمع الاسم', 'حمزة… حمزة'],
      ['letters', 'letters', '#4dabf7', 'اتعرف على الحروف', 'ح م ز ة'],
      ['trace', 'pencil', '#9c36b5', 'امشي على النقط', 'حرف حرف'],
      ['build', 'puzzle', '#2f9e44', 'ركّب الاسم', 'بالترتيب'],
      ['write', 'palette', '#ff6b9d', 'اكتب لوحدك', 'أماكن كتير'],
      ['say', 'mic', '#f2691f', 'قول اسمك', 'اسمع نفسك']
    ];
    var cards = items.map(function (it) {
      var done = state.acts[it[0]];
      return '<button class="card' + (done ? ' starred' : '') + '" data-go="' + it[0] + '">' +
        '<span class="badge">' + (done ? I('star') : '') + '</span>' +
        '<span class="ico" style="color:' + it[2] + '">' + I(it[1]) + '</span>' +
        '<span class="name">' + it[3] + '</span>' +
        '<span class="mini">' + it[4] + '</span></button>';
    }).join('');
    host.innerHTML = '<div class="screen">' +
      '<div class="hero" id="heroTap"><div class="word">حمزة</div>' +
      '<div class="hint">' + M + ' اضغط على الاسم تسمعه</div></div>' +
      (state.names ? '<div class="nline home">' + I('star') + ' كتبت اسمك ' + timesWord(state.names) + '</div>' : '') +
      '<div class="cards">' + cards + '</div>' +
      '<button class="card wide' + (state.acts.test ? ' starred' : '') + '" data-go="test" style="margin-top:14px">' +
      '<span class="ico" style="color:#f0a500">' + I('trophy') + '</span>' +
      '<span class="txt"><span class="name">أنا بطل — شهادة حمزة</span>' +
      '<span class="mini">اختبر نفسك وخد شهادة</span></span>' +
      '<span style="font-size:22px">' + (state.acts.test ? I('star') : '') + '</span></button>' +
      '<div class="small" style="margin-top:18px"><button class="tab" id="toParent">' + I('family') + ' للماما وبابا</button></div>' +
      '</div>';
    $$('[data-go]', host).forEach(function (b) {
      b.addEventListener('click', function () { AUDIO.sfx('tap'); go(b.getAttribute('data-go')); });
    });
    $('#heroTap', host).addEventListener('click', function () {
      var w = $('.word', host);
      w.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 700, easing: 'ease-out' });
      AUDIO.say('name', 'حمزة');
    });
    $('#toParent', host).addEventListener('click', function () { AUDIO.sfx('click'); go('parent'); });
  };

  /* ---------- LISTEN ---------- */
  routes.listen = function (host) {
    var chips = HAMZA.letters.map(function (l) { return '<button class="chip" data-lt="' + l.id + '">' + letterFig(l, { height: '38px' }) + '</button>'; }).join('');
    host.innerHTML = '<div class="screen">' +
      '<h1 class="title">اسمع اسمك</h1><p class="sub">حمزة… حمزة… حمزة</p>' +
      '<div class="hero"><div class="word" id="bigWord">حمزة</div>' +
      '<div class="hint">' + M + '</div></div>' +
      '<div class="chips" id="chips">' + chips + '</div>' +
      '<div class="stack" style="margin-top:8px">' +
      '<button class="big-btn" id="playName">' + I('sound') + ' اسمع الاسم</button>' +
      '<div class="row"><button class="big-btn alt" id="chant">' + I('sparkle') + ' غنّي معايا</button>' +
      '<button class="big-btn alt" id="spell">' + I('letters') + ' هجّي الاسم</button></div>' +
      '<button class="big-btn ghost" id="slow">' + I('slow') + ' اسمع الاسم ببطء</button></div>' +
      '<div class="small" id="cnt">اسمع ٣ مرات وخد نجمة ' + I('star') + '</div></div>';

    var word = $('#bigWord', host);
    function pulse() { word.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 620, easing: 'ease-out' }); }
    function listened() {
      state.listens = (state.listens || 0) + 1; saveState();
      if (state.listens === 3) { toast('برافو يا حمزة!'); addStar('listen'); confetti(50); AUDIO.say('bravo', 'برافو يا حمزة'); }
      else if (state.listens > 3 && !state.acts.listen) addStar('listen');
      $('#cnt', host).innerHTML = 'سمعت ' + state.listens + ' مرات ' + I('star');
    }
    $('#playName', host).addEventListener('click', function () { pulse(); AUDIO.say('name', 'حمزة'); listened(); });
    $('#slow', host).addEventListener('click', function () { pulse(); AUDIO.say('name', 'حمزة', { rate: 0.6 }); listened(); });
    $('#chant', host).addEventListener('click', function () {
      var i = 0;
      function beat() { if (i >= 3) { listened(); return; } pulse(); AUDIO.say('name', 'حمزة'); i++; later(beat, 1250); }
      beat();
    });
    $('#spell', host).addEventListener('click', function () {
      var i = 0;
      var cs = $$('#chips .chip', host);
      AUDIO.say('spell', 'حاء، ميم، زاي، تاء مربوطة، حمزة');
      function step() {
        cs.forEach(function (c) { c.classList.remove('active'); });
        if (i >= HAMZA.letters.length) { pulse(); return; }
        cs[i].classList.add('active');
        i++; later(step, 1000);
      }
      step();
    });
    later(function () { AUDIO.say('name', 'حمزة'); }, 350);
    $$('#chips .chip', host).forEach(function (c, i) {
      c.addEventListener('click', function () {
        AUDIO.sfx('tap'); c.classList.add('active');
        sayLetter(HAMZA.letters[i]);
        later(function () { c.classList.remove('active'); }, 700);
      });
    });
  };

  /* ---------- LETTERS ---------- */
  routes.letters = function (host) {
    var idx = 0, visited = {}, qIdx = 0, qOrder = [], qOpts = [];
    function speakCurrent() { sayLetter(HAMZA.letters[idx]); }
    function drawLearn() {
      var L = HAMZA.letters[idx];
      var chips = HAMZA.letters.map(function (l, i) {
        return '<button class="chip' + (i === idx ? ' active' : '') + '" data-i="' + i + '">' + letterFig(l, { height: '36px' }) + '</button>';
      }).join('');
      host.innerHTML = '<div class="screen"><h1 class="title">اتعرف على الحروف</h1>' +
        '<p class="sub">ده حرف ' + L.name + '</p>' +
        '<div class="hero" style="padding:22px 10px"><div style="color:' + L.color + ';line-height:0">' + letterFig(L, { height: '132px', color: L.color }) + '</div>' +
        '<div class="hint">حرف ' + L.name + '</div></div>' +
        '<div class="forms">' + (L.forms||[]).map(function (f) {
          return '<div class="fcard"><div class="fg" style="color:' + L.color + '">' + f.g + '</div>' +
            '<div class="fl">' + f.l + '</div>' + (f.w ? '<div class="fw">' + f.w + '</div>' : '') + '</div>';
        }).join('') + '</div>' +
        (L.formsNote ? '<p class="formsnote">' + L.formsNote + '</p>' : '') +
        '<div class="chips">' + chips + '</div>' +
        '<div class="row"><button class="big-btn alt" id="prev">السابق</button>' +
        '<button class="big-btn" id="play">' + I('sound') + ' اسمعه</button>' +
        '<button class="big-btn alt" id="next">التالي</button></div>' +
        '<button class="big-btn green" id="quiz" style="margin-top:16px">' + I('search') + ' يلا نلعب</button></div>';
      visited[L.id] = true;
      $$('.chip', host).forEach(function (c) {
        c.addEventListener('click', function () { idx = +c.getAttribute('data-i'); AUDIO.sfx('tap'); drawLearn(); speakCurrent(); });
      });
      $('#prev', host).addEventListener('click', function () { idx = (idx + HAMZA.letters.length - 1) % HAMZA.letters.length; AUDIO.sfx('click'); drawLearn(); });
      $('#next', host).addEventListener('click', function () { idx = (idx + 1) % HAMZA.letters.length; AUDIO.sfx('click'); drawLearn(); });
      $('#play', host).addEventListener('click', function () { AUDIO.sfx('tap'); speakCurrent(); });
      $('#quiz', host).addEventListener('click', function () { qIdx = 0; qOrder = HAMZA.order.slice(); qOpts = []; drawQuiz(); });
      if (Object.keys(visited).length === 4 && !state.acts.letters) addStar('letters');
    }
    function drawQuiz() {
      if (qIdx >= qOrder.length) { finishQuiz(); return; }
      var target = byId(qOrder[qIdx]);
      if (!qOpts.length) {
        var others = shuffle(HAMZA.order.filter(function (id) { return id !== target.id; })).slice(0, 2);
        qOpts = shuffle([target.id].concat(others));
      }
      host.innerHTML = '<div class="screen"><h1 class="title">فين حرف ' + target.name + '؟</h1>' +
        '<p class="sub">' + (qIdx + 1) + ' من ' + qOrder.length + '</p>' +
        '<div class="hero" style="padding:14px"><div style="font-size:52px;color:#9c36b5">' + I('search') + '</div></div>' +
        '<div class="quiz-options">' + qOpts.map(function (id) {
          var L = byId(id); return '<button class="quiz-opt" data-id="' + id + '" style="color:' + L.color + '">' + letterFig(L, { height: '62px' }) + '</button>';
        }).join('') + '</div>' +
        '<button class="big-btn ghost" id="hear" style="margin-top:22px">' + I('sound') + ' اسمع الحرف</button></div>';
      AUDIO.say(AUDIO.letterKey(target.id), 'فين حرف ' + target.name);
      $('#hear', host).addEventListener('click', function () { sayLetter(target); });
      $$('.quiz-opt', host).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-id');
          if (id === target.id) {
            b.classList.add('right'); AUDIO.sfx('win'); confetti(35);
            AUDIO.say('correct', 'صح كده، برافو');
            qIdx++; qOpts = [];
            later(drawQuiz, 1100);
          } else {
            b.classList.add('wrong'); AUDIO.sfx('wrong');
            AUDIO.say('tryAgain', 'كمان مرة، إنت تقدر');
            later(function () { b.classList.remove('wrong'); }, 500);
          }
        });
      });
    }
    function finishQuiz() {
      addStar('letters'); confetti(90);
      host.innerHTML = '<div class="screen"><h1 class="title">برافو يا حمزة!</h1>' +
        '<p class="sub">عرفت الحروف الأربعة</p>' +
        '<div class="hero" style="padding:30px 12px"><div style="color:#f0a500">' + I('star') + '</div>' +
        '<div class="word" style="margin-top:8px">حمزة</div></div>' +
        '<div class="stack" style="margin-top:16px">' +
        '<button class="big-btn" id="again">' + I('search') + ' العب تاني</button>' +
        '<button class="big-btn alt" id="toTrace">' + I('pencil') + ' يلا نمشي على النقط</button>' +
        '<button class="big-btn ghost" id="home">' + I('home') + ' الرئيسية</button></div></div>';
      AUDIO.say('bravo', 'برافو يا حمزة، عرفت الحروف');
      $('#again', host).addEventListener('click', function () { qIdx = 0; qOpts = []; qOrder = shuffle(HAMZA.order); drawQuiz(); });
      $('#toTrace', host).addEventListener('click', function () { go('trace'); });
      $('#home', host).addEventListener('click', function () { go('home'); });
    }
    drawLearn();
    later(speakCurrent, 400);
  };

  /* ---------- TRACE ---------- */
  routes.trace = function (host, params) {
    var mode = params.mode === 'word' ? 'word' : 'letter';
    var li = params.letter ? Math.max(0, HAMZA.order.indexOf(params.letter)) : 0;
    var step = 0;
    var board = null;
    function currentLetter() { return mode === 'word' ? byId(HAMZA.order[step]) : HAMZA.letters[li]; }

    function draw() {
      var L = currentLetter();
      var pick2 = HAMZA.letters.map(function (l, i) {
        var done = state.letters[l.id] ? ' done' : '';
        return '<button class="chip' + (i === li && mode === 'letter' ? ' active' : '') + done + '" data-i="' + i + '">' + letterFig(l, { height: '36px' }) + '</button>';
      }).join('');
      host.innerHTML = '<div class="screen">' +
        '<h1 class="title">امشي على النقط</h1>' +
        '<p class="sub">' + (mode === 'word' ? 'نكتب الاسم حرف حرف' : 'امشي بإصبعك على النقط من الأول للآخر') + '</p>' +
        '<div class="trace-top"><button class="model" id="modelBtn" aria-label="اسمع الحرف" style="color:' + L.color + '">' + letterFig(L, { height: '50px' }) + '</button>' +
        '<div class="lbl">' + (mode === 'word' ? 'حرف ' + ar(step + 1) + ' من ' + ar(4) : 'حرف ' + L.name) + '</div></div>' +
        (mode === 'word' ? progRow() : '') +
        '<div class="trace-wrap"><div id="boardHost"></div></div>' +
        '<div class="small" id="stepHint" style="margin:8px 0 2px">' + (L.steps && L.steps[0] ? L.steps[0] : '') + '</div>' +
        '<div class="row"><button class="big-btn alt" id="demo">' + I('eye') + ' شوف الأول</button>' +
        '<button class="big-btn ghost" id="again">' + I('replay') + ' من الأول</button></div>' +
        (mode === 'letter' ? '<div class="chips" id="pick">' + pick2 + '</div>' +
          '<button class="big-btn green" id="wordMode">' + I('sparkle') + ' اكتب الاسم كله</button>'
          : '<button class="big-btn ghost" id="letterMode">' + I('pencil') + ' حرف حرف</button>') +
        '</div>';

      board = new TraceBoard($('#boardHost', host), {
        strokes: L.strokes.map(function (d) { return { d: d, letterId: L.id }; }),
        outline: L.outline,
        dots: L.dots, color: L.color,
        onStroke: function (i) {
          var el = $('#stepHint', host);
          if (el && L.steps && L.steps[i]) el.textContent = L.steps[i];
        },
        onDots: function () { AUDIO.speak('حط النقط'); var el = $('#stepHint', host); if (el) el.textContent = 'حط النقط بالإصبع'; },
        onDone: function () { done(L); }
      });

      $('#modelBtn', host).addEventListener('click', function () { AUDIO.sfx('tap'); sayLetter(L); });
      $('#demo', host).addEventListener('click', function () {
        AUDIO.say('watchFirst', 'شوف الأول');
        later(function () { sayLetter(L); }, 1700);
        board.demo(function () { AUDIO.say('traceDots', 'امشي على النقط بإيدك'); });
      });
      $('#again', host).addEventListener('click', function () { board.reset(); AUDIO.sfx('click'); });
      if (mode === 'letter') {
        $$('#pick .chip', host).forEach(function (c) {
          c.addEventListener('click', function () { li = +c.getAttribute('data-i'); AUDIO.sfx('tap'); draw(); });
        });
        $('#wordMode', host).addEventListener('click', function () { mode = 'word'; step = 0; draw(); });
      } else {
        $('#letterMode', host).addEventListener('click', function () { mode = 'letter'; draw(); });
      }
      later(function () { if (mode === 'word') sayLetter(L); else AUDIO.say('traceDots', 'امشي على النقط بإيدك'); }, 300);
    }

    function progRow() {
      if (mode !== 'word') return '';
      var h = HAMZA.order.map(function (id, i) {
        var L2 = byId(id);
        var cls = i < step ? ' done' : (i === step ? ' on' : '');
        return '<div class="p' + cls + '">' + letterFig(L2, { height: '20px', color: i <= step ? L2.color : '#c9d6e8' }) + '</div>';
      }).join('');
      return '<div class="prog" id="prog">' + h + '</div>';
    }

    /* كارت الانتقال: بعد ما يخلص حرف، يقول اسم اللي بعده ويروح له لوحده */
    function advanceCard(nextL, onGo) {
      var ov = document.createElement('div');
      ov.className = 'nextcard';
      ov.innerHTML = '<div class="nc-card">' +
        '<div class="nc-t">' + pick(PRAISE) + '</div>' +
        '<div class="nc-k">الحرف اللي بعده</div>' +
        '<div class="nc-fig" style="color:' + nextL.color + '">' + letterFig(nextL, { height: '88px' }) + '</div>' +
        '<div class="nc-n">' + nextL.name + '</div>' +
        '<button class="nc-say" id="ncSay">' + I('sound') + ' اسمع تاني</button>' +
        '<div class="nc-h">دوس على الشاشة تكمل</div></div>';
      document.body.appendChild(ov);
      var went = false, myNav = nav, timer = null;
      function go() {
        if (went || myNav !== nav) return;
        went = true;
        if (timer) clearTimeout(timer);
        if (board && board.stopDemo) board.stopDemo();
        ov.classList.add('out');
        setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 240);
        AUDIO.sfx('tap');
        onGo();
      }
      function arm(ms) { if (timer) clearTimeout(timer); timer = setTimeout(go, ms); }
      ov.addEventListener('click', go);
      var sayBtn = $('#ncSay', ov);
      if (sayBtn) {
        sayBtn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          AUDIO.sfx('tap');
          sayLetter(nextL);
          arm(3200);
        });
      }
      setTimeout(function () { if (!went && myNav === nav) sayLetter(nextL); }, 850);
      arm(3000);
    }

    /* احتفال آخر الاسم */
    function celebrate() {
      if (board && board.stopDemo) board.stopDemo();
      state.names = (state.names || 0) + 1; saveState();
      var n = state.names;
      var tier = n >= 5 ? 3 : (n >= 3 ? 2 : 1);
      confetti(tier === 1 ? 160 : (tier === 2 ? 200 : 240));
      later(function () { confetti(tier === 1 ? 120 : 160); }, 750);
      AUDIO.sfx('win');
      addStar('name');
      var row = HAMZA.order.map(function (id) {
        var L2 = byId(id);
        return '<div class="p done">' + letterFig(L2, { height: '22px', color: L2.color }) + '</div>';
      }).join('');
      var stRow = '';
      var cap = Math.min(n, 5);
      for (var si = 0; si < cap; si++) stRow += '<span class="st">' + I('star') + '</span>';
      if (n > 5) stRow += '<span class="st more">+' + ar(n - 5) + '</span>';
      var badge = tier === 3 ? (I('trophy') + ' خلّصت اسمك ' + timesWord(n))
        : (n === 1 ? 'دي أول مرة تكتب اسمك كامل' : 'كتبت اسمك ' + timesWord(n));
      host.innerHTML = '<div class="screen celebrate t' + tier + '">' +
        '<h1 class="title">' + (tier === 3 ? 'إنت بطل!' : 'كتبت اسمك!') + '</h1>' +
        '<div class="hero" style="padding:20px 12px"><div class="word cword">حمزة</div>' +
        '<div class="hint">' + M + ' برافو يا حمزة</div></div>' +
        '<div class="spell">حاء… ميم… زاي… تاء مربوطة</div>' +
        '<div class="names"><div class="nrow">' + stRow + '</div><div class="nline">' + badge + '</div></div>' +
        '<div class="prog">' + row + '</div>' +
        '<div class="stack" style="margin-top:16px">' +
        '<button class="big-btn green" id="againAll">' + I('replay') + ' اكتبه تاني</button>' +
        '<button class="big-btn alt" id="letterAgain">' + I('pencil') + ' حرف حرف</button>' +
        '<button class="big-btn ghost" id="toWrite">' + I('palette') + ' اكتب لوحدك</button>' +
        '<button class="big-btn ghost" id="toHome">' + I('home') + ' الرئيسية</button></div></div>';
      later(function () { AUDIO.say('youDidIt', 'عملتها! حمزة بيكتب اسمه'); }, 750);
      $('#againAll', host).addEventListener('click', function () {
        AUDIO.sfx('tap'); mode = 'word'; step = 0; draw();
      });
      $('#letterAgain', host).addEventListener('click', function () {
        AUDIO.sfx('tap'); mode = 'letter'; li = 0; draw();
      });
      $('#toWrite', host).addEventListener('click', function () { go('write'); });
      $('#toHome', host).addEventListener('click', function () { go('home'); });
    }

    function done(L) {
      confetti(90);
      AUDIO.sfx('win');
      state.letters[L.id] = (state.letters[L.id] || 0) + 1; saveState();
      addStar('trace');
      toast('برافو يا حمزة!');
      AUDIO.say('bravo', 'برافو يا حمزة!');
      var last = (mode === 'word') ? (step >= HAMZA.order.length - 1) : (li >= HAMZA.order.length - 1);
      if (last) { later(celebrate, 1500); return; }
      var nextId = (mode === 'word') ? HAMZA.order[step + 1] : HAMZA.order[li + 1];
      var nextL = byId(nextId);
      later(function () {
        advanceCard(nextL, function () {
          if (mode === 'word') step++; else li++;
          draw();
        });
      }, 1250);
    }
    draw();
  };

  /* ---------- BUILD ---------- */
  routes.build = function (host) {
    var placed = [];
    var tiles = shuffle(HAMZA.order);
    function draw() {
      var slots = HAMZA.order.map(function (id, i) {
        var filled = placed[i];
        return '<div class="slot' + (filled ? ' filled' : (i === placed.length ? ' next' : '')) + '">' + (filled ? letterFig(byId(filled), { height: '42px' }) : '') + '</div>';
      }).join('');
      var tls = tiles.map(function (id) {
        var used = placed.indexOf(id) >= 0;
        return '<button class="tile' + (used ? ' used' : '') + '" data-id="' + id + '" style="color:' + byId(id).color + '">' + letterFig(byId(id), { height: '44px' }) + '</button>';
      }).join('');
      host.innerHTML = '<div class="screen"><h1 class="title">ركّب الاسم</h1>' +
        '<p class="sub">من اليمين للشمال: حاء… ميم… زاي… تاء مربوطة</p>' +
        '<div class="slots" id="slots">' + slots + '</div>' +
        '<div class="tiles" id="tiles">' + tls + '</div>' +
        '<div class="row" style="margin-top:22px"><button class="big-btn alt" id="hear">' + I('sound') + ' اسمع الاسم</button>' +
        '<button class="big-btn ghost" id="reset">' + I('replay') + ' من الأول</button></div></div>';
      $('#hear', host).addEventListener('click', function () { AUDIO.say('name', 'حمزة'); });
      $('#reset', host).addEventListener('click', function () { placed = []; tiles = shuffle(HAMZA.order); draw(); });
      $$('.tile', host).forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-id');
          var need = HAMZA.order[placed.length];
          if (id === need) {
            placed.push(id); AUDIO.sfx('pop'); sayLetter(byId(id));
            if (placed.length === HAMZA.order.length) { draw(); later(finish, 450); }
            else draw();
          } else {
            b.classList.add('wiggle'); AUDIO.sfx('wrong');
            var want = byId(need);
            toast('مش ده — دلوقتي «' + want.name + '»', 2600);
            var right = $('.tile[data-id="' + need + '"]', host);
            if (right) { right.classList.add('hint'); later(function () { right.classList.remove('hint'); }, 2200); }
            later(function () { sayLetter(want); }, 620);
            later(function () { b.classList.remove('wiggle'); }, 450);
          }
        });
      });
    }
    function finish() {
      confetti(110); AUDIO.sfx('win'); addStar('build');
      host.innerHTML = '<div class="screen"><h1 class="title">الاسم جاهز!</h1>' +
        '<div class="hero" style="padding:34px 12px"><div class="word" style="font-size:74px">حمزة</div>' +
        '<div class="hint">' + M + ' ركّبته صح</div></div>' +
        '<div class="stack" style="margin-top:16px"><button class="big-btn" id="again">' + I('puzzle') + ' العب تاني</button>' +
        '<button class="big-btn alt" id="toTrace">' + I('pencil') + ' امشي على النقط</button>' +
        '<button class="big-btn ghost" id="home">' + I('home') + ' الرئيسية</button></div></div>';
      AUDIO.say('bravo', 'برافو يا حمزة!');
      $('#again', host).addEventListener('click', function () { placed = []; tiles = shuffle(HAMZA.order); draw(); });
      $('#toTrace', host).addEventListener('click', function () { go('trace', { mode: 'word' }); });
      $('#home', host).addEventListener('click', function () { go('home'); });
    }
    draw();
    later(function () { AUDIO.say('letsWrite', 'يلا نكتب اسمك يا حمزة'); }, 350);
  };

  /* ---------- WRITE ---------- */
  var SURFACES = [
    { id: 'board', name: 'سبورة', bg: '#22503c', ink: '#f7fff9', guide: 'rgba(255,255,255,.16)', w: 9 },
    { id: 'sand', name: 'رملة', bg: '#f0dcb4', ink: '#8a5a2b', guide: 'rgba(120,80,40,.20)', w: 13 },
    { id: 'paper', name: 'ورقة', bg: '#ffffff', ink: '#1c3faa', guide: 'rgba(0,0,0,.10)', w: 6, lines: true },
    { id: 'glow', name: 'ضوء', bg: '#0f1226', ink: '#7cf5ff', guide: 'rgba(124,245,255,.20)', w: 10 },
    { id: 'rainbow', name: 'ألوان', bg: '#fffdf6', ink: 'rainbow', guide: 'rgba(0,0,0,.09)', w: 11 }
  ];
  routes.write = function (host) {
    var si = 0, strokes = [], drawing = false, cur = null, guide = state.settings.guide !== false;
    host.innerHTML = '<div class="screen"><h1 class="title">اكتب لوحدك</h1>' +
      '<p class="sub">جرّب في أي مكان تحبه</p>' +
      '<div class="tabs" id="tabs">' + SURFACES.map(function (s, i) {
        return '<button class="tab' + (i === 0 ? ' on' : '') + '" data-i="' + i + '">' + s.name + '</button>';
      }).join('') + '</div>' +
      '<div class="board-wrap"><canvas class="board" id="pad"></canvas></div>' +
      '<div class="tools"><button class="icon-btn" id="hear">' + I('sound') + ' اسمع</button>' +
      '<button class="icon-btn" id="guideBtn">' + I('eye') + ' إرشاد</button>' +
      '<button class="icon-btn" id="clear">' + I('eraser') + ' امسح</button>' +
      '<button class="icon-btn" id="save">' + I('save') + ' احفظ</button></div>' +
      '<div class="gallery" id="gallery"></div>' +
      '<div class="small">كل رسمة تحفظها هتلاقيها هنا</div></div>';

    var cv = $('#pad', host), ctx = cv.getContext('2d'), DPR = Math.min(window.devicePixelRatio || 1, 2.5), W = 0, H = 0;
    function setup() {
      var r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      redraw();
    }
    function redraw() {
      var S = SURFACES[si];
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = S.bg; ctx.fillRect(0, 0, W, H);
      if (S.lines) {
        ctx.strokeStyle = 'rgba(60,90,200,.25)'; ctx.lineWidth = 1; ctx.setLineDash([6, 6]);
        for (var i = 1; i <= 3; i++) { var y = H * (0.28 + i * 0.2); ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(W - 8, y); ctx.stroke(); }
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(220,60,60,.45)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(8, H * 0.68); ctx.lineTo(W - 8, H * 0.68); ctx.stroke();
      }
      if (guide) {
        ctx.save();
        ctx.fillStyle = S.guide; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        var fs = Math.min(W * 0.34, H * 0.5);
        ctx.font = '800 ' + fs + 'px Baloo, Tahoma, sans-serif';
        ctx.fillText('حمزة', W / 2, H * 0.68);
        ctx.restore();
      }
      strokes.forEach(function (st) { paint(st); });
    }
    function paint(st) {
      if (st.pts.length < 2) return;
      var S = SURFACES[si];
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = st.color || S.ink; ctx.lineWidth = S.w;
      ctx.beginPath(); ctx.moveTo(st.pts[0].x, st.pts[0].y);
      for (var i = 1; i < st.pts.length; i++) ctx.lineTo(st.pts[i].x, st.pts[i].y);
      ctx.stroke();
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      drawing = true;
      var S = SURFACES[si];
      var color = S.ink === 'rainbow' ? 'hsl(' + Math.floor(Math.random() * 360) + ',85%,55%)' : S.ink;
      cur = { pts: [pos(e)], color: color }; strokes.push(cur);
      paint(cur);
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drawing || !cur) return;
      e.preventDefault();
      var p = pos(e); var last = cur.pts[cur.pts.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) < 2) return;
      cur.pts.push(p);
      paint(cur);
    });
    function end() { drawing = false; cur = null; }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', end);

    $$('#tabs .tab', host).forEach(function (t) {
      t.addEventListener('click', function () {
        si = +t.getAttribute('data-i');
        $$('#tabs .tab', host).forEach(function (x) { x.classList.remove('on'); });
        t.classList.add('on'); strokes = []; AUDIO.sfx('click'); redraw();
      });
    });
    $('#hear', host).addEventListener('click', function () { AUDIO.say('name', 'حمزة'); });
    $('#guideBtn', host).addEventListener('click', function () { guide = !guide; state.settings.guide = guide; saveState(); redraw(); });
    $('#clear', host).addEventListener('click', function () { strokes = []; AUDIO.sfx('slide'); redraw(); });
    $('#save', host).addEventListener('click', function () {
      try {
        var url = cv.toDataURL('image/jpeg', 0.7);
        state.gallery.unshift(url); if (state.gallery.length > 8) state.gallery.pop();
        saveState(); renderGallery(); addStar('write'); confetti(60);
        toast('برافو! حفظنا رسمتك'); AUDIO.say('excellent', 'ممتاز!');
      } catch (e) { toast('مش قادر أحفظ'); }
    });
    function renderGallery() {
      var g = $('#gallery', host);
      g.innerHTML = state.gallery.map(function (u) { return '<img src="' + u + '" alt="كتابة حمزة">'; }).join('');
    }
    later(setup, 60);
    renderGallery();
    later(function () { AUDIO.say('writeAlone', 'اكتب لوحدك يا حمزة'); }, 350);
  };

  /* ---------- SAY ---------- */
  routes.say = function (host) {
    var rec = null, chunks = [], stream = null, url = null, recording = false;
    host.innerHTML = '<div class="screen"><h1 class="title">قول اسمك</h1>' +
      '<p class="sub">اسمع… وبعدين قول «حمزة»</p>' +
      '<div class="hero" style="padding:30px 12px"><div class="word">حمزة</div>' +
      '<div class="hint">' + M + '</div></div>' +
      '<div class="stack" style="margin-top:14px">' +
      '<div class="row"><button class="big-btn alt" id="hear">' + I('sound') + ' اسمع</button>' +
      '<button class="big-btn alt" id="slowSay">' + I('slow') + ' ببطء</button></div>' +
      '<button class="big-btn pink" id="mic">' + I('mic') + ' اضغط واتكلم</button>' +
      '<div id="playerWrap"></div>' +
      '</div><div class="small" id="status">اضغط الزرار واتكلم بصوت واضح</div></div>';
    $('#hear', host).addEventListener('click', function () { AUDIO.say('name', 'حمزة'); });
    $('#slowSay', host).addEventListener('click', function () { AUDIO.say('name', 'حمزة', { rate: 0.6 }); });
    var micBtn = $('#mic', host);
    micBtn.addEventListener('click', function () { if (!recording) startRec(); else stopRec(); });
    function setStatus(t) { $('#status', host).textContent = t; }
    function startRec() {
      if (!navigator.mediaDevices || !window.MediaRecorder) { setStatus('المايك مش متاح في المتصفح ده'); return; }
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
        stream = s; chunks = []; rec = new MediaRecorder(s);
        rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = function () {
          var blob = new Blob(chunks, { type: chunks[0] ? chunks[0].type : 'audio/webm' });
          if (url) URL.revokeObjectURL(url);
          url = URL.createObjectURL(blob);
          $('#playerWrap', host).innerHTML = '<audio id="myVoice" controls style="width:100%;margin-top:12px" src="' + url + '"></audio>' +
            '<div class="small">دي كلمتك — اسمعها كويس</div>';
          var a = $('#myVoice', host);
          a.addEventListener('play', function () { if (!state.acts.say) { addStar('say'); confetti(50); toast('سمعنا صوتك!'); } });
          setStatus('برافو! دلوقتي اسمع نفسك');
          AUDIO.say('excellent', 'ممتاز!');
        };
        rec.start(); recording = true;
        micBtn.innerHTML = I('micstop') + ' خلصت، اسمع نفسك';
        setStatus('بتسجل… قول «حمزة»');
        later(function () { if (recording) stopRec(); }, 6000);
      }).catch(function () {
        setStatus('مش قادر أوصل للمايك — اسمع الاسم وجرّب تاني');
        AUDIO.speak('مش قادر أوصل للمايك');
      });
    }
    function stopRec() {
      recording = false; micBtn.innerHTML = I('mic') + ' اضغط واتكلم';
      if (rec && rec.state !== 'inactive') rec.stop();
      if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; }
    }
  };

  /* ---------- TEST + CERTIFICATE ---------- */
  routes.test = function (host) {
    var zoneCounts = [0, 0, 0, 0], zoneMinY = [1e9, 1e9, 1e9, 1e9], zoneMaxY = [-1e9, -1e9, -1e9, -1e9];
    var firstOrder = [], drawing = false, cur = null, strokes = [];
    host.innerHTML = '<div class="screen"><h1 class="title">أنا بطل</h1>' +
      '<p class="sub">اكتب اسمك لوحدك من غير مساعدة</p>' +
      '<div class="trace-top"><div class="model">حمزة</div><div class="lbl">اكتب في الأربع خانات</div></div>' +
      '<div class="board-wrap"><canvas class="board" id="pad" style="aspect-ratio:5/3"></canvas></div>' +
      '<div class="row" style="margin-top:14px"><button class="big-btn alt" id="hear">' + I('sound') + ' اسمع الاسم</button>' +
      '<button class="big-btn ghost" id="clear">' + I('eraser') + ' امسح</button></div>' +
      '<button class="big-btn green" id="check" style="margin-top:14px">' + I('check') + ' خلصت</button>' +
      '<div class="small">من اليمين للشمال: حاء… ميم… زاي… تاء مربوطة</div></div>';

    var cv = $('#pad', host), ctx = cv.getContext('2d'), DPR = Math.min(window.devicePixelRatio || 1, 2.5), W = 0, H = 0;
    function setup() {
      var r = cv.getBoundingClientRect(); W = r.width; H = r.height;
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      redraw();
    }
    function zoneOf(x) { var z = Math.floor((W - x) / (W / 4)); return Math.max(0, Math.min(3, z)); }
    function redraw() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(200,190,175,.85)'; ctx.lineWidth = 2; ctx.setLineDash([8, 7]);
      for (var i = 1; i < 4; i++) { var x = W * i / 4; ctx.beginPath(); ctx.moveTo(x, H * 0.12); ctx.lineTo(x, H * 0.88); ctx.stroke(); }
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(220,90,90,.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(6, H * 0.78); ctx.lineTo(W - 6, H * 0.78); ctx.stroke();
      strokes.forEach(function (st) {
        if (st.pts.length < 2) return;
        ctx.strokeStyle = '#23406e'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(st.pts[0].x, st.pts[0].y);
        for (var i = 1; i < st.pts.length; i++) ctx.lineTo(st.pts[i].x, st.pts[i].y);
        ctx.stroke();
      });
    }
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function mark(p) {
      var z = zoneOf(p.x);
      zoneCounts[z]++;
      if (p.y < zoneMinY[z]) zoneMinY[z] = p.y;
      if (p.y > zoneMaxY[z]) zoneMaxY[z] = p.y;
      if (firstOrder.indexOf(z) < 0) firstOrder.push(z);
    }
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      drawing = true;
      var p = pos(e); cur = { pts: [p] }; strokes.push(cur);
      mark(p); mark(p);
      redraw();
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drawing || !cur) return; e.preventDefault();
      var p = pos(e); var last = cur.pts[cur.pts.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) < 2) return;
      cur.pts.push(p); mark(p); redraw();
    });
    function end() { drawing = false; cur = null; }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', end);
    $('#hear', host).addEventListener('click', function () { AUDIO.say('name', 'حمزة'); });
    $('#clear', host).addEventListener('click', function () {
      strokes = []; zoneCounts = [0, 0, 0, 0]; firstOrder = [];
      zoneMinY = [1e9, 1e9, 1e9, 1e9]; zoneMaxY = [-1e9, -1e9, -1e9, -1e9];
      redraw(); AUDIO.sfx('slide');
    });
    $('#check', host).addEventListener('click', function () {
      var ink = zoneCounts.every(function (c) { return c >= 12; });
      var tall = true;
      for (var z = 0; z < 4; z++) {
        var ext = zoneMaxY[z] - zoneMinY[z];
        if (!(ext >= H * 0.13)) tall = false;
      }
      var order = true;
      for (var i = 1; i < firstOrder.length; i++) if (firstOrder[i] < firstOrder[i - 1]) order = false;
      var rightFirst = firstOrder.length === 4 && firstOrder[0] === 0;
      if (ink && tall && order && rightFirst) certificate();
      else {
        AUDIO.sfx('wrong');
        toast('جرب تاني، إنت قريب!', 2600);
        AUDIO.say('tryAgain', 'كمان مرة، إنت تقدر');
        var btn = $('#check', host);
        if (!ink) btn.innerHTML = I('pencil') + ' لسه فيه خانة فاضية';
        else if (!tall) btn.innerHTML = I('pencil') + ' اكتب الحرف أكبر';
        else if (!rightFirst) btn.innerHTML = I('pencil') + ' ابدأ من اليمين الأول';
      }
    });
    function certificate() {
      addStar('test'); confetti(160); AUDIO.sfx('win');
      var nameCount = state.names || 0;
      var certStars = '';
      var ccap = Math.min(nameCount, 5);
      for (var ci = 0; ci < ccap; ci++) certStars += '<span class="st">' + I('star') + '</span>';
      if (nameCount > 5) certStars += '<span class="st more">+' + ar(nameCount - 5) + '</span>';
      var url = null;
      try { url = cv.toDataURL('image/jpeg', 0.8); } catch (e) { }
      var today = new Date().toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
      host.innerHTML = '<div class="screen"><h1 class="title">مبروك يا حمزة!</h1>' +
        '<div class="cert"><div style="color:#f0a500">' + I('trophy') + '</div><h2>شهادة بطل</h2>' +
        '<div class="big">حمزة</div>' +
        '<div style="font-size:20px;font-weight:800">بيعرف يكتب اسمه ' + I('pencil') + '</div>' +
        (nameCount ? '<div class="certNames"><div class="nrow">' + certStars + '</div>' +
          '<div class="nline">كتب اسمه بنفسه ' + timesWord(nameCount) + '</div></div>' : '') +
        (url ? '<img src="' + url + '" style="width:100%;border-radius:18px;margin:12px 0;border:2px solid #ffe6c7">' : '') +
        '<div class="meta">' + today + ' · ' + I('star') + ' ' + starsPhrase(state.stars) + '</div></div>' +
        '<div class="stack" style="margin-top:16px">' +
        '<button class="big-btn" id="saveCert">' + I('save') + ' احفظ الشهادة</button>' +
        '<button class="big-btn alt" id="again">' + I('pencil') + ' اكتب تاني</button>' +
        '<button class="big-btn ghost" id="home">' + I('home') + ' الرئيسية</button></div></div>';
      AUDIO.say('knows', 'حمزة بيعرف يكتب اسمه');
      $('#saveCert', host).addEventListener('click', function () { saveCertificate(url, today); });
      $('#again', host).addEventListener('click', function () { go('test'); });
      $('#home', host).addEventListener('click', function () { go('home'); });
    }
    function saveCertificate(drawingURL, dateStr) {
      var nameCount = state.names || 0;
      var c = document.createElement('canvas'); c.width = 1000; c.height = 1400;
      var x = c.getContext('2d');
      var g = x.createLinearGradient(0, 0, 0, 1400); g.addColorStop(0, '#fff6ea'); g.addColorStop(1, '#ffe9f3');
      x.fillStyle = g; x.fillRect(0, 0, 1000, 1400);
      x.strokeStyle = '#ffd166'; x.lineWidth = 26; x.strokeRect(30, 30, 940, 1340);
      x.fillStyle = '#2b2350'; x.textAlign = 'center';
      x.font = '800 62px Baloo, Tahoma, sans-serif'; x.fillText('شهادة بطل', 500, 180);
      x.font = '800 150px Baloo, Tahoma, sans-serif'; x.fillStyle = '#ff8a3d'; x.fillText('حمزة', 500, 390);
      x.font = '700 46px Baloo, Tahoma, sans-serif'; x.fillStyle = '#2b2350';
      x.fillText('بيعرف يكتب اسمه', 500, 490);
      if (nameCount) {
        x.font = '700 40px Baloo, Tahoma, sans-serif'; x.fillStyle = '#7d7499';
        x.fillText('كتب اسمه بنفسه ' + timesWord(nameCount), 500, 552);
        var sc = Math.min(nameCount, 5);
        for (var si2 = 0; si2 < sc; si2++) drawStar(x, 500 + (si2 - (sc - 1) / 2) * 74, 612, 26);
        if (nameCount > 5) {
          x.font = '700 34px Baloo, Tahoma, sans-serif'; x.fillStyle = '#f0a500';
          x.fillText('+' + ar(nameCount - 5), 500 + (sc - (sc - 1) / 2) * 74 + 30, 624);
        }
      }
      function drawStar(c2, cx, cy, r) {
        c2.beginPath();
        for (var k = 0; k < 10; k++) {
          var ang = -Math.PI / 2 + k * Math.PI / 5;
          var rr = (k % 2 === 0) ? r : r * 0.45;
          var px = cx + Math.cos(ang) * rr, py = cy + Math.sin(ang) * rr;
          if (k === 0) c2.moveTo(px, py); else c2.lineTo(px, py);
        }
        c2.closePath();
        c2.fillStyle = '#ffd166'; c2.fill();
        c2.strokeStyle = '#f0a500'; c2.lineWidth = 3; c2.stroke();
      }
      function download(canvas) {
        var dataURL = canvas.toDataURL('image/png');
        var bridge = null;
        try { bridge = (window.AndroidSave && window.AndroidSave.saveImage) ? window.AndroidSave : null; } catch (e) { bridge = null; }
        if (bridge) {
          var okBridge = false;
          try { okBridge = bridge.saveImage(dataURL, 'hamza-certificate.png') !== false; } catch (e2) { okBridge = false; }
          if (okBridge) { AUDIO.sfx('star'); toast('الشهادة اتحفظت في صور الموبايل', 2600); return; }
          AUDIO.sfx('wrong');
          toast('الشهادة مش اتحفظت — جرّب تاني أو افتح التطبيق من المتصفح', 3200);
          return;
        }
        try {
          var a = document.createElement('a');
          a.href = dataURL; a.download = 'hamza-certificate.png';
          document.body.appendChild(a); a.click(); a.remove();
          AUDIO.sfx('star');
          toast('الشهادة اتحفظت', 2400);
        } catch (e2) {
          toast('مش قادر أحفظ الشهادة هنا — افتح التطبيق من المتصفح', 3000);
        }
      }
      function footer() {
        x.font = '600 38px Baloo, Tahoma, sans-serif'; x.fillStyle = '#7d7499';
        x.fillText(dateStr + '  ·  ' + starsPhrase(state.stars), 500, 1300);
      }
      if (drawingURL) {
        var img = new Image();
        img.onload = function () {
          var w = 700, h = w * img.height / img.width;
          if (h > 520) { h = 520; w = h * img.width / img.height; }
          x.drawImage(img, (1000 - w) / 2, nameCount ? 672 : 545, w, h);
          footer(); download(c);
        };
        img.src = drawingURL;
      } else { footer(); download(c); }
    }
    later(setup, 60);
  };

  /* ---------- PARENT ---------- */
  routes.parent = function (host) {
    var done = Object.keys(state.acts).filter(function (k) { return state.acts[k]; });
    var lettersDone = HAMZA.order.filter(function (id) { return state.letters[id]; }).length;
    host.innerHTML = '<div class="screen"><h1 class="title">للماما وبابا</h1>' +
      '<p class="sub">إزاي تستخدموا التطبيق مع حمزة</p>' +
      '<div class="note"><h3>الخطة اليومية (٥–٧ دقايق)</h3><ul>' +
      '<li><b>١. اسمع الاسم</b> — دقيقة: اسمعوا «حمزة» مع بعض وهو بيبص على الاسم.</li>' +
      '<li><b>٢. اتعرف على الحروف</b> — دقيقتين: حاء… ميم… زاي… تاء مربوطة، واحد واحد.</li>' +
      '<li><b>٣. امشي على النقط</b> — دقيقتين: بإصبعه على الشاشة، وإيدك فوق إيده أول مرات.</li>' +
      '<li><b>٤. اكتب لوحدك</b> — دقيقة: أي مكان بيحبه (سبورة، رملة، ورقة).</li></ul></div>' +
      '<div class="note" style="margin-top:14px"><h3>مهم لمتلازمة داون</h3><ul>' +
      '<li>خطوات قصيرة وتكرار كتير — التطبيق بيقول نفس الحاجة بصوت وإشارة وصورة.</li>' +
      '<li>مفيش «غلط» ولا وقت — بس تشجيع، والصح بيتعلّم بالتكرار.</li>' +
      '<li>قول «برافو» على المحاولة مش على النتيجة بس.</li>' +
      '<li>ابدأ بإيدك على إيده (مساعدة كاملة)، وبعدين سيبها شوية بشوية.</li>' +
      '<li>لو تعب أو فقد التركيز: وقّفوا وارجعوا بعدين. الجلسة القصيرة أحسن.</li></ul></div>' +
      '<div class="note" style="margin-top:14px"><h3>تقدّم حمزة</h3>' +
      '<div><span class="pill">' + I('star') + ' ' + starsPhrase(state.stars) + '</span>' +
      '<span class="pill">حروف اتقنها: ' + ar(lettersDone) + '/' + ar(4) + '</span>' +
      '<span class="pill">أنشطة: ' + ar(done.length) + '/' + ar(7) + '</span></div>' +
      '<div style="margin-top:10px;font-size:16px;color:#7d7499">الحروف: ' + HAMZA.order.map(function (id) {
        return byId(id).char + (state.letters[id] ? ' ' + I('check') : ' —');
      }).join(' · ') + '</div></div>' +
      '<div class="note" style="margin-top:14px"><h3>الصوت</h3>' +
      '<div style="font-size:16px">التطبيق فيه تسجيلات عربية جاهزة جواه — بيشغّلها الأول، ولو ملف مش موجود بيستخدم صوت الجهاز.</div>' +
      '<div style="font-size:16px;margin-top:8px">التسجيل في «قول اسمك» بيتسجل على الجهاز نفسه بس، ومش بيتبعت لأي مكان ولا لأي حد.</div></div>' +
      '<div class="stack" style="margin-top:16px">' +
      '<button class="big-btn ghost" id="reset">' + I('eraser') + ' امسح التقدم وأبدأ من الأول</button>' +
      '<button class="big-btn alt" id="home">' + I('home') + ' رجوع</button></div></div>';
    $('#home', host).addEventListener('click', function () { go('home'); });
    $('#reset', host).addEventListener('click', function () {
      if (confirm('متأكد إنك عايز تمسح كل التقدم والنجوم؟')) {
        state = clone(DEFAULT); saveState(); renderStars(); go('home');
      }
    });
  };

  /* ---------- boot ---------- */
  AUDIO.init();
  AUDIO.enabled = state.settings.voice !== false;
  AUDIO.sfxOn = state.settings.sfx !== false;
  var sb = $('#btnSound');
  if (sb) { sb.innerHTML = I('sound'); sb.style.opacity = AUDIO.enabled ? 1 : 0.45; }
  renderStars();
  document.addEventListener('pointerdown', function () { AUDIO.init(); AUDIO.unlock(); }, { once: true });
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
  }
  go('home');
  window.HAMZA_GO = go;
})();
