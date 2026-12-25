(function (root) {
  'use strict';

  var Data = typeof module !== 'undefined' && module.exports ? require('./data.js') : root.PBAmongData;
  var LangMod = typeof module !== 'undefined' && module.exports ? require('./languages.js') : root.PBAmongLang;
  var MapMod = typeof module !== 'undefined' && module.exports ? require('./map.js') : root.PBAmongMap;
  var Deduction = typeof module !== 'undefined' && module.exports ? require('./memoryAndDeduction.js') : root.PBAmongDeduction;
  var CPU = typeof module !== 'undefined' && module.exports ? require('./cpuController.js') : root.PBAmongCPU;

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function randomizeLobbyCpuCountries(state) {
    var used = {};
    var i;
    for (i = 0; i < state.humans.length; i++) {
      used[state.humans[i].countryId] = true;
    }
    var pool = [];
    for (i = 0; i < Data.COUNTRIES.length; i++) {
      if (!used[Data.COUNTRIES[i].id]) {
        pool.push(Data.COUNTRIES[i].id);
      }
    }
    state.lobbyCpuCountries = shuffle(pool);
    state._lobbyCpuReady = true;
    return state.lobbyCpuCountries;
  }

  function syncLobbyCpuCountries(state) {
    if (!Array.isArray(state.lobbyCpuCountries) || state.lobbyCpuCountries.length === 0) {
      return randomizeLobbyCpuCountries(state);
    }
    var used = {};
    var valid = {};
    var i;
    for (i = 0; i < state.humans.length; i++) {
      used[state.humans[i].countryId] = true;
    }
    for (i = 0; i < Data.COUNTRIES.length; i++) {
      valid[Data.COUNTRIES[i].id] = true;
    }
    var next = [];
    var seen = {};
    for (i = 0; i < state.lobbyCpuCountries.length; i++) {
      var cid = state.lobbyCpuCountries[i];
      if (!valid[cid] || used[cid] || seen[cid]) continue;
      seen[cid] = true;
      next.push(cid);
    }
    var missing = [];
    for (i = 0; i < Data.COUNTRIES.length; i++) {
      var id = Data.COUNTRIES[i].id;
      if (!used[id] && !seen[id]) missing.push(id);
    }
    missing = shuffle(missing);
    for (i = 0; i < missing.length; i++) {
      var pos = Math.floor(Math.random() * (next.length + 1));
      next.splice(pos, 0, missing[i]);
    }
    state.lobbyCpuCountries = next;
    state._lobbyCpuReady = true;
    return state.lobbyCpuCountries;
  }

  function createLobbyState(hostName, hostCountryId) {
    var settings = Data.cloneSettings();
    var state = {
      phase: 'lobby', // 'lobby' | 'role_reveal' | 'playing' | 'meeting' | 'ejection' | 'gameover'
      settings: settings,
      humans: [
        {
          peerPid: 0,
          name: hostName || 'プレイヤー1',
          countryId: hostCountryId || 'poland',
          ready: true
        }
      ],
      lobbyCpuCountries: [],
      _lobbyCpuReady: false,
      players: [],
      playersById: {},
      bodies: [],
      sabotage: {
        active: null,   // null | 'lights' | 'reactor' | 'o2'
        timer: 0,
        doors: {},      // roomId -> remainingSec
        doorCooldown: 0
      },
      sabotageCooldown: 10,
      emergencyCooldown: 12,
      roundGraceLeft: settings.gracePeriodSec,
      elapsedRoundSec: 0,
      totalElapsedSec: 0,
      phaseTimer: 0,
      meetingCount: 0,
      meeting: null,
      meetingBrain: null,
      ejection: null,
      winner: null,
      winReason: null,
      initialImpostorCount: 0,
      lieLog: [],
      worldTruth: { roomHistory: {}, kills: [], vents: [] },
      obsAccum: 0,
      inputs: {}, // playerId -> { dx, dy }
      events: []  // transient sound/UI events drained by host/clients
    };
    randomizeLobbyCpuCountries(state);
    return state;
  }

  function addOrUpdateHuman(state, peerPid, name, countryId) {
    var i;
    var used = {};
    for (i = 0; i < state.humans.length; i++) {
      if (state.humans[i].peerPid !== peerPid) {
        used[state.humans[i].countryId] = true;
      }
    }

    var chosenCountry = countryId;
    if (!chosenCountry || used[chosenCountry]) {
      for (var c = 0; c < Data.COUNTRIES.length; c++) {
        if (!used[Data.COUNTRIES[c].id]) {
          chosenCountry = Data.COUNTRIES[c].id;
          break;
        }
      }
    }

    for (i = 0; i < state.humans.length; i++) {
      if (state.humans[i].peerPid === peerPid) {
        if (name) state.humans[i].name = String(name).slice(0, 14);
        if (chosenCountry) state.humans[i].countryId = chosenCountry;
        syncLobbyCpuCountries(state);
        return state.humans[i];
      }
    }

    if (state.humans.length >= Data.COUNTRIES.length) return null;
    var entry = {
      peerPid: peerPid,
      name: String(name || ('ゲスト' + (peerPid + 1))).slice(0, 14),
      countryId: chosenCountry || Data.COUNTRIES[0].id,
      ready: true
    };
    state.humans.push(entry);
    syncLobbyCpuCountries(state);
    return entry;
  }

  function removeHumanFromLobby(state, peerPid) {
    for (var i = 0; i < state.humans.length; i++) {
      if (state.humans[i].peerPid === peerPid) {
        state.humans.splice(i, 1);
        syncLobbyCpuCountries(state);
        return true;
      }
    }
    return false;
  }

  function handlePlayerDisconnect(state, peerPid) {
    if (state.phase === 'lobby') {
      removeHumanFromLobby(state, peerPid);
      return;
    }
    // In-game disconnect: seamlessly hand over slot to CPU so 10-player match never breaks!
    for (var i = 0; i < state.players.length; i++) {
      if (state.players[i].peerPid === peerPid) {
        state.players[i].isCpu = true;
        state.players[i].peerPid = null;
        state.players[i].personality = state.players[i].personality || 'cautious';
      }
    }
  }

  function buildAssignedTasks(count) {
    var pool = shuffle(MapMod.TASK_SPOTS);
    var out = [];
    var usedTaskIds = {};
    var i;
    for (i = 0; i < pool.length && out.length < count; i++) {
      var spot = pool[i];
      if (!usedTaskIds[spot.taskId]) {
        usedTaskIds[spot.taskId] = true;
        out.push({
          spotId: spot.id,
          taskId: spot.taskId,
          roomId: spot.roomId,
          done: false
        });
      }
    }
    for (i = 0; i < pool.length && out.length < count; i++) {
      var dupSpot = pool[i];
      var alreadySpot = out.some(function (o) { return o.spotId === dupSpot.id; });
      if (!alreadySpot) {
        out.push({
          spotId: dupSpot.id,
          taskId: dupSpot.taskId,
          roomId: dupSpot.roomId,
          done: false
        });
      }
    }
    return out;
  }

  function maxImpostorsForTotal(total) {
    if (total <= 1) return 0;
    if (total <= 5) return 1;
    if (total <= 11) return 2;
    if (total <= 15) return 3;
    return 4;
  }

  function resolvePlayerCounts(humansCount, settings, rawCustomSettings) {
    var maxPlayers = Data.COUNTRIES.length;
    var hCount = Math.max(1, Math.min(maxPlayers, humansCount || 1));
    var legacyTotalOnly = !!(rawCustomSettings &&
      rawCustomSettings.totalPlayers !== undefined &&
      rawCustomSettings.cpuCount === undefined);
    var requestedCpu;
    var effectiveCpu;
    var total;
    if (legacyTotalOnly) {
      total = Math.max(hCount, Math.min(maxPlayers, Math.floor(Number(rawCustomSettings.totalPlayers) || 10)));
      effectiveCpu = Math.max(0, total - hCount);
      requestedCpu = effectiveCpu;
    } else {
      var rawCpu = (settings && settings.cpuCount !== undefined && settings.cpuCount !== null)
        ? Number(settings.cpuCount)
        : 9;
      if (isNaN(rawCpu)) rawCpu = 9;
      requestedCpu = Math.max(0, Math.min(maxPlayers - 1, Math.floor(rawCpu)));
      var maxCpu = Math.max(0, maxPlayers - hCount);
      effectiveCpu = Math.min(requestedCpu, maxCpu);
      total = hCount + effectiveCpu;
    }
    var maxImp = maxImpostorsForTotal(total);
    var requestedImp = (settings && settings.impostorCount !== undefined) ? Math.floor(Number(settings.impostorCount) || 2) : 2;
    var effectiveImp = maxImp === 0 ? 0 : Math.max(1, Math.min(maxImp, requestedImp));
    return {
      humans: hCount,
      requestedCpu: requestedCpu,
      effectiveCpu: effectiveCpu,
      total: total,
      capped: effectiveCpu < requestedCpu,
      maxPlayers: maxPlayers,
      maxImpostors: maxImp,
      requestedImpostors: requestedImp,
      effectiveImpostors: effectiveImp
    };
  }

  function startMatch(state, customSettings) {
    if (customSettings) {
      state.settings = Data.cloneSettings(customSettings);
    }
    var counts = resolvePlayerCounts(state.humans.length, state.settings, customSettings);
    var total = counts.total;
    var impCount = counts.effectiveImpostors;
    state.settings.totalPlayers = total;
    state.initialImpostorCount = impCount;

    var usedCountries = {};
    var players = [];
    var i;

    for (i = 0; i < state.humans.length && i < total; i++) {
      usedCountries[state.humans[i].countryId] = true;
    }

    var availableCountryIds = [];
    var seenAvail = {};
    var validCountry = {};
    for (i = 0; i < Data.COUNTRIES.length; i++) {
      validCountry[Data.COUNTRIES[i].id] = true;
    }
    if (state._lobbyCpuReady && Array.isArray(state.lobbyCpuCountries) && state.lobbyCpuCountries.length > 0) {
      for (i = 0; i < state.lobbyCpuCountries.length; i++) {
        var lcid = state.lobbyCpuCountries[i];
        if (!validCountry[lcid] || usedCountries[lcid] || seenAvail[lcid]) continue;
        seenAvail[lcid] = true;
        availableCountryIds.push(lcid);
      }
      var remainingIds = [];
      for (i = 0; i < Data.COUNTRIES.length; i++) {
        var rid = Data.COUNTRIES[i].id;
        if (!usedCountries[rid] && !seenAvail[rid]) remainingIds.push(rid);
      }
      remainingIds = shuffle(remainingIds);
      for (i = 0; i < remainingIds.length; i++) {
        availableCountryIds.push(remainingIds[i]);
      }
      state._lobbyCpuReady = false;
    } else {
      for (i = 0; i < Data.COUNTRIES.length; i++) {
        if (!usedCountries[Data.COUNTRIES[i].id]) {
          availableCountryIds.push(Data.COUNTRIES[i].id);
        }
      }
      availableCountryIds = shuffle(availableCountryIds);
    }

    for (i = 0; i < total; i++) {
      var spawn = MapMod.getCafeteriaSpawn(i, total);
      var human = i < state.humans.length ? state.humans[i] : null;
      var cId = human ? human.countryId : (availableCountryIds.length ? availableCountryIds.shift() : Data.COUNTRIES[i % Data.COUNTRIES.length].id);
      var cInfo = Data.getCountry(cId);
      var pers = Data.PERSONALITY_IDS[i % Data.PERSONALITY_IDS.length];
      var spokenLang = LangMod
        ? LangMod.pickCountryLanguage(cId)
        : { code: 'ja', label: '日本語', shortLabel: '日本語', pct: 100, speechLang: 'ja-JP', fallbackSpeechLang: 'ja-JP', rtl: false };

      players.push({
        id: 'p' + i,
        slotIndex: i,
        peerPid: human ? human.peerPid : null,
        isCpu: !human,
        name: human ? human.name : (cInfo.name + '(CPU)'),
        countryId: cId,
        spokenLang: spokenLang,
        role: 'crewmate',
        personality: pers,
        alive: true,
        x: spawn.x,
        y: spawn.y,
        vx: 0,
        vy: 0,
        lookX: 0,
        lookY: 0,
        moving: false,
        inVent: false,
        ventId: null,
        activeVisualTask: false,
        tasks: [],
        killCooldown: Math.min(10, state.settings.killCooldownSec),
        emergencyUsed: false,
        votedFor: null,
        memory: { roomTrail: [], sightings: [] },
        ai: null
      });
    }

    // Assign impostor roles
    if (impCount > 0) {
      var candidateIndices = [];
      for (i = 0; i < total; i++) {
        if (state.settings.humanRoleMode === 'crew_only' && !players[i].isCpu) continue;
        candidateIndices.push(i);
      }
      if (candidateIndices.length < impCount) {
        candidateIndices = [];
        for (i = 0; i < total; i++) candidateIndices.push(i);
      }
      candidateIndices = shuffle(candidateIndices);
      for (i = 0; i < impCount; i++) {
        players[candidateIndices[i]].role = 'impostor';
      }
    }

    // Assign tasks to crewmates (and decoy list to impostors for fake visuals)
    var tCount = Math.max(2, Math.min(10, state.settings.tasksPerCrew || 7));
    for (i = 0; i < total; i++) {
      players[i].tasks = buildAssignedTasks(tCount);
    }

    state.players = players;
    state.playersById = {};
    for (i = 0; i < players.length; i++) {
      state.playersById[players[i].id] = players[i];
    }
    state.bodies = [];
    state.sabotage = { active: null, timer: 0, doors: {}, doorCooldown: 0 };
    state.sabotageCooldown = 12;
    state.emergencyCooldown = 15;
    state.roundGraceLeft = state.settings.gracePeriodSec;
    state.elapsedRoundSec = 0;
    state.totalElapsedSec = 0;
    state.meetingCount = 0;
    state.meeting = null;
    state.meetingBrain = null;
    state.ejection = null;
    state.winner = null;
    state.winReason = null;
    state.lieLog = [];
    state.worldTruth = { roomHistory: {}, kills: [], vents: [] };
    state.obsAccum = 0;
    state.inputs = {};
    state.phase = 'role_reveal';
    state.phaseTimer = 3.4;
    state.events = [{ type: 'match_start' }];

    return state;
  }

  function getPlayerByPeerPid(state, pid) {
    for (var i = 0; i < state.players.length; i++) {
      if (state.players[i].peerPid === pid) return state.players[i];
    }
    return null;
  }

  function getTaskProgress(state) {
    var total = 0;
    var done = 0;
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      if (p.role !== 'crewmate') continue;
      for (var t = 0; t < p.tasks.length; t++) {
        total++;
        if (p.tasks[t].done) done++;
      }
    }
    return {
      done: done,
      total: total,
      ratio: total > 0 ? done / total : 0
    };
  }

  function checkVictory(state) {
    if (state.phase === 'gameover' || state.phase === 'lobby') return false;

    var aliveCrew = 0;
    var aliveImp = 0;
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      if (!p.alive) continue;
      if (p.role === 'impostor') aliveImp++;
      else aliveCrew++;
    }

    var initImp = state.initialImpostorCount !== undefined ? state.initialImpostorCount : 1;
    var initPlayers = state.players.length;

    if (initImp > 0 && aliveImp === 0) {
      state.phase = 'gameover';
      state.winner = 'crewmate';
      state.winReason = 'ejected_all';
      state.events.push({ type: 'gameover', winner: 'crewmate' });
      return true;
    }

    var tp = getTaskProgress(state);
    if (tp.total > 0 && tp.done >= tp.total) {
      state.phase = 'gameover';
      state.winner = 'crewmate';
      state.winReason = 'tasks_complete';
      state.events.push({ type: 'gameover', winner: 'crewmate' });
      return true;
    }

    if (aliveImp > 0) {
      var impOutnumbered = (initPlayers <= 2) ? (aliveCrew === 0) : (aliveImp >= aliveCrew);
      if (impOutnumbered) {
        state.phase = 'gameover';
        state.winner = 'impostor';
        state.winReason = 'outnumbered';
        state.events.push({ type: 'gameover', winner: 'impostor' });
        return true;
      }
    }

    return false;
  }

  function setPlayerInput(state, playerId, dx, dy) {
    var len = Math.hypot(dx || 0, dy || 0);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    state.inputs[playerId] = { dx: dx || 0, dy: dy || 0 };
  }

  function tryKill(state, killerId, targetId) {
    if (state.phase !== 'playing') return false;
    if (state.roundGraceLeft > 0) return false;
    var killer = state.playersById[killerId];
    var target = state.playersById[targetId];
    if (!killer || !target || !killer.alive || !target.alive) return false;
    if (killer.role !== 'impostor' || target.role === 'impostor') return false;
    if (killer.killCooldown > 0 || killer.inVent) return false;

    var d = Math.hypot(killer.x - target.x, killer.y - target.y);
    if (d > 95) return false;

    target.alive = false;
    target.activeVisualTask = false;
    target.vx = 0;
    target.vy = 0;
    target.moving = false;
    killer.killCooldown = state.settings.killCooldownSec;
    killer.x = target.x;
    killer.y = target.y;

    var roomId = MapMod.getNearestRoomId(target.x, target.y);
    state.bodies.push({
      id: 'body_' + target.id + '_' + Math.floor(state.totalElapsedSec * 10),
      playerId: target.id,
      countryId: target.countryId,
      name: target.name,
      x: target.x,
      y: target.y,
      roomId: roomId,
      killedAt: state.elapsedRoundSec
    });

    Deduction.recordImmediateWitnessEvent(state, 'kill', killer.id, roomId, state.elapsedRoundSec, target.id);
    state.events.push({ type: 'kill', killerId: killer.id, targetId: target.id, x: target.x, y: target.y });
    checkVictory(state);
    return true;
  }

  function tryVent(state, playerId, targetVentId) {
    if (state.phase !== 'playing') return false;
    var p = state.playersById[playerId];
    if (!p || !p.alive || p.role !== 'impostor') return false;

    // Exit vent
    if (p.inVent && !targetVentId) {
      p.inVent = false;
      var exitV = MapMod.VENT_MAP[p.ventId];
      if (exitV) {
        p.x = exitV.x;
        p.y = exitV.y;
        Deduction.recordImmediateWitnessEvent(state, 'vent', p.id, exitV.roomId, state.elapsedRoundSec);
      }
      p.ventId = null;
      state.events.push({ type: 'vent', playerId: p.id, enter: false });
      return true;
    }

    // Hop between connected vents while inside
    if (p.inVent && targetVentId) {
      var curV = MapMod.VENT_MAP[p.ventId];
      var nextV = MapMod.VENT_MAP[targetVentId];
      if (!curV || !nextV || curV.targets.indexOf(targetVentId) === -1) return false;
      p.ventId = nextV.id;
      p.x = nextV.x;
      p.y = nextV.y;
      state.events.push({ type: 'vent_hop', playerId: p.id });
      return true;
    }

    // Enter nearby vent
    var vent = targetVentId ? MapMod.VENT_MAP[targetVentId] : null;
    if (!vent) {
      for (var i = 0; i < MapMod.VENTS.length; i++) {
        if (Math.hypot(MapMod.VENTS[i].x - p.x, MapMod.VENTS[i].y - p.y) <= 68) {
          vent = MapMod.VENTS[i];
          break;
        }
      }
    }
    if (!vent || Math.hypot(vent.x - p.x, vent.y - p.y) > 78) return false;

    p.inVent = true;
    p.ventId = vent.id;
    p.x = vent.x;
    p.y = vent.y;
    p.vx = 0;
    p.vy = 0;
    p.moving = false;
    Deduction.recordImmediateWitnessEvent(state, 'vent', p.id, vent.roomId, state.elapsedRoundSec);
    state.events.push({ type: 'vent', playerId: p.id, enter: true });
    return true;
  }

  function trySabotage(state, playerId, sabId, targetRoomId) {
    if (state.phase !== 'playing') return false;
    var p = state.playersById[playerId];
    if (!p || p.role !== 'impostor') return false;

    if (sabId === 'doors') {
      if (state.sabotage.doorCooldown > 0) return false;
      var rm = targetRoomId || MapMod.getNearestRoomId(p.x, p.y);
      state.sabotage.doors[rm] = 10;
      state.sabotage.doorCooldown = 16;
      state.events.push({ type: 'doors_closed', roomId: rm });
      return true;
    }

    if (state.sabotage.active || state.sabotageCooldown > 0) return false;
    var conf = Data.SABOTAGES[sabId];
    if (!conf) return false;

    state.sabotage.active = sabId;
    state.sabotage.timer = conf.timerSec || 0;
    state.sabotageCooldown = 28;
    state.events.push({ type: 'sabotage', sabotageId: sabId });
    return true;
  }

  function fixSabotage(state, playerId, sabId) {
    if (state.phase !== 'playing') return false;
    var p = state.playersById[playerId];
    if (!p || !p.alive) return false;
    if (!state.sabotage.active || (sabId && state.sabotage.active !== sabId)) return false;

    state.sabotage.active = null;
    state.sabotage.timer = 0;
    state.events.push({ type: 'sabotage_fixed', playerId: playerId });
    return true;
  }

  function completeTask(state, playerId, spotId) {
    var p = state.playersById[playerId];
    if (!p || p.role !== 'crewmate') return false;
    var completed = false;
    for (var i = 0; i < p.tasks.length; i++) {
      if (p.tasks[i].spotId === spotId && !p.tasks[i].done) {
        p.tasks[i].done = true;
        completed = true;
        break;
      }
    }
    if (completed) {
      p.activeVisualTask = false;
      state.events.push({ type: 'task_done', playerId: playerId, spotId: spotId });
      checkVictory(state);
    }
    return completed;
  }

  function estimateSpeechDurationSec(text) {
    var len = String(text || '').length;
    return Math.max(2.6, Math.min(7.2, 1.4 + len * 0.11));
  }

  function startMeeting(state, callerId, reason, body) {
    if (state.phase !== 'playing') return false;
    state.meetingCount += 1;
    state.phase = 'meeting';
    state.sabotage.active = null;
    state.sabotage.timer = 0;
    state.sabotage.doors = {};

    // Pull everyone out of vents and visual tasks
    for (var i = 0; i < state.players.length; i++) {
      state.players[i].inVent = false;
      state.players[i].ventId = null;
      state.players[i].activeVisualTask = false;
      state.players[i].votedFor = null;
      state.players[i].vx = 0;
      state.players[i].vy = 0;
      state.players[i].moving = false;
    }

    var bodyInCorridor = body ? (MapMod.getRoomAt(body.x, body.y) === 'corridor') : false;
    var bodyLocationLabel = body ? MapMod.describeLocation(body.x, body.y, false) : null;
    var bodyLocationKana = body ? MapMod.describeLocation(body.x, body.y, true) : null;

    var info = {
      callerId: callerId,
      reason: reason, // 'body' | 'emergency'
      bodyRoomId: body ? body.roomId : null,
      bodyX: body ? body.x : null,
      bodyY: body ? body.y : null,
      bodyInCorridor: bodyInCorridor,
      bodyLocationLabel: bodyLocationLabel,
      bodyLocationKana: bodyLocationKana,
      victimId: body ? body.playerId : null,
      victimCountryId: body ? body.countryId : null
    };

    var callerPlayer = state.playersById[callerId];
    var callerIsHuman = !!(callerPlayer && !callerPlayer.isCpu);

    state.meetingBrain = Deduction.createMeetingBrain(state, info);
    state.meeting = {
      number: state.meetingCount,
      callerId: callerId,
      reason: reason,
      bodyRoomId: info.bodyRoomId,
      bodyX: info.bodyX,
      bodyY: info.bodyY,
      bodyInCorridor: info.bodyInCorridor,
      bodyLocationLabel: info.bodyLocationLabel,
      bodyLocationKana: info.bodyLocationKana,
      victimId: info.victimId,
      victimCountryId: info.victimCountryId,
      subPhase: 'discuss', // 'discuss' | 'voting' | 'vote_result'
      timer: state.settings.meetingDiscussSec,
      waitingForCaller: callerIsHuman,
      callerWaitTimer: callerIsHuman ? 12 : 0,
      allCpusFinished: false,
      messages: [],
      votes: {},          // voterId -> targetId | 'skip'
      cpuVotesCast: false,
      result: null
    };

    var easy = !!state.settings.easyJapanese;
    var callerName = Data.getCountryName((callerPlayer || {}).countryId || 'poland', easy);
    var bodyLocText = easy
      ? (info.bodyLocationKana || MapMod.getRoomName(info.bodyRoomId, true))
      : (info.bodyLocationLabel || MapMod.getRoomName(info.bodyRoomId, false));
    var sysMsg = reason === 'body'
      ? (easy
          ? callerName + ' が ' + bodyLocText + ' で たおれた 仲間を みつけた！'
          : callerName + ' が ' + bodyLocText + ' で気絶した仲間を発見！')
      : (easy
          ? callerName + ' が きんきゅう かいぎ を よんだ！'
          : callerName + ' が緊急会議を招集した！');

    state.meeting.messages.push({
      id: 'sys_' + state.meetingCount,
      senderId: 'system',
      text: sysMsg,
      tag: 'system',
      sweating: false
    });
    state.meetingBrain.cpuSpeakCooldown = estimateSpeechDurationSec(sysMsg);
    state.meetingBrain.sawSpeechStart = false;

    state.events.push({ type: 'meeting_start', reason: reason, callerId: callerId });
    return true;
  }

  function tryReport(state, reporterId, bodyId) {
    if (state.phase !== 'playing') return false;
    var p = state.playersById[reporterId];
    if (!p || !p.alive) return false;
    var found = null;
    for (var i = 0; i < state.bodies.length; i++) {
      var b = state.bodies[i];
      if (bodyId && b.id !== bodyId) continue;
      if (Math.hypot(p.x - b.x, p.y - b.y) <= 135) {
        found = b;
        break;
      }
    }
    if (!found) return false;
    return startMeeting(state, reporterId, 'body', found);
  }

  function tryEmergency(state, callerId) {
    if (state.phase !== 'playing') return false;
    if (state.emergencyCooldown > 0) return false;
    if (state.sabotage && state.sabotage.active) return false;
    var p = state.playersById[callerId];
    if (!p || !p.alive || p.emergencyUsed) return false;
    if (Math.hypot(p.x - MapMod.EMERGENCY_BUTTON.x, p.y - MapMod.EMERGENCY_BUTTON.y) > 95) return false;

    p.emergencyUsed = true;
    return startMeeting(state, callerId, 'emergency', null);
  }

  function submitMeetingAction(state, playerId, action) {
    if (state.phase !== 'meeting' || !state.meeting || !state.meetingBrain) return false;
    var p = state.playersById[playerId];
    if (!p) return false;

    // Ghosts can only send ghost chat
    if (!p.alive) {
      if (action && action.kind === 'custom_text' && action.text) {
        state.meeting.messages.push({
          id: 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          senderId: playerId,
          text: String(action.text).slice(0, 80),
          tag: 'ghost',
          ghostOnly: true,
          sweating: false
        });
        return true;
      }
      return false;
    }

    if (state.meeting.subPhase === 'vote_result') return false;
    var msg = Deduction.processHumanStatement(state, state.meetingBrain, playerId, action);
    if (!msg) return false;

    msg.id = 'm_' + state.meeting.messages.length + '_' + Math.floor(state.totalElapsedSec * 100);
    state.meeting.messages.push(msg);

    state.meetingBrain.sawSpeechStart = false;
    state.meetingBrain.cpuSpeakCooldown = Math.max(
      state.meetingBrain.cpuSpeakCooldown || 0,
      estimateSpeechDurationSec(msg.text)
    );

    if (state.meeting.waitingForCaller && playerId === state.meeting.callerId) {
      state.meeting.waitingForCaller = false;
      state.meeting.callerWaitTimer = 0;
    }

    state.events.push({ type: 'chat_msg', senderId: playerId });
    return true;
  }

  function advanceMeetingSpeaker(state) {
    if (state.phase !== 'meeting' || !state.meeting || !state.meetingBrain) return false;
    if (state.meeting.subPhase === 'vote_result') return false;
    var m = state.meeting;
    var brain = state.meetingBrain;
    m.waitingForCaller = false;
    m.callerWaitTimer = 0;
    if (brain.pendingReplies.length > 0) {
      brain.pendingReplies[0].delayRemaining = 0;
    }
    brain.cpuSpeakCooldown = 0;
    var nextMsg = Deduction.generateNextCpuMessage(state, brain);
    if (nextMsg) {
      nextMsg.id = 'm_' + m.messages.length + '_' + Math.floor(state.totalElapsedSec * 100);
      m.messages.push(nextMsg);
      brain.sawSpeechStart = false;
      brain.cpuSpeakCooldown = estimateSpeechDurationSec(nextMsg.text);
      state.events.push({ type: 'chat_msg', senderId: nextMsg.senderId });
      return true;
    }
    // All CPUs finished talking -> mark finished but keep discuss timer intact for human Q&A
    m.allCpusFinished = true;
    return false;
  }

  function startMeetingVotingNow(state) {
    if (state.phase !== 'meeting' || !state.meeting) return false;
    if (state.meeting.subPhase !== 'discuss') return false;
    state.meeting.waitingForCaller = false;
    state.meeting.callerWaitTimer = 0;
    state.meeting.subPhase = 'voting';
    state.meeting.timer = state.settings.meetingVoteSec;
    state.events.push({ type: 'voting_started' });
    return true;
  }

  function tallyMeetingVotes(state) {
    var m = state.meeting;
    var counts = { skip: 0 };
    var aliveIds = [];
    var i;
    for (i = 0; i < state.players.length; i++) {
      if (state.players[i].alive) {
        aliveIds.push(state.players[i].id);
        counts[state.players[i].id] = 0;
      }
    }
    for (i = 0; i < aliveIds.length; i++) {
      var vid = aliveIds[i];
      var vote = m.votes[vid] || 'skip';
      if (counts[vote] === undefined) vote = 'skip';
      counts[vote] += 1;
    }

    var maxVotes = -1;
    var topKey = 'skip';
    var tie = false;
    for (var key in counts) {
      if (!Object.prototype.hasOwnProperty.call(counts, key)) continue;
      if (counts[key] > maxVotes) {
        maxVotes = counts[key];
        topKey = key;
        tie = false;
      } else if (counts[key] === maxVotes) {
        tie = true;
      }
    }

    var ejectedId = (!tie && topKey !== 'skip') ? topKey : null;
    m.subPhase = 'vote_result';
    m.timer = 3.2;
    m.result = {
      counts: counts,
      tie: tie,
      ejectedId: ejectedId
    };
    state.events.push({ type: 'vote_result', ejectedId: ejectedId, tie: tie });
  }

  function castVote(state, voterId, targetId) {
    if (state.phase !== 'meeting' || !state.meeting) return false;
    if (state.meeting.subPhase !== 'voting') return false;
    var voter = state.playersById[voterId];
    if (!voter || !voter.alive) return false;
    if (state.meeting.votes[voterId]) return false; // already voted

    if (targetId !== 'skip') {
      var tgt = state.playersById[targetId];
      if (!tgt || !tgt.alive) return false;
    }

    state.meeting.votes[voterId] = targetId;
    voter.votedFor = targetId;
    state.events.push({ type: 'vote_cast', voterId: voterId });

    // Check if all alive players voted
    var allVoted = true;
    for (var i = 0; i < state.players.length; i++) {
      if (state.players[i].alive && !state.meeting.votes[state.players[i].id]) {
        allVoted = false;
        break;
      }
    }
    if (allVoted) {
      tallyMeetingVotes(state);
    }
    return true;
  }

  function finishMeetingAndResume(state) {
    var m = state.meeting;
    var ejectedId = m && m.result ? m.result.ejectedId : null;

    if (ejectedId && state.playersById[ejectedId]) {
      var ej = state.playersById[ejectedId];
      ej.alive = false;
      ej.activeVisualTask = false;
      var remImp = 0;
      for (var i = 0; i < state.players.length; i++) {
        if (state.players[i].alive && state.players[i].role === 'impostor') remImp++;
      }
      state.phase = 'ejection';
      state.phaseTimer = 3.6;
      state.ejection = {
        playerId: ej.id,
        countryId: ej.countryId,
        name: ej.name,
        wasImpostor: ej.role === 'impostor',
        remainingImpostors: remImp
      };
      state.events.push({ type: 'ejected', playerId: ej.id });
    } else {
      resumePlayingRound(state);
    }
  }

  function resumePlayingRound(state) {
    if (checkVictory(state)) return;
    state.phase = 'playing';
    state.bodies = [];
    state.meeting = null;
    state.meetingBrain = null;
    state.ejection = null;
    state.emergencyCooldown = 14;
    state.elapsedRoundSec = 0;
    state.roundGraceLeft = Math.min(8, state.settings.gracePeriodSec);

    var total = state.players.length;
    for (var i = 0; i < total; i++) {
      var p = state.players[i];
      var sp = MapMod.getCafeteriaSpawn(i, total);
      p.x = sp.x;
      p.y = sp.y;
      p.vx = 0;
      p.vy = 0;
      p.moving = false;
      p.inVent = false;
      p.ventId = null;
      p.votedFor = null;
      p.ai = null;
      if (p.role === 'impostor') {
        p.killCooldown = state.settings.killCooldownSec;
      }
      if (p.memory) {
        p.memory.roomTrail = [];
        p.memory.sightings = [];
      }
    }
  }

  function step(state, dt, options) {
    if (!dt || dt <= 0) return;
    if (dt > 0.1) dt = 0.1;
    state.totalElapsedSec += dt;

    var speechBusy = !!(options && options.speechBusy);

    if (state.phase === 'role_reveal') {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) {
        state.phase = 'playing';
      }
      return;
    }

    if (state.phase === 'ejection') {
      state.phaseTimer -= dt;
      if (state.phaseTimer <= 0) {
        resumePlayingRound(state);
      }
      return;
    }

    if (state.phase === 'meeting' && state.meeting) {
      var m = state.meeting;
      var brain = state.meetingBrain;
      m.timer -= dt;

      if (brain) {
        if (speechBusy) {
          brain.sawSpeechStart = true;
        } else if (brain.sawSpeechStart) {
          brain.sawSpeechStart = false;
          if (brain.cpuSpeakCooldown > 0.55) {
            brain.cpuSpeakCooldown = 0.55;
          }
          if (brain.pendingReplies.length && brain.pendingReplies[0].delayRemaining > 0.55) {
            brain.pendingReplies[0].delayRemaining = 0.55;
          }
        }
      }

      // Update pending direct human question / logical reaction replies sequentially (wait until current speech finishes!)
      if (brain && brain.pendingReplies.length && !speechBusy && m.subPhase !== 'vote_result') {
        brain.pendingReplies[0].delayRemaining -= dt;
        if (brain.pendingReplies[0].delayRemaining <= 0) {
          var replyMsg = Deduction.generateNextCpuMessage(state, brain);
          if (replyMsg) {
            replyMsg.id = 'm_' + m.messages.length + '_' + Math.floor(state.totalElapsedSec * 100);
            m.messages.push(replyMsg);
            brain.sawSpeechStart = false;
            var estSec = estimateSpeechDurationSec(replyMsg.text);
            brain.cpuSpeakCooldown = Math.max(brain.cpuSpeakCooldown, estSec);
            if (brain.pendingReplies.length > 0) {
              brain.pendingReplies[0].delayRemaining = Math.max(brain.pendingReplies[0].delayRemaining, Math.min(estSec, 2.8));
            }
            state.events.push({ type: 'chat_msg', senderId: replyMsg.senderId });
          }
        }
      }

      // Wait for human caller to speak first (or auto-release after timer)
      if (m.waitingForCaller) {
        m.callerWaitTimer -= dt;
        if (m.callerWaitTimer <= 0) {
          m.waitingForCaller = false;
          m.callerWaitTimer = 0;
          if (brain) brain.cpuSpeakCooldown = 0.4;
        }
      } else if (brain && m.subPhase !== 'vote_result') {
        if (speechBusy) {
          brain.cpuSpeakCooldown = Math.max(0.55, brain.cpuSpeakCooldown - dt);
        } else {
          // Periodic CPU testimonies wait cleanly until active speech finishes
          brain.cpuSpeakCooldown -= dt;
          if (brain.cpuSpeakCooldown <= 0) {
            var cpuMsg = Deduction.generateNextCpuMessage(state, brain);
            if (cpuMsg) {
              cpuMsg.id = 'm_' + m.messages.length + '_' + Math.floor(state.totalElapsedSec * 100);
              m.messages.push(cpuMsg);
              brain.sawSpeechStart = false;
              brain.cpuSpeakCooldown = estimateSpeechDurationSec(cpuMsg.text);
              state.events.push({ type: 'chat_msg', senderId: cpuMsg.senderId });
            } else {
              brain.cpuSpeakCooldown = 2.0;
              m.allCpusFinished = true;
            }
          }
        }
      }

      if (m.subPhase === 'discuss' && m.timer <= 0) {
        m.subPhase = 'voting';
        m.timer = state.settings.meetingVoteSec;
        state.events.push({ type: 'voting_started' });
      } else if (m.subPhase === 'voting') {
        // Cast CPU votes promptly after voting opens (works cleanly even for 10s-20s voting!)
        var cpuVoteWait = Math.max(0, state.settings.meetingVoteSec - 2.0);
        if (!m.cpuVotesCast && m.timer <= cpuVoteWait) {
          m.cpuVotesCast = true;
          for (var i = 0; i < state.players.length; i++) {
            var pl = state.players[i];
            if (pl.alive && pl.isCpu && !m.votes[pl.id]) {
              var choice = Deduction.decideCpuVote(state, brain, pl.id);
              castVote(state, pl.id, choice);
              if (m.subPhase === 'vote_result') break;
            }
          }
        }
        if (m.subPhase === 'voting' && m.timer <= 0) {
          tallyMeetingVotes(state);
        }
      } else if (m.subPhase === 'vote_result' && m.timer <= 0) {
        finishMeetingAndResume(state);
      }
      return;
    }

    if (state.phase !== 'playing') return;

    state.elapsedRoundSec += dt;
    if (state.roundGraceLeft > 0) state.roundGraceLeft = Math.max(0, state.roundGraceLeft - dt);
    if (state.emergencyCooldown > 0) state.emergencyCooldown = Math.max(0, state.emergencyCooldown - dt);
    if (state.sabotageCooldown > 0) state.sabotageCooldown = Math.max(0, state.sabotageCooldown - dt);

    // Update doors
    if (state.sabotage.doorCooldown > 0) {
      state.sabotage.doorCooldown = Math.max(0, state.sabotage.doorCooldown - dt);
    }
    for (var dr in state.sabotage.doors) {
      if (Object.prototype.hasOwnProperty.call(state.sabotage.doors, dr)) {
        state.sabotage.doors[dr] -= dt;
        if (state.sabotage.doors[dr] <= 0) {
          delete state.sabotage.doors[dr];
        }
      }
    }

    // Update urgent sabotage countdown
    if (state.sabotage.active === 'reactor' || state.sabotage.active === 'o2') {
      state.sabotage.timer -= dt;
      if (state.sabotage.timer <= 0) {
        state.phase = 'gameover';
        state.winner = 'impostor';
        state.winReason = 'sabotage_' + state.sabotage.active;
        state.events.push({ type: 'gameover', winner: 'impostor' });
        return;
      }
    }

    var cpuActions = {
      killPlayer: function (kId, tId) { return tryKill(state, kId, tId); },
      reportBody: function (rId, bId) { return tryReport(state, rId, bId); },
      callEmergency: function (cId) { return tryEmergency(state, cId); },
      useVent: function (pId, vId) { return tryVent(state, pId, vId); },
      triggerSabotage: function (pId, sId, rId) { return trySabotage(state, pId, sId, rId); },
      completeTaskSpot: function (pId, spId) { return completeTask(state, pId, spId); },
      fixSabotage: function (pId, sId) { return fixSabotage(state, pId, sId); }
    };

    var speed = state.settings.moveSpeed || 215;

    for (var idx = 0; idx < state.players.length; idx++) {
      var p = state.players[idx];
      if (p.role === 'impostor' && p.killCooldown > 0) {
        p.killCooldown = Math.max(0, p.killCooldown - dt);
      }

      if (p.isCpu) {
        CPU.stepCpu(state, p, dt, cpuActions);
      } else {
        if (p.inVent) {
          p.vx = 0;
          p.vy = 0;
          p.moving = false;
        } else {
          var inp = state.inputs[p.id];
          if (inp && (Math.abs(inp.dx) > 0.05 || Math.abs(inp.dy) > 0.05)) {
            var sp = p.alive ? speed : speed * 1.25;
            var moved = MapMod.moveWithSlide(p.x, p.y, inp.dx * sp * dt, inp.dy * sp * dt, state.sabotage.doors, !p.alive);
            p.x = moved.x;
            p.y = moved.y;
            p.vx = inp.dx * sp;
            p.vy = inp.dy * sp;
            p.lookX = inp.dx;
            p.lookY = inp.dy;
            p.moving = true;
          } else {
            p.vx = 0;
            p.vy = 0;
            p.moving = false;
          }
        }
      }
    }

    // Memory observations at ~4Hz
    state.obsAccum += dt;
    if (state.obsAccum >= 0.25) {
      var obsDt = state.obsAccum;
      state.obsAccum = 0;
      Deduction.recordTickObservations(state, state.elapsedRoundSec, obsDt);
    }
  }

  function buildPrivateInit(state, playerId) {
    var p = state.playersById[playerId];
    if (!p) return null;
    var impIds = [];
    if (p.role === 'impostor') {
      for (var i = 0; i < state.players.length; i++) {
        if (state.players[i].role === 'impostor') impIds.push(state.players[i].id);
      }
    }
    return {
      myPlayerId: p.id,
      role: p.role,
      impostorIds: impIds
    };
  }

  function buildPublicSnapshot(state, revealAllRoles) {
    var isGameOver = state.phase === 'gameover';
    var revealRoles = !!revealAllRoles || isGameOver;
    var players = [];
    for (var i = 0; i < state.players.length; i++) {
      var p = state.players[i];
      players.push({
        id: p.id,
        slotIndex: p.slotIndex,
        peerPid: p.peerPid,
        isCpu: p.isCpu,
        name: p.name,
        countryId: p.countryId,
        spokenLang: p.spokenLang || null,
        personality: p.personality,
        role: revealRoles ? p.role : undefined,
        alive: p.alive,
        x: Math.round(p.x * 10) / 10,
        y: Math.round(p.y * 10) / 10,
        lookX: Math.round((p.lookX || 0) * 100) / 100,
        lookY: Math.round((p.lookY || 0) * 100) / 100,
        moving: p.moving,
        inVent: p.inVent,
        ventId: p.ventId,
        activeVisualTask: p.activeVisualTask,
        tasks: p.tasks,
        killCooldown: Math.round((p.killCooldown || 0) * 10) / 10,
        emergencyUsed: p.emergencyUsed,
        votedFor: p.votedFor
      });
    }

    var meetingSnap = null;
    if (state.meeting) {
      var curSpeakerMsg = null;
      for (var mi = state.meeting.messages.length - 1; mi >= 0; mi--) {
        if (!state.meeting.messages[mi].ghostOnly) {
          curSpeakerMsg = state.meeting.messages[mi];
          break;
        }
      }
      meetingSnap = {
        number: state.meeting.number,
        callerId: state.meeting.callerId,
        reason: state.meeting.reason,
        bodyRoomId: state.meeting.bodyRoomId,
        bodyX: state.meeting.bodyX,
        bodyY: state.meeting.bodyY,
        bodyInCorridor: !!state.meeting.bodyInCorridor,
        bodyLocationLabel: state.meeting.bodyLocationLabel || null,
        bodyLocationKana: state.meeting.bodyLocationKana || null,
        victimId: state.meeting.victimId,
        victimCountryId: state.meeting.victimCountryId,
        subPhase: state.meeting.subPhase,
        timer: Math.max(0, Math.ceil(state.meeting.timer)),
        waitingForCaller: !!state.meeting.waitingForCaller,
        callerWaitTimer: Math.max(0, Math.ceil(state.meeting.callerWaitTimer || 0)),
        allCpusFinished: !!state.meeting.allCpusFinished,
        currentSpeakerMsg: curSpeakerMsg,
        messages: state.meeting.messages,
        votes: state.meeting.subPhase === 'vote_result' ? state.meeting.votes : Object.keys(state.meeting.votes).reduce(function (acc, k) {
          acc[k] = 'voted';
          return acc;
        }, {}),
        result: state.meeting.result,
        alibiClaims: state.meetingBrain ? state.meetingBrain.alibiClaims : {},
        contradictions: state.meetingBrain ? state.meetingBrain.contradictions : [],
        sweatingIds: state.meetingBrain ? state.meetingBrain.sweatingIds : {}
      };
    }

    return {
      phase: state.phase,
      settings: state.settings,
      humans: state.humans,
      lobbyCpuCountries: Array.isArray(state.lobbyCpuCountries) ? state.lobbyCpuCountries.slice() : [],
      players: players,
      bodies: state.bodies,
      sabotage: state.sabotage,
      sabotageCooldown: Math.ceil(state.sabotageCooldown),
      emergencyCooldown: Math.ceil(state.emergencyCooldown),
      roundGraceLeft: Math.ceil(state.roundGraceLeft),
      elapsedRoundSec: Math.round(state.elapsedRoundSec),
      phaseTimer: Math.max(0, Math.ceil(state.phaseTimer)),
      taskProgress: getTaskProgress(state),
      meeting: meetingSnap,
      ejection: state.ejection,
      winner: state.winner,
      winReason: state.winReason,
      lieLog: isGameOver ? state.lieLog : []
    };
  }

  var api = {
    createLobbyState: createLobbyState,
    randomizeLobbyCpuCountries: randomizeLobbyCpuCountries,
    syncLobbyCpuCountries: syncLobbyCpuCountries,
    addOrUpdateHuman: addOrUpdateHuman,
    removeHumanFromLobby: removeHumanFromLobby,
    handlePlayerDisconnect: handlePlayerDisconnect,
    maxImpostorsForTotal: maxImpostorsForTotal,
    resolvePlayerCounts: resolvePlayerCounts,
    startMatch: startMatch,
    getPlayerByPeerPid: getPlayerByPeerPid,
    getTaskProgress: getTaskProgress,
    checkVictory: checkVictory,
    setPlayerInput: setPlayerInput,
    tryKill: tryKill,
    tryVent: tryVent,
    trySabotage: trySabotage,
    fixSabotage: fixSabotage,
    completeTask: completeTask,
    tryReport: tryReport,
    tryEmergency: tryEmergency,
    submitMeetingAction: submitMeetingAction,
    advanceMeetingSpeaker: advanceMeetingSpeaker,
    startMeetingVotingNow: startMeetingVotingNow,
    castVote: castVote,
    step: step,
    buildPrivateInit: buildPrivateInit,
    buildPublicSnapshot: buildPublicSnapshot
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.PBAmongEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
