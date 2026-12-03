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

// Sharp cinematic horror jumpscare stinger (sub-bass slam + dissonant string/metallic shriek + burst)
export function playJumpscareStinger() {
  try {
    const c = getCtx();
    const now = c.currentTime;

    // 1. Deep chest-drop sub-bass impact thump
    const sub = c.createOscillator();
    const subGain = c.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.38, now + 0.012);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
    sub.connect(subGain);
    subGain.connect(c.destination);
    sub.start(now);
    sub.stop(now + 0.58);

    // 2. Dissonant horror string/brass cluster (minor 2nd + tritone shriek)
    const clusterFilter = c.createBiquadFilter();
    clusterFilter.type = 'bandpass';
    clusterFilter.frequency.setValueAtTime(2500, now);
    clusterFilter.frequency.exponentialRampToValueAtTime(880, now + 0.68);
    clusterFilter.Q.value = 1.4;
    const clusterGain = c.createGain();
    clusterGain.gain.setValueAtTime(0.001, now);
    clusterGain.gain.linearRampToValueAtTime(0.16, now + 0.015);
    clusterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    clusterFilter.connect(clusterGain);
    clusterGain.connect(c.destination);

    [554.37, 587.33, 783.99, 830.61].forEach((f, idx) => {
      const o = c.createOscillator();
      o.type = idx % 2 === 0 ? 'sawtooth' : 'square';
      o.frequency.setValueAtTime(f, now);
      o.frequency.exponentialRampToValueAtTime(f * (idx % 2 === 0 ? 0.94 : 1.03), now + 0.68);
      o.connect(clusterFilter);
      o.start(now);
      o.stop(now + 0.74);
    });

    // 3. Piercing high-pitched violin/metallic screech accent
    [1660, 1748].forEach((f) => {
      const hi = c.createOscillator();
      const hiG = c.createGain();
      hi.type = 'sawtooth';
      hi.frequency.setValueAtTime(f, now);
      hi.frequency.exponentialRampToValueAtTime(f * 0.93, now + 0.52);
      hiG.gain.setValueAtTime(0.001, now);
      hiG.gain.linearRampToValueAtTime(0.055, now + 0.014);
      hiG.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
      hi.connect(hiG);
      hiG.connect(c.destination);
      hi.start(now);
      hi.stop(now + 0.6);
    });

    // 4. Crisp air/impact noise transient
    const len = Math.floor(c.sampleRate * 0.24);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = c.createBufferSource();
    noise.buffer = buf;
    const nFilter = c.createBiquadFilter();
    nFilter.type = 'bandpass';
    nFilter.frequency.setValueAtTime(1900, now);
    nFilter.Q.value = 0.8;
    const nGain = c.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.18, now + 0.008);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(c.destination);
    noise.start(now);
  } catch {
    // ignore
  }
}

// Soft tactile smartphone flashlight toggle click (Bab 4 — tombol F)
export function playFlashlightClick(turningOn = true) {
  tone({
    freq: turningOn ? 1180 : 860,
    endFreq: turningOn ? 520 : 380,
    type: 'triangle',
    dur: 0.032,
    vol: 0.055,
  });
  playStatic(0.018, 0.025);
}

// Electric power outage drop (hum stops + low relay thump for Bab 4 BLACKOUT_AWAL)
export function playPowerOutage() {
  try {
    const c = getCtx();
    const now = c.currentTime;
    const hum = c.createOscillator();
    const g = c.createGain();
    hum.type = 'sawtooth';
    hum.frequency.setValueAtTime(110, now);
    hum.frequency.exponentialRampToValueAtTime(28, now + 0.55);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, now);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
    hum.connect(lp);
    lp.connect(g);
    g.connect(c.destination);
    hum.start(now);
    hum.stop(now + 0.62);
    // Crisp breaker snap click
    tone({ freq: 240, endFreq: 75, type: 'square', dur: 0.045, vol: 0.08 });
  } catch {
    // ignore
  }
}

// Soft rain drizzle ambience for Bab 4 night house (Bagian 11)
export function startDrizzleAmbience() {
  try {
    const c = getCtx();
    const len = Math.floor(c.sampleRate * 2.5);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.06 * white) / 1.06;
      data[i] = last * 1.8;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1150;
    bp.Q.value = 0.55;
    const gain = c.createGain();
    const now = c.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.022, now + 1.2);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(c.destination);
    src.start(now);

    let stopped = false;
    return {
      stop() {
        if (stopped) return;
        stopped = true;
        try {
          const t = c.currentTime;
          gain.gain.cancelScheduledValues(t);
          gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), t);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
          setTimeout(() => {
            try { src.stop(); } catch {}
            try { gain.disconnect(); } catch {}
          }, 650);
        } catch {}
      },
    };
  } catch {
    return { stop() {} };
  }
}

// Directional 3D intruder footsteps using Web Audio PannerNode (Bagian 11)
// localX: right(+)/left(-), localZ: behind(+)/front(-) relative to camera
export function playSpatialFootstep(localX = 0, localZ = -2, heavy = false) {
  try {
    const c = getCtx();
    const now = c.currentTime;
    const panner = c.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 1.6;
    panner.maxDistance = 18;
    panner.rolloffFactor = 1.35;
    panner.positionX.setValueAtTime(localX, now);
    panner.positionY.setValueAtTime(-0.4, now);
    panner.positionZ.setValueAtTime(localZ, now);
    panner.connect(c.destination);

    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 128 : 108, now);
    osc.frequency.exponentialRampToValueAtTime(44, now + 0.09);
    g.gain.setValueAtTime(heavy ? 0.24 : 0.16, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(g);
    g.connect(panner);
    osc.start(now);
    osc.stop(now + 0.12);

    // Subtle shoe grit transient
    const len = Math.floor(c.sampleRate * 0.05);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.6;
    const ns = c.createBufferSource();
    ns.buffer = buf;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = heavy ? 680 : 480;
    const ng = c.createGain();
    ng.gain.setValueAtTime(heavy ? 0.08 : 0.045, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    ns.connect(lp);
    lp.connect(ng);
    ng.connect(panner);
    ns.start(now);
  } catch {
    // ignore
  }
}

// Metallic window latch prying & glass creak (FORCING_WINDOW)
export function playWindowForcingSfx() {
  try {
    const c = getCtx();
    const now = c.currentTime;
    // Metallic rattle
    [0, 0.16, 0.38].forEach((d) => {
      tone({ freq: 420 + d * 120, endFreq: 210, type: 'sawtooth', dur: 0.09, vol: 0.045, delay: d });
    });
    // Wood/glass creak groan
    const creak = c.createOscillator();
    const cg = c.createGain();
    creak.type = 'sawtooth';
    creak.frequency.setValueAtTime(290, now + 0.48);
    creak.frequency.linearRampToValueAtTime(165, now + 1.05);
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 720;
    bp.Q.value = 3.5;
    cg.gain.setValueAtTime(0.0001, now + 0.48);
    cg.gain.linearRampToValueAtTime(0.055, now + 0.62);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 1.12);
    creak.connect(bp);
    bp.connect(cg);
    cg.connect(c.destination);
    creak.start(now + 0.48);
    creak.stop(now + 1.15);
  } catch {
    // ignore
  }
}

// Soft double-thump heartbeat when intruder is close (strength: 0.1..1.0)
export function playHeartbeat(strength = 0.5) {
  const v = Math.max(0.015, Math.min(0.14, strength * 0.12));
  tone({ freq: 62, endFreq: 38, type: 'sine', dur: 0.11, vol: v, delay: 0 });
  tone({ freq: 54, endFreq: 34, type: 'sine', dur: 0.12, vol: v * 0.72, delay: 0.16 });
}

// Soft muffled furniture bump when walking normal speed into an obstacle
export function playBumpSfx() {
  tone({ freq: 115, endFreq: 48, type: 'triangle', dur: 0.09, vol: 0.075 });
  playStatic(0.04, 0.025);
}

// PG Camera signal disconnect thump when caught (Bagian 6.8 — non-violent, muted drop)
export function playDisconnectSfx() {
  tone({ freq: 140, endFreq: 32, type: 'sine', dur: 0.34, vol: 0.14 });
  playStatic(0.26, 0.065);
}

// Soft player breath exhale while hiding (Bagian 11 — stops when holding Space)
export function playBreathSfx() {
  try {
    const c = getCtx();
    const dur = 0.55;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 620;
    bp.Q.value = 1.6;
    const g = c.createGain();
    g.gain.value = 0.028;
    src.connect(bp);
    bp.connect(g);
    g.connect(c.destination);
    src.start();
  } catch {}
}

// Sharp gasp when breath meter runs out while hiding (emits 3m noise!)
export function playGaspSfx() {
  playStatic(0.32, 0.085);
  tone({ freq: 310, endFreq: 520, type: 'sine', dur: 0.24, vol: 0.045 });
}

// Phone vibrate + muted smartphone ringtone while hiding (Bagian 6.6 & 11)
export function playPhoneRingSfx() {
  // Wood surface vibration buzz
  tone({ freq: 88, endFreq: 82, type: 'sawtooth', dur: 0.26, vol: 0.06, delay: 0 });
  // Soft phone chime arpeggio
  tone({ freq: 659.25, type: 'sine', dur: 0.16, vol: 0.06, delay: 0.05 });
  tone({ freq: 880.0, type: 'sine', dur: 0.18, vol: 0.055, delay: 0.22 });
  tone({ freq: 783.99, type: 'sine', dur: 0.22, vol: 0.05, delay: 0.4 });
}

// Heavy MCB breaker clack + electric power-on hum swell (Bagian 6.7)
export function playMcbFlipSfx() {
  tone({ freq: 280, endFreq: 95, type: 'square', dur: 0.055, vol: 0.12 });
  tone({ freq: 52, endFreq: 112, type: 'sine', dur: 0.45, vol: 0.07, delay: 0.04 });
  playStatic(0.06, 0.05);
}

// Loud window climb/vault clatter + heavy landing thud (9.5m noise!)
export function playVaultSfx() {
  tone({ freq: 190, endFreq: 75, type: 'sawtooth', dur: 0.14, vol: 0.11, delay: 0 });
  playStatic(0.14, 0.075);
  tone({ freq: 120, endFreq: 42, type: 'triangle', dur: 0.18, vol: 0.16, delay: 0.28 });
  playStatic(0.09, 0.06);
}

// Loud piercing home-gate security alarm when player tries to flee onto the street!
// Returns { stop() } controller.
export function playGateAlarmSfx(durationSec = 6.0) {
  try {
    const c = getCtx();
    const now = c.currentTime;
    const master = c.createGain();
    master.gain.setValueAtTime(0.19, now);
    master.connect(c.destination);

    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'square';

    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1350;
    bp.Q.value = 1.1;

    // Alternating urgent two-tone siren (980 Hz <-> 1380 Hz every 0.22s)
    const steps = Math.ceil(durationSec / 0.22);
    for (let i = 0; i < steps; i++) {
      const t = now + i * 0.22;
      const hi = i % 2 === 0;
      osc1.frequency.setValueAtTime(hi ? 1380 : 940, t);
      osc2.frequency.setValueAtTime(hi ? 1392 : 950, t);
    }

    osc1.connect(bp);
    osc2.connect(bp);
    bp.connect(master);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.05);
    osc2.stop(now + durationSec + 0.05);

    let stopped = false;
    return {
      stop() {
        if (stopped) return;
        stopped = true;
        try {
          const t = c.currentTime;
          master.gain.cancelScheduledValues(t);
          master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
          master.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
          setTimeout(() => {
            try { osc1.stop(); } catch {}
            try { osc2.stop(); } catch {}
            try { master.disconnect(); } catch {}
          }, 180);
        } catch {}
      },
    };
  } catch {
    return { stop() {} };
  }
}

// Bab 5 Tahap 3 — Crisp hammer-on-nail wood thud (Ending 1 window boarding minigame)
export function playHammerHitSfx(good = true) {
  if (good) {
    tone({ freq: 240, endFreq: 75, type: 'triangle', dur: 0.085, vol: 0.14 });
    tone({ freq: 980, endFreq: 420, type: 'square', dur: 0.03, vol: 0.06 });
    playStatic(0.035, 0.045);
  } else {
    tone({ freq: 140, endFreq: 90, type: 'sawtooth', dur: 0.07, vol: 0.07 });
  }
}

// Bab 5 Tahap 3 — Metallic door lock / deadbolt / chain latch click (Ending 1)
export function playLockClickSfx(step = 1) {
  const base = 360 + step * 75;
  tone({ freq: base, endFreq: base * 0.55, type: 'square', dur: 0.045, vol: 0.085 });
  tone({ freq: base * 1.4, type: 'triangle', dur: 0.04, vol: 0.055, delay: 0.055 });
}

// Bab 5 Tahap 3 — Soft laptop keyboard "tik tik" click (Ending 2 sofa reveal)
export function playTypingTickSfx() {
  tone({ freq: 1120 + Math.random() * 220, endFreq: 680, type: 'triangle', dur: 0.022, vol: 0.032 });
}

// Bab 5 Tahap 4 — Subtle slow door creak (Ending 3 implied midnight scene)
export function playDoorCreakSfx() {
  tone({ freq: 148, endFreq: 196, type: 'sawtooth', dur: 0.36, vol: 0.04 });
  tone({ freq: 196, endFreq: 126, type: 'sawtooth', dur: 0.48, vol: 0.032, delay: 0.34 });
}

// Bab 5 Tahap 4 — Subtle system uninstall chime (Ending 4 REN_OS cleanup)
export function playUninstallBeepSfx(done = false) {
  if (done) {
    tone({ freq: 523, endFreq: 659, type: 'sine', dur: 0.14, vol: 0.065 });
    tone({ freq: 659, endFreq: 784, type: 'sine', dur: 0.22, vol: 0.07, delay: 0.14 });
  } else {
    tone({ freq: 440, endFreq: 380, type: 'triangle', dur: 0.06, vol: 0.045 });
  }
}

// Bab 5 Band C — Pulse-pounding psychological thriller chase music (procedural Web Audio 138 BPM ostinato + kick + dissonant tension pad)
// Returns { setIntensity(0..1), setPaused(bool), stop() }
export function startBab5ChaseMusic() {
  try {
    const c = getCtx();
    const now = c.currentTime;
    const master = c.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.85, now + 0.55);
    master.connect(c.destination);

    // Subtle eerie dissonant high string drone (D4 + Eb4 minor-2nd tension)
    const padFilter = c.createBiquadFilter();
    padFilter.type = 'bandpass';
    padFilter.frequency.setValueAtTime(760, now);
    padFilter.Q.value = 1.6;
    const padGain = c.createGain();
    padGain.gain.setValueAtTime(0.025, now);
    padFilter.connect(padGain);
    padGain.connect(master);

    const padOscs = [293.66, 311.13, 415.3].map((f, idx) => {
      const o = c.createOscillator();
      o.type = idx === 2 ? 'triangle' : 'sawtooth';
      o.frequency.setValueAtTime(f, now);
      o.connect(padFilter);
      o.start(now);
      return o;
    });

    // Driving dark Phrygian bass ostinato (D2, D2, Eb2, D2, F2, D2, C#2, D2) at 138 BPM (16th note = ~108ms)
    const bassPattern = [73.42, 73.42, 77.78, 73.42, 87.31, 73.42, 69.30, 73.42];
    const hiPattern = [587.33, 0, 622.25, 0, 0, 587.33, 554.37, 0];
    let stepIdx = 0;
    let intensity = 0.35;
    let paused = false;
    let stopped = false;

    const tick = () => {
      if (stopped || paused) return;
      try {
        const t = c.currentTime;
        const step = stepIdx % 8;

        // 1. Pounding sub-kick on beats 0, 2, 4, 6 (plus frantic syncopation on 7 when danger high!)
        if (step % 2 === 0 || (intensity > 0.55 && step === 7)) {
          const kOsc = c.createOscillator();
          const kG = c.createGain();
          kOsc.type = 'sine';
          kOsc.frequency.setValueAtTime(118, t);
          kOsc.frequency.exponentialRampToValueAtTime(36, t + 0.13);
          kG.gain.setValueAtTime(0.001, t);
          kG.gain.linearRampToValueAtTime(0.18 + intensity * 0.12, t + 0.008);
          kG.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
          kOsc.connect(kG);
          kG.connect(master);
          kOsc.start(t);
          kOsc.stop(t + 0.17);
        }

        // 2. Urgent resonant sawtooth bass pulse
        const bFreq = bassPattern[step];
        const bOsc = c.createOscillator();
        const bFilt = c.createBiquadFilter();
        const bG = c.createGain();
        bOsc.type = 'sawtooth';
        bOsc.frequency.setValueAtTime(bFreq, t);
        bFilt.type = 'lowpass';
        bFilt.frequency.setValueAtTime(240 + intensity * 520, t);
        bFilt.Q.value = 3.2;
        bG.gain.setValueAtTime(0.001, t);
        bG.gain.linearRampToValueAtTime(0.095 + intensity * 0.05, t + 0.01);
        bG.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
        bOsc.connect(bFilt);
        bFilt.connect(bG);
        bG.connect(master);
        bOsc.start(t);
        bOsc.stop(t + 0.16);

        // 3. Sharp tense staccato string/piano stab on select off-beats when intensity rises
        const hFreq = hiPattern[step];
        if (hFreq > 0 && (intensity > 0.25 || step === 0)) {
          const hOsc = c.createOscillator();
          const hG = c.createGain();
          hOsc.type = 'triangle';
          hOsc.frequency.setValueAtTime(hFreq, t);
          hG.gain.setValueAtTime(0.001, t);
          hG.gain.linearRampToValueAtTime(0.022 + intensity * 0.032, t + 0.008);
          hG.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
          hOsc.connect(hG);
          hG.connect(master);
          hOsc.start(t);
          hOsc.stop(t + 0.13);
        }

        // 4. Crisp metallic clock/hi-hat tick for urgency
        const len = Math.floor(c.sampleRate * 0.025);
        const buf = c.createBuffer(1, len, c.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const nSrc = c.createBufferSource();
        nSrc.buffer = buf;
        const hp = c.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 5200;
        const nG = c.createGain();
        nG.gain.setValueAtTime(step % 2 === 1 ? 0.035 + intensity * 0.025 : 0.015, t);
        nG.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);
        nSrc.connect(hp);
        hp.connect(nG);
        nG.connect(master);
        nSrc.start(t);

        stepIdx += 1;
      } catch {
        // ignore audio context interruptions
      }
    };

    const intervalId = setInterval(tick, 145);
    tick();

    return {
      setIntensity(val) {
        if (stopped) return;
        intensity = Math.max(0, Math.min(1, Number(val) || 0));
        try {
          const t = c.currentTime;
          padGain.gain.setTargetAtTime(0.018 + intensity * 0.048, t, 0.25);
          padFilter.frequency.setTargetAtTime(620 + intensity * 780, t, 0.25);
        } catch {}
      },
      setPaused(isPaused) {
        if (stopped) return;
        paused = !!isPaused;
        try {
          const t = c.currentTime;
          master.gain.setTargetAtTime(paused ? 0.0001 : 0.85, t, 0.12);
        } catch {}
      },
      stop() {
        if (stopped) return;
        stopped = true;
        clearInterval(intervalId);
        try {
          const t = c.currentTime;
          master.gain.cancelScheduledValues(t);
          master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
          master.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
          setTimeout(() => {
            padOscs.forEach((o) => { try { o.stop(); } catch {} });
            try { master.disconnect(); } catch {}
          }, 600);
        } catch {}
      },
    };
  } catch {
    return { setIntensity() {}, setPaused() {}, stop() {} };
  }
}

// =========================================================================
// MAKE YOUR ALBUM — TENSE / LIMINAL HORROR AMBIENCE (Backrooms / eerie photo)
// Combines an unsettling initial drop sting, 60Hz fluorescent hum, beating
// sub-bass drone, dissonant minor-second swell, and slow uneasy heartbeat pulse.
// =========================================================================
export function startAlbumTenseSound() {
  try {
    const c = getCtx();
    const now = c.currentTime;

    const master = c.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.9, now + 0.45);
    master.connect(c.destination);

    // 1. Opening eerie drop sting
    const stingOsc = c.createOscillator();
    const stingGain = c.createGain();
    stingOsc.type = 'triangle';
    stingOsc.frequency.setValueAtTime(76, now);
    stingOsc.frequency.exponentialRampToValueAtTime(36, now + 0.85);
    stingGain.gain.setValueAtTime(0.0001, now);
    stingGain.gain.linearRampToValueAtTime(0.14, now + 0.04);
    stingGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
    stingOsc.connect(stingGain);
    stingGain.connect(master);
    stingOsc.start(now);
    stingOsc.stop(now + 1.15);

    const oscs = [];

    // 2. Deep beating sub-bass pressure (48 Hz + 49.4 Hz)
    const subFilter = c.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(140, now);
    subFilter.connect(master);

    [
      { f: 48.0, v: 0.078 },
      { f: 49.4, v: 0.068 },
    ].forEach(({ f, v }) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, now);
      g.gain.value = v;
      o.connect(g);
      g.connect(subFilter);
      o.start(now);
      oscs.push(o);
    });

    // 3. Liminal fluorescent lamp buzz (60 Hz + 120 Hz bandpass)
    const buzzFilter = c.createBiquadFilter();
    buzzFilter.type = 'bandpass';
    buzzFilter.frequency.setValueAtTime(190, now);
    buzzFilter.Q.value = 1.8;
    const buzzGain = c.createGain();
    buzzGain.gain.value = 0.028;
    buzzFilter.connect(buzzGain);
    buzzGain.connect(master);

    [60, 120].forEach((f) => {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, now);
      o.connect(buzzFilter);
      o.start(now);
      oscs.push(o);
    });

    // 4. Dissonant minor-second horror pad (D3 + Eb3 + eerie tritone Ab4) with slow breathing LFO
    const padFilter = c.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(520, now);
    padFilter.Q.value = 2.0;
    const padGain = c.createGain();
    padGain.gain.value = 0.036;
    padFilter.connect(padGain);
    padGain.connect(master);

    const lfo = c.createOscillator();
    const lfoDepth = c.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.18, now);
    lfoDepth.gain.setValueAtTime(220, now);
    lfo.connect(lfoDepth);
    lfoDepth.connect(padFilter.frequency);
    lfo.start(now);
    oscs.push(lfo);

    [
      { f: 146.83, t: 'sawtooth', v: 0.45 },
      { f: 155.56, t: 'sawtooth', v: 0.42 },
      { f: 415.30, t: 'sine', v: 0.14 },
    ].forEach(({ f, t, v }) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = t;
      o.frequency.setValueAtTime(f, now);
      g.gain.value = v;
      o.connect(g);
      g.connect(padFilter);
      o.start(now);
      oscs.push(o);
    });

    // 5. Slow uneasy low thump pulse every 2.2s
    let stopped = false;
    const pulse = () => {
      if (stopped) return;
      try {
        const t0 = c.currentTime;
        const pOsc = c.createOscillator();
        const pGain = c.createGain();
        pOsc.type = 'sine';
        pOsc.frequency.setValueAtTime(56, t0);
        pOsc.frequency.exponentialRampToValueAtTime(32, t0 + 0.28);
        pGain.gain.setValueAtTime(0.0001, t0);
        pGain.gain.linearRampToValueAtTime(0.085, t0 + 0.025);
        pGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34);
        pOsc.connect(pGain);
        pGain.connect(master);
        pOsc.start(t0);
        pOsc.stop(t0 + 0.38);
      } catch {}
    };
    const pulseId = setInterval(pulse, 2200);

    return {
      stop() {
        if (stopped) return;
        stopped = true;
        clearInterval(pulseId);
        try {
          const t = c.currentTime;
          master.gain.cancelScheduledValues(t);
          master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), t);
          master.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
          setTimeout(() => {
            oscs.forEach((o) => { try { o.stop(); } catch {} });
            try { master.disconnect(); } catch {}
          }, 540);
        } catch {}
      },
    };
  } catch {
    return { stop() {} };
  }
}
