const assert = require('assert');
const Data = require('../js/data.js');
const MapMod = require('../js/map.js');
const Engine = require('../js/gameEngine.js');

function testMapAndVents() {
  assert.strictEqual(MapMod.WORLD_W, 4000, 'World width is 4000');
  assert.strictEqual(MapMod.WORLD_H, 2700, 'World height is 2700');
  assert.strictEqual(MapMod.ROOMS.length, 12, 'Should have 12 rooms');
  for (const a of MapMod.ROOMS) {
    assert(MapMod.isWalkable(a.center.x, a.center.y), `Room center walkable: ${a.id}`);
    for (const b of MapMod.ROOMS) {
      const p = MapMod.findPath(a.center.x, a.center.y, b.center.x, b.center.y);
      assert(p.length > 0, `Path exists ${a.id} -> ${b.id}`);
    }
  }
  for (const edge of MapMod.WAYPOINT_EDGES) {
    const wa = MapMod.WP_MAP[edge[0]];
    const wb = MapMod.WP_MAP[edge[1]];
    const len = Math.hypot(wb.x - wa.x, wb.y - wa.y);
    const steps = Math.max(1, Math.ceil(len / 15));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const px = wa.x + (wb.x - wa.x) * t;
      const py = wa.y + (wb.y - wa.y) * t;
      assert(MapMod.isWalkable(px, py), `Waypoint edge walkable ${edge[0]}->${edge[1]} at (${Math.round(px)},${Math.round(py)})`);
    }
  }
  for (const sp of MapMod.TASK_SPOTS) {
    assert(MapMod.isWalkable(sp.x, sp.y), `Task spot walkable: ${sp.id}`);
  }
  for (const vt of MapMod.VENTS) {
    assert(MapMod.isWalkable(vt.x, vt.y), `Vent walkable: ${vt.id}`);
  }
  for (const sb of MapMod.SABOTAGE_FIX_SPOTS) {
    assert(MapMod.isWalkable(sb.x, sb.y), `Sabotage spot walkable: ${sb.sabotageId}`);
  }
  assert(MapMod.isWalkable(MapMod.EMERGENCY_BUTTON.x, MapMod.EMERGENCY_BUTTON.y), 'Emergency button walkable');
  assert(MapMod.isWalkable(MapMod.SECURITY_CAM_CONSOLE.x, MapMod.SECURITY_CAM_CONSOLE.y), 'Security console walkable');
  assert(MapMod.isWalkable(MapMod.ADMIN_CONSOLE.x, MapMod.ADMIN_CONSOLE.y), 'Admin console walkable');
  for (let idx = 0; idx < 10; idx++) {
    const spw = MapMod.getCafeteriaSpawn(idx, 10);
    assert(MapMod.isWalkable(spw.x, spw.y), `Cafeteria spawn ${idx} walkable`);
  }

  // Corner trap regression checks (Cafeteria bottom-right near w_o2 & Storage top-left near w_sw_elec)
  const cafeCornerPath = MapMod.findPath(2580, 700, MapMod.ROOM_MAP.shields.center.x, MapMod.ROOM_MAP.shields.center.y);
  assert(MapMod.isSegmentWalkable(2580, 700, cafeCornerPath[0].x, cafeCornerPath[0].y), 'Cafeteria bottom-right first hop must not clip outer wall');
  assert(!(cafeCornerPath[0].x === 2770 && cafeCornerPath[0].y === 960), 'Cafeteria bottom-right must not jump to O2 across wall');

  const storageCornerPath = MapMod.findPath(1740, 1820, MapMod.ROOM_MAP.cafeteria.center.x, MapMod.ROOM_MAP.cafeteria.center.y);
  assert(MapMod.isSegmentWalkable(1740, 1820, storageCornerPath[0].x, storageCornerPath[0].y), 'Storage top-left first hop must not clip outer wall');

  // Full 40px map walkability grid audit -> zero trapped cells anywhere on map
  for (let gx = 35; gx < MapMod.WORLD_W - 35; gx += 40) {
    for (let gy = 35; gy < MapMod.WORLD_H - 35; gy += 40) {
      if (!MapMod.isWalkable(gx, gy)) continue;
      const gp = MapMod.findPath(gx, gy, MapMod.EMERGENCY_BUTTON.x, MapMod.EMERGENCY_BUTTON.y);
      assert(gp.length > 0 && MapMod.isSegmentWalkable(gx, gy, gp[0].x, gp[0].y), `Grid cell (${gx},${gy}) first leg must be walkable`);
    }
  }
  for (const v of MapMod.VENTS) {
    assert.strictEqual(v.targets.length, 2, `Vent ${v.id} connects to 2 siblings`);
    for (const tid of v.targets) {
      assert(MapMod.VENT_MAP[tid].targets.includes(v.id), `Vent symmetry ${v.id} <-> ${tid}`);
    }
  }
  for (const rm of MapMod.ROOMS) {
    assert(!/[（(]/.test(rm.name), `Room name must not contain parenthetical furigana: ${rm.name}`);
  }
  assert(!/[（(]/.test(MapMod.getRoomName('corridor', false)), 'Corridor name must not contain parenthetical furigana');
  console.log('✓ Map 12x12 reachability, 4000x2700 grid walkability & vent symmetry');
}

function testLobbyAndRoles() {
  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.addOrUpdateHuman(st, 1, '長男', 'usa');
  Engine.addOrUpdateHuman(st, 2, '次男', 'poland');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2, humanRoleMode: 'crew_only' });

  assert.strictEqual(st.players.length, 10, 'Always 10 players');
  const imps = st.players.filter((p) => p.role === 'impostor');
  const crews = st.players.filter((p) => p.role === 'crewmate');
  assert.strictEqual(imps.length, 2, '2 impostors');
  assert.strictEqual(crews.length, 8, '8 crewmates');
  assert(st.players[0].role === 'crewmate' && st.players[1].role === 'crewmate' && st.players[2].role === 'crewmate', 'crew_only keeps humans crew');

  const pub = Engine.buildPublicSnapshot(st, false);
  assert.strictEqual(pub.players[3].role, undefined, 'Public snapshot hides other roles before gameover');
  console.log('✓ Lobby 10-player setup, crew_only mode & role secrecy');
}

function testGraceKillReportMeetingEjectionAndWin() {
  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2, gracePeriodSec: 25, killCooldownSec: 0, meetingDiscussSec: 1, meetingVoteSec: 5 });

  // Advance past role_reveal (3.4s)
  for (let i = 0; i < 40; i++) Engine.step(st, 0.1);
  assert.strictEqual(st.phase, 'playing');

  const imp = st.players.find((p) => p.role === 'impostor');
  const crew = st.players.find((p) => p.role === 'crewmate');
  imp.killCooldown = 0;
  crew.x = imp.x + 20;
  crew.y = imp.y;

  // Grace period blocks kill
  assert.strictEqual(Engine.tryKill(st, imp.id, crew.id), false, 'Grace period prevents early kill');

  // Force grace end and kill
  st.roundGraceLeft = 0;
  assert.strictEqual(Engine.tryKill(st, imp.id, crew.id), true, 'Kill succeeds after grace period');
  assert.strictEqual(crew.alive, false);
  assert.strictEqual(st.bodies.length, 1);

  // Another crewmate reports body
  const rep = st.players.find((p) => p.alive && p.role === 'crewmate');
  rep.x = st.bodies[0].x + 15;
  rep.y = st.bodies[0].y;
  assert.strictEqual(Engine.tryReport(st, rep.id, st.bodies[0].id), true, 'Report starts meeting');
  assert.strictEqual(st.phase, 'meeting');

  // Transition to voting and vote out both impostors one by one or test ejection
  for (let i = 0; i < 15; i++) Engine.step(st, 0.1);
  assert.strictEqual(st.meeting.subPhase, 'voting');

  // All alive vote for imp
  for (const p of st.players) {
    if (p.alive) Engine.castVote(st, p.id, imp.id);
  }
  assert.strictEqual(st.meeting.subPhase, 'vote_result');
  assert.strictEqual(st.meeting.result.ejectedId, imp.id);

  for (let i = 0; i < 40; i++) Engine.step(st, 0.1);
  assert.strictEqual(st.phase, 'ejection');
  assert.strictEqual(imp.alive, false);

  for (let i = 0; i < 40; i++) Engine.step(st, 0.1);
  assert.strictEqual(st.phase, 'playing', 'Resumes playing with 1 impostor left');

  // Eject 2nd impostor -> crew victory
  const imp2 = st.players.find((p) => p.alive && p.role === 'impostor');
  const caller = st.players.find((p) => p.alive && p.role === 'crewmate');
  st.emergencyCooldown = 0;
  caller.x = MapMod.EMERGENCY_BUTTON.x;
  caller.y = MapMod.EMERGENCY_BUTTON.y;
  assert.strictEqual(Engine.tryEmergency(st, caller.id), true);
  for (let i = 0; i < 15; i++) Engine.step(st, 0.1);
  for (const p of st.players) {
    if (p.alive) Engine.castVote(st, p.id, imp2.id);
  }
  for (let i = 0; i < 90; i++) Engine.step(st, 0.1);
  assert.strictEqual(st.phase, 'gameover');
  assert.strictEqual(st.winner, 'crewmate');
  assert.strictEqual(st.winReason, 'ejected_all');
  console.log('✓ Grace protection, kill, report, voting, ejection & crew win');
}

function testTasksWinSabotageLossAndDisconnect() {
  // 1. Task 100% victory
  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.addOrUpdateHuman(st, 1, '子1', 'poland');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2 });
  st.phase = 'playing';

  // Disconnect guest pid 1 -> seamlessly becomes CPU
  Engine.handlePlayerDisconnect(st, 1);
  const formerGuest = st.players.find((p) => p.countryId === 'poland');
  assert.strictEqual(formerGuest.isCpu, true, 'Disconnected guest handed over to CPU');

  for (const p of st.players) {
    if (p.role === 'crewmate') {
      for (const tk of p.tasks) {
        Engine.completeTask(st, p.id, tk.spotId);
      }
    }
  }
  assert.strictEqual(st.phase, 'gameover');
  assert.strictEqual(st.winner, 'crewmate');
  assert.strictEqual(st.winReason, 'tasks_complete');

  // 2. Sabotage fix vs timeout loss
  const st2 = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st2, { totalPlayers: 10, impostorCount: 2 });
  st2.phase = 'playing';
  st2.sabotageCooldown = 0;
  const imp = st2.players.find((p) => p.role === 'impostor');
  assert.strictEqual(Engine.trySabotage(st2, imp.id, 'reactor'), true);
  assert.strictEqual(st2.sabotage.active, 'reactor');
  const crew = st2.players.find((p) => p.role === 'crewmate');
  assert.strictEqual(Engine.fixSabotage(st2, crew.id, 'reactor'), true);
  assert.strictEqual(st2.sabotage.active, null);

  st2.sabotageCooldown = 0;
  Engine.trySabotage(st2, imp.id, 'o2');
  st2.sabotage.timer = 0.05;
  Engine.step(st2, 0.1);
  assert.strictEqual(st2.phase, 'gameover');
  assert.strictEqual(st2.winner, 'impostor');
  assert.strictEqual(st2.winReason, 'sabotage_o2');
  console.log('✓ Tasks 100% win, sabotage fix/loss & disconnect CPU fallback');
}

function testVentAndDoors() {
  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2 });
  st.phase = 'playing';
  const imp = st.players.find((p) => p.role === 'impostor');
  const vMed = MapMod.VENT_MAP.v_med;
  imp.x = vMed.x;
  imp.y = vMed.y;

  assert.strictEqual(Engine.tryVent(st, imp.id, 'v_med'), true);
  assert.strictEqual(imp.inVent, true);
  assert.strictEqual(Engine.tryVent(st, imp.id, 'v_elec'), true);
  assert.strictEqual(imp.ventId, 'v_elec');
  assert.strictEqual(Engine.tryVent(st, imp.id, null), true);
  assert.strictEqual(imp.inVent, false);
  assert.strictEqual(MapMod.getRoomAt(imp.x, imp.y), 'electrical');

  assert.strictEqual(Engine.trySabotage(st, imp.id, 'doors', 'cafeteria'), true);
  assert(st.sabotage.doors.cafeteria > 0, 'Cafeteria doors closed');
  console.log('✓ Vent loop & door sabotage');
}

function testCallerFirstAndPacedMeeting() {
  assert.strictEqual(Data.DEFAULT_SETTINGS.tasksPerCrew, 7, 'Default tasks per crew is 7 (Among Us standard)');
  assert.strictEqual(Data.DEFAULT_SETTINGS.gracePeriodSec, 12, 'Default grace period is 12s');
  assert.strictEqual(Data.DEFAULT_SETTINGS.killCooldownSec, 19, 'Default kill cooldown is 19s');
  assert.strictEqual(Data.DEFAULT_SETTINGS.meetingDiscussSec, 120, 'Default discuss is 120s');
  assert.strictEqual(Data.DEFAULT_SETTINGS.meetingVoteSec, 20, 'Default vote is 20s');
  assert.strictEqual(Data.DEFAULT_SETTINGS.confirmEjects, false, 'Default confirmEjects is off');

  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2 });
  assert.strictEqual(st.players[0].tasks.length, 7, 'Match assigns 7 tasks by default');
  st.phase = 'playing';
  st.emergencyCooldown = 0;

  const p0 = st.players[0]; // Human caller
  p0.x = MapMod.EMERGENCY_BUTTON.x;
  p0.y = MapMod.EMERGENCY_BUTTON.y;
  assert.strictEqual(Engine.tryEmergency(st, p0.id), true);
  assert.strictEqual(st.meeting.waitingForCaller, true, 'Human caller waits first');
  assert.strictEqual(st.meeting.timer, 120, 'Meeting starts at 120s');

  // Step 2s -> CPUs do NOT interrupt while waitingForCaller
  for (let i = 0; i < 20; i++) Engine.step(st, 0.1);
  assert.strictEqual(st.meeting.messages.length, 1, 'Only system message while waiting for human caller');

  // Advance speaker manually -> ends waiting & speaks CPU at 1.5x cooldown (2.4-4.8s)
  assert.strictEqual(Engine.advanceMeetingSpeaker(st), true);
  assert.strictEqual(st.meeting.waitingForCaller, false);
  assert.strictEqual(st.meeting.messages.length, 2, 'First CPU spoke after advance');
  assert(st.meetingBrain.cpuSpeakCooldown >= 2.6 && st.meetingBrain.cpuSpeakCooldown <= 7.2, 'CPU speech cooldown matches estimated duration');

  // While browser TTS is speaking (speechBusy: true), CPUs NEVER interrupt even over 15s
  for (let i = 0; i < 150; i++) Engine.step(st, 0.1, { speechBusy: true });
  assert.strictEqual(st.meeting.messages.length, 2, 'Next CPU waits while speechBusy is true');

  // Once current speaker finishes (speechBusy: false), next CPU starts cleanly ~0.55s later
  for (let i = 0; i < 8; i++) Engine.step(st, 0.1, { speechBusy: false });
  assert.strictEqual(st.meeting.messages.length, 3, 'Next CPU speaks after speechBusy becomes false');

  // Exhaust all remaining CPU speakers -> timer must NOT be cut down to 4s
  for (let s = 0; s < 20; s++) Engine.advanceMeetingSpeaker(st);
  assert.strictEqual(st.meeting.allCpusFinished, true, 'allCpusFinished set when done');
  assert(st.meeting.timer > 80, 'Discuss timer stays long for human Q&A');

  // Skip straight to voting -> 20s vote window
  assert.strictEqual(Engine.startMeetingVotingNow(st), true);
  assert.strictEqual(st.meeting.subPhase, 'voting');
  assert.strictEqual(st.meeting.timer, 20, 'Voting starts at 20s');
  console.log('✓ Defaults (120s/20s), caller-first wait, speechBusy gating & non-cut timer');
}

function testPostMeetingCpuResetAndNoCornerTrap() {
  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2 });
  st.phase = 'playing';
  st.roundGraceLeft = 60;
  st.emergencyCooldown = 0;

  // Put all CPUs in lower-right rooms and simulate so they acquire lower-right AI paths/targets
  const lrRooms = ['admin', 'o2', 'shields', 'navigation', 'storage'];
  let rIdx = 0;
  for (const p of st.players) {
    if (p.isCpu) {
      const rm = MapMod.ROOM_MAP[lrRooms[rIdx % lrRooms.length]];
      p.x = rm.center.x;
      p.y = rm.center.y;
      rIdx++;
    }
  }
  for (let i = 0; i < 15; i++) Engine.step(st, 0.1);

  // Trigger meeting via human caller and skip vote all alive players
  const caller = st.players[0];
  caller.x = MapMod.EMERGENCY_BUTTON.x;
  caller.y = MapMod.EMERGENCY_BUTTON.y;
  assert.strictEqual(Engine.tryEmergency(st, caller.id), true);
  assert.strictEqual(Engine.startMeetingVotingNow(st), true);
  for (const p of st.players) {
    if (p.alive) Engine.castVote(st, p.id, 'skip');
  }
  assert.strictEqual(st.meeting.subPhase, 'vote_result');

  // Step until meeting ends and gameplay resumes in Cafeteria
  for (let i = 0; i < 40 && st.phase !== 'playing'; i++) {
    Engine.step(st, 0.1);
  }
  assert.strictEqual(st.phase, 'playing', 'Returned to playing after vote_result');

  // Every CPU's stale pre-meeting AI state must be cleared upon returning to Cafeteria
  const trappedTrack = {};
  for (const p of st.players) {
    if (p.isCpu && p.alive) {
      assert.strictEqual(p.ai, null, `CPU ${p.id} AI state reset after meeting`);
      trappedTrack[p.id] = { x: p.x, y: p.y, moved: 0 };
    }
  }

  // Step 4s (40 ticks) and confirm every CPU moves cleanly without jamming in Cafeteria bottom-right corner
  for (let tick = 0; tick < 40; tick++) {
    Engine.step(st, 0.1);
    for (const p of st.players) {
      if (p.isCpu && p.alive) {
        const tr = trappedTrack[p.id];
        tr.moved += Math.hypot(p.x - tr.x, p.y - tr.y);
        tr.x = p.x;
        tr.y = p.y;
      }
    }
  }

  for (const p of st.players) {
    if (p.isCpu && p.alive) {
      assert(!(p.x > 2500 && p.y > 600), `CPU ${p.id} jammed in Cafeteria bottom-right corner (${p.x},${p.y})`);
      assert(trappedTrack[p.id].moved > 150, `CPU ${p.id} moved cleanly post-meeting (${Math.round(trappedTrack[p.id].moved)}px)`);
    }
  }
  console.log('✓ Post-meeting CPU AI reset & Cafeteria bottom-right corner escape');
}

function testCpuBodyReportDoesNotFreeze() {
  // Test both close-range (30px, previously froze forever) and mid-range (210px) body spotting
  for (const startOffset of [30, 210]) {
    const st = Engine.createLobbyState('パパ', 'japan');
    Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2 });
    st.phase = 'playing';
    st.roundGraceLeft = 60;

    // Move all other players far away to upper_engine so only our test CPU spots the body
    const crew = st.players.find((p) => p.isCpu && p.role === 'crewmate');
    for (const p of st.players) {
      if (p.id !== crew.id) {
        p.x = MapMod.ROOM_MAP.upper_engine.center.x;
        p.y = MapMod.ROOM_MAP.upper_engine.center.y;
      }
    }
    const stor = MapMod.ROOM_MAP.storage.center;
    st.bodies.push({
      id: 'body_test',
      playerId: 'p9',
      countryId: 'usa',
      x: stor.x,
      y: stor.y,
      roomId: 'storage',
      killedAt: 1
    });
    crew.x = stor.x + startOffset;
    crew.y = stor.y;
    crew.ai = null;

    for (let i = 0; i < 30 && st.phase === 'playing'; i++) {
      Engine.step(st, 0.1);
    }
    assert.strictEqual(st.phase, 'meeting', `CPU reported body from ${startOffset}px instead of freezing`);
    assert.strictEqual(st.meeting.reason, 'body');
    assert.strictEqual(st.meeting.callerId, crew.id);
  }
  console.log('✓ CPU body detection reports reliably without freezing');
}

function testTaskFinishedCpuFollowsBuddy() {
  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2 });
  st.phase = 'playing';
  st.roundGraceLeft = 60;

  const crew = st.players.find((p) => p.isCpu && p.role === 'crewmate');
  // Complete all of this CPU's tasks while others still have tasks left
  for (const tk of crew.tasks) tk.done = true;
  crew.ai = null;

  for (let i = 0; i < 5; i++) Engine.step(st, 0.1);
  assert(crew.ai && crew.ai.mode === 'follow', `Task-finished CPU entered follow mode, got ${crew.ai && crew.ai.mode}`);
  assert(crew.ai.followTargetId && crew.ai.followTargetId !== crew.id, 'CPU chose another alive player as buddy');

  // Place buddy and follower in cafeteria 190px apart and verify follower closes in to pair up
  const buddy = st.playersById[crew.ai.followTargetId];
  const cafe = MapMod.ROOM_MAP.cafeteria.center;
  buddy.x = cafe.x - 100;
  buddy.y = cafe.y;
  crew.x = cafe.x + 90;
  crew.y = cafe.y;
  crew.ai.repathTimer = 0;
  for (let i = 0; i < 20; i++) {
    // Keep buddy stationary inside cafeteria for test check
    buddy.x = cafe.x - 100;
    buddy.y = cafe.y;
    Engine.step(st, 0.1);
  }
  const finalDist = Math.hypot(crew.x - buddy.x, crew.y - buddy.y);
  assert(finalDist <= 105, `Follower stayed paired with buddy (dist=${Math.round(finalDist)})`);
  console.log('✓ Task-finished CPU crewmate pairs up and follows a buddy');
}

function testCorridorBodyLocationAndExactCoords() {
  const cafe = MapMod.ROOM_MAP.cafeteria.center;
  assert.strictEqual(MapMod.describeLocation(cafe.x, cafe.y, false), 'カフェテリア', 'Room coordinate describes room name');

  // Point strictly inside c_cafe_weapons corridor (x=2450..2950, y=310..490)
  const corrX = 2700;
  const corrY = 400;
  assert.strictEqual(MapMod.getRoomAt(corrX, corrY), 'corridor', 'Test coordinate is inside a corridor');
  assert.strictEqual(
    MapMod.describeLocation(corrX, corrY, false),
    'カフェテリアと武器庫の間の通路',
    'Corridor coordinate describes exact corridor instead of snapping to room'
  );
  assert(
    MapMod.describeLocation(corrX, corrY, true).indexOf('ろうか') !== -1,
    'Easy Japanese corridor label uses kana corridor wording'
  );

  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2 });
  st.phase = 'playing';
  st.roundGraceLeft = 0;

  const imp = st.players.find((p) => p.role === 'impostor');
  const victim = st.players.find((p) => p.role === 'crewmate' && p.id !== 'p0');
  const reporter = st.players.find((p) => p.role === 'crewmate' && p.id !== victim.id);
  imp.killCooldown = 0;
  imp.x = corrX - 20;
  imp.y = corrY;
  victim.x = corrX;
  victim.y = corrY;

  const killed = Engine.tryKill(st, imp.id, victim.id);
  assert.strictEqual(killed, true, 'Kill in corridor succeeds');

  reporter.x = corrX + 35;
  reporter.y = corrY;
  const reported = Engine.tryReport(st, reporter.id);
  assert.strictEqual(reported, true, 'Reporting corridor body succeeds');
  assert.strictEqual(st.phase, 'meeting');
  assert.strictEqual(st.meeting.bodyInCorridor, true, 'Meeting marks body as found in corridor');
  assert.strictEqual(st.meeting.bodyX, corrX, 'Meeting stores exact bodyX');
  assert.strictEqual(st.meeting.bodyY, corrY, 'Meeting stores exact bodyY');
  assert.strictEqual(st.meeting.bodyLocationLabel, 'カフェテリアと武器庫の間の通路');
  assert(
    st.meeting.messages[0].text.indexOf('カフェテリアと武器庫の間の通路') !== -1,
    'Opening announcement includes exact corridor description'
  );

  const pubSnap = Engine.buildPublicSnapshot(st, 'p0');
  assert.strictEqual(pubSnap.meeting.bodyX, corrX, 'Public snapshot exposes bodyX');
  assert.strictEqual(pubSnap.meeting.bodyY, corrY, 'Public snapshot exposes bodyY');
  assert.strictEqual(pubSnap.meeting.bodyInCorridor, true, 'Public snapshot exposes bodyInCorridor');
  assert.strictEqual(pubSnap.meeting.bodyLocationLabel, 'カフェテリアと武器庫の間の通路');
  console.log('✓ Exact corridor body location & coordinate pin metadata verified');
}

function testImpostorCpuPatienceAndWitnessAbort() {
  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2 });
  st.phase = 'playing';
  st.roundGraceLeft = 0;

  const imp = st.players.find((p) => p.isCpu && p.role === 'impostor');
  const crews = st.players.filter((p) => p.role === 'crewmate');
  const victim = crews[0];
  const witness = crews[1];
  const stor = MapMod.ROOM_MAP.storage.center;
  const react = MapMod.ROOM_MAP.reactor.center;

  // Move everyone else far away to reactor so test is isolated
  for (const p of st.players) {
    if (p.id !== imp.id && p.id !== victim.id && p.id !== witness.id) {
      p.x = react.x;
      p.y = react.y;
    }
  }

  // A: Witness nearby -> impostor must NOT kill or hunt even with killCooldown=0 & killIntentCooldown=0
  imp.killCooldown = 0;
  imp.x = stor.x;
  imp.y = stor.y;
  victim.x = stor.x + 65;
  victim.y = stor.y;
  witness.x = stor.x + 220;
  witness.y = stor.y;
  imp.ai = {
    mode: 'fake_task',
    targetRoom: 'storage',
    targetX: stor.x,
    targetY: stor.y,
    waypoints: [],
    waitTimer: 2,
    stuckTimer: 0,
    lastX: imp.x,
    lastY: imp.y,
    decisionTimer: 2,
    ventCooldown: 10,
    sabotageCooldown: 30,
    repathTimer: 1,
    followTargetId: null,
    followTimer: 0,
    killIntentCooldown: 0,
    huntTargetId: null,
    huntTimer: 0,
    huntRepathTimer: 0
  };

  for (let i = 0; i < 8; i++) {
    victim.x = stor.x + 65;
    victim.y = stor.y;
    witness.x = stor.x + 220;
    witness.y = stor.y;
    Engine.step(st, 0.1);
  }
  assert.strictEqual(victim.alive, true, 'Impostor CPU did not kill in front of a witness');
  assert.notStrictEqual(imp.ai.mode, 'hunt', 'Impostor CPU did not enter hunt while witness is nearby');

  // B: Even when alone, fresh killIntentCooldown prevents instant snap-kill the moment cooldown hits 0
  witness.x = react.x;
  witness.y = react.y;
  imp.killCooldown = 0;
  imp.ai.killIntentCooldown = 3.0;
  imp.x = stor.x;
  imp.y = stor.y;
  for (let i = 0; i < 5; i++) {
    victim.x = stor.x + 65;
    victim.y = stor.y;
    Engine.step(st, 0.1);
  }
  assert.strictEqual(victim.alive, true, 'Impostor CPU waited patiently instead of instant-killing on frame 1');

  // C: Active hunt immediately aborts when a third player walks into view
  imp.x = stor.x;
  imp.y = stor.y;
  victim.x = stor.x + 170;
  victim.y = stor.y;
  witness.x = stor.x + 240;
  witness.y = stor.y - 40;
  imp.ai.mode = 'hunt';
  imp.ai.huntTargetId = victim.id;
  imp.ai.huntTimer = 5.0;
  imp.ai.killIntentCooldown = 0;
  Engine.step(st, 0.1);
  assert.notStrictEqual(imp.ai.mode, 'hunt', 'Active impostor hunt aborted immediately when witness appeared');
  assert.strictEqual(imp.ai.huntTargetId, null, 'Hunt target cleared upon witness abort');
  assert.strictEqual(victim.alive, true, 'Victim remained safe after hunt abort');
  console.log('✓ Impostor CPU patience, witness check, and hunt abort verified');
}

function testConfigurableCpuCount() {
  // Verify 35-player Cafeteria spawn ring is walkable & non-overlapping
  const spawns35 = [];
  for (let i = 0; i < 35; i++) {
    const sp = MapMod.getCafeteriaSpawn(i, 35);
    assert(MapMod.isWalkable(sp.x, sp.y), `35-player spawn ${i} walkable at (${sp.x},${sp.y})`);
    spawns35.push(sp);
  }
  for (let i = 0; i < 35; i++) {
    const a = spawns35[i];
    const b = spawns35[(i + 1) % 35];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    assert(d >= 40, `35-player adjacent spawns ${i}/${(i + 1) % 35} spaced >= 40px (got ${d.toFixed(1)})`);
  }

  // 1) Solo with cpuCount: 0 -> 1 player practice mode, 0 impostors, no premature gameover
  const st0 = Engine.createLobbyState('ソロ練習', 'japan');
  Engine.startMatch(st0, { cpuCount: 0, impostorCount: 2, gracePeriodSec: 0 });
  assert.strictEqual(st0.players.length, 1, 'cpuCount: 0 solo creates 1 player');
  assert.strictEqual(st0.players.filter((p) => p.isCpu).length, 0, '0 CPUs');
  assert.strictEqual(st0.players.filter((p) => p.role === 'impostor').length, 0, '0 impostors in solo practice');
  for (let i = 0; i < 50; i++) Engine.step(st0, 0.1);
  assert.strictEqual(st0.phase, 'playing', 'Solo 0-CPU practice stays playing (no premature gameover)');
  for (const tk of st0.players[0].tasks) {
    assert(Engine.completeTask(st0, st0.players[0].id, tk.spotId), 'Solo practice task completes');
  }
  assert.strictEqual(st0.phase, 'gameover', 'Completing all solo tasks ends practice');
  assert.strictEqual(st0.winner, 'crewmate', 'Solo practice wins as crewmate');
  assert.strictEqual(st0.winReason, 'tasks_complete', 'Solo practice winReason is tasks_complete');

  // 2) 2 humans + cpuCount: 0 -> addOrUpdateHuman succeeds despite cpuCount: 0; 1v1 stays playing until kill
  const st2 = Engine.createLobbyState('パパ', 'poland');
  st2.settings.cpuCount = 0;
  const h2 = Engine.addOrUpdateHuman(st2, 1, 'こども', 'usa');
  assert(h2 !== null, 'Second human can join lobby even when cpuCount is 0');
  Engine.startMatch(st2, { cpuCount: 0, impostorCount: 2, gracePeriodSec: 0, killCooldownSec: 0 });
  assert.strictEqual(st2.players.length, 2, '2 humans + 0 CPU = 2 players');
  assert.strictEqual(st2.players.filter((p) => p.role === 'impostor').length, 1, '1v1 clamps to 1 impostor');
  for (let i = 0; i < 40; i++) Engine.step(st2, 0.1);
  assert.strictEqual(st2.phase, 'playing', '2-player 1v1 stays playing after role reveal');
  const imp2 = st2.players.find((p) => p.role === 'impostor');
  const crew2 = st2.players.find((p) => p.role === 'crewmate');
  imp2.killCooldown = 0;
  crew2.x = imp2.x + 15;
  crew2.y = imp2.y;
  assert(Engine.tryKill(st2, imp2.id, crew2.id), 'Impostor kills sole crewmate in 1v1');
  assert.strictEqual(st2.phase, 'gameover', '1v1 kill ends match');
  assert.strictEqual(st2.winner, 'impostor', '1v1 kill gives impostor victory');

  // 3) Solo cpuCount 5, 10, 15, 20, 34 -> exact total, unique countries, expected impostor counts
  for (const n of [5, 10, 15, 20, 34]) {
    const stN = Engine.createLobbyState('ホスト', 'japan');
    Engine.startMatch(stN, { cpuCount: n, impostorCount: 4, gracePeriodSec: 0 });
    assert.strictEqual(stN.players.length, 1 + n, `cpuCount:${n} creates ${1 + n} players`);
    assert.strictEqual(stN.players.filter((p) => p.isCpu).length, n, `cpuCount:${n} has ${n} CPUs`);
    const uniqueCountries = new Set(stN.players.map((p) => p.countryId));
    assert.strictEqual(uniqueCountries.size, 1 + n, `cpuCount:${n} uses unique countries`);
    const expectedImp = Engine.maxImpostorsForTotal(1 + n);
    assert.strictEqual(stN.players.filter((p) => p.role === 'impostor').length, expectedImp, `cpuCount:${n} impostor count=${expectedImp}`);
  }

  // 4) Low count impostor clamp (cpuCount: 3 -> total 4, impostorCount: 4 -> clamps to 1)
  const stSmall = Engine.createLobbyState('ホスト', 'japan');
  Engine.startMatch(stSmall, { cpuCount: 3, impostorCount: 4 });
  assert.strictEqual(stSmall.players.length, 4, 'cpuCount:3 -> total 4');
  assert.strictEqual(stSmall.players.filter((p) => p.role === 'impostor').length, 1, 'total 4 clamps impostors to 1');

  // 5) 3 humans + cpuCount: 34 -> caps cleanly to 35 total (3 humans + 32 CPUs)
  const stCap = Engine.createLobbyState('パパ', 'japan');
  Engine.addOrUpdateHuman(stCap, 1, '兄', 'usa');
  Engine.addOrUpdateHuman(stCap, 2, '弟', 'poland');
  Engine.startMatch(stCap, { cpuCount: 34, impostorCount: 4 });
  assert.strictEqual(stCap.players.length, 35, '3 humans + cpuCount:34 caps to 35');
  assert.strictEqual(stCap.players.filter((p) => p.isCpu).length, 32, '32 CPUs after cap');
  assert.strictEqual(new Set(stCap.players.map((p) => p.countryId)).size, 35, 'All 35 countries unique');

  console.log('✓ Configurable CPU count (0, 3, 5, 10, 15, 20, 34), impostor clamp, 1P practice, 1v1, and 35-country cap verified');
}

function testRandomCpuCountries() {
  const totalCountries = Data.COUNTRIES.length;
  const lineups = new Set();
  for (let i = 0; i < 10; i++) {
    const st = Engine.createLobbyState('ホスト', 'japan');
    assert(Array.isArray(st.lobbyCpuCountries), 'lobbyCpuCountries is initialized as array');
    assert.strictEqual(st.lobbyCpuCountries.length, totalCountries - 1, 'Contains all unused countries');
    assert.strictEqual(new Set(st.lobbyCpuCountries).size, totalCountries - 1, 'Zero duplicate CPU countries');
    assert(!st.lobbyCpuCountries.includes('japan'), 'Excludes host country');
    lineups.add(st.lobbyCpuCountries.slice(0, 9).join(','));
  }
  assert(lineups.size > 1, `Expected varied random CPU lineups across 10 lobbies, got ${lineups.size}`);

  // Changing human country removes newly chosen country & restores released country without duplicates
  const stSync = Engine.createLobbyState('ホスト', 'japan');
  const prevChoice = stSync.lobbyCpuCountries[0];
  const swapTarget = prevChoice === 'france' ? 'germany' : 'france';
  Engine.addOrUpdateHuman(stSync, 1, 'ゲスト', prevChoice);
  assert(!stSync.lobbyCpuCountries.includes(prevChoice), 'Newly picked human country removed from CPU pool');
  assert.strictEqual(stSync.lobbyCpuCountries.length, totalCountries - 2, 'Pool shrinks to match 2 humans');
  Engine.addOrUpdateHuman(stSync, 1, 'ゲスト', swapTarget);
  assert(!stSync.lobbyCpuCountries.includes(swapTarget), 'Updated human country removed');
  assert(stSync.lobbyCpuCountries.includes(prevChoice), 'Released country restored to CPU pool');
  assert.strictEqual(new Set(stSync.lobbyCpuCountries).size, totalCountries - 2, 'No duplicates after human swap');

  // Public snapshot exposes lobbyCpuCountries
  const snap = Engine.buildPublicSnapshot(stSync, false);
  assert.deepStrictEqual(snap.lobbyCpuCountries, stSync.lobbyCpuCountries, 'Snapshot exposes lobbyCpuCountries');

  // startMatch uses the exact lobby roster order shown to players
  const expectedCpuOrder = stSync.lobbyCpuCountries.slice(0, 9);
  Engine.startMatch(stSync, { cpuCount: 9, impostorCount: 2, gracePeriodSec: 0 });
  const actualCpuOrder = stSync.players.filter((p) => p.isCpu).map((p) => p.countryId);
  assert.deepStrictEqual(actualCpuOrder, expectedCpuOrder, 'startMatch matches randomized lobby CPU roster');

  // Direct second startMatch without re-entering lobby re-shuffles freshly
  const reRolled = new Set([actualCpuOrder.join(',')]);
  for (let i = 0; i < 8; i++) {
    Engine.startMatch(stSync, { cpuCount: 9, impostorCount: 2, gracePeriodSec: 0 });
    reRolled.add(stSync.players.filter((p) => p.isCpu).map((p) => p.countryId).join(','));
  }
  assert(reRolled.size > 1, 'Direct subsequent startMatch re-shuffles CPU countries');

  // randomizeLobbyCpuCountries re-rolls on demand
  Engine.randomizeLobbyCpuCountries(stSync);
  assert.strictEqual(stSync.lobbyCpuCountries.length, totalCountries - 2, 'randomizeLobbyCpuCountries keeps exact unused count');
  assert(!stSync.lobbyCpuCountries.includes('japan') && !stSync.lobbyCpuCountries.includes(swapTarget), 'Excludes all human countries');

  console.log('✓ Random CPU country pool, human swap sync, snapshot parity, and reshuffle verified');
}

testMapAndVents();
testLobbyAndRoles();
testGraceKillReportMeetingEjectionAndWin();
testTasksWinSabotageLossAndDisconnect();
testVentAndDoors();
testCallerFirstAndPacedMeeting();
testPostMeetingCpuResetAndNoCornerTrap();
testCpuBodyReportDoesNotFreeze();
testTaskFinishedCpuFollowsBuddy();
testCorridorBodyLocationAndExactCoords();
testImpostorCpuPatienceAndWitnessAbort();
testConfigurableCpuCount();
testRandomCpuCountries();
console.log('ALL ENGINE TESTS PASSED!');
