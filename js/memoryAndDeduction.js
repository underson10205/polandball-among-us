(function (root) {
  'use strict';

  var Data = typeof module !== 'undefined' && module.exports ? require('./data.js') : root.PBAmongData;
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
      bodyLocationLabel: meetingInfo ? meetingInfo.bodyLocationLabel : null,
      bodyLocationKana: meetingInfo ? meetingInfo.bodyLocationKana : null,
      victimId: meetingInfo ? meetingInfo.victimId : null,
      alibiClaims: {},      // playerId -> { roomId, partnerId, claimedAt, witnessesFor:[], witnessesAgainst:[], isLie:boolean }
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
              tag: 'witness'
            };
          }
          return {
            text: easy
              ? 'みたよ！ ' + rn + ' で ' + tn + ' が ベントに はいった！！'
              : '目撃した！ ' + rn + ' で ' + tn + ' がベントに入ったぞ！！',
            tag: 'witness'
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
            tag: 'suspect'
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
                tag: 'contradiction'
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
            tag: 'vouch'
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
          tag: 'alibi'
        };
      }

      registerAlibiClaim(state, brain, cpu.id, myLatest, partnerId, false);

      if (forcedAskKind === 'ask_with') {
        if (together) {
          var pn = pName(state, together.targetId);
          var tr = rName(state, together.roomId);
          return {
            text: easy
              ? tr + ' で ' + pn + ' と すれちがったよ！'
              : tr + ' で ' + pn + ' と一緒だったよ！',
            tag: 'alibi'
          };
        }
        return {
          text: easy
            ? myRoomName + ' で ひとりで タスクしてたから だれとも いっしょじゃ なかったよ。'
            : myRoomName + ' で一人だったから、誰とも一緒じゃなかったな。',
          tag: 'alibi'
        };
      }

      if (cpu.personality === 'forgetful' && !forcedAskKind && Math.random() < 0.35) {
        return {
          text: easy
            ? 'うーん、たしか ' + myRoomName + ' に いたと おもうんだけど… 自信ないな〜。'
            : 'えーっと、たしか ' + myRoomName + ' で作業してた…はず！たぶん！',
          tag: 'alibi'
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
        tag: 'alibi'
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
          sweating: !!brain.sweatingIds[cpu.id]
        };
      }
    }

    if (forcedAskKind === 'ask_with') {
      // Lie about being alone or frame/fake partner
      if (partner && diff !== 'easy' && Math.random() < 0.45) {
        var partName = pName(state, partner.id);
        var claimMsg = sweatPrefix + (easy
          ? fakeRoomLabel + ' で ' + partName + ' と いっしょに いたよ！'
          : fakeRoomLabel + ' で ' + partName + ' と一緒だったから間違いなし！');
        registerAlibiClaim(state, brain, cpu.id, fakeRoom, partner.id, true, 'cover_partner', claimMsg, getActualLatestTruthText(state, cpu.id));
        return { text: claimMsg, tag: 'alibi', sweating: !!brain.sweatingIds[cpu.id] };
      }
      if (crewOthers.length && Math.random() < 0.55) {
        var fakeFriend = pick(crewOthers);
        var ffName = pName(state, fakeFriend.id);
        var fpMsg = sweatPrefix + (easy
          ? fakeRoomLabel + ' で ' + ffName + ' を みかけたよ！'
          : fakeRoomLabel + ' で ' + ffName + ' とすれ違った気がするな。');
        registerAlibiClaim(state, brain, cpu.id, fakeRoom, fakeFriend.id, true, 'fake_partner', fpMsg, getActualLatestTruthText(state, cpu.id));
        return { text: fpMsg, tag: 'alibi', sweating: !!brain.sweatingIds[cpu.id] };
      }
      var aloneMsg = sweatPrefix + (easy
        ? fakeRoomLabel + ' で ひとりで タスクしてたよ！'
        : fakeRoomLabel + ' でずっと一人作業してたよ。');
      registerAlibiClaim(state, brain, cpu.id, fakeRoom, null, true, 'fake_alibi', aloneMsg, getActualLatestTruthText(state, cpu.id));
      return { text: aloneMsg, tag: 'alibi', sweating: !!brain.sweatingIds[cpu.id] };
    }

    // Standard turn statement by Impostor
    // If someone accused this impostor, deny!
    if (alreadyAccused && Math.random() < 0.72) {
      var denyMsg = sweatPrefix + (easy
        ? 'ち、ちがうよ！ みまちがい だってば！ ぼくは ' + fakeRoomLabel + ' に いたもん！'
        : 'いや、それは見間違いだよ！ ぼくは本当に ' + fakeRoomLabel + ' にいたんだ！');
      registerAlibiClaim(state, brain, cpu.id, fakeRoom, null, true, 'deny_accusation', denyMsg, getActualLatestTruthText(state, cpu.id));
      return { text: denyMsg, tag: 'defense', sweating: !!brain.sweatingIds[cpu.id] };
    }

    // Cover partner or frame innocent occasionally
    if (partner && diff !== 'easy' && Math.random() < 0.30 && !brain.vouched[cpu.id + ':' + partner.id]) {
      brain.vouched[cpu.id + ':' + partner.id] = true;
      var pN = pName(state, partner.id);
      var covMsg = easy
        ? pN + ' は ' + fakeRoomLabel + ' で いっしょだったから シロだよ！'
        : pN + ' は ' + fakeRoomLabel + ' でずっと一緒だったからシロで確定だね！';
      registerAlibiClaim(state, brain, cpu.id, fakeRoom, partner.id, true, 'cover_partner', covMsg, getActualLatestTruthText(state, cpu.id));
      return { text: covMsg, tag: 'vouch', sweating: !!brain.sweatingIds[cpu.id] };
    }

    if (crewOthers.length && Math.random() < 0.35) {
      var targetCrew = pick(crewOthers);
      var tcName = pName(state, targetCrew.id);
      var fRoom = rName(state, pick(MapMod.ROOMS).id);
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
      return { text: frameMsg, tag: 'suspect', sweating: !!brain.sweatingIds[cpu.id] };
    }

    var fakeMsg = sweatPrefix + (easy
      ? 'ぼくは ' + fakeRoomLabel + ' で タスクを やってたよ！'
      : 'ぼくはずっと ' + fakeRoomLabel + ' でタスクをこなしてたよ。') + (pressed ? '' : formatCountryFlavor(cpu, easy));
    registerAlibiClaim(state, brain, cpu.id, fakeRoom, null, true, 'fake_alibi', fakeMsg, getActualLatestTruthText(state, cpu.id));
    return { text: fakeMsg, tag: 'alibi', sweating: !!brain.sweatingIds[cpu.id] };
  }

  function generateNextCpuMessage(state, brain) {
    // 1. Process pending direct replies to human questions first
    if (brain.pendingReplies.length > 0) {
      var req = brain.pendingReplies.shift();
      var responder = getPlayerById(state, req.responderId);
      if (responder && responder.alive && responder.isCpu) {
        var res = buildCpuResponseText(state, brain, responder, req.askKind);
        brain.lastSpeakerId = responder.id;
        return {
          senderId: responder.id,
          text: res.text,
          tag: res.tag,
          sweating: !!res.sweating,
          replyToId: req.askerId
        };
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
        if (brain.reason === 'body' && (brain.bodyLocationLabel || brain.bodyRoomId)) {
          var vName = brain.victimId ? pName(state, brain.victimId) : (easy ? 'なかま' : '仲間');
          var bRoom = easy
            ? (brain.bodyLocationKana || rName(state, brain.bodyRoomId))
            : (brain.bodyLocationLabel || rName(state, brain.bodyRoomId));
          prefix = easy
            ? 'ぼくが ' + bRoom + ' で ' + vName + ' を みつけたんだ！ '
            : 'ぼくが ' + bRoom + ' で倒れた ' + vName + ' を見つけたんだ！ ';
        } else {
          prefix = easy
            ? 'みんな きいて！ ぼくが かいぎボタンを おしたよ！ '
            : 'みんな聞いて！ ぼくが緊急会議のボタンを押したんだ！ ';
        }
        brain.lastSpeakerId = callerCpu.id;
        return {
          senderId: callerCpu.id,
          text: prefix + callerOut.text,
          tag: callerOut.tag || 'caller',
          sweating: !!callerOut.sweating,
          isCallerOpening: true
        };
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
    return {
      senderId: chosen.id,
      text: out.text,
      tag: out.tag,
      sweating: !!out.sweating
    };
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

  function processHumanStatement(state, brain, actorId, action) {
    var actor = getPlayerById(state, actorId);
    if (!actor || !actor.alive || !action) return null;
    var easy = isEasy(state);
    var msgText = '';
    var tag = 'chat';

    if (action.kind === 'ask_where' && action.targetId) {
      var tn = pName(state, action.targetId);
      msgText = easy ? tn + '、さっき どこに いたの？' : tn + '、さっき どこにいたの？';
      tag = 'question';
      brain.pressedCount[action.targetId] = (brain.pressedCount[action.targetId] || 0) + 1;
      brain.pendingReplies.push({
        delayRemaining: 0.5,
        responderId: action.targetId,
        askKind: 'ask_where',
        askerId: actorId
      });
    } else if (action.kind === 'ask_with' && action.targetId) {
      var tn2 = pName(state, action.targetId);
      msgText = easy ? tn2 + '、だれと いっしょに いたの？' : tn2 + '、誰と一緒だったの？';
      tag = 'question';
      brain.pressedCount[action.targetId] = (brain.pressedCount[action.targetId] || 0) + 1;
      brain.pendingReplies.push({
        delayRemaining: 0.5,
        responderId: action.targetId,
        askKind: 'ask_with',
        askerId: actorId
      });
    } else if (action.kind === 'claim_location' && action.roomId) {
      var rn = rName(state, action.roomId);
      msgText = easy ? 'ぼくは ' + rn + ' に いたよ！' : 'ぼくは ' + rn + ' にいたよ！';
      tag = 'alibi';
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
        // Schedule any crewmate witness who contradicts them to speak up!
        for (var cc = 0; cc < brain.contradictions.length; cc++) {
          var contr = brain.contradictions[cc];
          if (contr.suspectId === actorId) {
            var wit = getPlayerById(state, contr.witnessId);
            if (wit && wit.isCpu && wit.alive) {
              brain.pendingReplies.push({
                delayRemaining: 0.8,
                responderId: wit.id,
                askKind: null,
                askerId: actorId
              });
              break;
            }
          }
        }
      }
    } else if (action.kind === 'claim_vouch' && action.targetId) {
      var vn = pName(state, action.targetId);
      msgText = easy ? vn + ' は いっしょだったから シロだよ！〇' : vn + ' とは一緒だったからシロだよ！〇';
      tag = 'vouch';
      var curRoom = MapMod.getNearestRoomId(actor.x, actor.y);
      var actualRoomsV = getActualRecentRooms(state, actorId, 30);
      var partnerV = getPlayerById(state, action.targetId);
      var isLieVouch = actor.role === 'impostor' && partnerV && partnerV.role === 'impostor';
      registerAlibiClaim(state, brain, actorId, actualRoomsV[0] || curRoom, action.targetId, isLieVouch, 'cover_partner', msgText, getActualLatestTruthText(state, actorId));
      for (var j = 0; j < state.players.length; j++) {
        if (state.players[j].isCpu && state.players[j].alive && state.players[j].role === 'crewmate') {
          brain.suspicion[state.players[j].id][action.targetId] -= 1.2;
        }
      }
    } else if (action.kind === 'claim_suspect' && action.targetId) {
      var sn = pName(state, action.targetId);
      msgText = easy ? sn + ' が あやしいと おもう！✕' : sn + ' が怪しいと思う！✕';
      tag = 'suspect';
      for (var k = 0; k < state.players.length; k++) {
        var cpu = state.players[k];
        if (cpu.isCpu && cpu.alive && cpu.role === 'crewmate' && cpu.id !== action.targetId) {
          brain.suspicion[cpu.id][action.targetId] += 1.35;
        }
      }
    } else if (action.kind === 'claim_saw_vent' && action.targetId) {
      var wn = pName(state, action.targetId);
      msgText = easy ? wn + ' が ベント／キルしたのを みた！！' : wn + ' がベントに入るかキルするのを見た！！';
      tag = 'witness';
      if (actor.role === 'impostor') {
        registerAlibiClaim(state, brain, actorId, MapMod.getNearestRoomId(actor.x, actor.y), null, true, 'frame_innocent', msgText, getActualLatestTruthText(state, actorId));
      }
      for (var m = 0; m < state.players.length; m++) {
        var c2 = state.players[m];
        if (c2.isCpu && c2.alive && c2.role === 'crewmate' && c2.id !== action.targetId) {
          brain.suspicion[c2.id][action.targetId] += 2.6;
        }
      }
    } else if (action.kind === 'skip_suggest') {
      msgText = easy ? 'まだ わからないから スキップしよう！' : 'まだ確証がないから今回はスキップしよう！';
      tag = 'skip';
    } else if (action.kind === 'custom_text' && action.text) {
      msgText = String(action.text).slice(0, 80);
      tag = 'chat';
    }

    if (!msgText) return null;
    return {
      senderId: actorId,
      text: msgText,
      tag: tag,
      sweating: false
    };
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
