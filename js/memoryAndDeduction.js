(function (root) {
  'use strict';

  var Data = typeof module !== 'undefined' && module.exports ? require('./data.js') : root.PBAmongData;
  var LangMod = typeof module !== 'undefined' && module.exports ? require('./languages.js') : root.PBAmongLang;
  var MapMod = typeof module !== 'undefined' && module.exports ? require('./map.js') : root.PBAmongMap;

  var MEMORY_WINDOW_SEC = 42;
  var VISION_NORMAL = 300;
  var VISION_LIGHTS_OUT = 145;

  function pick(arr) {
    if (!arr || !arr.length) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function pName(state, pid) {
    var p = state.playersById ? state.playersById[pid] : null;
    if (!p) {
      for (var i = 0; i < state.players.length; i++) {
        if (state.players[i].id === pid) { p = state.players[i]; break; }
      }
    }
    if (!p) return 'だれか';
    return Data.getCountryName(p.countryId, !!(state.settings && state.settings.easyJapanese));
  }

  function rName(state, roomId) {
    return MapMod.getRoomName(roomId, !!(state.settings && state.settings.easyJapanese));
  }

  function isEasy(state) {
    return !!(state.settings && state.settings.easyJapanese);
  }

  function ensurePlayerMemory(player) {
    if (!player.memory) {
      player.memory = { roomTrail: [], sightings: [] };
    }
    return player.memory;
  }

  function trimMemory(mem, nowSec) {
    var cutoff = nowSec - MEMORY_WINDOW_SEC;
    while (mem.roomTrail.length > 0 && mem.roomTrail[0].time < cutoff) {
      mem.roomTrail.shift();
    }
    while (mem.sightings.length > 0 && mem.sightings[0].time < cutoff) {
      mem.sightings.shift();
    }
  }

  function getPlayerById(state, id) {
    for (var i = 0; i < state.players.length; i++) {
      if (state.players[i].id === id) return state.players[i];
    }
    return null;
  }

  function getActualRecentRooms(state, pid, windowSec) {
    var w = windowSec || 35;
    var minTime = (state.elapsedRoundSec || 0) - w;
    var p = getPlayerById(state, pid);
    var out = [];
    var seen = {};
    if (p) {
      var curR = MapMod.getNearestRoomId(p.x, p.y);
      if (curR) { out.push(curR); seen[curR] = true; }
    }
    if (state.worldTruth && state.worldTruth.roomHistory) {
      var hist = state.worldTruth.roomHistory[pid] || [];
      for (var i = hist.length - 1; i >= 0; i--) {
        if (hist[i].time < minTime) break;
        if (!seen[hist[i].roomId]) {
          seen[hist[i].roomId] = true;
          out.push(hist[i].roomId);
        }
      }
    }
    return out;
  }

  function hasRecentImpostorCrime(state, pid, windowSec) {
    var w = windowSec || 35;
    var minTime = (state.elapsedRoundSec || 0) - w;
    if (!state.worldTruth) return false;
    var kills = state.worldTruth.kills || [];
    for (var k = kills.length - 1; k >= 0; k--) {
      if (kills[k].killerId === pid && kills[k].time >= minTime) return true;
    }
    var vents = state.worldTruth.vents || [];
    for (var v = vents.length - 1; v >= 0; v--) {
      if (vents[v].playerId === pid && vents[v].time >= minTime) return true;
    }
    return false;
  }

  function getActualLatestTruthText(state, pid) {
    var easy = isEasy(state);
    var p = getPlayerById(state, pid);
    var curRoom = p ? rName(state, MapMod.getNearestRoomId(p.x, p.y)) : rName(state, 'cafeteria');

    // Check recent kill or vent in worldTruth
    if (state.worldTruth) {
      var kills = state.worldTruth.kills || [];
      for (var k = kills.length - 1; k >= 0; k--) {
        if (kills[k].killerId === pid && (state.elapsedRoundSec - kills[k].time) <= 45) {
          var vName = pName(state, kills[k].victimId);
          var kRoom = rName(state, kills[k].roomId);
          return easy
            ? 'ほんとうは ' + kRoom + ' で ' + vName + ' を たおしていた！'
            : '本当は ' + kRoom + ' で ' + vName + ' をきぜつさせていた！';
        }
      }
      var vents = state.worldTruth.vents || [];
      for (var v = vents.length - 1; v >= 0; v--) {
        if (vents[v].playerId === pid && (state.elapsedRoundSec - vents[v].time) <= 45) {
          var vRoom = rName(state, vents[v].roomId);
          return easy
            ? 'ほんとうは ' + vRoom + ' で ベントに もぐっていた！'
            : '本当は ' + vRoom + ' のベントを移動していた！';
        }
      }
    }

    return easy
      ? 'ほんとうは ' + curRoom + ' の あたりに いた！'
      : '本当は ' + curRoom + ' 付近を移動していた！';
  }

  function upsertSighting(mem, targetId, kind, roomId, nowSec, dtSec) {
    var priority = { walking: 1, together: 2, flee_body: 3, visual_task: 4, vent: 5, kill: 6 };
    for (var i = mem.sightings.length - 1; i >= 0; i--) {
      var s = mem.sightings[i];
      if (s.targetId === targetId && s.kind === kind && (nowSec - s.time) < 6) {
        s.time = nowSec;
        s.roomId = roomId;
        s.durationSec = (s.durationSec || 0) + (dtSec || 0.25);
        return s;
      }
    }
    var item = {
      targetId: targetId,
      kind: kind,
      roomId: roomId,
      time: nowSec,
      durationSec: dtSec || 0.25,
      priority: priority[kind] || 1
    };
    mem.sightings.push(item);
    return item;
  }

  function recordWorldEvent(state, kind, payload) {
    if (!state.worldTruth) {
      state.worldTruth = { roomHistory: {}, kills: [], vents: [] };
    }
    if (kind === 'kill') {
      state.worldTruth.kills.push(payload);
    } else if (kind === 'vent') {
      state.worldTruth.vents.push(payload);
    }
  }

  function recordTickObservations(state, nowSec, dtSec) {
    if (!state.worldTruth) {
      state.worldTruth = { roomHistory: {}, kills: [], vents: [] };
    }
    var lightsOut = state.sabotage && state.sabotage.active === 'lights';
    var i, j;

    // 1. Update each alive surface player's room trail & world truth (skip players hidden inside vents)
    for (i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      if (!p.alive || p.inVent) continue;
      var mem = ensurePlayerMemory(p);
      var room = MapMod.getNearestRoomId(p.x, p.y);
      var lastTrail = mem.roomTrail.length ? mem.roomTrail[mem.roomTrail.length - 1] : null;
      if (!lastTrail || lastTrail.roomId !== room || (nowSec - lastTrail.time) >= 3.0) {
        mem.roomTrail.push({ roomId: room, time: nowSec });
      }
      if (!state.worldTruth.roomHistory[p.id]) {
        state.worldTruth.roomHistory[p.id] = [];
      }
      var wh = state.worldTruth.roomHistory[p.id];
      var lastW = wh.length ? wh[wh.length - 1] : null;
      if (!lastW || lastW.roomId !== room || (nowSec - lastW.time) >= 2.0) {
        wh.push({ roomId: room, time: nowSec });
      }
      trimMemory(mem, nowSec);
    }

    // 2. Pairwise sight checks (impostors hidden underground in vents are completely unseen until they exit!)
    for (i = 0; i < state.players.length; i++) {
      var obs = state.players[i];
      if (!obs.alive || obs.inVent) continue;
      var obsMem = ensurePlayerMemory(obs);
      var vision = (obs.role === 'impostor' || !lightsOut) ? VISION_NORMAL : VISION_LIGHTS_OUT;
      var obsRoom = MapMod.getNearestRoomId(obs.x, obs.y);

      for (j = 0; j < state.players.length; j++) {
        if (i === j) continue;
        var tgt = state.players[j];
        if (!tgt.alive || tgt.inVent) continue;
        var d = Math.hypot(obs.x - tgt.x, obs.y - tgt.y);
        if (d > vision) continue;
        if (!MapMod.isSegmentWalkable(obs.x, obs.y, tgt.x, tgt.y, null)) continue;

        var tgtRoom = MapMod.getNearestRoomId(tgt.x, tgt.y);
        if (tgt.activeVisualTask) {
          upsertSighting(obsMem, tgt.id, 'visual_task', tgtRoom, nowSec, dtSec);
        }
        var walkEntry = upsertSighting(obsMem, tgt.id, 'walking', tgtRoom, nowSec, dtSec);
        if (obsRoom === tgtRoom && walkEntry.durationSec >= 3.5) {
          upsertSighting(obsMem, tgt.id, 'together', tgtRoom, nowSec, dtSec);
        }
      }

      // 3. Check nearby bodies / recent killers fleeing body room
      if (state.bodies && state.bodies.length) {
        for (var b = 0; b < state.bodies.length; b++) {
          var body = state.bodies[b];
          var bd = Math.hypot(obs.x - body.x, obs.y - body.y);
          if (bd <= vision + 60 && (nowSec - body.killedAt) <= 8.5) {
            // See anyone leaving the room where a fresh body is
            for (j = 0; j < state.players.length; j++) {
              if (i === j) continue;
              var suspect = state.players[j];
              if (!suspect.alive || suspect.inVent) continue;
              var sd = Math.hypot(obs.x - suspect.x, obs.y - suspect.y);
              if (sd <= vision && Math.hypot(suspect.x - body.x, suspect.y - body.y) < 340 &&
                  MapMod.isSegmentWalkable(obs.x, obs.y, suspect.x, suspect.y, null)) {
                var bodyRoom = MapMod.getNearestRoomId(body.x, body.y);
                if (suspect.id !== obs.id) {
                  upsertSighting(obsMem, suspect.id, 'flee_body', bodyRoom, nowSec, dtSec);
                }
              }
            }
          }
        }
      }
    }
  }

  function recordImmediateWitnessEvent(state, kind, actorId, roomId, nowSec, extraVictimId) {
    var lightsOut = state.sabotage && state.sabotage.active === 'lights';
    var actor = getPlayerById(state, actorId);
    if (!actor) return;

    recordWorldEvent(state, kind, {
      killerId: actorId,
      playerId: actorId,
      victimId: extraVictimId || null,
      roomId: roomId,
      time: nowSec
    });

    for (var i = 0; i < state.players.length; i++) {
      var obs = state.players[i];
      if (!obs.alive || obs.id === actorId || obs.inVent) continue;
      var vision = (obs.role === 'impostor' || !lightsOut) ? VISION_NORMAL : VISION_LIGHTS_OUT;
      var d = Math.hypot(obs.x - actor.x, obs.y - actor.y);
      if (d <= vision && MapMod.isSegmentWalkable(obs.x, obs.y, actor.x, actor.y, null)) {
        upsertSighting(ensurePlayerMemory(obs), actorId, kind, roomId, nowSec, 1.0);
      }
    }
  }

  function createMeetingBrain(state, meetingInfo) {
    var suspicion = {};
    var i, j;
    for (i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      suspicion[p.id] = {};
      for (j = 0; j < state.players.length; j++) {
        suspicion[p.id][state.players[j].id] = 0;
      }
    }

    var callerPlayer = (meetingInfo && meetingInfo.callerId) ? getPlayerById(state, meetingInfo.callerId) : null;
    var brain = {
      meetingNo: (state.meetingCount || 1),
      callerId: meetingInfo ? meetingInfo.callerId : null,
      callerMustSpeakFirst: !!(callerPlayer && callerPlayer.alive && callerPlayer.isCpu),
      reason: meetingInfo ? meetingInfo.reason : 'emergency',
      bodyRoomId: meetingInfo ? meetingInfo.bodyRoomId : null,
      bodyX: (meetingInfo && meetingInfo.bodyX !== undefined) ? meetingInfo.bodyX : null,
      bodyY: (meetingInfo && meetingInfo.bodyY !== undefined) ? meetingInfo.bodyY : null,
      bodyInCorridor: !!(meetingInfo && meetingInfo.bodyInCorridor),
      bodyLocationLabel: meetingInfo ? meetingInfo.bodyLocationLabel : null,
      bodyLocationKana: meetingInfo ? meetingInfo.bodyLocationKana : null,
      victimId: meetingInfo ? meetingInfo.victimId : null,
      alibiClaims: {},      // playerId -> { roomId, partnerId, claimedAt, witnessesFor:[], witnessesAgainst:[], isLie:boolean }
      publicSightings: [],  // [{ witnessId, targetId, roomId, direction, kind }]
      contradictions: [],   // [{ suspectId, claimedRoom, seenRoom, witnessId }]
      contradictionCalloutCount: {}, // suspectId -> count (max 2 callouts per suspect)
      publicAccused: {},    // suspectId -> true once actually accused in chat
      suspicion: suspicion,
      spokenBasic: {},      // playerId -> true (gave initial statement)
      reportedCrime: {},    // playerId -> true (reported kill/vent)
      calledOut: {},        // key witnessId:suspectId -> true
      vouched: {},          // key pid:targetId -> true
      pressedCount: {},     // playerId -> number of times questioned
      sweatingIds: {},      // playerId -> true (visual nervous tell)
      humanStatementKeys: {},   // dedup keys preventing repeat spam in one meeting
      actorTargetSusApplied: {}, // actorId:targetId -> max suspicion weight applied
      pendingReplies: [],   // [{ delayRemaining, responderId, askKind, askerId }]
      cpuSpeakCooldown: 1.8,
      sawSpeechStart: false,
      lastSpeakerId: null
    };

    // Pre-seed suspicion from direct sightings
    for (i = 0; i < state.players.length; i++) {
      var cpu = state.players[i];
      if (!cpu.alive || cpu.role === 'impostor') continue;
      var mem = ensurePlayerMemory(cpu);
      for (var s = 0; s < mem.sightings.length; s++) {
        var sg = mem.sightings[s];
        if (sg.kind === 'kill') brain.suspicion[cpu.id][sg.targetId] += 10;
        else if (sg.kind === 'vent') brain.suspicion[cpu.id][sg.targetId] += 9;
        else if (sg.kind === 'flee_body') brain.suspicion[cpu.id][sg.targetId] += 3.2;
        else if (sg.kind === 'visual_task') brain.suspicion[cpu.id][sg.targetId] -= 4.5;
        else if (sg.kind === 'together') brain.suspicion[cpu.id][sg.targetId] -= 1.4;
      }
    }

    return brain;
  }

  function registerAlibiClaim(state, brain, speakerId, roomId, partnerId, isLie, lieType, claimedText, truthText) {
    if (!roomId) return;
    var existing = brain.alibiClaims[speakerId] || { witnessesFor: [], witnessesAgainst: [] };
    existing.roomId = roomId;
    if (partnerId) existing.partnerId = partnerId;
    existing.claimedAt = state.elapsedRoundSec || 0;
    existing.isLie = !!isLie;
    brain.alibiClaims[speakerId] = existing;

    if (isLie) {
      // Avoid duplicate identical lie entries in the same meeting
      var dup = false;
      for (var l = 0; l < state.lieLog.length; l++) {
        var ll = state.lieLog[l];
        if (ll.meetingNo === brain.meetingNo && ll.speakerId === speakerId && ll.lieType === lieType) {
          dup = true;
          break;
        }
      }
      if (!dup) {
        state.lieLog.push({
          meetingNo: brain.meetingNo,
          speakerId: speakerId,
          claimedText: claimedText,
          claimedRoom: roomId,
          lieType: lieType || 'fake_alibi',
          truthText: truthText || getActualLatestTruthText(state, speakerId)
        });
      }
    }

    // Evaluate claim against all alive observers' memories
    checkClaimAgainstMemories(state, brain, speakerId, roomId, partnerId);
  }

  function getRecallChance(obs, difficulty) {
    if (difficulty === 'easy' && obs.personality === 'detective') return 1.0;
    if (obs.personality === 'detective') return 0.85;
    if (obs.personality === 'forgetful') return 0.30;
    return 0.55;
  }

  function checkClaimAgainstMemories(state, brain, suspectId, claimedRoom, partnerId) {
    var claim = brain.alibiClaims[suspectId];
    if (!claim) return;
    var diff = (state.settings && state.settings.difficulty) || 'normal';

    for (var i = 0; i < state.players.length; i++) {
      var obs = state.players[i];
      if (!obs.alive || obs.id === suspectId) continue;
      var mem = ensurePlayerMemory(obs);

      // Look for recent sightings of suspectId in the last 14s
      var sawInOtherRoom = null;
      var sawInSameRoom = false;
      for (var s = mem.sightings.length - 1; s >= 0; s--) {
        var sg = mem.sightings[s];
        if (sg.targetId !== suspectId) continue;
        if (((state.elapsedRoundSec || 0) - sg.time) > 14) continue;
        if (sg.roomId === claimedRoom) {
          sawInSameRoom = true;
          break;
        } else if (sg.roomId && sg.roomId !== claimedRoom) {
          sawInOtherRoom = sg.roomId;
        }
      }

      if (sawInSameRoom && claim.witnessesFor.indexOf(obs.id) === -1) {
        claim.witnessesFor.push(obs.id);
      } else if (!sawInSameRoom && sawInOtherRoom) {
        var actualRooms = getActualRecentRooms(state, suspectId, 14);
        var actuallyVisitedClaimed = actualRooms.indexOf(claimedRoom) !== -1;
        if (!actuallyVisitedClaimed && Math.random() <= getRecallChance(obs, diff)) {
          if (claim.witnessesAgainst.indexOf(obs.id) === -1) {
            claim.witnessesAgainst.push(obs.id);
          }
          addContradiction(brain, suspectId, claimedRoom, sawInOtherRoom, obs.id);
          if (obs.isCpu && obs.role === 'crewmate') {
            brain.suspicion[obs.id][suspectId] += 2.0;
          }
        }
      }

      // Partner denial: if suspect claimed they were with partnerId, check partnerId's memory
      if (partnerId && obs.id === partnerId) {
        var together = false;
        for (var k = 0; k < mem.sightings.length; k++) {
          if (mem.sightings[k].targetId === suspectId && mem.sightings[k].roomId === claimedRoom) {
            together = true;
            break;
          }
        }
        if (!together && Math.random() <= getRecallChance(obs, diff)) {
          if (claim.witnessesAgainst.indexOf(obs.id) === -1) {
            claim.witnessesAgainst.push(obs.id);
          }
          addContradiction(brain, suspectId, claimedRoom, MapMod.getNearestRoomId(obs.x, obs.y), obs.id);
          if (obs.isCpu && obs.role === 'crewmate') {
            brain.suspicion[obs.id][suspectId] += 2.4;
          }
        }
      }
    }
  }

  function addContradiction(brain, suspectId, claimedRoom, seenRoom, witnessId) {
    for (var i = 0; i < brain.contradictions.length; i++) {
      var c = brain.contradictions[i];
      if (c.suspectId === suspectId && c.witnessId === witnessId) return;
    }
    brain.contradictions.push({
      suspectId: suspectId,
      claimedRoom: claimedRoom,
      seenRoom: seenRoom,
      witnessId: witnessId
    });
  }

  function findSightingOf(mem, targetId, preferredKinds) {
    var best = null;
    for (var i = mem.sightings.length - 1; i >= 0; i--) {
      var s = mem.sightings[i];
      if (targetId && s.targetId !== targetId) continue;
      if (preferredKinds && preferredKinds.indexOf(s.kind) === -1) continue;
      if (!best || (s.priority || 1) > (best.priority || 1)) {
        best = s;
      }
    }
    return best;
  }

  function pickFakeAlibiRoom(state, cpu, difficulty) {
    var allRooms = MapMod.ROOMS;
    var actual = getActualRecentRooms(state, cpu.id, 30);
    var candidates = [];

    for (var i = 0; i < allRooms.length; i++) {
      var rid = allRooms[i].id;
      if (actual.indexOf(rid) !== -1) continue;
      // Count how many alive crew saw cpu in a DIFFERENT room
      var risk = 0;
      for (var p = 0; p < state.players.length; p++) {
        var other = state.players[p];
        if (!other.alive || other.id === cpu.id) continue;
        var mem = ensurePlayerMemory(other);
        for (var s = 0; s < mem.sightings.length; s++) {
          if (mem.sightings[s].targetId === cpu.id && mem.sightings[s].roomId !== rid) {
            risk += 1;
          }
        }
      }
      candidates.push({ roomId: rid, risk: risk });
    }

    if (!candidates.length) return 'cafeteria';

    candidates.sort(function (a, b) { return a.risk - b.risk; });
    if (difficulty === 'easy') {
      // Easy impostors accidentally pick obvious contradictory rooms
      return candidates[candidates.length - 1].roomId;
    }
    if (difficulty === 'hard') {
      return candidates[0].roomId;
    }
    return pick(candidates.slice(0, Math.min(4, candidates.length))).roomId;
  }

  function getImpostorPartner(state, cpu) {
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      if (p.id !== cpu.id && p.role === 'impostor' && p.alive) return p;
    }
    return null;
  }

  function getAliveOthers(state, selfId) {
    var out = [];
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      if (p.alive && p.id !== selfId) out.push(p);
    }
    return out;
  }

  function formatCountryFlavor(cpu, easy) {
    var c = Data.getCountry(cpu.countryId);
    if (!c || !c.flavorLines || !c.flavorLines.length || Math.random() > 0.25) return '';
    return ' （' + pick(c.flavorLines) + '）';
  }

  function localizeMessage(state, brain, senderId, msg) {
    if (!msg) return msg;
    var isCountry = !!(state && state.settings && state.settings.languageMode === 'country');
    if (!isCountry) {
      delete msg.l10n;
      delete msg.extraL10n;
      delete msg.prefixL10n;
      delete msg.rawClaimJa;
      return msg;
    }
    if (!msg.prefixL10n && !msg.l10n && !msg.extraL10n) {
      delete msg.l10n;
      delete msg.extraL10n;
      delete msg.prefixL10n;
      delete msg.rawClaimJa;
      return msg;
    }
    var sender = getPlayerById(state, senderId);
    var sl = null;
    if (LangMod && sender) {
      sl = LangMod.pickCountryLanguage(sender.countryId);
      sender.spokenLang = sl;
    } else if (sender && sender.spokenLang) {
      sl = sender.spokenLang;
    }
    if (!sl) {
      sl = { code: 'ja', label: '日本語', shortLabel: '日本語', pct: 100, speechLang: 'ja-JP', fallbackSpeechLang: 'ja-JP', rtl: false };
    }
    msg.langCode = sl.code;
    msg.langLabel = sl.label;
    msg.langShortLabel = sl.shortLabel || sl.label;
    msg.langPct = sl.pct;
    msg.speechLang = sl.speechLang || 'ja-JP';
    msg.fallbackSpeechLang = sl.fallbackSpeechLang || sl.speechLang || 'ja-JP';
    msg.rtl = !!sl.rtl;

    var rawClaimJa = msg.rawClaimJa || null;
    if (sl.code !== 'ja' && LangMod && (msg.prefixL10n || msg.l10n || msg.extraL10n)) {
      var parts = [];
      var bodyParts = [];
      if (msg.prefixL10n) {
        var preText = LangMod.formatUtterance(sl.code, msg.prefixL10n, state);
        if (preText) parts.push(preText);
      }
      if (msg.l10n) {
        var mainText = LangMod.formatUtterance(sl.code, msg.l10n, state);
        if (mainText) {
          parts.push(mainText);
          bodyParts.push(mainText);
        }
      }
      if (msg.extraL10n) {
        var extraList = Array.isArray(msg.extraL10n) ? msg.extraL10n : [msg.extraL10n];
        for (var ei = 0; ei < extraList.length; ei++) {
          var extText = LangMod.formatUtterance(sl.code, extraList[ei], state);
          if (extText) {
            parts.push(extText);
            bodyParts.push(extText);
          }
        }
      }
      var nativeText = parts.join(' ').trim();
      var bodyNativeText = bodyParts.join(' ').trim();
      if (nativeText) {
        msg.jaText = msg.text;
        msg.text = nativeText;
        if (state.lieLog && brain) {
          for (var li = state.lieLog.length - 1; li >= 0; li--) {
            var ll = state.lieLog[li];
            if (ll.meetingNo === brain.meetingNo && ll.speakerId === senderId) {
              if (ll.claimedText === msg.jaText) {
                ll.claimedNativeText = msg.text;
                ll.langLabel = sl.label;
              } else if (rawClaimJa && ll.claimedText === rawClaimJa && bodyNativeText) {
                ll.claimedNativeText = bodyNativeText;
                ll.langLabel = sl.label;
              }
            }
          }
        }
      }
    }

    delete msg.l10n;
    delete msg.extraL10n;
    delete msg.prefixL10n;
    delete msg.rawClaimJa;
    return msg;
  }

  function buildCpuResponseText(state, brain, cpu, forcedAskKind) {
    var easy = isEasy(state);
    var mem = ensurePlayerMemory(cpu);
    var diff = (state.settings && state.settings.difficulty) || 'normal';
    var pressed = brain.pressedCount[cpu.id] || 0;

    // 1. CREWMATE CPU LOGIC (Always honest based on memory!)
    if (cpu.role !== 'impostor') {
      if (!forcedAskKind) {
        // Priority 1: Direct Kill or Vent witness
        var crime = findSightingOf(mem, null, ['kill', 'vent']);
        if (crime && !brain.reportedCrime[cpu.id]) {
          brain.reportedCrime[cpu.id] = true;
          brain.spokenBasic[cpu.id] = true;
          brain.suspicion[cpu.id][crime.targetId] += 10;
          brain.publicAccused[crime.targetId] = true;
          // Realistic persuasion when witness speaks out (not 100% blind hive-mind)
          for (var c = 0; c < state.players.length; c++) {
            var op = state.players[c];
            if (op.alive && op.role === 'crewmate' && op.id !== cpu.id) {
              brain.suspicion[op.id][crime.targetId] += (op.personality === 'cautious' ? 1.8 : 2.3);
            }
          }
          var tn = pName(state, crime.targetId);
          var rn = rName(state, crime.roomId);
          if (crime.kind === 'kill') {
            return {
              text: easy
                ? 'たいへん！ ' + rn + ' で ' + tn + ' が たおしてるのを みたよ！！'
                : '緊急事態！ ' + rn + ' で ' + tn + ' がキルするのを目撃した！！',
              tag: 'witness',
              l10n: { key: 'saw_kill', targetId: crime.targetId, roomId: crime.roomId }
            };
          }
          return {
            text: easy
              ? 'みたよ！ ' + rn + ' で ' + tn + ' が ベントに はいった！！'
              : '目撃した！ ' + rn + ' で ' + tn + ' がベントに入ったぞ！！',
            tag: 'witness',
            l10n: { key: 'saw_vent', targetId: crime.targetId, roomId: crime.roomId }
          };
        }

        // Priority 2: Saw someone fleeing body room
        var flee = findSightingOf(mem, null, ['flee_body']);
        if (flee && !brain.reportedCrime[cpu.id]) {
          brain.reportedCrime[cpu.id] = true;
          brain.spokenBasic[cpu.id] = true;
          brain.suspicion[cpu.id][flee.targetId] += 2.2;
          brain.publicAccused[flee.targetId] = true;
          for (var fc = 0; fc < state.players.length; fc++) {
            var fop = state.players[fc];
            if (fop.alive && fop.role === 'crewmate' && fop.id !== cpu.id) {
              brain.suspicion[fop.id][flee.targetId] += 0.9;
            }
          }
          var fn = pName(state, flee.targetId);
          var fr = rName(state, flee.roomId);
          return {
            text: easy
              ? fr + ' から ' + fn + ' が はしって にげていくのを みたかも…'
              : 'さっき ' + fr + ' から ' + fn + ' が慌てて出ていくのを見たよ！',
            tag: 'suspect',
            l10n: { key: 'saw_flee', targetId: flee.targetId, roomId: flee.roomId }
          };
        }

        // Priority 3: Call out contradiction! (max 2 callouts per suspect so chat stays clear)
        var pConf = Data.PERSONALITIES[cpu.personality || 'cautious'];
        if (Math.random() < (pConf ? pConf.contradictionChance : 0.7)) {
          for (var cc = 0; cc < brain.contradictions.length; cc++) {
            var contr = brain.contradictions[cc];
            var key = cpu.id + ':' + contr.suspectId;
            var cnt = brain.contradictionCalloutCount[contr.suspectId] || 0;
            if (contr.witnessId === cpu.id && !brain.calledOut[key] && cnt < 2) {
              brain.calledOut[key] = true;
              brain.contradictionCalloutCount[contr.suspectId] = cnt + 1;
              brain.publicAccused[contr.suspectId] = true;
              brain.suspicion[cpu.id][contr.suspectId] += 2.4;
              // Now that it's spoken aloud, other crewmates notice too
              for (var oc = 0; oc < state.players.length; oc++) {
                var ocp = state.players[oc];
                if (ocp.alive && ocp.role === 'crewmate' && ocp.id !== cpu.id) {
                  brain.suspicion[ocp.id][contr.suspectId] += (ocp.personality === 'detective' ? 1.3 : 0.95);
                }
              }
              var sn = pName(state, contr.suspectId);
              var cr = rName(state, contr.claimedRoom);
              var sr = rName(state, contr.seenRoom);
              return {
                text: easy
                  ? 'あれれ！？ ' + sn + ' は「' + cr + '」って いったけど、ぼく ' + sr + ' で みたよ！'
                  : 'ちょっと待って！' + sn + ' は「' + cr + '」と言ったけど、ぼくは ' + sr + ' で見たよ！',
                tag: 'contradiction',
                l10n: { key: 'contradiction', targetId: contr.suspectId, roomId: contr.claimedRoom, witnessId: cpu.id, roomId2: contr.seenRoom }
              };
            }
          }
        }

        // Priority 4: Vouch for visual task or together partner
        var vis = findSightingOf(mem, null, ['visual_task']);
        if (vis && !brain.vouched[cpu.id + ':' + vis.targetId]) {
          brain.vouched[cpu.id + ':' + vis.targetId] = true;
          var vn = pName(state, vis.targetId);
          var vr = rName(state, vis.roomId);
          return {
            text: easy
              ? vn + ' は ' + vr + ' で ピカピカ タスクしてたから ぜったい シロだよ！〇'
              : vn + ' は ' + vr + ' で白確定タスクをしてたから絶対クルーだよ！〇',
            tag: 'vouch',
            l10n: { key: 'vouch_visual', targetId: vis.targetId, roomId: vis.roomId }
          };
        }
      }

      // Honest alibi / response to ask_where or ask_with
      brain.spokenBasic[cpu.id] = true;
      var myLatest = mem.roomTrail.length ? mem.roomTrail[mem.roomTrail.length - 1].roomId : MapMod.getNearestRoomId(cpu.x, cpu.y);
      var myPrev = mem.roomTrail.length >= 2 ? mem.roomTrail[mem.roomTrail.length - 2].roomId : null;
      var together = findSightingOf(mem, null, ['together', 'walking']);
      var partnerId = together ? together.targetId : null;
      var myRoomName = rName(state, myLatest);

      if (cpu.personality === 'forgetful' && !forcedAskKind && myPrev && myPrev !== myLatest && Math.random() < 0.25) {
        var oldRoomName = rName(state, myPrev);
        registerAlibiClaim(state, brain, cpu.id, myPrev, null, false);
        return {
          text: easy
            ? 'うーん、たしか ' + oldRoomName + ' に いたと おもうんだけど… 自信ないな〜。'
            : 'えーっと、たしか ' + oldRoomName + ' で作業してた…はず！たぶん！',
          tag: 'alibi',
          l10n: { key: 'alibi_forget', roomId: myPrev }
        };
      }

      registerAlibiClaim(state, brain, cpu.id, myLatest, partnerId, false);

      if (forcedAskKind === 'ask_saw') {
        var sawCrime = findSightingOf(mem, null, ['kill', 'vent']);
        if (sawCrime) {
          brain.reportedCrime[cpu.id] = true;
          brain.suspicion[cpu.id][sawCrime.targetId] += 9;
          brain.publicAccused[sawCrime.targetId] = true;
          var sctn = pName(state, sawCrime.targetId);
          var scrn = rName(state, sawCrime.roomId);
          return {
            text: sawCrime.kind === 'kill'
              ? (easy ? scrn + ' で ' + sctn + ' が たおすところを みたよ！！' : scrn + ' で ' + sctn + ' がキルするところを目撃した！！')
              : (easy ? scrn + ' で ' + sctn + ' が ベントに はいったのを みたよ！！' : scrn + ' で ' + sctn + ' がベントに入るのを見たぞ！！'),
            tag: 'witness',
            l10n: { key: sawCrime.kind === 'kill' ? 'saw_kill' : 'saw_vent', targetId: sawCrime.targetId, roomId: sawCrime.roomId }
          };
        }
        var sawFlee = findSightingOf(mem, null, ['flee_body']);
        if (sawFlee) {
          brain.publicAccused[sawFlee.targetId] = true;
          return {
            text: easy
              ? rName(state, sawFlee.roomId) + ' から ' + pName(state, sawFlee.targetId) + ' が にげていくのを みたよ！'
              : rName(state, sawFlee.roomId) + ' から ' + pName(state, sawFlee.targetId) + ' が急いで出ていくのを見たよ！',
            tag: 'suspect',
            l10n: { key: 'saw_flee', targetId: sawFlee.targetId, roomId: sawFlee.roomId }
          };
        }
        var sawVis = findSightingOf(mem, null, ['visual_task']);
        if (sawVis) {
          return {
            text: easy
              ? rName(state, sawVis.roomId) + ' で ' + pName(state, sawVis.targetId) + ' が ピカピカ タスクしてるのを みたよ！〇'
              : rName(state, sawVis.roomId) + ' で ' + pName(state, sawVis.targetId) + ' が白確定タスクをしてたのを見たよ！〇',
            tag: 'vouch',
            l10n: { key: 'saw_visual', targetId: sawVis.targetId, roomId: sawVis.roomId }
          };
        }
        var sawAny = findSightingOf(mem, null, ['together', 'walking']);
        if (sawAny) {
          var seenName = pName(state, sawAny.targetId);
          var seenRoom = rName(state, sawAny.roomId);
          var clSeen = brain.alibiClaims[sawAny.targetId];
          if (clSeen && clSeen.roomId && clSeen.roomId !== sawAny.roomId) {
            addContradiction(brain, sawAny.targetId, clSeen.roomId, sawAny.roomId, cpu.id);
            brain.suspicion[cpu.id][sawAny.targetId] += 2.2;
            return {
              text: easy
                ? 'あれっ！？ さっき ' + seenRoom + ' で ' + seenName + ' を みたのに、「' + rName(state, clSeen.roomId) + '」って いってたよね！？'
                : 'ちょっと待って！ ぼくは ' + seenRoom + ' で ' + seenName + ' を見たのに、「' + rName(state, clSeen.roomId) + '」と言ってたよね！？',
              tag: 'contradiction',
              l10n: { key: 'contradiction', targetId: sawAny.targetId, roomId: clSeen.roomId, witnessId: cpu.id, roomId2: sawAny.roomId }
            };
          }
          return {
            text: easy
              ? 'さっき ' + seenRoom + ' で ' + seenName + ' を みかけたよ！'
              : 'さっき ' + seenRoom + ' で ' + seenName + ' を見かけたよ！',
            tag: 'alibi',
            l10n: { key: 'saw_at', targetId: sawAny.targetId, roomId: sawAny.roomId }
          };
        }
        return {
          text: easy
            ? myRoomName + ' に いたけど、だれとも すれちがわなかったな。'
            : myRoomName + ' にいたけど、誰ともすれ違わなかったな。',
          tag: 'alibi',
          l10n: { key: 'alibi_saw_none', roomId: myLatest }
        };
      }

      if (forcedAskKind === 'ask_with') {
        if (together) {
          var pn = pName(state, together.targetId);
          var tr = rName(state, together.roomId);
          return {
            text: easy
              ? tr + ' で ' + pn + ' と すれちがったよ！'
              : tr + ' で ' + pn + ' と一緒だったよ！',
            tag: 'alibi',
            l10n: { key: 'alibi_with', targetId: together.targetId, roomId: together.roomId }
          };
        }
        return {
          text: easy
            ? myRoomName + ' で ひとりで タスクしてたから だれとも いっしょじゃ なかったよ。'
            : myRoomName + ' で一人だったから、誰とも一緒じゃなかったな。',
          tag: 'alibi',
          l10n: { key: 'alibi_alone', roomId: myLatest }
        };
      }

      if (cpu.personality === 'forgetful' && !forcedAskKind && Math.random() < 0.35) {
        return {
          text: easy
            ? 'うーん、たしか ' + myRoomName + ' に いたと おもうんだけど… 自信ないな〜。'
            : 'えーっと、たしか ' + myRoomName + ' で作業してた…はず！たぶん！',
          tag: 'alibi',
          l10n: { key: 'alibi_forget', roomId: myLatest }
        };
      }

      var moveStr = (myPrev && myPrev !== myLatest)
        ? (rName(state, myPrev) + ' → ' + myRoomName)
        : myRoomName;
      var partnerNote = together
        ? (easy ? ' ' + pName(state, together.targetId) + ' を みたよ！' : ' そこで ' + pName(state, together.targetId) + ' を見たよ。')
        : '';

      return {
        text: (easy
          ? 'ぼくは ' + moveStr + ' に いたよ！' + partnerNote
          : 'ぼくは ' + moveStr + ' にいたよ！' + partnerNote) + formatCountryFlavor(cpu, easy),
        tag: 'alibi',
        l10n: (myPrev && myPrev !== myLatest)
          ? { key: 'alibi_move', roomId: myPrev, roomId2: myLatest }
          : { key: 'alibi', roomId: myLatest },
        extraL10n: together ? { key: 'alibi_saw_person', targetId: together.targetId } : null
      };
    }

    // 2. IMPOSTOR CPU LOGIC (Blends in naturally when clean; lies strategically after crimes!)
    brain.spokenBasic[cpu.id] = true;
    var sweatPrefix = '';
    if ((diff === 'easy' && pressed >= 1) || pressed >= 2) {
      brain.sweatingIds[cpu.id] = true;
      sweatPrefix = '💦 え、えっと… ';
    }

    var fakeRoom = pickFakeAlibiRoom(state, cpu, diff);
    var fakeRoomLabel = rName(state, fakeRoom);
    var partner = getImpostorPartner(state, cpu);
    var crewOthers = getAliveOthers(state, cpu.id).filter(function (o) { return o.role !== 'impostor'; });
    var recentCrime = hasRecentImpostorCrime(state, cpu.id, 35);
    var alreadyAccused = !!(brain.publicAccused[cpu.id] || brain.contradictions.some(function (ct) { return ct.suspectId === cpu.id; }));

    // Blend in honestly if no recent kill/vent and not accused yet!
    if (!recentCrime && !alreadyAccused && forcedAskKind !== 'ask_with') {
      var blendChance = diff === 'hard' ? 0.80 : (diff === 'normal' ? 0.65 : 0.20);
      if (Math.random() < blendChance) {
        var actualList = getActualRecentRooms(state, cpu.id, 14);
        var realRoom = actualList[0] || MapMod.getNearestRoomId(cpu.x, cpu.y);
        var realRoomLabel = rName(state, realRoom);
        registerAlibiClaim(state, brain, cpu.id, realRoom, null, false);
        return {
          text: (easy
            ? 'ぼくは ' + realRoomLabel + ' で タスクを やってたよ！'
            : 'ぼくは ' + realRoomLabel + ' でタスクをこなしてたよ。') + (pressed ? '' : formatCountryFlavor(cpu, easy)),
          tag: 'alibi',
          sweating: !!brain.sweatingIds[cpu.id],
          l10n: { key: 'alibi', roomId: realRoom, sweating: !!brain.sweatingIds[cpu.id] }
        };
      }
    }

    if (forcedAskKind === 'ask_saw') {
      if (crewOthers.length && Math.random() < 0.45) {
        var fakeSeen = pick(crewOthers);
        var fsName = pName(state, fakeSeen.id);
        var fsRoomId = pick(MapMod.ROOMS).id;
        var fsRoom = rName(state, fsRoomId);
        var sawMsg = sweatPrefix + (easy
          ? 'さっき ' + fsRoom + ' のほうで ' + fsName + ' を みかけたきがするよ！'
          : 'さっき ' + fsRoom + ' のほうで ' + fsName + ' を見かけた気がするよ。');
        registerAlibiClaim(state, brain, cpu.id, fakeRoom, null, true, 'fake_alibi', sawMsg, getActualLatestTruthText(state, cpu.id));
        return {
          text: sawMsg,
          tag: 'alibi',
          sweating: !!brain.sweatingIds[cpu.id],
          l10n: { key: 'saw_at', targetId: fakeSeen.id, roomId: fsRoomId, sweating: !!brain.sweatingIds[cpu.id] }
        };
      }
      var noneMsg = sweatPrefix + (easy
        ? fakeRoomLabel + ' に いたから だれも みなかったよ！'
        : fakeRoomLabel + ' にいたから、誰ともすれ違わなかったよ。');
      registerAlibiClaim(state, brain, cpu.id, fakeRoom, null, true, 'fake_alibi', noneMsg, getActualLatestTruthText(state, cpu.id));
      return {
        text: noneMsg,
        tag: 'alibi',
        sweating: !!brain.sweatingIds[cpu.id],
        l10n: { key: 'alibi_saw_none', roomId: fakeRoom, sweating: !!brain.sweatingIds[cpu.id] }
      };
    }

    if (forcedAskKind === 'ask_with') {
      // Lie about being alone or frame/fake partner
      if (partner && diff !== 'easy' && Math.random() < 0.45) {
        var partName = pName(state, partner.id);
        var claimMsg = sweatPrefix + (easy
          ? fakeRoomLabel + ' で ' + partName + ' と いっしょに いたよ！'
          : fakeRoomLabel + ' で ' + partName + ' と一緒だったから間違いなし！');
        registerAlibiClaim(state, brain, cpu.id, fakeRoom, partner.id, true, 'cover_partner', claimMsg, getActualLatestTruthText(state, cpu.id));
        return {
          text: claimMsg,
          tag: 'alibi',
          sweating: !!brain.sweatingIds[cpu.id],
          l10n: { key: 'alibi_with', targetId: partner.id, roomId: fakeRoom, sweating: !!brain.sweatingIds[cpu.id] }
        };
      }
      if (crewOthers.length && Math.random() < 0.55) {
        var fakeFriend = pick(crewOthers);
        var ffName = pName(state, fakeFriend.id);
        var fpMsg = sweatPrefix + (easy
          ? fakeRoomLabel + ' で ' + ffName + ' を みかけたよ！'
          : fakeRoomLabel + ' で ' + ffName + ' とすれ違った気がするな。');
        registerAlibiClaim(state, brain, cpu.id, fakeRoom, fakeFriend.id, true, 'fake_partner', fpMsg, getActualLatestTruthText(state, cpu.id));
        return {
          text: fpMsg,
          tag: 'alibi',
          sweating: !!brain.sweatingIds[cpu.id],
          l10n: { key: 'alibi_with', targetId: fakeFriend.id, roomId: fakeRoom, sweating: !!brain.sweatingIds[cpu.id] }
        };
      }
      var aloneMsg = sweatPrefix + (easy
        ? fakeRoomLabel + ' で ひとりで タスクしてたよ！'
        : fakeRoomLabel + ' でずっと一人作業してたよ。');
      registerAlibiClaim(state, brain, cpu.id, fakeRoom, null, true, 'fake_alibi', aloneMsg, getActualLatestTruthText(state, cpu.id));
      return {
        text: aloneMsg,
        tag: 'alibi',
        sweating: !!brain.sweatingIds[cpu.id],
        l10n: { key: 'alibi_alone', roomId: fakeRoom, sweating: !!brain.sweatingIds[cpu.id] }
      };
    }

    // Standard turn statement by Impostor
    // If someone accused this impostor, deny!
    if (alreadyAccused && Math.random() < 0.72) {
      var denyMsg = sweatPrefix + (easy
        ? 'ち、ちがうよ！ みまちがい だってば！ ぼくは ' + fakeRoomLabel + ' に いたもん！'
        : 'いや、それは見間違いだよ！ ぼくは本当に ' + fakeRoomLabel + ' にいたんだ！');
      registerAlibiClaim(state, brain, cpu.id, fakeRoom, null, true, 'deny_accusation', denyMsg, getActualLatestTruthText(state, cpu.id));
      return {
        text: denyMsg,
        tag: 'defense',
        sweating: !!brain.sweatingIds[cpu.id],
        l10n: { key: 'deny', roomId: fakeRoom, sweating: !!brain.sweatingIds[cpu.id] }
      };
    }

    // Cover partner or frame innocent occasionally
    if (partner && diff !== 'easy' && Math.random() < 0.30 && !brain.vouched[cpu.id + ':' + partner.id]) {
      brain.vouched[cpu.id + ':' + partner.id] = true;
      var pN = pName(state, partner.id);
      var covMsg = easy
        ? pN + ' は ' + fakeRoomLabel + ' で いっしょだったから シロだよ！'
        : pN + ' は ' + fakeRoomLabel + ' でずっと一緒だったからシロで確定だね！';
      registerAlibiClaim(state, brain, cpu.id, fakeRoom, partner.id, true, 'cover_partner', covMsg, getActualLatestTruthText(state, cpu.id));
      return {
        text: covMsg,
        tag: 'vouch',
        sweating: !!brain.sweatingIds[cpu.id],
        l10n: { key: 'vouch_partner', targetId: partner.id, roomId: fakeRoom, sweating: !!brain.sweatingIds[cpu.id] }
      };
    }

    if (crewOthers.length && Math.random() < 0.35) {
      var targetCrew = pick(crewOthers);
      var tcName = pName(state, targetCrew.id);
      var fRoomId = pick(MapMod.ROOMS).id;
      var fRoom = rName(state, fRoomId);
      var frameMsg = easy
        ? 'なんか ' + tcName + ' が ' + fRoom + ' のほうで うろうろしてて あやしかったよ！'
        : tcName + ' が ' + fRoom + ' 付近でキョロキョロしてたのが怪しいと思うな。';
      // Mislead impressionable crewmate CPUs!
      for (var fc2 = 0; fc2 < state.players.length; fc2++) {
        var cPlayer = state.players[fc2];
        if (cPlayer.isCpu && cPlayer.alive && cPlayer.role === 'crewmate' && cPlayer.id !== targetCrew.id) {
          var boost = (cPlayer.personality === 'talkative' || cPlayer.personality === 'forgetful') ? 1.7 : 1.05;
          brain.suspicion[cPlayer.id][targetCrew.id] += boost;
        }
      }
      registerAlibiClaim(state, brain, cpu.id, fakeRoom, null, true, 'frame_innocent', frameMsg, getActualLatestTruthText(state, cpu.id));
      return {
        text: frameMsg,
        tag: 'suspect',
        sweating: !!brain.sweatingIds[cpu.id],
        l10n: { key: 'frame', targetId: targetCrew.id, roomId: fRoomId, sweating: !!brain.sweatingIds[cpu.id] }
      };
    }

    var fakeMsg = sweatPrefix + (easy
      ? 'ぼくは ' + fakeRoomLabel + ' で タスクを やってたよ！'
      : 'ぼくはずっと ' + fakeRoomLabel + ' でタスクをこなしてたよ。') + (pressed ? '' : formatCountryFlavor(cpu, easy));
    registerAlibiClaim(state, brain, cpu.id, fakeRoom, null, true, 'fake_alibi', fakeMsg, getActualLatestTruthText(state, cpu.id));
    return {
      text: fakeMsg,
      tag: 'alibi',
      sweating: !!brain.sweatingIds[cpu.id],
      l10n: { key: 'alibi', roomId: fakeRoom, sweating: !!brain.sweatingIds[cpu.id] }
    };
  }

  function generateNextCpuMessage(state, brain) {
    // 1. Process pending direct replies & logical reactions to human statements first
    while (brain.pendingReplies.length > 0) {
      var req = brain.pendingReplies.shift();
      var responder = getPlayerById(state, req.responderId);
      if (responder && responder.alive && responder.isCpu) {
        var res = req.prebuilt ? req.prebuilt : buildCpuResponseText(state, brain, responder, req.askKind);
        if (!res || !res.text) continue;
        brain.lastSpeakerId = responder.id;
        return localizeMessage(state, brain, responder.id, {
          senderId: responder.id,
          text: res.text,
          tag: res.tag || 'chat',
          sweating: !!res.sweating,
          replyToId: req.askerId,
          l10n: res.l10n || null,
          extraL10n: res.extraL10n || null
        });
      }
    }

    // 2. If meeting caller is a CPU and hasn't given their opening statement yet, they ALWAYS speak first!
    if (brain.callerMustSpeakFirst && brain.callerId) {
      brain.callerMustSpeakFirst = false;
      var callerCpu = getPlayerById(state, brain.callerId);
      if (callerCpu && callerCpu.alive && callerCpu.isCpu) {
        var easy = isEasy(state);
        var callerOut = buildCpuResponseText(state, brain, callerCpu, null);
        var prefix = '';
        var prefixL10n = null;
        if (brain.reason === 'body' && (brain.bodyLocationLabel || brain.bodyRoomId)) {
          var vName = brain.victimId ? pName(state, brain.victimId) : (easy ? 'なかま' : '仲間');
          var bRoom = easy
            ? (brain.bodyLocationKana || rName(state, brain.bodyRoomId))
            : (brain.bodyLocationLabel || rName(state, brain.bodyRoomId));
          prefix = easy
            ? 'ぼくが ' + bRoom + ' で ' + vName + ' を みつけたんだ！ '
            : 'ぼくが ' + bRoom + ' で倒れた ' + vName + ' を見つけたんだ！ ';
          prefixL10n = {
            key: 'caller_body',
            targetId: brain.victimId || null,
            roomId: brain.bodyRoomId || null,
            bodyInCorridor: !!brain.bodyInCorridor
          };
        } else {
          prefix = easy
            ? 'みんな きいて！ ぼくが かいぎボタンを おしたよ！ '
            : 'みんな聞いて！ ぼくが緊急会議のボタンを押したんだ！ ';
          prefixL10n = { key: 'caller_emergency' };
        }
        brain.lastSpeakerId = callerCpu.id;
        return localizeMessage(state, brain, callerCpu.id, {
          senderId: callerCpu.id,
          text: prefix + callerOut.text,
          tag: callerOut.tag || 'caller',
          sweating: !!callerOut.sweating,
          isCallerOpening: true,
          prefixL10n: prefixL10n,
          l10n: callerOut.l10n || null,
          extraL10n: callerOut.extraL10n || null,
          rawClaimJa: callerOut.text
        });
      }
    }

    // 3. Otherwise pick an alive CPU to speak
    var aliveCpus = [];
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      if (p.alive && p.isCpu) aliveCpus.push(p);
    }
    if (!aliveCpus.length) return null;

    aliveCpus.sort(function (a, b) {
      var sa = scoreSpeakUrgency(state, brain, a);
      var sb = scoreSpeakUrgency(state, brain, b);
      return sb - sa;
    });

    var chosen = aliveCpus[0];
    if (chosen.id === brain.lastSpeakerId && aliveCpus.length > 1 && scoreSpeakUrgency(state, brain, aliveCpus[1]) > 0) {
      chosen = aliveCpus[1];
    }
    if (scoreSpeakUrgency(state, brain, chosen) <= 0) return null;

    var out = buildCpuResponseText(state, brain, chosen, null);
    brain.lastSpeakerId = chosen.id;
    return localizeMessage(state, brain, chosen.id, {
      senderId: chosen.id,
      text: out.text,
      tag: out.tag,
      sweating: !!out.sweating,
      l10n: out.l10n || null,
      extraL10n: out.extraL10n || null
    });
  }

  function scoreSpeakUrgency(state, brain, cpu) {
    var score = 0;
    var mem = ensurePlayerMemory(cpu);
    if (cpu.role !== 'impostor') {
      if (!brain.reportedCrime[cpu.id] && findSightingOf(mem, null, ['kill', 'vent', 'flee_body'])) {
        score += 120;
      }
      for (var cc = 0; cc < brain.contradictions.length; cc++) {
        var c = brain.contradictions[cc];
        var cnt = (brain.contradictionCalloutCount && brain.contradictionCalloutCount[c.suspectId]) || 0;
        if (c.witnessId === cpu.id && !brain.calledOut[cpu.id + ':' + c.suspectId] && cnt < 2) {
          score += 90;
        }
      }
      if (!brain.vouched[cpu.id + ':' + (findSightingOf(mem, null, ['visual_task']) || {}).targetId]) {
        if (findSightingOf(mem, null, ['visual_task'])) score += 55;
      }
    }
    if (!brain.spokenBasic[cpu.id]) {
      var pConf = Data.PERSONALITIES[cpu.personality || 'cautious'];
      score += 35 * (pConf ? pConf.speakPriority : 1);
      if (cpu.id === brain.callerId) score += 40;
    }
    return score;
  }

  var DIRECTION_META = {
    up: { label: '上（北）方向', kana: 'うえ の ほうこう', side: '北側', sideKana: 'うえ の ほう', opp: 'down' },
    down: { label: '下（南）方向', kana: 'した の ほうこう', side: '南側', sideKana: 'した の ほう', opp: 'up' },
    left: { label: '左（西）方向', kana: 'ひだり の ほうこう', side: '西側', sideKana: 'ひだり の ほう', opp: 'right' },
    right: { label: '右（東）方向', kana: 'みぎ の ほうこう', side: '東側', sideKana: 'みぎ の ほう', opp: 'left' }
  };

  function enqueuePendingReply(brain, req) {
    if (!brain || !req || !req.responderId) return;
    if (brain.pendingReplies.length >= 3) return;
    for (var i = 0; i < brain.pendingReplies.length; i++) {
      if (brain.pendingReplies[i].responderId === req.responderId) return;
    }
    brain.pendingReplies.push(req);
  }

  function getCpuOwnRoom(state, cpu) {
    var mem = ensurePlayerMemory(cpu);
    if (mem.roomTrail && mem.roomTrail.length) {
      return mem.roomTrail[mem.roomTrail.length - 1].roomId;
    }
    return MapMod.getNearestRoomId(cpu.x, cpu.y);
  }

  function findCpuRecentSighting(state, cpu, targetId, maxAgeSec) {
    var mem = ensurePlayerMemory(cpu);
    var limit = maxAgeSec || 30;
    var now = state.elapsedRoundSec || 0;
    for (var i = mem.sightings.length - 1; i >= 0; i--) {
      var sg = mem.sightings[i];
      if (sg.targetId !== targetId) continue;
      if ((now - sg.time) <= limit) return sg;
    }
    return null;
  }

  function isRoomInDirectionFrom(roomId, originX, originY, dir) {
    var rm = MapMod.ROOM_MAP[roomId];
    if (!rm || !rm.center) return false;
    var dx = rm.center.x - originX;
    var dy = rm.center.y - originY;
    var dist = Math.hypot(dx, dy);
    if (dist < 260) return false;
    if (dir === 'right') return dx >= 240 && Math.abs(dx) >= Math.abs(dy) * 0.55;
    if (dir === 'left') return dx <= -240 && Math.abs(dx) >= Math.abs(dy) * 0.55;
    if (dir === 'up') return dy <= -220 && Math.abs(dy) >= Math.abs(dx) * 0.55;
    if (dir === 'down') return dy >= 220 && Math.abs(dy) >= Math.abs(dx) * 0.55;
    return false;
  }

  function pickLogicalCrewCpu(state, excludeMap) {
    var best = null;
    var bestScore = -1;
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      if (!p.alive || !p.isCpu || p.role === 'impostor') continue;
      if (excludeMap && excludeMap[p.id]) continue;
      var sc = p.personality === 'detective' ? 3 : (p.personality === 'cautious' ? 2 : 1);
      sc += Math.random() * 0.4;
      if (sc > bestScore) {
        bestScore = sc;
        best = p;
      }
    }
    return best;
  }

  function buildTargetDefenseReply(state, brain, target, actor, contextKind, detailText) {
    var easy = isEasy(state);
    var diff = (state.settings && state.settings.difficulty) || 'normal';
    var actorName = pName(state, actor.id);
    var pressed = brain.pressedCount[target.id] || 0;

    if (target.role === 'impostor') {
      var sweat = (diff === 'easy' && pressed >= 1) || pressed >= 2 || contextKind === 'saw_vent' || contextKind === 'saw_flee';
      if (sweat) brain.sweatingIds[target.id] = true;
      var sw = sweat ? '💦 ' : '';
      var fakeRoom = pickFakeAlibiRoom(state, target, diff);
      var fakeLabel = rName(state, fakeRoom);
      var txt;
      var defKey = 'deny';
      if (contextKind === 'saw_vent') {
        defKey = 'deny_vent';
        txt = sw + (easy
          ? 'ち、ちがうよ！ ベントなんか はいってない！ ' + actorName + ' が ウソついてるんじゃないの！？'
          : 'いや、それは完全な見間違いだよ！ ぼくは ' + fakeLabel + ' にいたんだ、' + actorName + ' こそ怪しくない！？');
      } else if (contextKind === 'saw_flee' || contextKind === 'saw_direction') {
        defKey = 'deny_flee';
        txt = sw + (easy
          ? 'にげてないよ！ タスクに いそいでた だけだってば！ ぼくは ' + fakeLabel + ' に むかってたんだ！'
          : '逃げたわけじゃないよ！ 次のタスクのために ' + fakeLabel + ' へ急いでただけなんだって！');
      } else {
        txt = sw + (easy
          ? 'えっ、なんで ぼくを うたがうの！？ ぼくは ' + fakeLabel + ' で タスクしてたよ！'
          : 'えっ、どうしてぼくを疑うの！？ ぼくは本当に ' + fakeLabel + ' でタスクをこなしてたんだよ！');
      }
      registerAlibiClaim(state, brain, target.id, fakeRoom, null, true, 'deny_accusation', txt, getActualLatestTruthText(state, target.id));
      return {
        text: txt,
        tag: 'defense',
        sweating: !!brain.sweatingIds[target.id],
        l10n: { key: defKey, roomId: fakeRoom, sweating: !!brain.sweatingIds[target.id] }
      };
    }

    // Honest crewmate defense using real room trail & real sightings
    var mem = ensurePlayerMemory(target);
    var realRoomId = getCpuOwnRoom(state, target);
    var realLabel = rName(state, realRoomId);
    var wit = findSightingOf(mem, null, ['together', 'walking', 'visual_task']);
    var witNote = (wit && wit.targetId !== actor.id)
      ? (easy ? (' ' + pName(state, wit.targetId) + ' も みてたはずだよ！') : (' ' + pName(state, wit.targetId) + ' も近くにいたはずだよ！'))
      : '';
    var witExtra = (wit && wit.targetId !== actor.id) ? { key: 'alibi_saw_person', targetId: wit.targetId } : null;
    registerAlibiClaim(state, brain, target.id, realRoomId, wit ? wit.targetId : null, false);

    if (contextKind === 'saw_flee' || contextKind === 'saw_direction') {
      return {
        text: easy
          ? 'あわてて にげたんじゃないよ！ ぼくは ' + realLabel + ' の タスクに むかってただけだよ！' + witNote
          : '逃げたわけじゃないよ！ ぼくは ' + realLabel + ' のタスクへ向かって急いでただけなんだ！' + witNote,
        tag: 'defense',
        sweating: false,
        l10n: { key: 'deny_flee', roomId: realRoomId },
        extraL10n: witExtra
      };
    }
    if (contextKind === 'saw_vent') {
      brain.suspicion[target.id][actor.id] += 2.6;
      return {
        text: easy
          ? 'えっ！？ ぼく ベントなんか つかえないよ！ ' + realLabel + ' に いたのに、' + actorName + ' こそ あやしいよ！！'
          : 'えっ！？ ぼくはクルーだからベントなんて入れないよ！ ' + realLabel + ' にいたのに、' + actorName + ' がウソついてない！？',
        tag: 'defense',
        sweating: false,
        l10n: { key: 'deny_vent', roomId: realRoomId }
      };
    }
    return {
      text: easy
        ? 'ちがうよ！ ぼくは ほんとうに ' + realLabel + ' で タスクしてたんだ！' + witNote
        : '違うよ！ ぼくは本当に ' + realLabel + ' でタスクをしてたんだ！' + witNote,
      tag: 'defense',
      sweating: false,
      l10n: { key: 'deny', roomId: realRoomId },
      extraL10n: witExtra
    };
  }

  function scheduleSightingReactions(state, brain, actor, target, roomId, kind) {
    var easy = isEasy(state);
    var actorName = pName(state, actor.id);
    var targetName = pName(state, target.id);
    var roomLabel = rName(state, roomId);
    var isBodyRoom = !!(brain.bodyRoomId && brain.bodyRoomId === roomId);

    brain.publicSightings.push({
      witnessId: actor.id,
      targetId: target.id,
      roomId: roomId,
      direction: null,
      kind: kind
    });

    // Check if target already claimed a DIFFERENT room -> Contradiction!
    var existingClaim = brain.alibiClaims[target.id];
    if (kind !== 'saw_visual' && existingClaim && existingClaim.roomId && existingClaim.roomId !== roomId) {
      var claimedLabel = rName(state, existingClaim.roomId);
      addContradiction(brain, target.id, existingClaim.roomId, roomId, actor.id);
      brain.publicAccused[target.id] = true;
      brain.pressedCount[target.id] = (brain.pressedCount[target.id] || 0) + 1;
      for (var ci = 0; ci < state.players.length; ci++) {
        var cp = state.players[ci];
        if (cp.isCpu && cp.alive && cp.role === 'crewmate' && cp.id !== target.id) {
          brain.suspicion[cp.id][target.id] += (cp.personality === 'detective' ? 2.2 : 1.5);
        }
      }
      var exMap = {};
      exMap[actor.id] = true;
      exMap[target.id] = true;
      var det = pickLogicalCrewCpu(state, exMap);
      if (det) {
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: det.id,
          askerId: actor.id,
          prebuilt: {
            text: easy
              ? 'ちょっと まって！ ' + targetName + ' は「' + claimedLabel + '」って いったのに、' + actorName + ' は ' + roomLabel + ' で みたんだよね！？ はなしが あわないよ！'
              : 'ちょっと待って！ ' + targetName + ' は「' + claimedLabel + '」と言ってたのに、' + actorName + ' は ' + roomLabel + ' で見たんだよね？ 話が矛盾してるよ！',
            tag: 'contradiction',
            sweating: false,
            l10n: { key: 'contradiction', targetId: target.id, roomId: existingClaim.roomId, witnessId: actor.id, roomId2: roomId }
          }
        });
      }
      if (target.isCpu && target.alive) {
        var tReply;
        if (target.role !== 'impostor') {
          var tActual = getActualRecentRooms(state, target.id, 35);
          if (tActual.indexOf(roomId) !== -1) {
            tReply = {
              text: easy
                ? 'あっ、いどうの とちゅうで ' + roomLabel + ' を とおったかも！ そのあと ' + claimedLabel + ' に いったんだよ！'
                : 'あっ、移動の途中で ' + roomLabel + ' を通ったかも！ でもそのあと本当に ' + claimedLabel + ' で作業してたよ！',
              tag: 'defense',
              sweating: false,
              l10n: { key: 'deny_pass_through', roomId: roomId, roomId2: existingClaim.roomId }
            };
          } else {
            brain.suspicion[target.id][actor.id] += 2.3;
            tReply = {
              text: easy
                ? 'えっ！？ ぼく ' + roomLabel + ' には いってないよ！ ずっと ' + claimedLabel + ' に いたのに、' + actorName + ' なんで そんなこと いうの！？'
                : 'えっ！？ ぼくは ' + roomLabel + ' には行ってないよ！ 本当に ' + claimedLabel + ' にいたのに、' + actorName + ' の見間違いかウソじゃない！？',
              tag: 'defense',
              sweating: false,
              l10n: { key: 'deny_room', roomId: roomId, roomId2: existingClaim.roomId }
            };
          }
        } else {
          brain.sweatingIds[target.id] = true;
          tReply = {
            text: '💦 ' + (easy
              ? 'い、いや！ さっき いどうした だけだってば！ ほんとは ' + claimedLabel + ' に いたんだよ！'
              : 'い、いや！ ちょっと移動したタイミングがズレただけだよ！ 本当に ' + claimedLabel + ' にいたんだ！'),
            tag: 'defense',
            sweating: true,
            l10n: { key: 'deny', roomId: existingClaim.roomId, sweating: true }
          };
        }
        enqueuePendingReply(brain, {
          delayRemaining: 1.4,
          responderId: target.id,
          askerId: actor.id,
          prebuilt: tReply
        });
      }
      return;
    }

    // Scan other alive crewmate CPUs for corroboration or counter-witnessing
    var corroborator = null;
    var counterWitness = null;
    var counterRoom = null;
    for (var oi = 0; oi < state.players.length; oi++) {
      var obs = state.players[oi];
      if (!obs.alive || !obs.isCpu || obs.role === 'impostor' || obs.id === actor.id || obs.id === target.id) continue;
      var sg = findCpuRecentSighting(state, obs, target.id, 22);
      if (!sg) continue;
      if (sg.roomId === roomId && !corroborator) {
        corroborator = obs;
      } else if (sg.roomId && sg.roomId !== roomId && !counterWitness) {
        var actualTargetRooms = getActualRecentRooms(state, target.id, 16);
        if (actualTargetRooms.indexOf(roomId) === -1) {
          counterWitness = obs;
          counterRoom = sg.roomId;
        }
      }
    }

    if (kind === 'saw_visual') {
      if (counterWitness) {
        var crLabel = rName(state, counterRoom);
        brain.suspicion[counterWitness.id][actor.id] += 2.2;
        brain.suspicion[counterWitness.id][target.id] += 1.6;
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: counterWitness.id,
          askerId: actor.id,
          prebuilt: {
            text: easy
              ? 'ちょっと まって！ ' + targetName + ' は さっき ' + crLabel + ' に いたよ？ ' + roomLabel + ' で タスクなんて してないはず！'
              : 'ちょっと待って！ ' + targetName + ' はさっき ' + crLabel + ' にいたよ？ ' + roomLabel + ' で白確定タスクなんてしてないはずだよ！',
            tag: 'contradiction',
            sweating: false,
            l10n: { key: 'counter_visual', targetId: target.id, roomId: counterRoom }
          }
        });
        return;
      }
      for (var vi = 0; vi < state.players.length; vi++) {
        var vp = state.players[vi];
        if (vp.isCpu && vp.alive && vp.role === 'crewmate' && vp.id !== target.id) {
          brain.suspicion[vp.id][target.id] -= 2.8;
        }
      }
      if (target.isCpu && target.alive) {
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: target.id,
          askerId: actor.id,
          prebuilt: {
            text: easy
              ? 'みててくれて ありがとう！ これで ぼくは しろかくてい だね！〇'
              : '見ててくれてありがとう！ ' + roomLabel + ' で白確定タスク完了したから安心してね！〇',
            tag: 'vouch',
            sweating: false,
            l10n: { key: 'vouch_thanks' }
          }
        });
      }
      return;
    }

    if (kind === 'saw_flee') {
      if (isBodyRoom || corroborator) {
        brain.publicAccused[target.id] = true;
      }
      brain.pressedCount[target.id] = (brain.pressedCount[target.id] || 0) + 1;
      applyActorSuspicionToTarget(state, brain, actor.id, target.id, isBodyRoom ? 2.0 : 1.35);
      if (counterWitness) {
        var fcrLabel = rName(state, counterRoom);
        for (var fi2 = 0; fi2 < state.players.length; fi2++) {
          var fp2 = state.players[fi2];
          if (fp2.isCpu && fp2.alive && fp2.role === 'crewmate') {
            brain.suspicion[fp2.id][target.id] -= 1.4;
          }
        }
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: counterWitness.id,
          askerId: actor.id,
          prebuilt: {
            text: easy
              ? 'まって！ ' + targetName + ' は そのころ ' + fcrLabel + ' に いたよ！ みまちがい じゃないかな？'
              : 'ちょっと待って！ ' + targetName + ' はその頃 ' + fcrLabel + ' にいたよ！ 見間違いじゃないかな？',
            tag: 'vouch',
            sweating: false,
            l10n: { key: 'counter_witness', targetId: target.id, roomId: counterRoom }
          }
        });
      } else {
        var exFlee = {};
        exFlee[actor.id] = true;
        exFlee[target.id] = true;
        var detFlee = corroborator || pickLogicalCrewCpu(state, exFlee);
        if (detFlee) {
          enqueuePendingReply(brain, {
            delayRemaining: 0.55,
            responderId: detFlee.id,
            askerId: actor.id,
            prebuilt: {
              text: corroborator
                ? (easy
                  ? 'ほんとだ！ ぼくも ' + roomLabel + ' のあたりで ' + targetName + ' を みたよ！ かなり あやしいね！！'
                  : '本当だ！ ぼくも ' + roomLabel + ' 付近で ' + targetName + ' を見たよ！ 現場から逃げたならかなり怪しい！！')
                : (easy
                  ? roomLabel + ' から はしって にげてたなら ' + targetName + ' が いちばん あやしいかも…！'
                  : roomLabel + ' から慌てて立ち去っていたなら、' + targetName + ' がかなり怪しいね…！'),
              tag: 'suspect',
              sweating: false,
              l10n: { key: corroborator ? 'corroborate_body' : 'saw_flee', targetId: target.id, roomId: roomId }
            }
          });
        }
      }
      if (target.isCpu && target.alive) {
        enqueuePendingReply(brain, {
          delayRemaining: 1.4,
          responderId: target.id,
          askerId: actor.id,
          prebuilt: buildTargetDefenseReply(state, brain, target, actor, 'saw_flee', roomLabel)
        });
      }
      return;
    }

    // Standard kind === 'saw_at'
    if (counterWitness) {
      var cwLabel = rName(state, counterRoom);
      brain.suspicion[counterWitness.id][actor.id] += 1.5;
      enqueuePendingReply(brain, {
        delayRemaining: 0.55,
        responderId: counterWitness.id,
        askerId: actor.id,
        prebuilt: {
          text: easy
            ? 'あれれ？ ' + actorName + ' は ' + roomLabel + ' で みたって いってるけど、ぼくは ' + cwLabel + ' で ' + targetName + ' を みたよ！ どっちかが みまちがい？'
            : 'あれ？ ' + actorName + ' は ' + roomLabel + ' で見たと言ってるけど、ぼくは ' + cwLabel + ' で ' + targetName + ' を見たよ！ すれ違った時間差かな？',
          tag: 'contradiction',
          sweating: false,
          l10n: { key: 'contradiction', targetId: target.id, roomId: roomId, witnessId: actor.id, roomId2: counterRoom }
        }
      });
    } else if (corroborator) {
      if (isBodyRoom) {
        brain.publicAccused[target.id] = true;
        for (var bi = 0; bi < state.players.length; bi++) {
          var bp = state.players[bi];
          if (bp.isCpu && bp.alive && bp.role === 'crewmate' && bp.id !== target.id) {
            brain.suspicion[bp.id][target.id] += 2.0;
          }
        }
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: corroborator.id,
          askerId: actor.id,
          prebuilt: {
            text: easy
              ? 'ぼくも げんばの ' + roomLabel + ' で ' + targetName + ' を みたよ！ 2にんとも みたなら かなり あやしいね！'
              : 'ぼくも現場の ' + roomLabel + ' で ' + targetName + ' を見たよ！ 2人とも目撃したならかなり怪しいね！',
            tag: 'suspect',
            sweating: false,
            l10n: { key: 'corroborate_body', targetId: target.id, roomId: roomId }
          }
        });
      } else {
        for (var si = 0; si < state.players.length; si++) {
          var sp = state.players[si];
          if (sp.isCpu && sp.alive && sp.role === 'crewmate' && sp.id !== target.id) {
            brain.suspicion[sp.id][target.id] -= 1.3;
          }
        }
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: corroborator.id,
          askerId: actor.id,
          prebuilt: {
            text: easy
              ? 'うん、ぼくも ' + roomLabel + ' で ' + targetName + ' を みたよ！ げんばと ちがうから シロより かもね！'
              : 'うん、ぼくも ' + roomLabel + ' で ' + targetName + ' を見たよ！ 現場とは離れてるからシロ寄りだね！',
            tag: 'vouch',
            sweating: false,
            l10n: { key: 'corroborate_safe', targetId: target.id, roomId: roomId }
          }
        });
      }
    } else if (isBodyRoom) {
      brain.publicAccused[target.id] = true;
      for (var bi2 = 0; bi2 < state.players.length; bi2++) {
        var bp2 = state.players[bi2];
        if (bp2.isCpu && bp2.alive && bp2.role === 'crewmate' && bp2.id !== target.id) {
          brain.suspicion[bp2.id][target.id] += 1.65;
        }
      }
      var exB = {};
      exB[actor.id] = true;
      exB[target.id] = true;
      var detB = pickLogicalCrewCpu(state, exB);
      if (detB) {
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: detB.id,
          askerId: actor.id,
          prebuilt: {
            text: easy
              ? 'えっ、' + targetName + ' が はっけんげんばの ' + roomLabel + ' に いたの！？ そこで なにしてたの？'
              : 'えっ、' + targetName + ' が発見現場の ' + roomLabel + ' にいたの！？ それは怪しいかも…そこで何してたの？',
            tag: 'suspect',
            sweating: false,
            l10n: { key: 'ask_body_room', targetId: target.id, roomId: roomId }
          }
        });
      }
    }

    // Target CPU reacts directly to being spotted at roomId
    if (target.isCpu && target.alive) {
      var targetMsg;
      if (target.role !== 'impostor') {
        var realRooms = getActualRecentRooms(state, target.id, 30);
        var myRoomId = getCpuOwnRoom(state, target);
        if (realRooms.indexOf(roomId) !== -1) {
          registerAlibiClaim(state, brain, target.id, roomId, actor.id, false);
          if (isBodyRoom) {
            targetMsg = {
              text: easy
                ? 'うん、たしかに ' + roomLabel + ' を とおったよ！ でも たおれてる人は みなかったんだ、しんじて！'
                : 'うん、確かに ' + roomLabel + ' でタスクをしてたよ！ でもその時は誰も倒れてなかったんだ、信じて！',
              tag: 'defense',
              sweating: false,
              l10n: { key: 'alibi', roomId: roomId }
            };
          } else {
            for (var ai = 0; ai < state.players.length; ai++) {
              var ap = state.players[ai];
              if (ap.isCpu && ap.alive && ap.role === 'crewmate' && ap.id !== target.id) {
                brain.suspicion[ap.id][target.id] -= 0.9;
              }
            }
            targetMsg = {
              text: easy
                ? 'そうそう！ ぼく ' + roomLabel + ' で タスクしてたよ！ みてくれて ありがとう！'
                : 'そうそう！ ぼく ' + roomLabel + ' でタスクをしてたよ！ アリバイ証明ありがとう！',
              tag: 'alibi',
              sweating: false,
              l10n: { key: 'vouch_thanks' },
              extraL10n: { key: 'alibi', roomId: roomId }
            };
          }
        } else {
          brain.suspicion[target.id][actor.id] += 2.3;
          registerAlibiClaim(state, brain, target.id, myRoomId, null, false);
          targetMsg = {
            text: easy
              ? 'えっ！？ ぼく ' + roomLabel + ' には いってないよ！ ぼくは ' + rName(state, myRoomId) + ' に いたのに、なんで そんなこと いうの！？'
              : 'えっ！？ ぼくは ' + roomLabel + ' には行ってないよ！ ずっと ' + rName(state, myRoomId) + ' にいたのに、見間違いじゃない！？',
            tag: 'defense',
            sweating: false,
            l10n: { key: 'deny_room', roomId: roomId, roomId2: myRoomId }
          };
        }
      } else {
        // Impostor CPU: deny if caught at body room, otherwise smoothly ride the free alibi!
        if (isBodyRoom) {
          brain.sweatingIds[target.id] = true;
          var impFake = pickFakeAlibiRoom(state, target, (state.settings && state.settings.difficulty) || 'normal');
          targetMsg = {
            text: '💦 ' + (easy
              ? 'ち、ちがうよ！ ' + roomLabel + ' は とおりかかった だけだってば！ ほんとは ' + rName(state, impFake) + ' に いたんだ！'
              : 'ち、違うよ！ ' + roomLabel + ' は通りかかっただけなんだ！ ぼくは ' + rName(state, impFake) + ' で作業してたよ！'),
            tag: 'defense',
            sweating: true,
            l10n: { key: 'deny_room', roomId: roomId, roomId2: impFake, sweating: true }
          };
          registerAlibiClaim(state, brain, target.id, impFake, null, true, 'deny_accusation', targetMsg.text, getActualLatestTruthText(state, target.id));
        } else {
          targetMsg = {
            text: easy
              ? 'そうそう！ ちょうど ' + roomLabel + ' で タスクしてたところだよ！ みてくれて ありがとう！'
              : 'そうそう、ちょうど ' + roomLabel + ' でタスクをこなしてたところだよ！ 証言ありがとう！',
            tag: 'alibi',
            sweating: false,
            l10n: { key: 'vouch_thanks' },
            extraL10n: { key: 'alibi', roomId: roomId }
          };
          registerAlibiClaim(state, brain, target.id, roomId, actor.id, false);
        }
      }
      enqueuePendingReply(brain, {
        delayRemaining: brain.pendingReplies.length ? 1.4 : 0.55,
        responderId: target.id,
        askerId: actor.id,
        prebuilt: targetMsg
      });
    }
  }

  function scheduleDirectionReactions(state, brain, actor, target, dir, fleeing) {
    var easy = isEasy(state);
    var meta = DIRECTION_META[dir] || DIRECTION_META.right;
    var oppMeta = DIRECTION_META[meta.opp] || DIRECTION_META.left;
    var targetName = pName(state, target.id);
    var dirSide = easy ? meta.sideKana : meta.side;
    var oppSide = easy ? oppMeta.sideKana : oppMeta.side;

    brain.publicSightings.push({
      witnessId: actor.id,
      targetId: target.id,
      roomId: brain.bodyRoomId || MapMod.getNearestRoomId(actor.x, actor.y),
      direction: dir,
      kind: fleeing ? 'saw_flee_dir' : 'saw_dir'
    });

    // Reference origin for geometric direction check: exact body location if available, else reporter's room
    var originX = (brain.bodyX !== null && brain.bodyX !== undefined) ? brain.bodyX : actor.x;
    var originY = (brain.bodyY !== null && brain.bodyY !== undefined) ? brain.bodyY : actor.y;

    if (fleeing) {
      brain.pressedCount[target.id] = (brain.pressedCount[target.id] || 0) + 1;
      applyActorSuspicionToTarget(state, brain, actor.id, target.id, 1.45);
    }

    // Check alive crewmate CPUs for geometric match (saw target in that direction) or opposite-side alibi!
    var dirMatchCpu = null;
    var dirMatchRoom = null;
    var oppAlibiCpu = null;
    var oppAlibiRoom = null;
    for (var j = 0; j < state.players.length; j++) {
      var obs = state.players[j];
      if (!obs.alive || !obs.isCpu || obs.role === 'impostor' || obs.id === actor.id || obs.id === target.id) continue;
      var sg = findCpuRecentSighting(state, obs, target.id, 25);
      if (!sg || !sg.roomId) continue;
      if (!dirMatchCpu && isRoomInDirectionFrom(sg.roomId, originX, originY, dir)) {
        dirMatchCpu = obs;
        dirMatchRoom = sg.roomId;
      } else if (!oppAlibiCpu && isRoomInDirectionFrom(sg.roomId, originX, originY, meta.opp)) {
        oppAlibiCpu = obs;
        oppAlibiRoom = sg.roomId;
      }
    }

    if (dirMatchCpu) {
      var mRoomLabel = rName(state, dirMatchRoom);
      if (fleeing) {
        for (var k = 0; k < state.players.length; k++) {
          var cp2 = state.players[k];
          if (cp2.isCpu && cp2.alive && cp2.role === 'crewmate' && cp2.id !== target.id) {
            brain.suspicion[cp2.id][target.id] += 1.4;
          }
        }
      }
      enqueuePendingReply(brain, {
        delayRemaining: 0.55,
        responderId: dirMatchCpu.id,
        askerId: actor.id,
        prebuilt: {
          text: fleeing
            ? (easy
              ? 'あっ！ ぼくも ' + dirSide + 'の ' + mRoomLabel + ' で ' + targetName + ' を みたよ！ にげた ほうこうと ぴったり いっちしてる！！'
              : 'あっ！ ぼくも' + dirSide + 'の ' + mRoomLabel + ' で ' + targetName + ' を見たよ！ 逃げた方向と完全に一致してる！！')
            : (easy
              ? 'うん！ ぼくも ' + dirSide + 'の ' + mRoomLabel + ' で ' + targetName + ' と すれちがったよ！ はなしが あってるね！'
              : 'うん！ ぼくも' + dirSide + 'の ' + mRoomLabel + ' で ' + targetName + ' を見たよ！ 移動方向と一致してるね！'),
          tag: fleeing ? 'suspect' : 'alibi',
          sweating: false,
          l10n: { key: fleeing ? 'corroborate_dir_flee' : 'corroborate_dir_go', targetId: target.id, roomId: dirMatchRoom, dir: dir }
        }
      });
    } else if (oppAlibiCpu) {
      var oRoomLabel = rName(state, oppAlibiRoom);
      if (fleeing) {
        for (var k2 = 0; k2 < state.players.length; k2++) {
          var cp3 = state.players[k2];
          if (cp3.isCpu && cp3.alive && cp3.role === 'crewmate') {
            brain.suspicion[cp3.id][target.id] -= 1.3;
          }
        }
      }
      enqueuePendingReply(brain, {
        delayRemaining: 0.55,
        responderId: oppAlibiCpu.id,
        askerId: actor.id,
        prebuilt: {
          text: easy
            ? 'ちょっと まって！ ' + targetName + ' は はんたいの ' + oppSide + '（' + oRoomLabel + '）に いたよ！ みまちがい じゃないかな？'
            : 'ちょっと待って！ ' + targetName + ' は反対の' + oppSide + '（' + oRoomLabel + '）にいたよ！ 見間違いじゃないかな？',
          tag: 'vouch',
          sweating: false,
          l10n: { key: 'counter_dir', targetId: target.id, roomId: oppAlibiRoom }
        }
      });
    } else {
      var exD = {};
      exD[actor.id] = true;
      exD[target.id] = true;
      var detD = pickLogicalCrewCpu(state, exD);
      if (detD) {
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: detD.id,
          askerId: actor.id,
          prebuilt: {
            text: fleeing
              ? (easy
                ? 'なるほど！ ' + dirSide + ' に いったなら、' + dirSide + ' の へやに いた人だれか ' + targetName + ' を みなかった？'
                : 'なるほど！ ' + dirSide + 'へ逃げたなら、' + dirSide + 'の部屋にいた人、' + targetName + ' とすれ違わなかった？')
              : (easy
                ? 'なるほど、' + targetName + ' は ' + dirSide + ' に むかってたんだね！ メモしておくよ！'
                : 'なるほど、' + targetName + ' は' + dirSide + 'へ向かっていたんだね！ 他の人の証言と照らし合わせよう！'),
            tag: fleeing ? 'suspect' : 'chat',
            sweating: false,
            l10n: { key: fleeing ? 'note_dir_flee' : 'note_dir_go', targetId: target.id, dir: dir }
          }
        });
      }
    }

    if (target.isCpu && target.alive) {
      enqueuePendingReply(brain, {
        delayRemaining: 1.4,
        responderId: target.id,
        askerId: actor.id,
        prebuilt: buildTargetDefenseReply(state, brain, target, actor, 'saw_direction', dirSide)
      });
    }
  }

  function scheduleAccusationReactions(state, brain, actor, target, kind, hasEvidence) {
    var easy = isEasy(state);
    var actorName = pName(state, actor.id);
    var targetName = pName(state, target.id);
    if (hasEvidence) {
      brain.publicAccused[target.id] = true;
    }
    brain.pressedCount[target.id] = (brain.pressedCount[target.id] || 0) + 1;

    // Check if an alive crewmate CPU has strong alibi for target OR already strongly suspects target
    var defender = null;
    var defenderRoom = null;
    var agreer = null;
    for (var i = 0; i < state.players.length; i++) {
      var obs = state.players[i];
      if (!obs.alive || !obs.isCpu || obs.role === 'impostor' || obs.id === actor.id || obs.id === target.id) continue;
      var mem = ensurePlayerMemory(obs);
      var vouchSg = findSightingOf(mem, target.id, ['visual_task', 'together']);
      if (vouchSg && vouchSg.roomId !== brain.bodyRoomId && !defender) {
        defender = obs;
        defenderRoom = vouchSg.roomId;
      } else if ((brain.suspicion[obs.id][target.id] || 0) >= 2.0 && !agreer) {
        agreer = obs;
      }
    }

    if (defender) {
      var dRoom = rName(state, defenderRoom);
      if (kind === 'saw_vent') {
        brain.suspicion[defender.id][actor.id] += 1.8;
        for (var j = 0; j < state.players.length; j++) {
          if (state.players[j].isCpu && state.players[j].alive && state.players[j].role === 'crewmate') {
            brain.suspicion[state.players[j].id][target.id] -= 1.2;
          }
        }
      }
      enqueuePendingReply(brain, {
        delayRemaining: 0.55,
        responderId: defender.id,
        askerId: actor.id,
        prebuilt: {
          text: kind === 'saw_vent'
            ? (easy
              ? 'えっ！？ ' + targetName + ' は さっき ' + dRoom + ' で ぼくの まえに いたよ！ ' + actorName + ' ほんとうに みたの…？'
              : 'えっ！？ ' + targetName + ' はさっき ' + dRoom + ' でぼくの目の前にいたよ！ ' + actorName + '、本当に見たの…？')
            : (easy
              ? 'まって！ ' + targetName + ' は ' + dRoom + ' で いっしょだったから、ぼくは シロより だと おもうよ！'
              : '待って！ ' + targetName + ' は ' + dRoom + ' でずっと一緒だったから、ぼくはシロ寄りだと思うよ！'),
          tag: 'vouch',
          sweating: false,
          l10n: { key: 'vouch_defend', targetId: target.id, roomId: defenderRoom }
        }
      });
    } else if (agreer) {
      brain.publicAccused[target.id] = true;
      enqueuePendingReply(brain, {
        delayRemaining: 0.55,
        responderId: agreer.id,
        askerId: actor.id,
        prebuilt: {
          text: easy
            ? 'うん！ ぼくも ' + targetName + ' は あやしいと おもってたんだ！ いっしょに いれようか！'
            : 'うん、ぼくも ' + targetName + ' の動きは怪しいと思ってた！ 今回投票してもいいかもね！',
          tag: 'suspect',
          sweating: false,
          l10n: { key: 'agree_suspect', targetId: target.id }
        }
      });
    } else if (!hasEvidence) {
      // No logical evidence yet -> cautious/detective CPU asks for concrete reasoning instead of blindly following!
      var exNoEv = {};
      exNoEv[actor.id] = true;
      exNoEv[target.id] = true;
      var askerCpu = pickLogicalCrewCpu(state, exNoEv);
      if (askerCpu) {
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: askerCpu.id,
          askerId: actor.id,
          prebuilt: {
            text: kind === 'lying'
              ? (easy
                ? 'あれ？ ' + targetName + ' の はなしの どこが おかしいの？ どこで みたか おしえてくれないと わからないよ！'
                : 'あれ？ ' + targetName + ' の話のどこが矛盾してるの？ どこで見たか具体的な根拠を教えてほしいな！')
              : (easy
                ? 'うーん、まだ しょうこが ないから きめつけられないよ！ どこで みたか、なにが あやしいか おしえて！'
                : 'うーん、まだ具体的な根拠がないから決めつけられないよ！ どこで見たか、何が怪しいか教えて！'),
            tag: 'chat',
            sweating: false,
            l10n: { key: 'ask_evidence', targetId: target.id }
          }
        });
      }
    }

    if (target.isCpu && target.alive) {
      enqueuePendingReply(brain, {
        delayRemaining: brain.pendingReplies.length ? 1.4 : 0.55,
        responderId: target.id,
        askerId: actor.id,
        prebuilt: buildTargetDefenseReply(state, brain, target, actor, kind, null)
      });
    }
  }

  function scheduleDefendReactions(state, brain, actor, target, kind) {
    var easy = isEasy(state);
    var actorName = pName(state, actor.id);
    var targetName = pName(state, target.id);

    // Did any crewmate CPU catch target red-handed or spot a contradiction?
    var accuser = null;
    for (var i = 0; i < state.players.length; i++) {
      var obs = state.players[i];
      if (!obs.alive || !obs.isCpu || obs.role === 'impostor' || obs.id === actor.id || obs.id === target.id) continue;
      if ((brain.suspicion[obs.id][target.id] || 0) >= 3.0) {
        accuser = obs;
        break;
      }
    }

    if (kind === 'not_with') {
      brain.pressedCount[target.id] = (brain.pressedCount[target.id] || 0) + 1;
      for (var ni = 0; ni < state.players.length; ni++) {
        var np = state.players[ni];
        if (np.isCpu && np.alive && np.role === 'crewmate' && np.id !== target.id) {
          brain.suspicion[np.id][target.id] += 2.0;
        }
      }
      if (target.isCpu && target.alive) {
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: target.id,
          askerId: actor.id,
          prebuilt: buildTargetDefenseReply(state, brain, target, actor, 'lying', null)
        });
      }
      return;
    }

    if (accuser) {
      brain.suspicion[accuser.id][actor.id] += 1.4;
      enqueuePendingReply(brain, {
        delayRemaining: 0.55,
        responderId: accuser.id,
        askerId: actor.id,
        prebuilt: {
          text: easy
            ? 'いや、まって！ ぼくは ' + targetName + ' が あやしいと おもってるよ！ かばう ' + actorName + ' も ちょっと あやしいかも…'
            : 'いや待って！ ぼくは ' + targetName + ' の怪しい証拠を持ってるよ！ かばう ' + actorName + ' も少し怪しいかも…',
          tag: 'contradiction',
          sweating: false,
          l10n: { key: 'counter_vouch', targetId: target.id }
        }
      });
      return;
    }

    if (target.isCpu && target.alive) {
      var sawActor = findCpuRecentSighting(state, target, actor.id, 30);
      if (target.role !== 'impostor' && kind === 'vouch' && !sawActor) {
        var myRId = getCpuOwnRoom(state, target);
        var myR = rName(state, myRId);
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: target.id,
          askerId: actor.id,
          prebuilt: {
            text: easy
              ? 'あれ？ かばってくれて うれしいけど、さっきは いっしょじゃ なかったよ？ ぼくは ' + myR + ' に いたんだ。'
              : 'えっ、かばってくれるのは嬉しいけど、さっきは別行動だったよ？ ぼくは ' + myR + ' にいたんだ。',
            tag: 'alibi',
            sweating: false,
            l10n: { key: 'claim_not_with', targetId: actor.id },
            extraL10n: { key: 'alibi', roomId: myRId }
          }
        });
      } else {
        if (target.role !== 'impostor') {
          brain.suspicion[target.id][actor.id] -= 1.4;
        }
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: target.id,
          askerId: actor.id,
          prebuilt: {
            text: kind === 'vouch'
              ? (easy
                ? 'ありがとう！ いっしょだったもんね、' + actorName + ' も シロだよ！〇'
                : 'ありがとう！ 一緒だったもんね、' + actorName + ' もシロ確定だね！〇')
              : (easy
                ? 'しんじてくれて ありがとう！ ぼくは ほんとうに タスクしてただけなんだ！'
                : '信じてくれてありがとう！ ぼくは本当にタスクをこなしてただけなんだ！'),
            tag: 'vouch',
            sweating: false,
            l10n: { key: 'vouch_thanks' }
          }
        });
      }
    }
  }

  function scheduleSkipReaction(state, brain, actor) {
    var easy = isEasy(state);
    var exS = {};
    exS[actor.id] = true;
    var cpu = pickLogicalCrewCpu(state, exS);
    if (!cpu) return;

    // Check if there is any strong suspect already
    var topSus = null;
    var topScore = 0;
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      if (!p.alive || p.id === cpu.id) continue;
      var sc = (brain.suspicion[cpu.id] && brain.suspicion[cpu.id][p.id]) || 0;
      if (sc > topScore) {
        topScore = sc;
        topSus = p;
      }
    }

    if (topSus && topScore >= 2.8) {
      var tName = pName(state, topSus.id);
      enqueuePendingReply(brain, {
        delayRemaining: 0.55,
        responderId: cpu.id,
        askerId: actor.id,
        prebuilt: {
          text: easy
            ? 'うーん、でも ' + tName + ' が かなり あやしいから、こんかいは スキップせずに とうひょう しない？'
            : 'いや、今回は ' + tName + ' がかなり怪しいから、スキップせずに投票したほうがいいと思うよ！',
          tag: 'suspect',
          sweating: false,
          l10n: { key: 'disagree_skip', targetId: topSus.id }
        }
      });
    } else {
      // Gently calm minor stray suspicions when crew agrees to skip
      for (var j = 0; j < state.players.length; j++) {
        var cp = state.players[j];
        if (!cp.isCpu || !cp.alive || cp.role === 'impostor') continue;
        for (var k = 0; k < state.players.length; k++) {
          var pid = state.players[k].id;
          if (brain.suspicion[cp.id][pid] > 0 && brain.suspicion[cp.id][pid] < 2.2) {
            brain.suspicion[cp.id][pid] *= 0.65;
          }
        }
      }
      enqueuePendingReply(brain, {
        delayRemaining: 0.55,
        responderId: cpu.id,
        askerId: actor.id,
        prebuilt: {
          text: easy
            ? 'そうだね！ まだ はっきりした しょうこが ないから、こんかいは スキップで ようすを みよう！'
            : 'そうだね、まだ決定的な証拠がないから今回はスキップで様子を見よう！',
          tag: 'skip',
          sweating: false,
          l10n: { key: 'agree_skip' }
        }
      });
    }
  }

  function scheduleHeadingToReactions(state, brain, actor, target, roomId, fleeing) {
    var easy = isEasy(state);
    var actorName = pName(state, actor.id);
    var targetName = pName(state, target.id);
    var destLabel = rName(state, roomId);

    brain.publicSightings.push({
      witnessId: actor.id,
      targetId: target.id,
      roomId: roomId,
      direction: null,
      kind: fleeing ? 'saw_flee_to' : 'saw_heading_to'
    });

    if (fleeing) {
      brain.pressedCount[target.id] = (brain.pressedCount[target.id] || 0) + 1;
      applyActorSuspicionToTarget(state, brain, actor.id, target.id, 1.55);
    }

    // 1. Cross-check against target's existing alibi claim
    var existingClaim = brain.alibiClaims[target.id];
    if (existingClaim && existingClaim.roomId && existingClaim.roomId !== roomId && existingClaim.roomId !== brain.bodyRoomId) {
      var clLabel = rName(state, existingClaim.roomId);
      addContradiction(brain, target.id, existingClaim.roomId, roomId, actor.id);
      brain.publicAccused[target.id] = true;
      for (var ci = 0; ci < state.players.length; ci++) {
        var ccp = state.players[ci];
        if (ccp.isCpu && ccp.alive && ccp.role === 'crewmate' && ccp.id !== target.id) {
          brain.suspicion[ccp.id][target.id] += 1.6;
        }
      }
      var exC = {};
      exC[actor.id] = true;
      exC[target.id] = true;
      var detC = pickLogicalCrewCpu(state, exC);
      if (detC) {
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: detC.id,
          askerId: actor.id,
          prebuilt: {
            text: easy
              ? 'ちょっと まって！ ' + targetName + ' は「' + clLabel + '」って いったのに、' + destLabel + ' へ むかうのを みられたんだよね！？ はなしが あわないよ！'
              : 'ちょっと待って！ ' + targetName + ' は「' + clLabel + '」と言ってたのに、' + actorName + ' は ' + destLabel + ' へ向かうのを見たんだよね！？ 話が矛盾してるよ！',
            tag: 'contradiction',
            sweating: false,
            l10n: { key: 'contradiction', targetId: target.id, roomId: existingClaim.roomId, witnessId: actor.id, roomId2: roomId }
          }
        });
      }
      if (target.isCpu && target.alive) {
        enqueuePendingReply(brain, {
          delayRemaining: 1.4,
          responderId: target.id,
          askerId: actor.id,
          prebuilt: buildTargetDefenseReply(state, brain, target, actor, fleeing ? 'saw_flee' : 'suspect', destLabel)
        });
      }
      return;
    }

    // 2. Check if another crewmate CPU saw target arrive in roomId OR saw them far away elsewhere
    var destMatchCpu = null;
    var counterCpu = null;
    var counterRoom = null;
    for (var j = 0; j < state.players.length; j++) {
      var obs = state.players[j];
      if (!obs.alive || !obs.isCpu || obs.role === 'impostor' || obs.id === actor.id || obs.id === target.id) continue;
      var sg = findCpuRecentSighting(state, obs, target.id, 25);
      if (!sg || !sg.roomId) continue;
      if (sg.roomId === roomId && !destMatchCpu) {
        destMatchCpu = obs;
      } else if (sg.roomId !== roomId && sg.roomId !== brain.bodyRoomId && !counterCpu) {
        var actualT = getActualRecentRooms(state, target.id, 20);
        if (actualT.indexOf(roomId) === -1) {
          counterCpu = obs;
          counterRoom = sg.roomId;
        }
      }
    }

    if (destMatchCpu) {
      if (fleeing) {
        for (var k = 0; k < state.players.length; k++) {
          var cp2 = state.players[k];
          if (cp2.isCpu && cp2.alive && cp2.role === 'crewmate' && cp2.id !== target.id) {
            brain.suspicion[cp2.id][target.id] += 1.5;
          }
        }
      }
      enqueuePendingReply(brain, {
        delayRemaining: 0.55,
        responderId: destMatchCpu.id,
        askerId: actor.id,
        prebuilt: {
          text: fleeing
            ? (easy
              ? 'あっ！ ぼくも ' + destLabel + ' に ' + targetName + ' が はしってくるのを みたよ！ にげた ルートと ぴったり いっちしてる！！'
              : 'あっ！ ぼくも ' + destLabel + ' に ' + targetName + ' が急いで入ってくるのを見たよ！ 現場から逃げたルートと完全に一致してる！！')
            : (easy
              ? 'うん！ ぼくも ' + destLabel + ' で ' + targetName + ' と あったよ！ ちゃんと そっちに いってたんだね！'
              : 'うん！ ぼくも ' + destLabel + ' で ' + targetName + ' を見たよ！ そっちへ向かってたのは本当だね！'),
          tag: fleeing ? 'suspect' : 'alibi',
          sweating: false,
          l10n: { key: fleeing ? 'corroborate_flee' : 'vouch_route', targetId: target.id, roomId: roomId }
        }
      });
    } else if (counterCpu) {
      var cLabel = rName(state, counterRoom);
      if (fleeing) {
        for (var k2 = 0; k2 < state.players.length; k2++) {
          var cp3 = state.players[k2];
          if (cp3.isCpu && cp3.alive && cp3.role === 'crewmate') {
            brain.suspicion[cp3.id][target.id] -= 1.3;
          }
        }
      }
      enqueuePendingReply(brain, {
        delayRemaining: 0.55,
        responderId: counterCpu.id,
        askerId: actor.id,
        prebuilt: {
          text: easy
            ? 'ちょっと まって！ ' + targetName + ' は そのころ ' + cLabel + ' に いたよ！ みまちがい じゃないかな？'
            : 'ちょっと待って！ ' + targetName + ' はその頃 ' + cLabel + ' にいたよ！ 見間違いじゃないかな？',
          tag: 'vouch',
          sweating: false,
          l10n: { key: 'counter_witness', targetId: target.id, roomId: counterRoom }
        }
      });
    } else {
      var exH = {};
      exH[actor.id] = true;
      exH[target.id] = true;
      var detH = pickLogicalCrewCpu(state, exH);
      if (detH) {
        enqueuePendingReply(brain, {
          delayRemaining: 0.55,
          responderId: detH.id,
          askerId: actor.id,
          prebuilt: {
            text: fleeing
              ? (easy
                ? 'なるほど！ ' + destLabel + ' に むかって はしってたなら、' + destLabel + ' に いた人 だれか ' + targetName + ' を みなかった？'
                : 'なるほど！ ' + destLabel + ' へ向かって走り去ったなら、' + destLabel + ' にいた人、' + targetName + ' とすれ違わなかった？')
              : (easy
                ? 'なるほど、' + targetName + ' は ' + destLabel + ' に むかってたんだね！ ほかの人の 証言と くらべてみよう！'
                : 'なるほど、' + targetName + ' は ' + destLabel + ' へ向かっていたんだね！ 他の証言と照らし合わせてみよう！'),
            tag: fleeing ? 'suspect' : 'chat',
            sweating: false,
            l10n: { key: fleeing ? 'note_flee_to' : 'note_heading_to', targetId: target.id, roomId: roomId }
          }
        });
      }
    }

    if (target.isCpu && target.alive) {
      enqueuePendingReply(brain, {
        delayRemaining: 1.4,
        responderId: target.id,
        askerId: actor.id,
        prebuilt: buildTargetDefenseReply(state, brain, target, actor, fleeing ? 'saw_flee' : 'saw_direction', destLabel)
      });
    }
  }

  function buildStatementDedupKey(actorId, action) {
    if (!action || !action.kind) return null;
    // Allow asking different questions or free text, but block repeating the same claim/accusation/sighting in one meeting
    if (action.kind === 'custom_text' || action.kind === 'ask_where' || action.kind === 'ask_with' || action.kind === 'ask_saw') {
      return null;
    }
    return [
      actorId,
      action.kind,
      action.targetId || '',
      action.roomId || '',
      action.fromRoomId || '',
      action.toRoomId || '',
      action.direction || '',
      action.fleeing ? '1' : '0'
    ].join('|');
  }

  function hasLogicalEvidenceAgainst(state, brain, targetId) {
    if (!brain || !targetId) return false;
    // 1. Recorded alibi contradiction against target
    for (var i = 0; i < brain.contradictions.length; i++) {
      if (brain.contradictions[i].suspectId === targetId) return true;
    }
    // 2. Public body-spot / flee / direction sighting against target
    var ps = brain.publicSightings || [];
    for (var j = 0; j < ps.length; j++) {
      if (ps[j].targetId !== targetId) continue;
      if (
        ps[j].kind === 'saw_flee' ||
        ps[j].kind === 'saw_flee_to' ||
        ps[j].kind === 'saw_flee_dir' ||
        (ps[j].kind === 'saw_at' && brain.bodyRoomId && ps[j].roomId === brain.bodyRoomId)
      ) {
        return true;
      }
    }
    // 3. Any alive crewmate CPU already independently suspects target from direct memory/evidence
    for (var k = 0; k < state.players.length; k++) {
      var cp = state.players[k];
      if (!cp.alive || !cp.isCpu || cp.role === 'impostor' || cp.id === targetId) continue;
      if (((brain.suspicion[cp.id] && brain.suspicion[cp.id][targetId]) || 0) >= 1.8) {
        return true;
      }
    }
    return false;
  }

  function applyActorSuspicionToTarget(state, brain, actorId, targetId, desiredWeight) {
    if (!brain || !actorId || !targetId || desiredWeight <= 0) return 0;
    if (!brain.actorTargetSusApplied) brain.actorTargetSusApplied = {};
    var key = actorId + ':' + targetId;
    var prev = brain.actorTargetSusApplied[key] || 0;
    if (desiredWeight <= prev) return 0;
    var delta = desiredWeight - prev;
    brain.actorTargetSusApplied[key] = desiredWeight;
    for (var i = 0; i < state.players.length; i++) {
      var cpu = state.players[i];
      if (cpu.isCpu && cpu.alive && cpu.role === 'crewmate' && cpu.id !== targetId) {
        brain.suspicion[cpu.id][targetId] += delta;
      }
    }
    return delta;
  }

  function processHumanStatement(state, brain, actorId, action) {
    var actor = getPlayerById(state, actorId);
    if (!actor || !actor.alive || !action) return null;

    // Anti-spam guard: block repeating the exact same claim/accusation in the same meeting
    var dedupKey = buildStatementDedupKey(actorId, action);
    if (dedupKey) {
      if (!brain.humanStatementKeys) brain.humanStatementKeys = {};
      if (brain.humanStatementKeys[dedupKey]) return null;
      brain.humanStatementKeys[dedupKey] = true;
    }

    var easy = isEasy(state);
    var msgText = '';
    var tag = 'chat';
    var l10n = null;
    var target = action.targetId ? getPlayerById(state, action.targetId) : null;

    if (action.kind === 'ask_where' && target) {
      var tn = pName(state, target.id);
      msgText = easy ? tn + '、さっき どこに いたの？' : tn + '、さっき どこにいたの？';
      tag = 'question';
      l10n = { key: 'ask_where', targetId: target.id };
      brain.pressedCount[target.id] = (brain.pressedCount[target.id] || 0) + 1;
      enqueuePendingReply(brain, {
        delayRemaining: 0.5,
        responderId: target.id,
        askKind: 'ask_where',
        askerId: actorId
      });
    } else if (action.kind === 'ask_with' && target) {
      var tn2 = pName(state, target.id);
      msgText = easy ? tn2 + '、だれと いっしょに いたの？' : tn2 + '、誰と一緒だったの？';
      tag = 'question';
      l10n = { key: 'ask_with', targetId: target.id };
      brain.pressedCount[target.id] = (brain.pressedCount[target.id] || 0) + 1;
      enqueuePendingReply(brain, {
        delayRemaining: 0.5,
        responderId: target.id,
        askKind: 'ask_with',
        askerId: actorId
      });
    } else if (action.kind === 'ask_saw' && target) {
      var tn3 = pName(state, target.id);
      msgText = easy ? tn3 + '、さっき だれかを みた？' : tn3 + '、さっき誰かを見かけた？';
      tag = 'question';
      l10n = { key: 'ask_saw', targetId: target.id };
      enqueuePendingReply(brain, {
        delayRemaining: 0.5,
        responderId: target.id,
        askKind: 'ask_saw',
        askerId: actorId
      });
    } else if (action.kind === 'claim_saw_at' && target && action.roomId) {
      var stn = pName(state, target.id);
      var srn = action.isBodySpot
        ? (easy ? (brain.bodyLocationKana || rName(state, action.roomId)) : (brain.bodyLocationLabel || rName(state, action.roomId)))
        : rName(state, action.roomId);
      msgText = easy ? (stn + ' を ' + srn + ' で みたよ！') : (stn + ' を ' + srn + ' で見たよ！');
      tag = 'alibi';
      l10n = {
        key: 'saw_at',
        targetId: target.id,
        roomId: action.roomId,
        bodyInCorridor: !!(action.isBodySpot && brain.bodyInCorridor),
        isBodySpot: !!action.isBodySpot
      };
      scheduleSightingReactions(state, brain, actor, target, action.roomId, 'saw_at');
    } else if (action.kind === 'claim_saw_flee' && target && action.roomId) {
      var ftn = pName(state, target.id);
      var frn = action.isBodySpot
        ? (easy ? (brain.bodyLocationKana || rName(state, action.roomId)) : (brain.bodyLocationLabel || rName(state, action.roomId)))
        : rName(state, action.roomId);
      msgText = easy
        ? (ftn + ' が ' + frn + ' から はしりさっていくのを みたよ！')
        : (ftn + ' が ' + frn + ' から走り去っていくのを見たよ！');
      tag = 'suspect';
      l10n = {
        key: 'saw_flee',
        targetId: target.id,
        roomId: action.roomId,
        bodyInCorridor: !!(action.isBodySpot && brain.bodyInCorridor),
        isBodySpot: !!action.isBodySpot
      };
      if (actor.role === 'impostor') {
        registerAlibiClaim(state, brain, actorId, MapMod.getNearestRoomId(actor.x, actor.y), null, true, 'frame_innocent', msgText, getActualLatestTruthText(state, actorId));
      }
      scheduleSightingReactions(state, brain, actor, target, action.roomId, 'saw_flee');
    } else if (action.kind === 'claim_saw_flee_to' && target && action.roomId) {
      var fttn = pName(state, target.id);
      var ftrn = rName(state, action.roomId);
      var nearBody = (brain.reason === 'body');
      msgText = nearBody
        ? (easy
          ? ('げんばの ちかくで、' + fttn + ' が ' + ftrn + ' に むかって はしりさるのと すれちがったよ！')
          : ('通報した現場の近くで、' + fttn + ' が ' + ftrn + ' に向かって走り去るのとすれ違ったよ！'))
        : (easy
          ? (fttn + ' が ' + ftrn + ' に むかって はしりさっていくのを みたよ！')
          : (fttn + ' が ' + ftrn + ' に向かって走り去っていくのを見たよ！'));
      tag = 'suspect';
      l10n = { key: 'saw_flee_to', targetId: target.id, roomId: action.roomId };
      if (actor.role === 'impostor') {
        registerAlibiClaim(state, brain, actorId, MapMod.getNearestRoomId(actor.x, actor.y), null, true, 'frame_innocent', msgText, getActualLatestTruthText(state, actorId));
      }
      scheduleHeadingToReactions(state, brain, actor, target, action.roomId, true);
    } else if (action.kind === 'claim_saw_heading_to' && target && action.roomId) {
      var httn = pName(state, target.id);
      var htrn = rName(state, action.roomId);
      var nearBodyH = (brain.reason === 'body');
      msgText = nearBodyH
        ? (easy
          ? ('げんばの ちかくで、' + httn + ' が ' + htrn + ' に むかっていくのを みたよ！')
          : ('現場の近くで、' + httn + ' が ' + htrn + ' へ向かって行くのを見たよ！'))
        : (easy
          ? (httn + ' が ' + htrn + ' に むかっていくのを みたよ！')
          : (httn + ' が ' + htrn + ' へ向かって行くのを見たよ！'));
      tag = 'alibi';
      l10n = { key: 'saw_heading_to', targetId: target.id, roomId: action.roomId };
      scheduleHeadingToReactions(state, brain, actor, target, action.roomId, false);
    } else if (action.kind === 'claim_saw_visual' && target && action.roomId) {
      var vtn = pName(state, target.id);
      var vrn = rName(state, action.roomId);
      msgText = easy
        ? (vtn + ' が ' + vrn + ' で ピカピカ タスクしてたよ！ シロ確定！〇')
        : (vtn + ' が ' + vrn + ' で白確定タスクをしてたのを見たよ！〇');
      tag = 'vouch';
      l10n = { key: 'saw_visual', targetId: target.id, roomId: action.roomId };
      scheduleSightingReactions(state, brain, actor, target, action.roomId, 'saw_visual');
    } else if (action.kind === 'claim_saw_direction' && target && action.direction && DIRECTION_META[action.direction]) {
      var dtn = pName(state, target.id);
      var dMeta = DIRECTION_META[action.direction];
      var dLabel = easy ? dMeta.kana : dMeta.label;
      var fromBody = (brain.reason === 'body');
      if (action.fleeing) {
        msgText = fromBody
          ? (easy
            ? (dtn + ' が げんばから ' + dLabel + ' へ はしりさっていくのを みたよ！')
            : (dtn + ' が現場から ' + dLabel + ' へ走り去っていくのを見たよ！'))
          : (easy
            ? (dtn + ' が ' + dLabel + ' へ はしりさっていくのを みたよ！')
            : (dtn + ' が ' + dLabel + ' へ走り去っていくのを見たよ！'));
        tag = 'suspect';
        l10n = { key: 'saw_dir_flee', targetId: target.id, dir: action.direction };
      } else {
        msgText = fromBody
          ? (easy
            ? (dtn + ' が げんばから ' + dLabel + ' へ むかっていくのを みたよ！')
            : (dtn + ' が現場から ' + dLabel + ' へ向かって行くのを見たよ！'))
          : (easy
            ? (dtn + ' が ' + dLabel + ' へ むかっていくのを みたよ！')
            : (dtn + ' が ' + dLabel + ' へ向かって行くのを見たよ！'));
        tag = 'alibi';
        l10n = { key: 'saw_dir_go', targetId: target.id, dir: action.direction };
      }
      scheduleDirectionReactions(state, brain, actor, target, action.direction, !!action.fleeing);
    } else if (action.kind === 'claim_route' && action.fromRoomId && action.toRoomId) {
      var rFrom = rName(state, action.fromRoomId);
      var rTo = rName(state, action.toRoomId);
      msgText = easy
        ? ('ぼくは ' + rFrom + ' を とおって ' + rTo + ' に いったよ！')
        : ('ぼくは ' + rFrom + ' を通って ' + rTo + ' に行ったよ！');
      tag = 'alibi';
      l10n = { key: 'alibi_route', roomId: action.fromRoomId, roomId2: action.toRoomId };
      var actualRouteRooms = getActualRecentRooms(state, actorId, 35);
      var isRouteLie = actualRouteRooms.indexOf(action.toRoomId) === -1 && actualRouteRooms.indexOf(action.fromRoomId) === -1;
      registerAlibiClaim(
        state,
        brain,
        actorId,
        action.toRoomId,
        null,
        isRouteLie && actor.role === 'impostor',
        'fake_alibi',
        msgText,
        getActualLatestTruthText(state, actorId)
      );
      if (isRouteLie && actor.role === 'impostor') {
        for (var rcc = 0; rcc < brain.contradictions.length; rcc++) {
          var rcontr = brain.contradictions[rcc];
          if (rcontr.suspectId === actorId) {
            var rwit = getPlayerById(state, rcontr.witnessId);
            if (rwit && rwit.isCpu && rwit.alive) {
              enqueuePendingReply(brain, {
                delayRemaining: 0.7,
                responderId: rwit.id,
                askKind: null,
                askerId: actorId
              });
              break;
            }
          }
        }
      } else {
        var matchedRouteObs = null;
        var matchedRouteRoom = null;
        for (var roi = 0; roi < state.players.length; roi++) {
          var robs = state.players[roi];
          if (!robs.alive || !robs.isCpu || robs.role === 'impostor' || robs.id === actorId) continue;
          var rsg = findCpuRecentSighting(state, robs, actorId, 28);
          if (rsg && (rsg.roomId === action.fromRoomId || rsg.roomId === action.toRoomId)) {
            matchedRouteObs = robs;
            matchedRouteRoom = rsg.roomId;
            break;
          }
        }
        if (matchedRouteObs) {
          brain.suspicion[matchedRouteObs.id][actorId] -= 1.4;
          enqueuePendingReply(brain, {
            delayRemaining: 0.6,
            responderId: matchedRouteObs.id,
            askerId: actorId,
            prebuilt: {
              text: easy
                ? 'うん！ ぼくも ' + rName(state, matchedRouteRoom) + ' で ' + pName(state, actorId) + ' と すれちがったよ！ ルートが いっちしてるね！'
                : 'うん！ ぼくもちょうど ' + rName(state, matchedRouteRoom) + ' で ' + pName(state, actorId) + ' とすれ違ったよ！ 移動ルートが一致してるね！',
              tag: 'vouch',
              sweating: false,
              l10n: { key: 'vouch_route', targetId: actorId, roomId: matchedRouteRoom }
            }
          });
        }
      }
    } else if (action.kind === 'claim_location' && action.roomId) {
      var rn = rName(state, action.roomId);
      msgText = easy ? 'ぼくは ' + rn + ' に いたよ！' : 'ぼくは ' + rn + ' にいたよ！';
      tag = 'alibi';
      l10n = { key: 'alibi', roomId: action.roomId };
      var actualRooms = getActualRecentRooms(state, actorId, 30);
      var isHumanLie = actualRooms.indexOf(action.roomId) === -1;
      registerAlibiClaim(
        state,
        brain,
        actorId,
        action.roomId,
        null,
        isHumanLie && actor.role === 'impostor',
        'fake_alibi',
        msgText,
        getActualLatestTruthText(state, actorId)
      );
      if (isHumanLie && actor.role === 'impostor') {
        for (var cc = 0; cc < brain.contradictions.length; cc++) {
          var contr = brain.contradictions[cc];
          if (contr.suspectId === actorId) {
            var wit = getPlayerById(state, contr.witnessId);
            if (wit && wit.isCpu && wit.alive) {
              enqueuePendingReply(brain, {
                delayRemaining: 0.7,
                responderId: wit.id,
                askKind: null,
                askerId: actorId
              });
              break;
            }
          }
        }
      } else {
        // If another crewmate CPU saw actor in that same room, corroborate!
        for (var oi2 = 0; oi2 < state.players.length; oi2++) {
          var obs2 = state.players[oi2];
          if (!obs2.alive || !obs2.isCpu || obs2.role === 'impostor' || obs2.id === actorId) continue;
          var sg2 = findCpuRecentSighting(state, obs2, actorId, 20);
          if (sg2 && sg2.roomId === action.roomId) {
            brain.suspicion[obs2.id][actorId] -= 1.2;
            enqueuePendingReply(brain, {
              delayRemaining: 0.6,
              responderId: obs2.id,
              askerId: actorId,
              prebuilt: {
                text: easy
                  ? 'うん！ ぼくも ' + rn + ' で ' + pName(state, actorId) + ' を みたよ！ アリバイ ばっちりだね！'
                  : 'うん！ ぼくも ' + rn + ' で ' + pName(state, actorId) + ' を見たよ！ 話が一致してるね！',
                tag: 'vouch',
                sweating: false,
                l10n: { key: 'vouch_same_room', targetId: actorId, roomId: action.roomId }
              }
            });
            break;
          }
        }
      }
    } else if (action.kind === 'claim_vouch' && target) {
      var vn = pName(state, target.id);
      msgText = easy ? vn + ' は いっしょだったから シロだよ！〇' : vn + ' とは一緒だったからシロだよ！〇';
      tag = 'vouch';
      var curRoom = MapMod.getNearestRoomId(actor.x, actor.y);
      var actualRoomsV = getActualRecentRooms(state, actorId, 30);
      var vouchRoomId = actualRoomsV[0] || curRoom;
      l10n = { key: 'vouch_partner', targetId: target.id, roomId: vouchRoomId };
      var isLieVouch = actor.role === 'impostor' && target.role === 'impostor';
      registerAlibiClaim(state, brain, actorId, vouchRoomId, target.id, isLieVouch, 'cover_partner', msgText, getActualLatestTruthText(state, actorId));
      for (var j = 0; j < state.players.length; j++) {
        if (state.players[j].isCpu && state.players[j].alive && state.players[j].role === 'crewmate') {
          brain.suspicion[state.players[j].id][target.id] -= 1.2;
        }
      }
      scheduleDefendReactions(state, brain, actor, target, 'vouch');
    } else if (action.kind === 'claim_not_with' && target) {
      var nwn = pName(state, target.id);
      msgText = easy ? ('ちがうよ！ ' + nwn + ' とは いっしょじゃ なかったよ！') : ('違うよ！ ' + nwn + ' とは一緒じゃなかったよ！');
      tag = 'contradiction';
      l10n = { key: 'claim_not_with', targetId: target.id };
      scheduleDefendReactions(state, brain, actor, target, 'not_with');
    } else if (action.kind === 'claim_defend' && target) {
      var dfn = pName(state, target.id);
      msgText = easy ? (dfn + ' は シロだと おもうよ！ まだ とうひょう しないで！') : (dfn + ' はシロだと思うよ！ まだ投票しないほうがいい！');
      tag = 'vouch';
      l10n = { key: 'claim_defend', targetId: target.id };
      for (var dj = 0; dj < state.players.length; dj++) {
        if (state.players[dj].isCpu && state.players[dj].alive && state.players[dj].role === 'crewmate' && state.players[dj].id !== target.id) {
          brain.suspicion[state.players[dj].id][target.id] -= 1.0;
        }
      }
      scheduleDefendReactions(state, brain, actor, target, 'defend');
    } else if (action.kind === 'claim_innocent') {
      var myActRoomId = getCpuOwnRoom(state, actor);
      var myActRoom = rName(state, myActRoomId);
      msgText = easy
        ? ('ぼくは ぜったい クルーだよ！ ' + myActRoom + ' で ちゃんと タスクしてたもん！')
        : ('ぼくは本当にクルーだよ！ ' + myActRoom + ' で真面目にタスクを進めてたんだ！');
      tag = 'defense';
      l10n = { key: 'claim_innocent', roomId: myActRoomId };
    } else if (action.kind === 'claim_suspect' && target) {
      var sn = pName(state, target.id);
      msgText = easy ? sn + ' が あやしいと おもう！✕' : sn + ' が怪しいと思う！✕';
      tag = 'suspect';
      l10n = { key: 'claim_suspect', targetId: target.id };
      var hasEvSus = hasLogicalEvidenceAgainst(state, brain, target.id);
      applyActorSuspicionToTarget(state, brain, actorId, target.id, hasEvSus ? 0.85 : 0.30);
      scheduleAccusationReactions(state, brain, actor, target, 'suspect', hasEvSus);
    } else if (action.kind === 'claim_lying' && target) {
      var ln = pName(state, target.id);
      msgText = easy ? (ln + ' の はなしは おかしいよ！ ウソついてない！？') : (ln + ' の話は矛盾してるよ！ ウソついてない！？');
      tag = 'contradiction';
      l10n = { key: 'claim_lying', targetId: target.id };
      var hasEvLie = hasLogicalEvidenceAgainst(state, brain, target.id);
      applyActorSuspicionToTarget(state, brain, actorId, target.id, hasEvLie ? 1.55 : 0.35);
      if (hasEvLie) brain.publicAccused[target.id] = true;
      scheduleAccusationReactions(state, brain, actor, target, 'lying', hasEvLie);
    } else if (action.kind === 'claim_saw_vent' && target) {
      var wn = pName(state, target.id);
      msgText = easy ? wn + ' が ベント／キルしたのを みた！！' : wn + ' がベントに入るかキルするのを見た！！';
      tag = 'witness';
      l10n = { key: 'claim_saw_vent', targetId: target.id };
      if (actor.role === 'impostor') {
        registerAlibiClaim(state, brain, actorId, MapMod.getNearestRoomId(actor.x, actor.y), null, true, 'frame_innocent', msgText, getActualLatestTruthText(state, actorId));
      }
      brain.publicAccused[target.id] = true;
      applyActorSuspicionToTarget(state, brain, actorId, target.id, 2.6);
      scheduleAccusationReactions(state, brain, actor, target, 'saw_vent', true);
    } else if (action.kind === 'skip_suggest') {
      msgText = easy ? 'まだ わからないから スキップしよう！' : 'まだ確証がないから今回はスキップしよう！';
      tag = 'skip';
      l10n = { key: 'skip_suggest' };
      scheduleSkipReaction(state, brain, actor);
    } else if (action.kind === 'custom_text' && action.text) {
      msgText = String(action.text).slice(0, 80);
      tag = 'chat';
    }

    if (!msgText) return null;
    return localizeMessage(state, brain, actorId, {
      senderId: actorId,
      text: msgText,
      tag: tag,
      sweating: false,
      l10n: l10n
    });
  }

  function decideCpuVote(state, brain, cpuId) {
    var cpu = getPlayerById(state, cpuId);
    if (!cpu || !cpu.alive) return 'skip';

    var alive = getAliveOthers(state, cpuId);
    if (!alive.length) return 'skip';

    // Impostor voting behavior: never vote fellow impostor unless fellow is super doomed; prefer suspecting a crewmate or skipping
    if (cpu.role === 'impostor') {
      var bestCrew = null;
      var bestCrewScore = -1;
      for (var i = 0; i < alive.length; i++) {
        var cand = alive[i];
        if (cand.role === 'impostor') continue;
        // Count how many contradictions or suspicions point to this crewmate
        var sc = 0;
        for (var j = 0; j < state.players.length; j++) {
          var other = state.players[j];
          if (other.alive && brain.suspicion[other.id]) {
            sc += (brain.suspicion[other.id][cand.id] || 0);
          }
        }
        if (sc > bestCrewScore) {
          bestCrewScore = sc;
          bestCrew = cand;
        }
      }
      if (bestCrew && bestCrewScore >= 2.2) return bestCrew.id;
      if (Math.random() < 0.35 && alive.length) {
        var crewOnly = alive.filter(function (o) { return o.role !== 'impostor'; });
        if (crewOnly.length) return pick(crewOnly).id;
      }
      return 'skip';
    }

    // Crewmate voting behavior: evaluate suspicion scores with human-like uncertainty
    var pConf = Data.PERSONALITIES[cpu.personality || 'cautious'];
    var threshold = pConf ? pConf.voteThreshold : 2.8;
    var bestTarget = null;
    var topScore = -Infinity;

    for (var t = 0; t < alive.length; t++) {
      var tgt = alive[t];
      var s = (brain.suspicion[cpuId] && brain.suspicion[cpuId][tgt.id]) || 0;

      // Single-count contradiction bonus (no telepathic multiplication!)
      var iWitnessedContr = false;
      for (var cc = 0; cc < brain.contradictions.length; cc++) {
        var c = brain.contradictions[cc];
        if (c.suspectId === tgt.id && c.witnessId === cpuId) {
          iWitnessedContr = true;
          break;
        }
      }
      if (iWitnessedContr) {
        s += 1.7;
      } else if (brain.publicAccused && brain.publicAccused[tgt.id]) {
        s += 1.2;
      }

      // Natural human hesitation/noise so CPUs can misread or split votes
      s += (Math.random() - 0.45) * 1.4;

      if (s > topScore) {
        topScore = s;
        bestTarget = tgt;
      }
    }

    if (bestTarget && topScore >= threshold) {
      return bestTarget.id;
    }
    return 'skip';
  }

  var api = {
    recordTickObservations: recordTickObservations,
    recordImmediateWitnessEvent: recordImmediateWitnessEvent,
    createMeetingBrain: createMeetingBrain,
    generateNextCpuMessage: generateNextCpuMessage,
    processHumanStatement: processHumanStatement,
    decideCpuVote: decideCpuVote,
    registerAlibiClaim: registerAlibiClaim,
    getActualRecentRooms: getActualRecentRooms
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.PBAmongDeduction = api;
})(typeof window !== 'undefined' ? window : globalThis);
