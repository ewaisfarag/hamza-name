/* الصوت: تسجيلات عربية مدمجة أولاً، ثم نطق الجهاز (Web Speech)، ثم نغمات */
window.AUDIO = (function () {
  var CLIPS = {
    name: 'assets/audio/name.mp3',
    haa: 'assets/audio/letter_haa.mp3',
    meem: 'assets/audio/letter_meem.mp3',
    zay: 'assets/audio/letter_zay.mp3',
    taa: 'assets/audio/letter_taa.mp3',
    spell: 'assets/audio/spell.mp3',
    bravo: 'assets/audio/bravo_name.mp3',
    knows: 'assets/audio/knows_writes.mp3',
    letsWrite: 'assets/audio/lets_write.mp3',
    excellent: 'assets/audio/excellent.mp3',
    correct: 'assets/audio/correct.mp3',
    tryAgain: 'assets/audio/try_again.mp3',
    traceDots: 'assets/audio/trace_dots.mp3',
    watchFirst: 'assets/audio/watch_first.mp3',
    writeAlone: 'assets/audio/write_alone.mp3',
    youDidIt: 'assets/audio/you_did_it.mp3'
  };
  var LETTER_CLIP = { ha: 'haa', meem: 'meem', zay: 'zay', ta: 'taa' };

  var clips = {}, enabled = true, sfxOn = true, ctx = null;
  var voices = [], arVoice = null, unlocked = false, missing = {};

  function init() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    preload();
    loadVoices();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
      setTimeout(loadVoices, 400);
      setTimeout(loadVoices, 1500);
    }
  }
  function preload() {
    Object.keys(CLIPS).forEach(function (k) {
      if (clips[k]) return;
      try {
        var a = new Audio();
        a.preload = 'auto';
        a.src = CLIPS[k];
        a.addEventListener('error', function () { missing[k] = true; });
        clips[k] = a;
      } catch (e) { missing[k] = true; }
    });
  }
  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    try { voices = window.speechSynthesis.getVoices() || []; } catch (e) { voices = []; }
    arVoice = voices.filter(function (v) { return /^ar[-_]?(eg|sa|ae|jo|kw|qa|bh|om|ye|sd|ly|tn|dz|ma|iq|lb|sy|ps)/i.test(v.lang); })[0]
      || voices.filter(function (v) { return /^ar/i.test(v.lang); })[0] || null;
  }
  function unlock() {
    if (ctx && ctx.state === 'suspended') ctx.resume();
    if ('speechSynthesis' in window) { try { window.speechSynthesis.resume(); } catch (e) {} }
    if (unlocked) return;
    unlocked = true;
    var keys = Object.keys(clips), i = 0;
    (function next() {
      if (i >= keys.length) return;
      var a = clips[keys[i++]];
      if (!a) return next();
      try {
        a.muted = true;
        var p = a.play();
        var done = function () { try { a.pause(); a.currentTime = 0; } catch (e) {} a.muted = false; a.volume = 1; setTimeout(next, 15); };
        if (p && p.then) p.then(done).catch(function () { a.muted = false; setTimeout(next, 15); });
        else done();
      } catch (e) { setTimeout(next, 15); }
    })();
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx || !sfxOn) return;
    var t0 = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function sfx(name) {
    if (!ctx) return;
    switch (name) {
      case 'tap': tone(620, 0.07, 'sine', 0.12); break;
      case 'tick': tone(880, 0.045, 'sine', 0.05); break;
      case 'pop': tone(420, 0.1, 'triangle', 0.16, 760); break;
      case 'star': tone(880, 0.1, 'sine', 0.16); tone(1320, 0.14, 'sine', 0.14, null, 0.1); break;
      case 'win': [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.15, null, i * 0.11); }); break;
      case 'wrong': tone(300, 0.16, 'sine', 0.11, 240); break;
      case 'slide': tone(240, 0.22, 'sine', 0.08, 620); break;
      case 'click': tone(500, 0.05, 'square', 0.06); break;
    }
  }
  function hasArabicVoice() { if (!voices.length) loadVoices(); return !!arVoice; }
  function hasClips() { return Object.keys(clips).length > 0; }

  function playClip(key, opts) {
    if (!enabled || !key) return false;
    var a = clips[key];
    if (!a || missing[key]) return false;
    try {
      a.pause();
      try { a.currentTime = 0; } catch (e) {}
      a.muted = false; a.volume = 1;
      a.playbackRate = (opts && opts.rate) ? opts.rate : 1;
      var p = a.play();
      if (p && p.catch) p.catch(function () {});
      return true;
    } catch (e) { return false; }
  }
  function speak(text, opts) {
    opts = opts || {};
    if (!enabled) return;
    if (!('speechSynthesis' in window)) { sfx('pop'); return; }
    if (!voices.length) loadVoices();
    if (!arVoice) { if (opts.sfxFallback !== false) sfx('pop'); return; }
    try { window.speechSynthesis.cancel(); } catch (e) {}
    var u = new SpeechSynthesisUtterance(text);
    u.voice = arVoice; u.lang = arVoice.lang;
    u.rate = opts.rate || 0.8; u.pitch = opts.pitch || 1.06; u.volume = 1;
    if (opts.onend) u.onend = opts.onend;
    setTimeout(function () { try { window.speechSynthesis.speak(u); } catch (e) {} }, 60);
  }
  /* التسجيل المدمج أولاً، والنطق الآلي بديل */
  function say(key, text, opts) {
    if (!enabled) return;
    if (playClip(key, opts)) return;
    speak(text, opts);
  }
  function stop() {
    Object.keys(clips).forEach(function (k) { try { clips[k].pause(); clips[k].currentTime = 0; } catch (e) {} });
    try { window.speechSynthesis.cancel(); } catch (e) {}
  }
  return {
    init: init, unlock: unlock, sfx: sfx, speak: speak, say: say, stop: stop,
    playClip: playClip, hasArabicVoice: hasArabicVoice, hasClips: hasClips,
    letterKey: function (id) { return LETTER_CLIP[id] || null; },
    get enabled() { return enabled; },
    set enabled(v) { enabled = v; if (!v) stop(); },
    get sfxOn() { return sfxOn; }, set sfxOn(v) { sfxOn = v; },
    get voiceName() { return arVoice ? arVoice.name + ' (' + arVoice.lang + ')' : 'مفيش صوت عربي على الجهاز'; }
  };
})();
