/* الصوت: نطق عربي + مؤثرات بسيطة (Web Audio) */
window.AUDIO = (function () {
  let ctx = null, voices = [], arVoice = null, enabled = true, sfxOn = true, warned = false;

  function init() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    loadVoices();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
      setTimeout(loadVoices, 400);
      setTimeout(loadVoices, 1400);
    }
  }
  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    try { voices = window.speechSynthesis.getVoices() || []; } catch (e) { voices = []; }
    arVoice = voices.find(v => /^ar[-_]?(eg|sa|ae|jo|kw|qa|bh|om|ye|sd|ly|tn|dz|ma|iq|lb|sy|ps)/i.test(v.lang))
      || voices.find(v => /^ar/i.test(v.lang)) || null;
  }
  function unlock() {
    if (ctx && ctx.state === 'suspended') ctx.resume();
    if ('speechSynthesis' in window) { try { window.speechSynthesis.resume(); } catch (e) {} }
  }
  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx || !sfxOn) return;
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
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
      case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.15, null, i * 0.11)); break;
      case 'wrong': tone(300, 0.16, 'sine', 0.11, 240); break;
      case 'slide': tone(240, 0.22, 'sine', 0.08, 620); break;
      case 'click': tone(500, 0.05, 'square', 0.06); break;
    }
  }
  function hasArabicVoice() { if (!voices.length) loadVoices(); return !!arVoice; }

  function speak(text, opts) {
    opts = opts || {};
    if (!enabled) { if (opts.sfxFallback !== false) sfx('pop'); return; }
    if (!('speechSynthesis' in window)) { sfx('pop'); return; }
    if (!voices.length) loadVoices();
    if (!arVoice) { if (opts.sfxFallback !== false) sfx('pop'); return; }
    try { window.speechSynthesis.cancel(); } catch (e) {}
    const u = new SpeechSynthesisUtterance(text);
    u.voice = arVoice; u.lang = arVoice.lang;
    u.rate = opts.rate || 0.8; u.pitch = opts.pitch || 1.06; u.volume = 1;
    if (opts.onend) u.onend = opts.onend;
    setTimeout(() => { try { window.speechSynthesis.speak(u); } catch (e) {} }, 60);
  }
  function stop() { try { window.speechSynthesis.cancel(); } catch (e) {} }
  return {
    init, unlock, sfx, speak, stop, hasArabicVoice,
    get enabled() { return enabled; }, set enabled(v) { enabled = v; if (!v) stop(); },
    get sfxOn() { return sfxOn; }, set sfxOn(v) { sfxOn = v; },
    get voiceName() { return arVoice ? arVoice.name + ' (' + arVoice.lang + ')' : 'مفيش صوت عربي على الجهاز'; }
  };
})();
