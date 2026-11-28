// Motor de audio analógico espacial años 80 (inspirado en Ulises 31 + R-Type Dimensions):
// - Bus maestro con compresor + eco estéreo espacial (delay con feedback filtrado) para sonido cálido 80s.
// - Soporte híbrido para pista MP3/OGG real si el usuario la carga o existe assets/music/theme.mp3.
// - Efectos de telemetría de SHIRKA, Hyper Wave Cannon, bloqueo de Force Pod y percusión con reverb ochentera.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.fxBus = null;
    this.muted = false;
    this.chargeOsc = null;
    this.chargeSub = null;
    this.chargeGain = null;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.bossMode = false;
    this.stage = 1;

    this.customAudio = null;
    this.customTrackName = null;
    this.stageTracks = {}; // { 1: Audio, 2: Audio } pistas reales extraídas de la serie
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Cadena master con compresor suave y eco espacial años 80
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      comp.connect(this.ctx.destination);
      this.master = comp;

      const delay = this.ctx.createDelay(0.6);
      delay.delayTime.value = 0.22;
      const fb = this.ctx.createGain();
      fb.gain.value = 0.28;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2100;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.24;

      delay.connect(lp);
      lp.connect(fb);
      fb.connect(delay);
      lp.connect(wet);
      wet.connect(this.master);
      this.fxBus = delay;
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  out() {
    return this.master || this.ctx.destination;
  }

  connectSpace(node) {
    node.connect(this.out());
    if (this.fxBus) node.connect(this.fxBus);
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.customAudio) {
      this.customAudio.muted = muted;
    }
    for (const a of Object.values(this.stageTracks)) {
      a.muted = muted;
    }
    if (muted) {
      this.stopCharge();
      this.stopBgm();
    }
  }

  registerStageTrack(stageNum, url) {
    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = 0.48;
    audio.preload = "auto";
    audio.muted = this.muted;
    audio.addEventListener("error", () => {
      delete this.stageTracks[stageNum];
    });
    this.stageTracks[stageNum] = audio;
  }

  setBossMode(enabled) {
    this.bossMode = enabled;
  }

  setStage(stage) {
    this.stage = stage;
  }

  // Telemetría informática de SHIRKA (ordenador de a bordo del Odiseus)
  playShirkaVoice() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [880, 1174.66, 987.77, 1318.51, 1046.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      this.connectSpace(gain);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + 0.055);
    });
  }

  playSwordSwing() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.11);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain).connect(this.out());
    osc.start(now);
    osc.stop(now + 0.125);
  }

  playMeleeHit() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.08);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(gain).connect(this.out());
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playSplitToggle(split) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = split ? [330, 493.88, 659.25] : [659.25, 493.88, 330];
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.055, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      this.connectSpace(gain);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  playVictoryFanfare() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 523.25, 659.25, 880, 783.99, 880, 1046.5];
    const times = [0, 0.13, 0.26, 0.42, 0.6, 0.74, 0.92];
    notes.forEach((f, i) => {
      for (const det of [-6, 6]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = det < 0 ? "sawtooth" : "square";
        const t = now + times[i];
        osc.frequency.setValueAtTime(f, t);
        osc.detune.setValueAtTime(det, t);
        gain.gain.setValueAtTime(0.04, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
        this.connectSpace(gain);
        osc.connect(gain);
        osc.start(t);
        osc.stop(t + 0.36);
      }
    });
  }

  loadCustomTrack(fileOrUrl, label = "Pista personalizada") {
    this.stopBgm();
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio = null;
    }
    const url = typeof fileOrUrl === "string" ? fileOrUrl : URL.createObjectURL(fileOrUrl);
    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = 0.45;
    audio.muted = this.muted;
    this.customAudio = audio;
    this.customTrackName = label;
    if (!this.muted) {
      audio.play().catch(() => {});
    }
  }

  clearCustomTrack() {
    if (this.customAudio) {
      this.customAudio.pause();
      this.customAudio = null;
    }
    this.customTrackName = null;
  }

  playLaser(level = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = level >= 3 ? "square" : "sawtooth";
    osc.frequency.setValueAtTime(860 + level * 70, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.085);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2600, now);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(filter).connect(gain).connect(this.out());
    osc.start(now);
    osc.stop(now + 0.095);
  }

  playPowerUp() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      this.connectSpace(gain);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  playWarning() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.36;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.linearRampToValueAtTime(280, t + 0.28);
      gain.gain.setValueAtTime(0.075, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      this.connectSpace(gain);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + 0.31);
    }
  }

  updateCharge(ratio, hyperRatio = 0) {
    if (this.muted || ratio <= 0.08) {
      this.stopCharge();
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (!this.chargeOsc) {
      this.chargeOsc = ctx.createOscillator();
      this.chargeSub = ctx.createOscillator();
      this.chargeGain = ctx.createGain();
      this.chargeOsc.type = "triangle";
      this.chargeSub.type = "sawtooth";
      this.chargeGain.gain.setValueAtTime(0.01, now);
      this.chargeOsc.connect(this.chargeGain);
      this.chargeSub.connect(this.chargeGain);
      this.chargeGain.connect(this.out());
      this.chargeOsc.start(now);
      this.chargeSub.start(now);
    }
    const freq = 190 + ratio * 620 + hyperRatio * 420;
    this.chargeOsc.frequency.setTargetAtTime(freq, now, 0.02);
    this.chargeSub.frequency.setTargetAtTime(freq * 0.5, now, 0.02);
    this.chargeGain.gain.setTargetAtTime(0.025 + ratio * 0.035 + hyperRatio * 0.025, now, 0.02);
  }

  stopCharge() {
    if (this.chargeOsc && this.ctx) {
      try {
        this.chargeOsc.stop();
        this.chargeSub?.stop();
        this.chargeOsc.disconnect();
        this.chargeSub?.disconnect();
        this.chargeGain.disconnect();
      } catch (_) {}
    }
    this.chargeOsc = null;
    this.chargeSub = null;
    this.chargeGain = null;
  }

  playWaveCannon(power, isHyper = false) {
    this.stopCharge();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = isHyper ? 0.62 : 0.38;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    sub.type = "square";
    osc.frequency.setValueAtTime(isHyper ? 980 : 540 + power * 380, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + dur);
    sub.frequency.setValueAtTime(isHyper ? 240 : 170, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + dur);

    gain.gain.setValueAtTime(isHyper ? 0.22 : 0.13 + power * 0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.01);

    osc.connect(gain);
    sub.connect(gain);
    this.connectSpace(gain);
    osc.start(now);
    sub.start(now);
    osc.stop(now + dur + 0.02);
    sub.stop(now + dur + 0.02);
  }

  playPodToggle(attached) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(attached ? 340 : 640, now);
    osc.frequency.exponentialRampToValueAtTime(attached ? 720 : 280, now + 0.11);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain).connect(this.out());
    osc.start(now);
    osc.stop(now + 0.12);
  }

  playShieldBlock() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1120, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.055);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain).connect(this.out());
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playExplosion(big = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = big ? 0.54 : 0.21;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.45);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(big ? 980 : 1500, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(big ? 0.22 : 0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter).connect(gain);
    this.connectSpace(gain);
    noise.start(now);
  }

  playKick(ctx, now) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.12);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain).connect(this.out());
    osc.start(now);
    osc.stop(now + 0.135);
  }

  // Caja ochentera con "gated reverb" estilo space-disco 1981
  playSnare(ctx, now) {
    const dur = 0.13;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 0.75);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1650, now);
    filter.Q.setValueAtTime(0.9, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter).connect(gain);
    this.connectSpace(gain);
    noise.start(now);
  }

  playHiHat(ctx, now) {
    const dur = 0.035;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.setValueAtTime(6800, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.025, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(filter).connect(gain).connect(this.out());
    noise.start(now);
  }

  // Cuerdas analógicas cálidas (2 osciladores desafinados tipo Roland VP-330 / Jupiter-8)
  playPadChord(ctx, now, freqs) {
    for (const f of freqs) {
      for (const det of [-8, 8]) {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(f, now);
        osc.detune.setValueAtTime(det, now);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1200, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.011, now + 0.16);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
        osc.connect(filter).connect(gain);
        this.connectSpace(gain);
        osc.start(now);
        osc.stop(now + 1.24);
      }
    }
  }

  startBgm() {
    if (this.muted) return;

    // Pausa cualquier pista previa antes de arrancar la del episodio actual
    for (const a of Object.values(this.stageTracks)) {
      a.pause();
    }

    if (this.customAudio) {
      this.customAudio.play().catch(() => {});
      return;
    }

    const stageAudio = this.stageTracks[this.stage] || this.stageTracks[1];
    if (stageAudio) {
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
      stageAudio.currentTime = 0;
      stageAudio.play().catch(() => {});
      return;
    }

    if (this.bgmTimer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Tema 1: Homenaje synth-orchestral a la sintonía espacial de Ulises 31 (1981)
    // Progresión heroica menor con cadencia andaluza/griega (Am - G - F - E7 / Dm - E7)
    const chordsStage1 = [
      [220, 261.63, 329.63], // Am
      [196, 246.94, 293.66], // G
      [174.61, 220, 261.63], // F
      [164.81, 207.65, 246.94], // E
      [293.66, 349.23, 440], // Dm
      [220, 261.63, 329.63], // Am
      [174.61, 220, 293.66], // Dm/F
      [164.81, 207.65, 329.63], // E7
    ];

    const chordsStage2 = [
      [164.81, 196, 246.94], // Em
      [130.81, 164.81, 196], // C
      [146.83, 185, 220], // D
      [123.47, 155.56, 185], // B
    ];

    const chordsBrawler = [
      [146.83, 174.61, 220],
      [130.81, 164.81, 196],
      [116.54, 146.83, 174.61],
      [110, 138.59, 164.81],
    ];

    const chordsBoss = [
      [220, 261.63, 329.63],
      [233.08, 293.66, 349.23],
      [220, 261.63, 329.63],
      [164.81, 207.65, 261.63],
    ];

    // Bajo galopante disco-espacial en octavas (64 pasos)
    const bassStage1 = [
      110, 220, 110, 220, 110, 220, 110, 220,
      98, 196, 98, 196, 98, 196, 98, 196,
      87.31, 174.61, 87.31, 174.61, 87.31, 174.61, 87.31, 174.61,
      82.41, 164.81, 82.41, 164.81, 98, 196, 103.83, 207.65,
      146.83, 293.66, 146.83, 293.66, 146.83, 293.66, 130.81, 261.63,
      110, 220, 110, 220, 110, 220, 98, 196,
      87.31, 174.61, 87.31, 174.61, 98, 196, 87.31, 174.61,
      82.41, 164.81, 82.41, 164.81, 103.83, 164.81, 123.47, 164.81,
    ];

    // Melodía synth-brass heroica 64 pasos ("U-li-ses..." / fanfarria espacial 1981)
    const leadStage1 = [
      440, 0, 440, 523.25, 659.25, 0, 659.25, 587.33,
      587.33, 0, 493.88, 523.25, 587.33, 0, 392, 0,
      349.23, 0, 440, 523.25, 587.33, 523.25, 440, 349.23,
      329.63, 0, 415.3, 493.88, 659.25, 0, 0, 0,
      587.33, 0, 659.25, 698.46, 880, 0, 783.99, 698.46,
      659.25, 0, 587.33, 523.25, 659.25, 0, 440, 0,
      523.25, 0, 493.88, 440, 587.33, 0, 523.25, 493.88,
      659.25, 0, 0, 523.25, 493.88, 440, 415.3, 0,
    ];

    // Arpegio cósmico cristalino estilo campana analógica
    const arpStage1 = [
      880, 1046.5, 1318.5, 1046.5, 783.99, 987.77, 1174.66, 987.77,
      698.46, 880, 1046.5, 880, 659.25, 830.61, 987.77, 1318.5,
    ];

    const bassStage2 = [
      82.41, 164.81, 82.41, 164.81, 98, 196, 82.41, 164.81,
      65.41, 130.81, 65.41, 130.81, 73.42, 146.83, 65.41, 130.81,
      73.42, 146.83, 73.42, 146.83, 82.41, 164.81, 73.42, 146.83,
      61.74, 123.47, 73.42, 146.83, 82.41, 164.81, 98, 196,
    ];
    const leadStage2 = [
      659.25, 587.33, 493.88, 0, 659.25, 783.99, 739.99, 0,
      523.25, 493.88, 392, 0, 523.25, 659.25, 587.33, 0,
      587.33, 523.25, 440, 0, 587.33, 739.99, 659.25, 0,
      493.88, 0, 587.33, 632.25, 739.99, 0, 987.77, 0,
    ];

    const bassBrawler = [
      73.42, 73.42, 146.83, 73.42, 110, 73.42, 130.81, 146.83,
      65.41, 65.41, 130.81, 65.41, 98, 65.41, 116.54, 130.81,
      58.27, 58.27, 116.54, 58.27, 87.31, 58.27, 98, 116.54,
      55, 55, 110, 55, 82.41, 98, 110, 130.81,
    ];
    const leadBrawler = [
      293.66, 0, 349.23, 392, 440, 0, 392, 349.23,
      261.63, 0, 329.63, 392, 349.23, 0, 329.63, 293.66,
      233.08, 0, 293.66, 349.23, 392, 0, 349.23, 293.66,
      220, 0, 277.18, 329.63, 440, 0, 523.25, 0,
    ];

    const bossBass = [
      110, 110, 220, 110, 116.54, 110, 220, 110,
      130.81, 110, 220, 110, 123.47, 110, 196, 110,
    ];
    const bossLead = [
      440, 0, 466.16, 440, 587.33, 0, 523.25, 466.16,
      440, 0, 329.63, 0, 392, 440, 466.16, 659.25,
    ];

    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return;
      const now = this.ctx.currentTime;
      const step = this.bgmStep++;

      const isBrawler = this.stage === 99;
      const isZotra = this.stage === 2;

      const bArr = this.bossMode
        ? bossBass
        : isBrawler
        ? bassBrawler
        : isZotra
        ? bassStage2
        : bassStage1;
      const lArr = this.bossMode
        ? bossLead
        : isBrawler
        ? leadBrawler
        : isZotra
        ? leadStage2
        : leadStage1;
      const bFreq = bArr[step % bArr.length];
      const lFreq = lArr[step % lArr.length];

      // Pad analógico cada 8 pasos
      if (step % 8 === 0) {
        const cArr = this.bossMode
          ? chordsBoss
          : isBrawler
          ? chordsBrawler
          : isZotra
          ? chordsStage2
          : chordsStage1;
        this.playPadChord(ctx, now, cArr[Math.floor(step / 8) % cArr.length]);
      }

      // Batería disco-rock 80s
      const beat = step % 8;
      if (beat === 0 || beat === 4) {
        this.playKick(ctx, now);
      } else if (beat === 2 || beat === 6) {
        this.playSnare(ctx, now);
      } else {
        this.playHiHat(ctx, now);
      }

      // Bajo Moog resonante
      const bass = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const bGain = ctx.createGain();
      bass.type = "sawtooth";
      bass.frequency.setValueAtTime(bFreq * 0.5, now);
      filter.type = "lowpass";
      filter.Q.setValueAtTime(5.2, now);
      filter.frequency.setValueAtTime(this.bossMode ? 620 : 520, now);
      filter.frequency.exponentialRampToValueAtTime(135, now + 0.14);
      bGain.gain.setValueAtTime(0.052, now);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      bass.connect(filter).connect(bGain).connect(this.out());
      bass.start(now);
      bass.stop(now + 0.155);

      // Arpegio cristalino espacial sutil de fondo
      if (!isBrawler && step % 2 === 1) {
        const arp = ctx.createOscillator();
        const aGain = ctx.createGain();
        arp.type = "sine";
        arp.frequency.setValueAtTime(arpStage1[Math.floor(step / 2) % arpStage1.length], now);
        aGain.gain.setValueAtTime(0.012, now);
        aGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
        arp.connect(aGain);
        this.connectSpace(aGain);
        arp.start(now);
        arp.stop(now + 0.15);
      }

      // Lead synth-brass estéreo desafinado (estilo Shuki Levy 1981)
      if (lFreq > 0) {
        for (const detune of [-7, 7]) {
          const lead = ctx.createOscillator();
          const lFilter = ctx.createBiquadFilter();
          const lGain = ctx.createGain();
          lead.type = detune < 0 ? "sawtooth" : "square";
          lead.frequency.setValueAtTime(lFreq, now);
          lead.detune.setValueAtTime(detune, now);
          lFilter.type = "lowpass";
          lFilter.frequency.setValueAtTime(2400, now);
          lGain.gain.setValueAtTime(0.017, now);
          lGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
          lead.connect(lFilter).connect(lGain);
          this.connectSpace(lGain);
          lead.start(now);
          lead.stop(now + 0.29);
        }
      }
    }, 148);
  }

  stopBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.customAudio) {
      this.customAudio.pause();
    }
    for (const a of Object.values(this.stageTracks)) {
      a.pause();
    }
  }
}

export const sound = new SoundEngine();
