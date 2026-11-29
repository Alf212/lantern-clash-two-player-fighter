// audio.js — synthesized WebAudio sound effects and a tiny music loop.
// One job: make every sound from oscillators and noise, no audio files,
// no network. Everything is guarded so the game still runs headless.

export function createAudio() {
  let ctx = null;
  let musicTimer = null;
  let musicOn = false;

  function ensureContext() {
    if (ctx) return ctx;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function unlockOnGesture() {
    const audio = ensureContext();
    if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
  }
  window.addEventListener('pointerdown', unlockOnGesture);
  window.addEventListener('keydown', unlockOnGesture);

  function tone(freq, duration, type, volume, slideTo) {
    const audio = ensureContext();
    if (!audio) return;
    try {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audio.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audio.currentTime + duration);
      gain.gain.setValueAtTime(volume, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
      osc.connect(gain).connect(audio.destination);
      osc.start();
      osc.stop(audio.currentTime + duration);
    } catch {
      // Headless or locked audio: silence is fine, the game plays on.
    }
  }

  function noiseBurst(duration, volume, lowpass) {
    const audio = ensureContext();
    if (!audio) return;
    try {
      const length = Math.floor(audio.sampleRate * duration);
      const buffer = audio.createBuffer(1, length, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
      const source = audio.createBufferSource();
      source.buffer = buffer;
      const filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = audio.createGain();
      gain.gain.value = volume;
      source.connect(filter).connect(gain).connect(audio.destination);
      source.start();
    } catch {
      // Silence is fine.
    }
  }

  const melody = [262, 330, 392, 494, 392, 330, 262, 196];
  let melodyStep = 0;

  return {
    unlock: unlockOnGesture,
    hit(power) {
      noiseBurst(0.09, 0.25 + power * 0.2, 1800);
      tone(180 - power * 40, 0.12, 'square', 0.16, 60);
    },
    block() {
      tone(520, 0.07, 'triangle', 0.14, 340);
      noiseBurst(0.05, 0.1, 3200);
    },
    whiff() {
      noiseBurst(0.06, 0.07, 2400);
    },
    jump() {
      tone(240, 0.12, 'sine', 0.12, 520);
    },
    special() {
      tone(120, 0.35, 'sawtooth', 0.2, 880);
      noiseBurst(0.3, 0.22, 1200);
    },
    ko() {
      tone(392, 0.5, 'sawtooth', 0.2, 55);
      tone(196, 0.7, 'square', 0.14, 49);
      noiseBurst(0.5, 0.25, 900);
    },
    roundStart() {
      tone(523, 0.1, 'square', 0.14);
      setTimeout(() => tone(784, 0.22, 'square', 0.16), 110);
    },
    startMusic() {
      if (musicOn || !ensureContext()) return;
      musicOn = true;
      musicTimer = setInterval(() => {
        if (!ctx || ctx.state !== 'running') return;
        tone(melody[melodyStep % melody.length], 0.22, 'triangle', 0.045);
        melodyStep += 1;
      }, 240);
    },
    stopMusic() {
      musicOn = false;
      if (musicTimer) clearInterval(musicTimer);
      musicTimer = null;
    },
  };
}
