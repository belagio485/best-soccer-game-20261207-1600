// audio.js — one job: every sound, synthesised live with WebAudio.
// No audio files, no network: a kick is filtered noise, a whistle is a
// square wave, the crowd is shaped noise. Silent until the first gesture.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch (e) { ctx = null; }
    return ctx;
  }
  function noiseBuffer(c, seconds) {
    const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }
  function playNoise({ dur, freq, q, gain, type }) {
    if (muted) return;
    const c = ensure(); if (!c) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(c, dur);
    const filter = c.createBiquadFilter();
    filter.type = type || 'bandpass'; filter.frequency.value = freq; filter.Q.value = q || 1;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(filter); filter.connect(g); g.connect(c.destination);
    src.start(); src.stop(c.currentTime + dur);
  }
  function playTone({ freq, freqEnd, dur, type, gain }) {
    if (muted) return;
    const c = ensure(); if (!c) return;
    const o = c.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, c.currentTime + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }
  return {
    unlock() { ensure(); },
    setMuted(m) { muted = m; },
    isMuted() { return muted; },
    kick(power) {
      playNoise({ dur: 0.09, freq: 900, q: 0.8, gain: 0.25 + 0.35 * (power || 0.5), type: 'lowpass' });
      playTone({ freq: 160, freqEnd: 60, dur: 0.1, type: 'sine', gain: 0.3 });
    },
    pass() { playNoise({ dur: 0.06, freq: 1400, q: 1, gain: 0.12 }); },
    whistle(blasts) {
      const n = blasts || 1;
      for (let i = 0; i < n; i++) {
        setTimeout(() => playTone({ freq: 2350, dur: 0.28, type: 'square', gain: 0.08 }), i * 320);
      }
    },
    cheer(big) {
      playNoise({ dur: big ? 2.2 : 1.1, freq: 1100, q: 0.4, gain: big ? 0.5 : 0.28 });
      playTone({ freq: 520, freqEnd: 780, dur: 0.5, type: 'triangle', gain: 0.06 });
    },
    groan() { playNoise({ dur: 0.9, freq: 500, q: 0.6, gain: 0.2 }); },
    click() { playTone({ freq: 660, dur: 0.05, type: 'triangle', gain: 0.1 }); },
    bounce() { playTone({ freq: 220, freqEnd: 110, dur: 0.07, type: 'sine', gain: 0.12 }); },
  };
}
