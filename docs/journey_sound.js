// The sound under «رحلة رجب», made in the browser with Web Audio: no recording, nothing to download.
// The browser build plays it live (lib/journey_sound_web.dart); tool/journey/render.mjs renders the phone app's sound
// files from this same code (assets/journey/), so both sound alike.
//
// Calm, in D major (maqam Ajam), no quarter tones. Every pitch is D times a pure ratio of D major without C#
// (1, 9/8, 5/4, 4/3, 3/2, 5/3), so whatever sounds together is consonant, and pure ratios do not beat.
// A soft pad holds one chord per beat; chords change by fading notes in and out, so no pitch ever slides.
// Now and then a harp-like note falls from the major pentatonic. The rope gets a rising chord of notes, and each
// «قلتُها» one note, a step higher each time.
// D is 146.88 Hz (not 146.83): 25 seconds then hold a whole number of every note's cycles, so a 100-second piece
// rendered from it loops without a seam.
window.JourneySound = (function () {
  var LEVEL = 0.4, D = 146.88, PAD = 0.06;
  var BANK = [4 / 3, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 4, 9 / 2];   // G3 A3 B3 D4 E4 F#4 A4 B4 D5 E5
  var CHORD = [[1, 3, 5, 6, 9], [0, 2, 3, 6, 7], [3, 5, 6, 7, 8]];   // D add9, G add9 over D, D6
  var BEAT = [0, 1, 0, 2, 0, 1, 2, 1, 0];   // the chord of each beat, home at the end
  var BELL = [4, 9 / 2, 5, 6, 20 / 3, 8];   // D5 E5 F#5 A5 B5 D6: the major pentatonic
  var ac = null, M = null, on = false, nap = 0, at = 0, tap = null, tick = 0, hush = null;
  // a fiftieth of a second of silence, for loud() below
  var SILENT = 'data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';

  function hall(c, s) {   // a room's echo: soft (low-passed) noise that dies away over s seconds, the same every time
    var n = c.sampleRate * s | 0, b = c.createBuffer(2, n, c.sampleRate), x = 11;
    for (var ch = 0; ch < 2; ch++) {
      var d = b.getChannelData(ch), v = 0;
      for (var k = 0; k < n; k++) { x = x * 16807 % 2147483647; v += (x / 1073741823.5 - 1 - v) * 0.25; d[k] = v * Math.pow(1 - k / n, 3); }
    }
    return b;
  }
  function low(c, hz) { var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = hz; f.Q.value = 0.5; return f; }

  // the whole sound into any audio context: the page's, or an offline one for rendering and tests.
  // bare: no held chord, only what is plucked (for the phone app's single notes)
  function mix(c, dest, bare) {
    var m = { c: c, seed: 7, next: 2, prev: 0, step: 0 }, dry = c.createGain(), send = c.createGain(), wet = c.createGain(), verb = c.createConvolver();
    m.master = c.createGain(); m.master.gain.value = 0;
    m.master.connect(dest);   // its loudest moment stays far under full scale (tool/journey/render.mjs), so no limiter
    m.sw = c.createGain(); m.sw.connect(m.master);
    verb.buffer = hall(c, 3); dry.gain.value = 0.8; send.gain.value = 0.25; wet.gain.value = 0.9;
    dry.connect(m.sw); send.connect(verb); verb.connect(wet); wet.connect(m.sw);
    // the held chord gets little of the echo (an echo colours a held note), the falling notes much
    m.lp = low(c, 2000); m.lp.connect(dry); m.lp.connect(send);
    m.bell = low(c, 3500); m.bell.connect(dry); m.bell.connect(verb);
    m.harp = c.createPeriodicWave(new Float32Array(4), new Float32Array([0, 1, 0.25, 0.08]));
    m.bank = [];
    if (bare) return m;
    var pad = c.createGain(), breath = c.createOscillator(), depth = c.createGain();
    pad.connect(m.lp);
    breath.frequency.value = 0.04; depth.gain.value = 0.08; breath.connect(depth); depth.connect(pad.gain); breath.start();   // one slow breath, under a tenth
    var soft = c.createPeriodicWave(new Float32Array(5), new Float32Array([0, 1, 0.2, 0.06, 0.02]));
    function tone(r, level) {
      var o = c.createOscillator(), g = c.createGain();
      o.setPeriodicWave(soft); o.frequency.value = D * r; g.gain.value = level; o.connect(g); g.connect(pad); o.start();
      return g;
    }
    tone(1, 0.05);   // the low D, light: a phone speaker hardly plays it
    m.bank = BANK.map(function (r, k) { return tone(r, CHORD[0].indexOf(k) < 0 ? 0 : PAD); });
    return m;
  }
  function chord(m, k, t) {   // new notes come in over about 2 s, old ones leave over about 3 s
    m.bank.forEach(function (g, n) { var in_ = CHORD[k].indexOf(n) >= 0; g.gain.setTargetAtTime(in_ ? PAD : 0, t, in_ ? 0.7 : 1); });
  }
  function pluck(m, t, r, amp) {   // a harp-like note: a soft quick start and a long fade
    var o = m.c.createOscillator(), g = m.c.createGain();
    o.setPeriodicWave(m.harp); o.frequency.value = D * r;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + 0.03); g.gain.setTargetAtTime(0, t + 0.03, 0.9);
    o.connect(g); g.connect(m.bell); o.start(t); o.stop(t + 6);
  }
  function rand(m) { m.seed = m.seed * 16807 % 2147483647; return m.seed / 2147483647; }   // the same notes every run
  function plan(m, t) {   // the falling notes up to time t: one every 4 to 9 s, never the same twice in a row
    var out = [];
    while (m.next < t) {
      m.prev = (m.prev + 1 + (rand(m) * (BELL.length - 1) | 0)) % BELL.length;
      out.push([m.next, BELL[m.prev]]);
      m.next += 4 + rand(m) * 5;
    }
    return out;
  }
  function ahead(m, t) {
    if (m.next < m.c.currentTime) m.next = m.c.currentTime + 1;
    plan(m, t).forEach(function (p) { pluck(m, p[0], p[1], 0.07); });
  }
  function swellAt(m, t, amt) {   // a gentle lift; the rope (amt 1) also gets a rising chord of notes, «قلتُها» one note
    m.sw.gain.setTargetAtTime(1 + 0.6 * amt, t, 0.5); m.sw.gain.setTargetAtTime(1, t + 3, 1.5);
    m.lp.frequency.setTargetAtTime(2000 + 1000 * amt, t, 0.5); m.lp.frequency.setTargetAtTime(2000, t + 3, 1.5);
    if (amt >= 1) rise(m, t); else pluck(m, t, BELL[m.step++ % BELL.length], 0.05);
  }
  function rise(m, t) { [4, 5, 6, 8].forEach(function (r, k) { pluck(m, t + 0.25 * k, r, 0.06); }); }

  // The music plays even when an iPhone is on silent, as music does. iPhones since iOS 17 are told so directly; an
  // older one changes its mind for a page that plays an <audio> in the same tap, so it gets a silent one, looping.
  // Other phones and computers have no such switch and are left alone.
  var IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function loud() {
    try { if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; } } catch (e) { /* older browsers */ }
    if (!IOS) return;
    if (!hush) { hush = new Audio(SILENT); hush.loop = true; hush.setAttribute('playsinline', ''); }
    var r = hush.play(); if (r && r.catch) r.catch(function () {});
  }

  function apply() {   // fade to where the switch says: in over 3.5 s, out over 1 s and then rest
    if (!ac) return;
    var g = M.master.gain, now = ac.currentTime;
    clearTimeout(nap);
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
    if (on) { var r = ac.resume(); if (r && r.catch) r.catch(function () {}); g.linearRampToValueAtTime(LEVEL, now + 3.5); }
    else { g.linearRampToValueAtTime(0, now + 1); nap = setTimeout(function () { if (!on) { ac.suspend(); if (hush) hush.pause(); } }, 1200); }
  }
  function wake() {   // call it inside a tap: browsers let sound start only there
    loud();
    if (!ac) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); M = mix(ac, ac.destination); beat(at);
      ahead(M, 5); tick = setInterval(function () { ahead(M, ac.currentTime + 5); }, 1000);   // a resting context's clock stands still
      var s = ac.createBufferSource(); s.buffer = ac.createBuffer(1, 1, 22050); s.connect(ac.destination); s.start(0);  // iOS opens the sound for something started in the tap
    } else if (ac.state !== 'running') { var r = ac.resume(); if (r && r.catch) r.catch(function () {}); }
  }
  function beat(i) { at = i; if (M) chord(M, BEAT[Math.min(i, BEAT.length - 1)], ac.currentTime); }

  return {
    LEVEL: LEVEL, D: D, BANK: BANK, CHORD: CHORD, BELL: BELL, mix: mix, chord: chord, pluck: pluck, plan: plan, ahead: ahead, swellAt: swellAt, rise: rise,
    wake: wake, beat: beat,
    set: function (v) { on = !!v; apply(); },   // true while the journey is on screen, running, and its speaker is on
    swell: function (amt) { if (M && on) swellAt(M, ac.currentTime, amt); },
    get state() { return ac ? ac.state : 'none'; },
    get hush() { return hush ? (hush.paused ? 'paused' : 'playing') : 'none'; },   // for tests: the older iPhones' silent <audio>
    level: function () {   // for tests: how loud it is now, 0 to 1
      if (!ac) return 0;
      if (!tap) { tap = ac.createAnalyser(); tap.fftSize = 2048; M.master.connect(tap); }
      var d = new Float32Array(tap.fftSize), s = 0; tap.getFloatTimeDomainData(d);
      for (var k = 0; k < d.length; k++) s += d[k] * d[k];
      return Math.sqrt(s / d.length);
    }
  };
})();
