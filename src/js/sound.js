// Soft retro pastel synth SFX via Web Audio API (no external audio files needed)
let ctx;

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone({ freq, endFreq = freq, type = 'sine', dur = 0.08, vol = 0.08, delay = 0 }) {
  try {
    const c = getCtx();
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // ignore if audio context is blocked
  }
}

// Soft pixel UI click
export function playClick() {
  tone({ freq: 760, endFreq: 340, type: 'triangle', dur: 0.04, vol: 0.07 });
}

// Chatcat incoming bubble pop
export function playMessage() {
  tone({ freq: 540, endFreq: 720, type: 'sine', dur: 0.07, vol: 0.055 });
}

// Chatcat outgoing reply tick
export function playSend() {
  tone({ freq: 440, endFreq: 580, type: 'triangle', dur: 0.055, vol: 0.05 });
}

// Camera.exe shutter snap
export function playShutter() {
  playStatic(0.07, 0.09);
  tone({ freq: 1200, endFreq: 420, type: 'triangle', dur: 0.05, vol: 0.07, delay: 0.02 });
}

// Subtle footstep sound for walk-home scene (echo = softer delayed second footsteps behind player)
export function playFootstep(echo = false) {
  const vol = echo ? 0.038 : 0.065;
  const f = echo ? 145 : 175;
  tone({ freq: f, endFreq: 68, type: 'triangle', dur: 0.065, vol });
  playStatic(0.035, echo ? 0.018 : 0.03);
}

// Gentle school bell chime when finishing school exploration
export function playSchoolBell() {
  [659.25, 783.99, 587.33, 392.0].forEach((freq, i) => {
    tone({ freq, type: 'sine', dur: 0.36, vol: 0.06, delay: i * 0.24 });
  });
}

// Double phone vibration inside Iko's bag during class
export function playVibrate() {
  [0, 0.28].forEach((d) => {
    tone({ freq: 92, endFreq: 86, type: 'sawtooth', dur: 0.17, vol: 0.045, delay: d });
    tone({ freq: 138, endFreq: 128, type: 'triangle', dur: 0.17, vol: 0.035, delay: d });
  });
}

// Subtle low hum for Ren's brief "cracked" moment (PG, non-loud)
export function playCrackHum() {
  tone({ freq: 68, endFreq: 56, type: 'sine', dur: 0.42, vol: 0.05 });
  tone({ freq: 102, endFreq: 94, type: 'triangle', dur: 0.35, vol: 0.025, delay: 0.04 });
}

// Minimal, quiet, unsettling room-tone drone (soft detuned low sines — eerie without being noisy)
// Returns a controller with { stop() } for smooth fade-out.
export function startTenseAmbience() {
  try {
    const c = getCtx();
    const now = c.currentTime;
    const master = c.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(1.0, now + 0.9);
    master.connect(c.destination);

    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(135, now);
    lp.connect(master);

    // Just two very soft, slowly beating pure sine waves (creates quiet uneasy pressure)
    const oscs = [
      { f: 54.0, v: 0.042 },
      { f: 55.2, v: 0.036 },
    ].map(({ f, v }) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, now);
      g.gain.value = v;
      o.connect(g);
      g.connect(lp);
      o.start(now);
      return o;
    });

    let stopped = false;
    return {
      stop() {
        if (stopped) return;
        stopped = true;
        try {
          const t = c.currentTime;
          master.gain.cancelScheduledValues(t);
          master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
          master.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
          setTimeout(() => {
            oscs.forEach((o) => { try { o.stop(); } catch {} });
            try { master.disconnect(); } catch {}
          }, 800);
        } catch {}
      },
    };
  } catch {
    return { stop() {} };
  }
}

// Warm two-note chime when pressing Sign In
export function playSignIn() {
  tone({ freq: 523.25, type: 'triangle', dur: 0.14, vol: 0.08, delay: 0 });
  tone({ freq: 659.25, type: 'sine', dur: 0.24, vol: 0.08, delay: 0.08 });
}

// Soft ascending retro loading blip for each boot line
export function playBootTick(step = 0) {
  const notes = [392.0, 440.0, 493.88, 587.33]; // G4, A4, B4, D5
  const freq = notes[step % notes.length];
  tone({ freq, type: 'triangle', dur: 0.09, vol: 0.055 });
  tone({ freq: freq * 2, type: 'sine', dur: 0.06, vol: 0.025, delay: 0.02 });
}

// Unique dreamy pastel-retro OS startup jingle right when Desktop opens
// Combines a warm filtered synth pad swell with a playful Lydian music-box sparkle + soft echo
export function playDesktopOpen() {
  try {
    const c = getCtx();
    const now = c.currentTime;

    // 1. Warm pastel pad swell (Fmaj9: F3, C4, E4, G4, A4) through a gently opening low-pass filter
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.65);
    filter.frequency.exponentialRampToValueAtTime(900, now + 1.9);
    filter.Q.value = 1.4;
    filter.connect(c.destination);

    [174.61, 261.63, 329.63, 392.0, 440.0].forEach((freq, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.detune.setValueAtTime((i - 2) * 4, now); // subtle dreamy chorus shimmer
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);
      osc.connect(gain);
      gain.connect(filter);
      osc.start(now);
      osc.stop(now + 1.9);
    });

    // 2. Signature playful retro-chime motif (F5 -> A5 -> C6 -> B5 -> E6 -> G6)
    const motif = [
      { f: 698.46, t: 0.02, d: 0.24 }, // F5
      { f: 880.00, t: 0.13, d: 0.24 }, // A5
      { f: 1046.50, t: 0.24, d: 0.26 }, // C6
      { f: 987.77, t: 0.36, d: 0.22 }, // B5 (dreamy Lydian twist)
      { f: 1318.51, t: 0.48, d: 0.55 }, // E6
      { f: 1567.98, t: 0.62, d: 0.78 }, // G6 sparkle resolve
    ];

    motif.forEach(({ f, t, d }) => {
      // Main bell/pixel chime
      tone({ freq: f, type: 'sine', dur: d, vol: 0.065, delay: t });
      // Crisp 8-bit overtone pluck
      tone({ freq: f * 2, type: 'triangle', dur: d * 0.35, vol: 0.018, delay: t });
      // Soft dreamy echo tail
      tone({ freq: f, type: 'sine', dur: d * 0.9, vol: 0.02, delay: t + 0.19 });
    });
  } catch {
    // ignore if audio context is blocked
  }
}

// Mini-game SFX: correct memory saved
export function playCorrect() {
  tone({ freq: 587.33, type: 'triangle', dur: 0.12, vol: 0.07, delay: 0 });
  tone({ freq: 880.0, type: 'sine', dur: 0.22, vol: 0.07, delay: 0.09 });
}

// Mini-game SFX: wrong answer (gets slightly more warped per glitch level)
export function playWrong(level = 1) {
  const base = Math.max(110, 240 - level * 22);
  tone({ freq: base, endFreq: base * 0.72, type: 'sawtooth', dur: 0.16, vol: 0.055, delay: 0 });
  tone({ freq: base * 0.94, endFreq: base * 0.65, type: 'square', dur: 0.14, vol: 0.035, delay: 0.06 });
}

// Mini-game SFX: short soft static/cracking burst for Dark Sequence
export function playStatic(dur = 0.45, vol = 0.06) {
  try {
    const c = getCtx();
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      // subtle crackle + white noise
      data[i] = (Math.random() * 2 - 1) * (Math.random() > 0.92 ? 1 : 0.35);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start();
  } catch {
    // ignore
  }
}

// Louder eerie static + low rumble + crackle for the Dark Sequence fullscreen flash
export function playDarkFlash(dur = 2.2) {
  try {
    const c = getCtx();
    const now = c.currentTime;

    // 1. Loud harsh static/crackle burst
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (Math.random() > 0.85 ? 1 : 0.55);
    }
    const noise = c.createBufferSource();
    noise.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600, now);
    bp.Q.value = 0.7;
    const nGain = c.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.32, now + 0.04);
    nGain.gain.setValueAtTime(0.28, now + dur * 0.75);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(c.destination);
    noise.start(now);

    // 2. Deep unsettling sub-bass drone/rumble
    const sub = c.createOscillator();
    const subGain = c.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(58, now);
    sub.frequency.linearRampToValueAtTime(42, now + dur);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 180;
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.26, now + 0.06);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    sub.connect(lp);
    lp.connect(subGain);
    subGain.connect(c.destination);
    sub.start(now);
    sub.stop(now + dur + 0.05);
  } catch {
    // ignore
  }
}
