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
    portugal: { pitch: 1.44, rate: 1.54, voiceSlot: 7 },
    china_ball: { pitch: 0.92, rate: 1.48, voiceSlot: 0 },
    russia: { pitch: 0.64, rate: 1.38, voiceSlot: 1 },
    north_korea: { pitch: 0.84, rate: 1.60, voiceSlot: 2 },
    mexico_ball: { pitch: 1.18, rate: 1.66, voiceSlot: 3 },
    canada_ball: { pitch: 0.98, rate: 1.44, voiceSlot: 4 },
    egypt_ball: { pitch: 0.90, rate: 1.50, voiceSlot: 5 },
    saudi_ball: { pitch: 0.76, rate: 1.42, voiceSlot: 6 },
    iran_ball: { pitch: 1.06, rate: 1.56, voiceSlot: 7 }
  };

  var enabled = true;
  var unlocked = false;
  var jaVoices = [];
  var allVoices = [];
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
      allVoices = all;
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

  function findMatchingVoices(tag) {
    if (!tag) return [];
    var norm = String(tag).toLowerCase().replace(/_/g, '-');
    var exact = [];
    for (var i = 0; i < allVoices.length; i++) {
      var vl = String(allVoices[i].lang || '').toLowerCase().replace(/_/g, '-');
      if (vl === norm) exact.push(allVoices[i]);
    }
    if (exact.length > 0) return exact;
    var prefix = norm.split('-')[0];
    if (!prefix) return [];
    var byPrefix = [];
    for (var j = 0; j < allVoices.length; j++) {
      var vp = String(allVoices[j].lang || '').toLowerCase().replace(/_/g, '-');
      if (vp === prefix || vp.indexOf(prefix + '-') === 0) byPrefix.push(allVoices[j]);
    }
    return byPrefix;
  }

  function pickVoiceForLang(speechLang, fallbackSpeechLang, voiceSlot) {
    var slot = voiceSlot || 0;
    var primary = String(speechLang || 'ja-JP').toLowerCase().replace(/_/g, '-');
    var matches = findMatchingVoices(primary);
    if (matches.length === 0 && fallbackSpeechLang) {
      matches = findMatchingVoices(fallbackSpeechLang);
    }
    if (matches.length === 0 && primary.indexOf('ja') !== 0) {
      matches = findMatchingVoices('en');
    }
    if (matches.length === 0) {
      matches = jaVoices;
    }
    if (matches.length === 0) return null;
    return matches[slot % matches.length];
  }

  function cleanText(text, isForeign) {
    var s = String(text || '');
    if (!isForeign) {
      s = s.replace(/[（(][ぁ-んー・、]+[）)]/g, '');
      s = s.replace(/→/g, ' から ');
    } else {
      s = s.replace(/→/g, ' ');
    }
    s = s.replace(/[⚡💦📢〇✕△？❓👥📍🚨🕳️⏭️💫👻✨⭐🎤🗣️💬🌐]/g, '');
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
      var targetLang = item.speechLang || 'ja-JP';
      var chosenVoice = pickVoiceForLang(targetLang, item.fallbackSpeechLang, item.prof.voiceSlot);
      utt.lang = chosenVoice && chosenVoice.lang ? chosenVoice.lang : targetLang;
      utt.pitch = item.prof.pitch;
      utt.rate = item.rate;
      if (chosenVoice) {
        utt.voice = chosenVoice;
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

      var maxMs = Math.round(Math.max(6000, Math.min(18000, (item.fullText.length * 240) / Math.max(0.8, item.rate) + 4000)));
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

    var speechLang = msg.speechLang || 'ja-JP';
    var fallbackSpeechLang = msg.fallbackSpeechLang || 'ja-JP';
    var isForeign = String(speechLang).toLowerCase().indexOf('ja') !== 0;

    var body = cleanText(msg.text, isForeign);
    if (!body) return;

    if (opts && opts.interrupt) {
      stop();
    }

    if (msg.id) {
      if (queuedIds[msg.id]) return;
      queuedIds[msg.id] = true;
    }

    var isSystem = msg.senderId === 'system';
    var fullText = (isSystem || isForeign) ? body : ((speakerName ? (speakerName + '。') : '') + body);
    var prof = isSystem ? { pitch: 1.0, rate: 1.50, voiceSlot: 0 } : getProfile(countryId);
    var rate = isForeign ? Math.min(1.22, Math.max(0.95, Math.round(prof.rate * 0.78 * 100) / 100)) : prof.rate;

    speechQueue.push({
      id: msg.id || null,
      fullText: fullText,
      prof: prof,
      rate: rate,
      speechLang: isSystem ? 'ja-JP' : speechLang,
      fallbackSpeechLang: isSystem ? 'ja-JP' : fallbackSpeechLang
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
    pickVoiceForLang: pickVoiceForLang,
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
