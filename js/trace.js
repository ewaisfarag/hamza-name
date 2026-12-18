/* محرك تتبّع الحروف على النقط — بيقيس المسار الصح من اليمين للشمال */
window.TraceBoard = class TraceBoard {
  static get _clipN() { return this.__clipN || (this.__clipN = 0); }
  static set _clipN(v) { this.__clipN = v; }
  constructor(host, cfg) {
    this.host = host; this.cfg = cfg || {};
    this.box = this.cfg.box || (window.HAMZA && HAMZA.box) || { w: 130, h: 140 };
    this.ns = 'http://www.w3.org/2000/svg';
    this.color = this.cfg.color || '#ff8a3d';
    this.pen = this.cfg.pen || 5.2;
    this.tol = this.cfg.tol || 20;
    this.svg = document.createElementNS(this.ns, 'svg');
    this.svg.setAttribute('viewBox', '0 0 ' + this.box.w + ' ' + this.box.h);
    this.svg.setAttribute('class', 'trace-svg');
    this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    host.innerHTML = ''; host.appendChild(this.svg);
    const g = (cls) => { const e = document.createElementNS(this.ns, 'g'); if (cls) e.setAttribute('class', cls); this.svg.appendChild(e); return e; };
    this.gGhost = g(); this.gDots = g(); this.gInk = g(); this.gMark = g();
    this.shape = null;
    if (this.cfg.outline) {
      this.shape = document.createElementNS(this.ns, 'path');
      this.shape.setAttribute('d', this.cfg.outline);
      this.shape.setAttribute('class', 'lshape');
      this.gGhost.appendChild(this.shape);
      // الحبر مقصوص على شكل الحرف نفسه: مستحيل يطلع بكسل بره الحبر
      const cp = document.createElementNS(this.ns, 'clipPath');
      this.clipId = 'inkclip-' + (++TraceBoard._clipN);
      cp.setAttribute('id', this.clipId);
      cp.setAttribute('clipPathUnits', 'userSpaceOnUse');
      const cpp = document.createElementNS(this.ns, 'path');
      cpp.setAttribute('d', this.cfg.outline);
      cp.appendChild(cpp);
      this.svg.appendChild(cp);
    }
    this.strokes = (this.cfg.strokes || []).map(s => this._prep(s));
    this.dots = (this.cfg.dots || []).slice();
    this._fitBox();
    this.current = 0; this.progress = 0; this.dotI = 0;
    this.phase = this.strokes.length ? 'trace' : 'dots';
    this.active = false; this.demoing = false; this.finished = false;
    this._drawGhost(); this._drawDots(); this._drawInk(); this._update(); this._bind();
  }
  _fitBox() {
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    if (this.shape) {
      try {
        var b = this.shape.getBBox();
        if (b && b.width) { minX = b.x; minY = b.y; maxX = b.x + b.width; maxY = b.y + b.height; }
      } catch (e) {}
    }
    this.strokes.forEach(function (st) {
      st.pts.forEach(function (p) {
        if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
      });
    });
    this.dots.forEach(function (d) {
      var r = (d.r || 6) + 4;
      if (d.x - r < minX) minX = d.x - r; if (d.x + r > maxX) maxX = d.x + r;
      if (d.y - r < minY) minY = d.y - r; if (d.y + r > maxY) maxY = d.y + r;
    });
    if (!isFinite(minX)) return;
    var pad = 14;
    this.box = { x: minX - pad, y: minY - pad, w: (maxX - minX) + pad * 2, h: (maxY - minY) + pad * 2 };
    this.svg.setAttribute('viewBox', this.box.x + ' ' + this.box.y + ' ' + this.box.w + ' ' + this.box.h);
  }
  _prep(s) {
    const p = document.createElementNS(this.ns, 'path');
    p.setAttribute('d', s.d); p.setAttribute('fill', 'none');
    this.gGhost.appendChild(p);
    let L = 0; try { L = p.getTotalLength(); } catch (e) { L = 1; }
    const n = Math.max(30, Math.round(L / 1.1));
    const pts = [];
    for (let i = 0; i <= n; i++) { const q = p.getPointAtLength(L * i / n); pts.push({ x: q.x, y: q.y }); }
    return { d: s.d, len: L, pts: pts, letterId: s.letterId, ghost: p };
  }
  _drawGhost() {
    // الهالة القديمة اتشالت: بنخفي مسار القلم الفاتح ونسيب شكل الحرف بس
    this.strokes.forEach(st => { st.ghost.style.display = 'none'; });
  }
  _inside(x, y) {
    if (!this.shape || !this.shape.isPointInFill) return true;
    try { return this.shape.isPointInFill(new DOMPoint(x, y)); } catch (e) { return true; }
  }
  _drawDots() {
    this.gDots.innerHTML = '';
    this.firstDots = [];
    const step = 3.4, DOTR = 2.0;
    this.strokes.forEach((st, si) => {
      const L = st.len, n = Math.max(2, Math.round(L / step));
      let prev = null;
      const arr = [];
      for (let i = 0; i <= n; i++) {
        let q = null;
        try { q = st.ghost.getPointAtLength(L * i / n); } catch (e) { q = null; }
        if (!q) q = st.pts[Math.round(i / n * (st.pts.length - 1))];
        let x = q.x, y = q.y;
        if (!this._inside(x, y) && prev) {
          let lo = 0, hi = 1;
          for (let k = 0; k < 14; k++) {
            const m = (lo + hi) / 2;
            const cx = prev.x + (x - prev.x) * m, cy = prev.y + (y - prev.y) * m;
            if (this._inside(cx, cy)) lo = m; else hi = m;
          }
          const m = lo * 0.85;
          x = prev.x + (x - prev.x) * m; y = prev.y + (y - prev.y) * m;
        }
        if (!this._inside(x, y)) continue;
        if (arr.length && Math.hypot(x - arr[arr.length - 1].x, y - arr[arr.length - 1].y) < 1.7) continue;
        // مسار بيرجع على نفسه (خطاف الحاء / قفل اللوب) مايحطش نقط مكررة
        let dup = false;
        for (let k2 = 0; k2 < arr.length; k2++) {
          if (Math.hypot(x - arr[k2].x, y - arr[k2].y) < 2.0) { dup = true; break; }
        }
        if (dup) continue;
        arr.push({ x: x, y: y });
        prev = { x: x, y: y };
      }
      const p0 = st.pts[0], p1 = st.pts[st.pts.length - 1];
      const closedLoop = arr.length > 8 &&
        Math.hypot(p0.x - p1.x, p0.y - p1.y) < 6;
      if (closedLoop) {
        let best = 0, my = 1e9;
        arr.forEach((q, i2) => { if (q.y < my - 0.01) { my = q.y; best = i2; } });
        if (best > 0) arr.push(...arr.splice(0, best));
      }
      while (closedLoop && arr.length > 2 &&
             Math.hypot(arr[0].x - arr[arr.length - 1].x, arr[0].y - arr[arr.length - 1].y) < 2.2) arr.pop();
      const firstCircle = document.createElementNS(this.ns, 'circle');
      firstCircle.setAttribute('cx', arr.length ? arr[0].x : 0);
      firstCircle.setAttribute('cy', arr.length ? arr[0].y : 0);
      firstCircle.setAttribute('r', DOTR);
      firstCircle.setAttribute('class', 'dot');
      arr.forEach((q, i2) => {
        if (i2 === 0) return;
        const c = document.createElementNS(this.ns, 'circle');
        c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); c.setAttribute('r', DOTR);
        c.setAttribute('class', 'dot'); this.gDots.appendChild(c);
      });
      if (arr.length) {
        if (si === 0) firstCircle.setAttribute('class', 'dot first');
        this.gDots.appendChild(firstCircle);
        this.firstDots[si] = arr[0];
      }
    });
  }
  _drawInk() {
    (this.cfg.dots || []).forEach(d => {
      const c = document.createElementNS(this.ns, 'circle');
      c.setAttribute('cx', d.x); c.setAttribute('cy', d.y); c.setAttribute('r', Math.min(d.r || 3.6, 4));
      c.setAttribute('class', 'idot'); this.gInk.appendChild(c);
    });
    this.inks = this.strokes.map(st => {
      const p = document.createElementNS(this.ns, 'path');
      p.setAttribute('d', st.d); p.setAttribute('class', 'ink');
      p.setAttribute('stroke', this.color); p.setAttribute('stroke-width', this.pen);
      p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
      // القص على شكل الحرف للخط بس — نقط الحرف (زي نقطتي التاء المربوطة) بره القص
      if (this.clipId) p.setAttribute('clip-path', 'url(#' + this.clipId + ')');
      p.style.strokeDasharray = st.len; p.style.strokeDashoffset = st.len;
      this.gInk.appendChild(p);
      return p;
    });
    this.tip = document.createElementNS(this.ns, 'circle');
    this.tip.setAttribute('class', 'tipdot'); this.tip.setAttribute('r', 3.2);
    this.gMark.appendChild(this.tip);
    this.startRing = document.createElementNS(this.ns, 'circle');
    this.startRing.setAttribute('class', 'startring'); this.startRing.setAttribute('r', 7);
    this.gMark.appendChild(this.startRing);
    this.startDot = document.createElementNS(this.ns, 'circle');
    this.startDot.setAttribute('class', 'startdot'); this.startDot.setAttribute('r', 4.6);
    this.gMark.appendChild(this.startDot);
  }
  _cur() { return this.strokes[this.current]; }
  _update() {
    if (this.phase === 'dots' || this.phase === 'done') {
      this.inks.forEach(p => p.style.strokeDashoffset = 0);
      this.tip.style.display = 'none'; this.startDot.style.display = 'none'; this.startRing.style.display = 'none';
      this._showDots();
      return;
    }
    const st = this._cur();
    if (!st) return;
    this.inks.forEach((p, i) => {
      var sLen = this.strokes[i].len;
      var sN = this.strokes[i].pts.length - 1;
      var off = i < this.current ? 0
        : (i === this.current ? sLen * (1 - this.progress / sN) : sLen);
      p.style.strokeDashoffset = off;
      // قبل ما القلم يتحرك مفيش حبر خالص (مايظهرش طرف مدوّر مكان البداية)
      p.style.display = (i < this.current || (i === this.current && this.progress > 0)) ? '' : 'none';
    });
    const pt = (this.progress <= 1 && this.firstDots && this.firstDots[this.current]) ? this.firstDots[this.current] : st.pts[Math.min(this.progress, st.pts.length - 1)];
    this.tip.setAttribute('cx', pt.x); this.tip.setAttribute('cy', pt.y);
    this.tip.style.display = this.progress > 0 ? '' : 'none';
    const s0 = (this.firstDots && this.firstDots[this.current]) || st.pts[0];
    this.startDot.setAttribute('cx', s0.x); this.startDot.setAttribute('cy', s0.y);
    this.startRing.setAttribute('cx', s0.x); this.startRing.setAttribute('cy', s0.y);
    this.startDot.style.display = 'none';
    this.startRing.style.display = 'none';
    if (this.cfg.onProgress) this.cfg.onProgress(this.progress / (st.pts.length - 1), this.current);
  }
  _showDots() {
    if (this._dotsDrawn) return;
    this._dotsDrawn = true;
    this.pdots = this.dots.map((d, i) => {
      const c = document.createElementNS(this.ns, 'circle');
      c.setAttribute('cx', d.x); c.setAttribute('cy', d.y); c.setAttribute('r', (d.r || 6) + 1.5);
      c.setAttribute('class', 'pdot' + (i < this.dotI ? ' on' : ''));
      this.gMark.appendChild(c);
      return c;
    });
    if (!this.dots.length) this._finish();
  }
  _toSvg(ev) {
    const r = this.svg.getBoundingClientRect();
    const vb = this.box;
    const scale = Math.min(r.width / vb.w, r.height / vb.h);
    const offX = (r.width - vb.w * scale) / 2, offY = (r.height - vb.h * scale) / 2;
    return { x: vb.x + (ev.clientX - r.left - offX) / scale, y: vb.y + (ev.clientY - r.top - offY) / scale };
  }
  _bind() {
    const down = (e) => {
      if (this.demoing || this.finished) return;
      e.preventDefault();
      const p = this._toSvg(e);
      if (this.phase === 'dots') { this._tapDot(p); return; }
      const st = this._cur(); if (!st) return;
      const s0 = (this.firstDots && this.firstDots[this.current]) || st.pts[0];
      if (Math.hypot(s0.x - p.x, s0.y - p.y) <= this.tol * 1.9) {
        this.active = true;
        if (window.AUDIO) AUDIO.sfx('tap');
      } else if (this.progress > 2) {
        this.active = true; // resume from wherever the finger is near the current tip
      } else {
        this._hintStart();
      }
      this._move(e);
    };
    const move = (e) => { if (this.active) { e.preventDefault(); this._move(e); } };
    const up = () => { this.active = false; };
    this.svg.addEventListener('pointerdown', down, { passive: false });
    this.svg.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  }
  _hintStart() {
    this.startRing.style.display = '';
    this.startRing.style.animation = 'none';
    void this.startRing.getBoundingClientRect();
    this.startRing.style.animation = 'pulse 1.4s ease-out infinite';
    if (this.cfg.onHint) this.cfg.onHint();
    if (window.AUDIO) AUDIO.sfx('click');
  }
  _move(e) {
    if (this.phase !== 'trace') return;
    const p = this._toSvg(e);
    const st = this._cur(); if (!st) return;
    const from = this.progress;
    const to = Math.min(st.pts.length - 1, this.progress + Math.ceil(st.pts.length * 0.22));
    let best = -1, bd = 1e9;
    for (let i = from; i <= to; i++) {
      const d = Math.hypot(st.pts[i].x - p.x, st.pts[i].y - p.y);
      if (d < bd) { bd = d; best = i; }
    }
    if (bd <= this.tol && best > this.progress) {
      const stepped = best - this.progress;
      this.progress = best;
      this._update();
      if (stepped > 3 && window.AUDIO) AUDIO.sfx('tick');
      if (this.progress >= st.pts.length - 2) this._strokeDone();
    }
  }
  _strokeDone() {
    if (window.AUDIO) AUDIO.sfx('pop');
    this.progress = this._cur().pts.length - 1;
    this._update();
    if (this.current < this.strokes.length - 1) {
      this.current++; this.progress = 0;
      if (window.AUDIO) AUDIO.sfx('tap');
      this._update();
      if (this.cfg.onStroke) this.cfg.onStroke(this.current);
    } else {
      if (this.dots.length) { this.phase = 'dots'; this._update(); if (this.cfg.onDots) this.cfg.onDots(); }
      else this._finish();
    }
  }
  _tapDot(p) {
    if (this.dotI >= this.dots.length) return;
    const d = this.dots[this.dotI];
    if (Math.hypot(d.x - p.x, d.y - p.y) <= (d.r || 6) + 12) {
      this.pdots[this.dotI].classList.add('on');
      this.dotI++;
      if (window.AUDIO) AUDIO.sfx('star');
      if (this.dotI >= this.dots.length) this._finish();
    } else {
      if (window.AUDIO) AUDIO.sfx('click');
      if (this.cfg.onHint) this.cfg.onHint();
    }
  }
  _finish() {
    if (this.finished) return;
    this.finished = true; this.phase = 'done';
    if (this.cfg.onDone) this.cfg.onDone();
  }
  reset() {
    this.current = 0; this.progress = 0; this.dotI = 0; this.finished = false; this.demoing = false;
    this.phase = this.strokes.length ? 'trace' : 'dots';
    this._dotsDrawn = false;
    if (this.pdots) { this.pdots.forEach(c => c.remove()); this.pdots = null; }
    this._update();
  }
  demo(done) {
    if (this.demoing) return;
    this.reset(); this.demoing = true;
    // مسار واحد متصل: القلم يمشي على الحرف كله من أوله لآخره في وقت واحد (~6 ثواني)
    const DUR = 6000;
    const counts = this.strokes.map(s2 => s2.pts.length);
    const total = counts.reduce((a, b) => a + b, 0);
    const t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    const now = () => ((window.performance && performance.now) ? performance.now() : Date.now());
    const tick = () => {
      if (!this.demoing) return;
      const t = Math.min(1, (now() - t0) / DUR);
      let idx = Math.round(t * (total - 1));
      let si = 0;
      while (si < counts.length - 1 && idx >= counts[si]) { idx -= counts[si]; si++; }
      this.current = si;
      this.progress = Math.min(idx, counts[si] - 1);
      this._update();
      if (t >= 1) {
        // نخلّي الحرف كامل ظاهر شوية (٠٫٩ ثانية) قبل ما يتمسح، عشان الطفل يشوفه كامل
        this.current = counts.length - 1;
        this.progress = counts[counts.length - 1] - 1;
        this._update();
        setTimeout(() => {
          this.demoing = false;
          this.reset();
          if (done) done();
        }, 900);
        return;
      }
      setTimeout(tick, 16);
    };
    tick();
  }
  stopDemo() { this.demoing = false; }
};
