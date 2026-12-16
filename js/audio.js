// Lightweight Web Audio API Sound Effects (iOS/iPad Safari safe)
window.PBAmongAudio = (function () {
  'use strict';

  var ctx = null;
  var muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
      } catch (e) {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) {}
    }
    return ctx;
  }

  function unlock() {
    ensureCtx();
  }

  function tone(freq, dur, type, vol, delay) {
    var c = ensureCtx();
    if (!c) return;
    try {
      var now = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(vol || 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch (e) {}
  }

  function play(kind) {
    if (muted) return;
    if (kind === 'click') {
      tone(540, 0.06, 'sine', 0.08, 0);
    } else if (kind === 'task') {
      tone(523, 0.10, 'triangle', 0.14, 0);
      tone(659, 0.10, 'triangle', 0.14, 0.08);
      tone(784, 0.18, 'triangle', 0.16, 0.16);
    } else if (kind === 'kill') {
      // Comical bonk!
      tone(320, 0.08, 'square', 0.14, 0);
      tone(160, 0.16, 'triangle', 0.18, 0.06);
    } else if (kind === 'vent') {
      tone(220, 0.08, 'sawtooth', 0.08, 0);
      tone(340, 0.10, 'sine', 0.08, 0.05);
    } else if (kind === 'meeting') {
      tone(440, 0.15, 'sawtooth', 0.15, 0);
      tone(587, 0.15, 'sawtooth', 0.15, 0.16);
      tone(880, 0.35, 'sawtooth', 0.16, 0.32);
    } else if (kind === 'sabotage') {
      tone(620, 0.14, 'square', 0.10, 0);
      tone(420, 0.14, 'square', 0.10, 0.18);
    } else if (kind === 'chat') {
      tone(680, 0.05, 'sine', 0.07, 0);
    } else if (kind === 'vote') {
      tone(520, 0.08, 'triangle', 0.11, 0);
    } else if (kind === 'eject') {
      tone(480, 0.15, 'sine', 0.12, 0);
      tone(340, 0.18, 'sine', 0.10, 0.14);
      tone(220, 0.25, 'sine', 0.08, 0.30);
    } else if (kind === 'win') {
      tone(523, 0.12, 'triangle', 0.15, 0);
      tone(659, 0.12, 'triangle', 0.15, 0.12);
      tone(784, 0.12, 'triangle', 0.15, 0.24);
      tone(1046, 0.32, 'triangle', 0.17, 0.36);
    } else if (kind === 'lose') {
      tone(392, 0.18, 'sawtooth', 0.12, 0);
      tone(349, 0.18, 'sawtooth', 0.12, 0.20);
      tone(293, 0.35, 'sawtooth', 0.14, 0.40);
    }
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return {
    unlock: unlock,
    play: play,
    toggleMute: toggleMute,
    isMuted: isMuted
  };
})();
