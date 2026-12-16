// Character-distinct Japanese Web Speech API Synthesizer (No external app required, iOS/iPad Safari safe)
window.PBAmongSpeech = (function () {
  'use strict';

  var VOICE_PROFILES = {
    poland: { pitch: 1.32, rate: 1.56, voiceSlot: 0 },
    japan: { pitch: 1.12, rate: 1.50, voiceSlot: 1 },
    usa: { pitch: 0.78, rate: 1.62, voiceSlot: 2 },
    uk: { pitch: 0.88, rate: 1.40, voiceSlot: 3 },
    france: { pitch: 1.24, rate: 1.46, voiceSlot: 4 },
    germany: { pitch: 0.72, rate: 1.54, voiceSlot: 5 },
    italy: { pitch: 1.20, rate: 1.68, voiceSlot: 6 },
    sweden: { pitch: 1.02, rate: 1.45, voiceSlot: 7 },
    spain: { pitch: 1.16, rate: 1.64, voiceSlot: 0 },
    brazil_ball: { pitch: 1.38, rate: 1.66, voiceSlot: 1 },
    swiss_ball: { pitch: 0.96, rate: 1.42, voiceSlot: 2 },
    korea_ball: { pitch: 1.28, rate: 1.70, voiceSlot: 3 },
    greece_ball: { pitch: 0.82, rate: 1.38, voiceSlot: 4 },
    turkey_ball: { pitch: 0.68, rate: 1.52, voiceSlot: 5 },
    argentina_ball: { pitch: 1.08, rate: 1.62, voiceSlot: 6 },
    portugal: { pitch: 1.44, rate: 1.54, voiceSlot: 7 }
  };

  var enabled = true;
  var unlocked = false;
  var jaVoices = [];
  var allVoiceCount = 0;
  var speechQueue = [];
  var queuedIds = {};
  var activeUtterance = null;
  var isCurrentlySpeaking = false;
  var startCheckTimer = null;
  var safetyTimer = null;
  var nextGapTimer = null;

  function hasSynth() {
    return typeof window !== 'undefined' &&
      typeof window.speechSynthesis !== 'undefined' &&
      typeof window.SpeechSynthesisUtterance !== 'undefined';
  }

  function clearTimers() {
    if (startCheckTimer) {
      clearTimeout(startCheckTimer);
      startCheckTimer = null;
    }
    if (safetyTimer) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    if (nextGapTimer) {
      clearTimeout(nextGapTimer);
      nextGapTimer = null;
    }
  }

  function refreshVoices() {
    if (!hasSynth()) return;
    try {
      var all = window.speechSynthesis.getVoices() || [];
      allVoiceCount = all.length;
      var list = [];
      for (var i = 0; i < all.length; i++) {
        var lang = String(all[i].lang || '').toLowerCase();
        if (lang.indexOf('ja') === 0) {
          list.push(all[i]);
        }
      }
      jaVoices = list;
    } catch (e) {}
  }

  if (hasSynth()) {
    refreshVoices();
    try {
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = refreshVoices;
      }
    } catch (e) {}
  }

  function getProfile(countryId) {
    return VOICE_PROFILES[countryId] || { pitch: 1.0, rate: 1.52, voiceSlot: 0 };
  }

  function cleanText(text) {
    var s = String(text || '');
    s = s.replace(/[（(][ぁ-んー・、]+[）)]/g, '');
    s = s.replace(/→/g, ' から ');
    s = s.replace(/[⚡💦📢〇✕△？❓👥📍🚨🕳️⏭️💫👻✨⭐🎤🗣️💬]/g, '');
    s = s.replace(/\s+/g, ' ').trim();
    return s;
  }

  function unlock() {
    if (unlocked || !hasSynth()) return;
    unlocked = true;
    refreshVoices();
    try {
      var u = new window.SpeechSynthesisUtterance(' ');
      u.lang = 'ja-JP';
      u.volume = 0;
      u.rate = 1.5;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function stop() {
    clearTimers();
    speechQueue = [];
    queuedIds = {};
    activeUtterance = null;
    isCurrentlySpeaking = false;
    if (!hasSynth()) return;
    try {
      window.speechSynthesis.cancel();
    } catch (e) {}
  }

  function playNext() {
    if (!enabled || !hasSynth() || speechQueue.length === 0) {
      clearTimers();
      activeUtterance = null;
      isCurrentlySpeaking = false;
      return;
    }

    clearTimers();
    var item = speechQueue.shift();
    isCurrentlySpeaking = true;

    try {
      var utt = new window.SpeechSynthesisUtterance(item.fullText);
      utt.lang = 'ja-JP';
      utt.pitch = item.prof.pitch;
      utt.rate = item.prof.rate;
      if (jaVoices.length > 0) {
        utt.voice = jaVoices[item.prof.voiceSlot % jaVoices.length];
      }
      activeUtterance = utt;

      var settled = false;
      var didStart = false;

      var finishCurrent = function () {
        if (settled) return;
        settled = true;
        clearTimers();
        activeUtterance = null;
        if (enabled && speechQueue.length > 0) {
          nextGapTimer = setTimeout(function () {
            nextGapTimer = null;
            playNext();
          }, 280);
        } else {
          isCurrentlySpeaking = false;
        }
      };

      utt.onstart = function () {
        didStart = true;
        if (startCheckTimer) {
          clearTimeout(startCheckTimer);
          startCheckTimer = null;
        }
      };
      utt.onend = finishCurrent;
      utt.onerror = finishCurrent;

      window.speechSynthesis.speak(utt);

      var startWaitMs = allVoiceCount > 0 ? 1200 : 350;
      startCheckTimer = setTimeout(function () {
        startCheckTimer = null;
        if (settled || didStart) return;
        var busy = false;
        try {
          busy = !!(window.speechSynthesis.speaking || window.speechSynthesis.pending);
        } catch (e) {}
        if (!busy) {
          finishCurrent();
        }
      }, startWaitMs);

      var maxMs = Math.round(Math.max(6000, Math.min(18000, (item.fullText.length * 240) / Math.max(0.8, item.prof.rate) + 4000)));
      safetyTimer = setTimeout(function () {
        safetyTimer = null;
        if (settled) return;
        try { window.speechSynthesis.cancel(); } catch (e) {}
        finishCurrent();
      }, maxMs);
    } catch (e) {
      activeUtterance = null;
      if (enabled && speechQueue.length > 0) {
        nextGapTimer = setTimeout(function () {
          nextGapTimer = null;
          playNext();
        }, 280);
      } else {
        isCurrentlySpeaking = false;
      }
    }
  }

  function speakMessage(msg, countryId, speakerName, opts) {
    if (!enabled || !hasSynth() || !msg || !msg.text) return;
    refreshVoices();

    var body = cleanText(msg.text);
    if (!body) return;

    if (opts && opts.interrupt) {
      stop();
    }

    if (msg.id) {
      if (queuedIds[msg.id]) return;
      queuedIds[msg.id] = true;
    }

    var isSystem = msg.senderId === 'system';
    var fullText = isSystem ? body : ((speakerName ? (speakerName + '。') : '') + body);
    var prof = isSystem ? { pitch: 1.0, rate: 1.50, voiceSlot: 0 } : getProfile(countryId);

    speechQueue.push({
      id: msg.id || null,
      fullText: fullText,
      prof: prof
    });

    if (!isCurrentlySpeaking && !nextGapTimer) {
      playNext();
    }
  }

  function isSpeaking() {
    return !!(enabled && hasSynth() && (isCurrentlySpeaking || speechQueue.length > 0 || nextGapTimer));
  }

  function getQueueLength() {
    return speechQueue.length;
  }

  function setEnabled(flag) {
    enabled = !!flag;
    if (!enabled) stop();
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function isEnabled() {
    return enabled;
  }

  return {
    VOICE_PROFILES: VOICE_PROFILES,
    getProfile: getProfile,
    cleanText: cleanText,
    unlock: unlock,
    stop: stop,
    speakMessage: speakMessage,
    isSpeaking: isSpeaking,
    getQueueLength: getQueueLength,
    setEnabled: setEnabled,
    toggle: toggle,
    isEnabled: isEnabled
  };
})();
