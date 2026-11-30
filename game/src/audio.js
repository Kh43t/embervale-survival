// All sound is synthesised with WebAudio: no audio files, no network.
// Short effects (chop, pickup, eat, bite, howl, craft) and a slow ambient
// pad whose chord drifts with the time of day. Silent until the player
// first interacts, as browsers require, and muteable with M.

const CHORDS = {
  day: [220.0, 277.18, 329.63, 440.0],
  dusk: [196.0, 246.94, 293.66, 392.0],
  night: [164.81, 207.65, 246.94, 329.63],
};

export function createAudio() {
  let context = null;
  let master = null;
  let padGain = null;
  let padOscillators = [];
  let muted = false;
  let padMode = '';

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(context.destination);
      padGain = context.createGain();
      padGain.gain.value = 0.05;
      padGain.connect(master);
    } catch {
      return false;
    }
    return true;
  }

  function tone(frequency, duration, type, volume, slideTo) {
    if (!ensure() || !context || !master) return;
    const start = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  function noise(duration, volume, lowpass) {
    if (!ensure() || !context || !master) return;
    const start = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(start);
  }

  function startPad(mode) {
    if (!ensure() || !context || !padGain || padMode === mode) return;
    for (const oscillator of padOscillators) {
      try { oscillator.stop(); } catch { /* already stopped */ }
    }
    padOscillators = [];
    padMode = mode;
    const notes = CHORDS[mode] ?? CHORDS.day;
    for (const frequency of notes) {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency / 2;
      const gain = context.createGain();
      gain.gain.value = 0.22;
      oscillator.connect(gain);
      gain.connect(padGain);
      oscillator.start();
      padOscillators.push(oscillator);
    }
  }

  return {
    unlock() { ensure(); },
    setMuted(value) {
      muted = value;
      if (master && context) master.gain.setTargetAtTime(muted ? 0 : 0.5, context.currentTime, 0.05);
    },
    isMuted() { return muted; },
    setTimeOfDay(mode) { startPad(mode); },
    chop() { noise(0.09, 0.5, 900); tone(140, 0.08, 'triangle', 0.35, 70); },
    pickup() { tone(660, 0.09, 'sine', 0.3, 990); },
    eat() { tone(320, 0.1, 'sine', 0.3, 240); tone(420, 0.08, 'sine', 0.2, 300); },
    craft() { tone(520, 0.12, 'triangle', 0.3, 780); tone(780, 0.16, 'triangle', 0.25, 1040); },
    build() { noise(0.25, 0.4, 500); tone(180, 0.2, 'triangle', 0.3, 90); },
    hurt() { tone(220, 0.18, 'sawtooth', 0.3, 90); },
    wolfBite() { noise(0.12, 0.45, 1400); tone(160, 0.15, 'sawtooth', 0.3, 70); },
    howl() { tone(520, 1.1, 'sine', 0.16, 880); tone(780, 0.9, 'sine', 0.08, 1170); },
    wolfDie() { tone(300, 0.4, 'sawtooth', 0.25, 60); },
    dawn() { tone(392, 0.3, 'sine', 0.25, 523); tone(523, 0.4, 'sine', 0.2, 659); },
    win() { [523, 659, 784, 1047].forEach((note, index) => window.setTimeout(() => tone(note, 0.35, 'triangle', 0.3), index * 130)); },
    click() { tone(880, 0.05, 'sine', 0.18); },
  };
}
