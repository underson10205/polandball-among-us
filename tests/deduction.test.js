const assert = require('assert');
const MapMod = require('../js/map.js');
const Engine = require('../js/gameEngine.js');
const Deduction = require('../js/memoryAndDeduction.js');

function placeInRoom(p, roomId, offsetX = 0, offsetY = 0) {
  const r = MapMod.ROOM_MAP[roomId];
  p.x = r.center.x + offsetX;
  p.y = r.center.y + offsetY;
}

function testCrewHonestyAndVisualTaskWitness() {
  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2, difficulty: 'normal' });
  st.phase = 'playing';

  const crewA = st.players.find((p) => p.isCpu && p.role === 'crewmate');
  const crewB = st.players.find((p) => p.isCpu && p.role === 'crewmate' && p.id !== crewA.id);
  placeInRoom(crewA, 'medbay', -10, 0);
  placeInRoom(crewB, 'medbay', 15, 0);
  crewB.activeVisualTask = true;

  st.elapsedRoundSec = 5;
  Deduction.recordTickObservations(st, 5, 0.5);
  st.elapsedRoundSec = 9;
  Deduction.recordTickObservations(st, 9, 4.0);

  const brain = Deduction.createMeetingBrain(st, { callerId: crewA.id, reason: 'emergency' });
  st.meetingBrain = brain;
  st.meetingCount = 1;

  // crewA should report visual task vouch or honest medbay alibi
  const msg = Deduction.generateNextCpuMessage(st, brain);
  assert(msg && msg.senderId, 'CPU generated message');
  assert.strictEqual(st.lieLog.length, 0, 'Crewmates never generate lieLog entries');
  console.log('✓ Crewmate honest memory & visual task vouch');
}

function testImpostorLiesContradictionAndLieLog() {
  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2, difficulty: 'easy' });
  st.phase = 'playing';

  const imp = st.players.find((p) => p.isCpu && p.role === 'impostor');
  const det = st.players.find((p) => p.isCpu && p.role === 'crewmate');
  det.personality = 'detective';

  // Put both in electrical for observation so det sees imp in electrical!
  placeInRoom(imp, 'electrical', -15, 0);
  placeInRoom(det, 'electrical', 15, 0);
  st.elapsedRoundSec = 10;
  Deduction.recordTickObservations(st, 10, 1.0);
  st.worldTruth.vents.push({ playerId: imp.id, roomId: 'electrical', time: 9 });

  // Move everyone else far away so imp doesn't match other rooms
  for (const p of st.players) {
    if (p.id !== imp.id && p.id !== det.id) {
      placeInRoom(p, 'navigation', 0, 0);
    }
  }

  st.meetingCount = 1;
  const brain = Deduction.createMeetingBrain(st, { callerId: det.id, reason: 'emergency' });
  st.meetingBrain = brain;

  // Force imp to answer "where were you?" -> on easy, imp lies and claims another room
  brain.pendingReplies.push({ delayRemaining: 0, responderId: imp.id, askKind: 'ask_where', askerId: 'p0' });
  const lieMsg = Deduction.generateNextCpuMessage(st, brain);
  assert(lieMsg && lieMsg.senderId === imp.id, 'Impostor answered');
  assert(st.lieLog.length >= 1, 'Impostor lie recorded in lieLog');
  assert(brain.alibiClaims[imp.id].roomId !== 'electrical', 'Easy impostor lied about electrical');
  assert(brain.contradictions.some((c) => c.suspectId === imp.id && c.witnessId === det.id), 'Detective spotted contradiction');

  // Next CPU message from detective calls out contradiction
  const callout = Deduction.generateNextCpuMessage(st, brain);
  assert(callout, 'Detective generates contradiction callout');
  assert(brain.suspicion[det.id][imp.id] > 2, 'Detective suspicion rose on contradicted impostor');

  // Voting check: detective votes imp, impostor does NOT vote fellow impostor
  const detVote = Deduction.decideCpuVote(st, brain, det.id);
  assert.strictEqual(detVote, imp.id, 'Detective votes contradicted impostor');
  const imp2 = st.players.find((p) => p.role === 'impostor' && p.id !== imp.id);
  const imp2Vote = Deduction.decideCpuVote(st, brain, imp2.id);
  assert.notStrictEqual(imp2Vote, imp.id, 'Fellow impostor avoids voting partner');
  console.log('✓ Impostor lies, lieLog recording, contradiction detection & voting');
}

function testHumanQuickQuestionsAndHumanImpostorLie() {
  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2, humanRoleMode: 'random', difficulty: 'easy' });
  st.phase = 'playing';

  const human = st.players[0];
  human.role = 'impostor';
  const cpuCrew = st.players.find((p) => p.isCpu && p.role === 'crewmate');
  cpuCrew.personality = 'detective';
  const cpuImp = st.players.find((p) => p.isCpu && p.role === 'impostor');

  placeInRoom(human, 'reactor', 0, 0);
  placeInRoom(cpuCrew, 'reactor', 25, 0);
  st.elapsedRoundSec = 14;
  Deduction.recordTickObservations(st, 14, 1.0);

  st.meetingCount = 1;
  st.phase = 'meeting';
  st.meeting = { number: 1, subPhase: 'discuss', timer: 20, messages: [], votes: {} };
  st.meetingBrain = Deduction.createMeetingBrain(st, { callerId: human.id, reason: 'emergency' });

  // Human asks impostor CPU where they were twice -> sweating tell triggers!
  const q1 = Deduction.processHumanStatement(st, st.meetingBrain, human.id, { kind: 'ask_where', targetId: cpuImp.id });
  assert(q1 && q1.tag === 'question');
  st.meetingBrain.pendingReplies[0].delayRemaining = 0;
  const r1 = Deduction.generateNextCpuMessage(st, st.meetingBrain);
  assert(r1 && r1.senderId === cpuImp.id);
  assert(st.meetingBrain.sweatingIds[cpuImp.id], 'Easy impostor sweats when pressed');

  // Human impostor lies about being in weapons when observed in reactor
  const lieHuman = Deduction.processHumanStatement(st, st.meetingBrain, human.id, { kind: 'claim_location', roomId: 'weapons' });
  assert(lieHuman && lieHuman.tag === 'alibi');
  assert(st.lieLog.some((l) => l.speakerId === human.id && l.claimedRoom === 'weapons'), 'Human impostor lie recorded in lieLog');
  assert(st.meetingBrain.contradictions.some((c) => c.suspectId === human.id && c.witnessId === cpuCrew.id), 'Crew CPU caught human lie');
  console.log('✓ Human one-tap question sweating & human impostor lie detection');
}

function testCpuCallerSpeaksFirst() {
  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2, difficulty: 'normal' });
  st.phase = 'playing';

  // Even if another CPU witnessed a crime, callerCpu must speak FIRST!
  const callerCpu = st.players.find((p) => p.isCpu && p.role === 'crewmate');
  const otherDetective = st.players.find((p) => p.isCpu && p.role === 'crewmate' && p.id !== callerCpu.id);
  const imp = st.players.find((p) => p.role === 'impostor');
  placeInRoom(otherDetective, 'reactor', 0, 0);
  placeInRoom(imp, 'reactor', 10, 0);
  Deduction.recordImmediateWitnessEvent(st, 'vent', imp.id, 'reactor', 5);

  const brain = Deduction.createMeetingBrain(st, {
    callerId: callerCpu.id,
    reason: 'body',
    bodyRoomId: 'storage',
    victimId: st.players[0].id
  });
  const firstMsg = Deduction.generateNextCpuMessage(st, brain);
  assert(firstMsg && firstMsg.senderId === callerCpu.id, 'CPU caller always speaks first');
  assert.strictEqual(firstMsg.isCallerOpening, true, 'First message flagged as caller opening');
  console.log('✓ CPU caller always speaks first with opening reason');
}

function testNonSniperCleanRoundBalance() {
  let nonImpostorOrSkipMeetings = 0;
  const RUNS = 20;

  for (let run = 0; run < RUNS; run++) {
    const st = Engine.createLobbyState('パパ', 'japan');
    Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2, difficulty: 'normal', humanRoleMode: 'crew_only' });
    st.phase = 'playing';

    // Simulate everyone standing/walking cleanly in cafeteria & medbay (NO crimes!)
    for (let i = 0; i < st.players.length; i++) {
      placeInRoom(st.players[i], i % 2 === 0 ? 'cafeteria' : 'medbay', (i % 3) * 15, 0);
    }
    st.elapsedRoundSec = 6;
    Deduction.recordTickObservations(st, 6, 1.0);

    st.meetingCount = 1;
    const caller = st.players[1];
    const brain = Deduction.createMeetingBrain(st, { callerId: caller.id, reason: 'emergency' });
    st.meetingBrain = brain;
    brain.callerMustSpeakFirst = false;

    for (let k = 0; k < 12; k++) {
      const msg = Deduction.generateNextCpuMessage(st, brain);
      if (!msg) break;
    }

    const tally = { skip: 0 };
    for (const p of st.players) {
      if (!p.isCpu) continue;
      const v = Deduction.decideCpuVote(st, brain, p.id);
      tally[v] = (tally[v] || 0) + 1;
    }

    // Find top vote getter (or tie/skip)
    let topId = 'skip';
    let topCnt = -1;
    let tie = false;
    for (const [k, cnt] of Object.entries(tally)) {
      if (cnt > topCnt) { topCnt = cnt; topId = k; tie = false; }
      else if (cnt === topCnt) { tie = true; }
    }
    const topPlayer = st.playersById[topId];
    if (tie || topId === 'skip' || (topPlayer && topPlayer.role !== 'impostor')) {
      nonImpostorOrSkipMeetings++;
    }
  }

  // Must NOT be 100% sniper accuracy on impostors in clean rounds!
  assert(nonImpostorOrSkipMeetings >= 8, `Expected realistic misses/skips in clean rounds, got ${nonImpostorOrSkipMeetings}/${RUNS}`);

  // Meanwhile, a direct eyewitness of kill/vent still votes the culprit!
  const st2 = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st2, { totalPlayers: 10, impostorCount: 2, difficulty: 'normal' });
  st2.phase = 'playing';
  const witness = st2.players.find((p) => p.isCpu && p.role === 'crewmate');
  const killer = st2.players.find((p) => p.role === 'impostor');
  placeInRoom(witness, 'electrical', 0, 0);
  placeInRoom(killer, 'electrical', 20, 0);
  Deduction.recordImmediateWitnessEvent(st2, 'kill', killer.id, 'electrical', 10);
  const b2 = Deduction.createMeetingBrain(st2, { callerId: witness.id, reason: 'emergency' });
  assert.strictEqual(Deduction.decideCpuVote(st2, b2, witness.id), killer.id, 'Direct kill eyewitness votes culprit');

  console.log(`✓ Non-sniper clean round balance (${nonImpostorOrSkipMeetings}/${RUNS} skip/miss) & direct witness accuracy`);
}

function testVentStealthWhileInsideVent() {
  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2, difficulty: 'normal' });
  st.phase = 'playing';

  const imp = st.players.find((p) => p.role === 'impostor');
  const obs = st.players.find((p) => p.role === 'crewmate' && p.isCpu);

  // Put everyone else in navigation far from medbay & electrical
  for (const p of st.players) {
    if (p.id !== imp.id && p.id !== obs.id) {
      placeInRoom(p, 'navigation', 0, 0);
    }
  }

  // Imp enters v_med alone; obs stands right next to destination v_elec
  const vMed = MapMod.VENT_MAP.v_med;
  const vElec = MapMod.VENT_MAP.v_elec;
  imp.x = vMed.x;
  imp.y = vMed.y;
  obs.x = vElec.x + 25;
  obs.y = vElec.y;

  st.elapsedRoundSec = 5;
  assert.strictEqual(Engine.tryVent(st, imp.id, vMed.id), true, 'Impostor enters medbay vent');
  assert.strictEqual(imp.inVent, true);

  // Hop underground to electrical WITHOUT exiting!
  st.elapsedRoundSec = 7;
  assert.strictEqual(Engine.tryVent(st, imp.id, vElec.id), true, 'Impostor hops to electrical vent');
  assert.strictEqual(imp.inVent, true);

  // Multiple observation ticks while imp stays hidden inside v_elec right next to obs
  Deduction.recordTickObservations(st, 8, 1.0);
  Deduction.recordTickObservations(st, 10, 1.0);
  Deduction.recordTickObservations(st, 12, 1.0);

  const obsSightingsBeforeExit = (obs.memory && obs.memory.sightings || []).filter((s) => s.targetId === imp.id);
  assert.strictEqual(obsSightingsBeforeExit.length, 0, 'Observer must NOT see impostor while still hidden inside destination vent');
  const impTruthRooms = (st.worldTruth.roomHistory[imp.id] || []).map((r) => r.roomId);
  assert(!impTruthRooms.includes('electrical'), 'Hidden underground vent room must not leak into surface roomHistory');

  // Now impostor actually EXITS electrical vent in front of obs -> obs witnesses the vent exit!
  st.elapsedRoundSec = 13;
  assert.strictEqual(Engine.tryVent(st, imp.id, null), true, 'Impostor exits electrical vent');
  assert.strictEqual(imp.inVent, false);
  const obsSightingsAfterExit = (obs.memory && obs.memory.sightings || []).filter((s) => s.targetId === imp.id && s.kind === 'vent');
  assert(obsSightingsAfterExit.length >= 1, 'Observer witnesses impostor once they actually exit the vent');
  console.log('✓ Underground vent movement stays unseen until actual vent exit');
}

function testTapQuickChatLogicalReactionsAndAntiSpam() {
  const st = Engine.createLobbyState('パパ', 'japan');
  Engine.startMatch(st, { totalPlayers: 10, impostorCount: 2, humanRoleMode: 'crew_only', difficulty: 'normal' });
  st.phase = 'playing';

  const human = st.players[0];
  const crews = st.players.filter((p) => p.isCpu && p.role === 'crewmate');
  const imp = st.players.find((p) => p.isCpu && p.role === 'impostor');
  const target = crews[0];
  const obsEast = crews[1];
  const obsCafe = crews[2];
  obsEast.personality = 'detective';
  obsCafe.personality = 'cautious';

  // Place obsCafe with human in cafeteria, and obsEast with imp in weapons (East of cafeteria!)
  placeInRoom(human, 'cafeteria', 0, 0);
  placeInRoom(obsCafe, 'cafeteria', 25, 0);
  placeInRoom(imp, 'weapons', 0, 0);
  placeInRoom(obsEast, 'weapons', 25, 0);
  placeInRoom(target, 'storage', 0, 0);
  st.elapsedRoundSec = 10;
  Deduction.recordTickObservations(st, 10, 1.0);

  const cafe = MapMod.ROOM_MAP.cafeteria.center;
  const brain = Deduction.createMeetingBrain(st, {
    callerId: human.id,
    reason: 'body',
    bodyRoomId: 'cafeteria',
    bodyX: cafe.x,
    bodyY: cafe.y,
    victimId: crews[3].id
  });

  // 1. Bare unsupported 'claim_suspect' -> asks for evidence, low suspicion, CANNOT spam!
  const s1 = Deduction.processHumanStatement(st, brain, human.id, { kind: 'claim_suspect', targetId: target.id });
  assert(s1 && s1.tag === 'suspect', 'First bare suspect claim posts');
  assert(!brain.publicAccused[target.id], 'Bare unsupported suspect claim must NOT set publicAccused');
  assert(brain.suspicion[obsEast.id][target.id] <= 0.5, 'Bare suspect gives only tiny suspicion without evidence');

  // Repeating identical claim_suspect MUST be blocked (returns null) and NOT stack suspicion!
  const sDup = Deduction.processHumanStatement(st, brain, human.id, { kind: 'claim_suspect', targetId: target.id });
  assert.strictEqual(sDup, null, 'Duplicate suspect spam in same meeting is blocked');
  assert(brain.suspicion[obsEast.id][target.id] <= 0.5, 'Blocked spam does not increase suspicion');

  // First pending reply should be a logical CPU asking for concrete evidence!
  const askEvReply = Deduction.generateNextCpuMessage(st, brain);
  assert(askEvReply && askEvReply.text.indexOf('根拠') !== -1, 'CPU asks for concrete reasoning on unsupported accusation: ' + (askEvReply && askEvReply.text));
  // Drain target's defense reply
  Deduction.generateNextCpuMessage(st, brain);

  // Crewmates do NOT dogpile votes onto target without logical evidence
  let votesOnTarget = 0;
  for (const c of crews) {
    if (c.id === target.id) continue;
    if (Deduction.decideCpuVote(st, brain, c.id) === target.id) votesOnTarget++;
  }
  assert(votesOnTarget <= 1, `Crew must not dogpile unsupported suspect (got ${votesOnTarget} votes)`);

  // 2. Human route claim ('cafeteria' -> 'electrical') gets corroborated by obsCafe who saw human in cafeteria!
  const rt = Deduction.processHumanStatement(st, brain, human.id, { kind: 'claim_route', fromRoomId: 'cafeteria', toRoomId: 'electrical' });
  assert(rt && rt.text.indexOf('カフェテリア を通って 電気室') !== -1, 'Route claim formats from -> to clearly');
  const rtReply = Deduction.generateNextCpuMessage(st, brain);
  assert(rtReply && rtReply.senderId === obsCafe.id && rtReply.tag === 'vouch', 'Observer in route room corroborates human route');

  // 3. Geometric direction sighting: imp fled RIGHT (East) from cafeteria -> obsEast saw imp in weapons (East)!
  const dirMsg = Deduction.processHumanStatement(st, brain, human.id, { kind: 'claim_saw_direction', targetId: imp.id, direction: 'right', fleeing: true });
  assert(dirMsg && dirMsg.text.indexOf('右（東）方向') !== -1, 'Direction sighting message mentions direction');
  const dirReply = Deduction.generateNextCpuMessage(st, brain);
  assert(dirReply && dirReply.senderId === obsEast.id && dirReply.text.indexOf('武器庫') !== -1, 'CPU in East room correlates fleeing direction with sighting');
  Deduction.generateNextCpuMessage(st, brain); // drain imp defense

  // 4. Fleeing-toward-room near reported body ('weapons') -> obsEast corroborates exact destination!
  delete brain.alibiClaims[imp.id];
  const fleeTo = Deduction.processHumanStatement(st, brain, human.id, { kind: 'claim_saw_flee_to', targetId: imp.id, roomId: 'weapons' });
  assert(fleeTo && fleeTo.text.indexOf('武器庫 に向かって走り去るのとすれ違った') !== -1, 'Flee-to-room message matches body-nearby phrasing');
  const fleeToReply = Deduction.generateNextCpuMessage(st, brain);
  assert(fleeToReply && fleeToReply.senderId === obsEast.id && fleeToReply.tag === 'suspect', 'CPU in destination room corroborates flee-to sighting');
  Deduction.generateNextCpuMessage(st, brain); // drain imp defense

  // 5. Sighting contradicting existing alibi claim -> records contradiction & detective calls it out!
  Deduction.registerAlibiClaim(st, brain, imp.id, 'storage', null, true, 'fake_alibi', 'ストレージにいたよ', '武器庫');
  const sawMsg = Deduction.processHumanStatement(st, brain, human.id, { kind: 'claim_saw_at', targetId: imp.id, roomId: 'weapons' });
  assert(sawMsg && sawMsg.text.indexOf('武器庫') !== -1, 'Sighting-at-room message formats cleanly');
  assert(brain.contradictions.some((c) => c.suspectId === imp.id && c.claimedRoom === 'storage' && c.seenRoom === 'weapons'), 'Human sighting flags alibi contradiction');
  const contrReply = Deduction.generateNextCpuMessage(st, brain);
  assert(contrReply && contrReply.tag === 'contradiction', 'Logical crewmate calls out contradiction from human sighting');
  Deduction.generateNextCpuMessage(st, brain); // drain imp defense

  console.log('✓ Anti-spam, evidence-gated voting, route/direction/sighting logical CPU reactions verified');
}

function withFixedRandom(val, fn) {
  const orig = Math.random;
  Math.random = () => val;
  try {
    return fn();
  } finally {
    Math.random = orig;
  }
}

function testCountryLanguageModeAndFallback() {
  const Data = require('../js/data.js');
  const Lang = require('../js/languages.js');
  const st = Engine.createLobbyState('プレイヤー1', 'poland');
  Engine.startMatch(st, { ...Data.DEFAULT_SETTINGS, languageMode: 'country', gracePeriodSec: 0, easyJapanese: false });

  // Assign deterministic countries (unique slots 0..9)
  const fixedCountries = ['poland', 'usa', 'turkey_ball', 'swiss_ball', 'japan'];
  const restCountries = Data.COUNTRIES.map((c) => c.id).filter((id) => fixedCountries.indexOf(id) === -1);
  for (let i = 0; i < st.players.length; i++) {
    const p = st.players[i];
    p.countryId = i < fixedCountries.length ? fixedCountries[i] : restCountries[i - fixedCountries.length];
    p.role = (i === 1) ? 'impostor' : 'crewmate';
    p.alive = true;
    p.isCpu = (i !== 0);
  }

  // Set up caller opening from turkey_ball
  const victim = st.players[6];
  victim.alive = false;
  const brain = Deduction.createMeetingBrain(st, {
    callerId: st.players[2].id,
    reason: 'body',
    bodyRoomId: 'cafeteria',
    bodyInCorridor: true,
    bodyLocationLabel: 'カフェテリアと武器庫の間の通路',
    bodyLocationKana: 'カフェテリアとぶきこのあいだのろうか',
    victimId: victim.id
  });
  st.meetingBrain = brain;
  st.meetingCount = 1;
  brain.meetingNo = 1;

  // 1. CPU caller opening from turkey_ball rolls Kurdish (85.11..97.08%)
  const callerMsg = withFixedRandom(0.90, () => Deduction.generateNextCpuMessage(st, brain));
  assert(callerMsg && callerMsg.langCode === 'ku', 'Caller msg should roll ku');
  assert(st.players[2].spokenLang.code === 'ku', 'sender.spokenLang synced with rolled ku');
  assert(callerMsg.speechLang === 'ku-TR' && callerMsg.fallbackSpeechLang === 'tr-TR', 'Kurdish speechLang & fallback set');
  assert(callerMsg.jaText && callerMsg.jaText.indexOf('カフェテリアと武器庫の間の通路') !== -1, 'jaText retains exact Japanese corridor label');
  assert(callerMsg.text !== callerMsg.jaText, 'Native Kurdish text differs from Japanese jaText');

  // 2. Human (Poland -> pl, 0..96.03%) quick-chat claim_route
  const polMsg = withFixedRandom(0.0, () => Deduction.processHumanStatement(st, brain, st.players[0].id, {
    kind: 'claim_route',
    fromRoomId: 'cafeteria',
    toRoomId: 'weapons'
  }));
  assert(polMsg && polMsg.langCode === 'pl' && polMsg.speechLang === 'pl-PL', 'Poland quick-chat localized to Polish');
  assert(polMsg.jaText && polMsg.jaText.indexOf('カフェテリア') !== -1, 'Poland jaText kept');
  assert(polMsg.text !== polMsg.jaText, 'Poland text rendered in Polish');

  // 3. swiss_ball rolls Romansh (last 0.4%, 99.6..100%)
  const swiss = st.players[3];
  swiss.memory = { roomTrail: [{ roomId: 'weapons', t: 10 }], sightings: [{ targetId: st.players[0].id, kind: 'walking', roomId: 'weapons', t: 10 }] };
  const rmMsg = withFixedRandom(0.998, () => Deduction.processHumanStatement(st, brain, swiss.id, { kind: 'claim_location', roomId: 'weapons' }));
  assert(rmMsg && rmMsg.langCode === 'rm' && rmMsg.langPct === 0.4, 'Romansh rare language preserved');
  assert(swiss.spokenLang.code === 'rm', 'swiss spokenLang updated to rm');
  assert(rmMsg.jaText && rmMsg.text !== rmMsg.jaText, 'Romansh text localized with jaText subtitle');

  // 4. Japanese character rolls Japanese (0..98.33%) without redundant jaText
  const jaMsg = withFixedRandom(0.0, () => Deduction.processHumanStatement(st, brain, st.players[4].id, { kind: 'skip_suggest' }));
  assert(jaMsg && jaMsg.langCode === 'ja' && !jaMsg.jaText && jaMsg.speechLang === 'ja-JP', 'Japanese speaker stays Japanese when ja rolled');

  // 5. Impostor (usa -> es, 77..91%) lie recorded with claimedNativeText in lieLog
  const usaImp = st.players[1];
  usaImp.x = MapMod.ROOMS.find((r) => r.id === 'electrical').x;
  usaImp.y = MapMod.ROOMS.find((r) => r.id === 'electrical').y;
  st.lieLog = [];
  const esLieMsg = withFixedRandom(0.80, () => Deduction.processHumanStatement(st, brain, usaImp.id, { kind: 'claim_location', roomId: 'navigation' }));
  assert(esLieMsg && esLieMsg.langCode === 'es' && esLieMsg.speechLang === 'es-ES', 'USA impostor localized to Spanish');
  assert(st.lieLog.length >= 1, 'Impostor lie logged');
  const logged = st.lieLog[st.lieLog.length - 1];
  assert(logged.claimedNativeText === esLieMsg.text && logged.claimedText === esLieMsg.jaText, 'lieLog stores claimedNativeText alongside Japanese claimedText');

  // 6. Per-utterance re-roll with real Math.random in the SAME meeting
  const usaValid = Lang.getCountryTable('usa').map((e) => e.code);
  const usaSeen = new Set();
  for (let i = 0; i < 40; i++) {
    brain.pendingReplies = [];
    const m = Deduction.processHumanStatement(st, brain, usaImp.id, { kind: 'ask_where', targetId: st.players[0].id });
    assert(m && usaValid.indexOf(m.langCode) !== -1, 'USA utterance rolled valid country language: ' + (m && m.langCode));
    assert.strictEqual(usaImp.spokenLang.code, m.langCode, 'USA spokenLang synced to utterance langCode');
    usaSeen.add(m.langCode);
  }
  assert(usaSeen.size >= 2, 'USA should speak >= 2 distinct languages across 40 utterances in same meeting, got ' + Array.from(usaSeen).join(','));

  const swissValid = Lang.getCountryTable('swiss_ball').map((e) => e.code);
  const swissSeen = new Set();
  for (let i = 0; i < 40; i++) {
    brain.pendingReplies = [];
    Deduction.processHumanStatement(st, brain, usaImp.id, { kind: 'ask_where', targetId: swiss.id });
    const reply = Deduction.generateNextCpuMessage(st, brain);
    assert(reply && reply.senderId === swiss.id, 'Swiss CPU should reply to ask_where');
    assert(swissValid.indexOf(reply.langCode) !== -1, 'Swiss CPU reply rolled valid country language: ' + reply.langCode);
    assert.strictEqual(swiss.spokenLang.code, reply.langCode, 'Swiss spokenLang synced to CPU reply langCode');
    swissSeen.add(reply.langCode);
  }
  assert(swissSeen.size >= 2, 'Swiss CPU should speak >= 2 distinct languages across 40 replies in same meeting, got ' + Array.from(swissSeen).join(','));

  const jpValid = ['ja', 'zh', 'vi', 'ko'];
  for (let i = 0; i < 20; i++) {
    brain.pendingReplies = [];
    const jm = Deduction.processHumanStatement(st, brain, st.players[4].id, { kind: 'ask_where', targetId: st.players[0].id });
    assert(jm && jpValid.indexOf(jm.langCode) !== -1, 'Japan utterance must be in ja/zh/vi/ko, got ' + (jm && jm.langCode));
    assert.strictEqual(st.players[4].spokenLang.code, jm.langCode, 'Japan spokenLang synced');
  }

  // 7. Custom free text stays verbatim (no l10n overwrite and no foreign langCode tag)
  const freeMsg = Deduction.processHumanStatement(st, brain, st.players[0].id, { kind: 'custom_text', text: 'カスタム日本語テスト' });
  assert(freeMsg && freeMsg.text === 'カスタム日本語テスト' && !freeMsg.jaText && !freeMsg.langCode, 'custom_text stays verbatim without random language tag');

  // 8. Added countries: China (zh / zh_tw), Russia (ru / tt / kbd), North Korea (ko_kp / zh)
  const chinaP = st.players[7];
  const russiaP = st.players[8];
  const nkP = st.players[9];
  chinaP.countryId = 'china_ball'; chinaP.role = 'crewmate'; chinaP.alive = true;
  russiaP.countryId = 'russia'; russiaP.role = 'crewmate'; russiaP.alive = true;
  nkP.countryId = 'north_korea'; nkP.role = 'crewmate'; nkP.alive = true;

  brain.pendingReplies = [];
  const zhMsg = withFixedRandom(0.0, () => Deduction.processHumanStatement(st, brain, chinaP.id, { kind: 'ask_where', targetId: st.players[0].id }));
  assert(zhMsg && zhMsg.langCode === 'zh' && zhMsg.jaText && zhMsg.text && zhMsg.text !== zhMsg.jaText, 'China rolls zh');
  brain.pendingReplies = [];
  const zhTwMsg = withFixedRandom(0.996, () => Deduction.processHumanStatement(st, brain, chinaP.id, { kind: 'ask_where', targetId: st.players[1].id }));
  assert(zhTwMsg && zhTwMsg.langCode === 'zh_tw' && zhTwMsg.jaText && zhTwMsg.text && zhTwMsg.text !== zhTwMsg.jaText, 'China rolls zh_tw');

  brain.pendingReplies = [];
  const ruMsg = withFixedRandom(0.0, () => Deduction.processHumanStatement(st, brain, russiaP.id, { kind: 'ask_where', targetId: st.players[0].id }));
  assert(ruMsg && ruMsg.langCode === 'ru' && ruMsg.jaText && ruMsg.text && ruMsg.text !== ruMsg.jaText, 'Russia rolls ru');
  brain.pendingReplies = [];
  const ttMsg = withFixedRandom(0.94, () => Deduction.processHumanStatement(st, brain, russiaP.id, { kind: 'ask_where', targetId: st.players[1].id }));
  assert(ttMsg && ttMsg.langCode === 'tt' && ttMsg.jaText && ttMsg.text && ttMsg.text !== ttMsg.jaText, 'Russia rolls tt');
  brain.pendingReplies = [];
  const kbdMsg = withFixedRandom(0.998, () => Deduction.processHumanStatement(st, brain, russiaP.id, { kind: 'ask_where', targetId: st.players[2].id }));
  assert(kbdMsg && kbdMsg.langCode === 'kbd' && kbdMsg.jaText && kbdMsg.text && kbdMsg.text !== kbdMsg.jaText, 'Russia rolls kbd');

  brain.pendingReplies = [];
  const kpMsg = withFixedRandom(0.0, () => Deduction.processHumanStatement(st, brain, nkP.id, { kind: 'ask_where', targetId: st.players[0].id }));
  assert(kpMsg && kpMsg.langCode === 'ko_kp' && kpMsg.jaText && kpMsg.text && kpMsg.text !== kpMsg.jaText, 'North Korea rolls ko_kp');
  brain.pendingReplies = [];
  const kpZhMsg = withFixedRandom(0.999, () => Deduction.processHumanStatement(st, brain, nkP.id, { kind: 'ask_where', targetId: st.players[1].id }));
  assert(kpZhMsg && kpZhMsg.langCode === 'zh' && kpZhMsg.jaText && kpZhMsg.text && kpZhMsg.text !== kpZhMsg.jaText, 'North Korea rolls zh');

  // 9. Added countries: Mexico (es_mx / nah / yua / tzh) and Canada (en / fr_ca / zh / pa / yue / es / ca_indig)
  const mxP = st.players[7];
  const caP = st.players[8];
  mxP.countryId = 'mexico_ball'; mxP.role = 'crewmate'; mxP.alive = true;
  caP.countryId = 'canada_ball'; caP.role = 'crewmate'; caP.alive = true;

  const mxCases = [
    [0.0, 'es_mx'],
    [0.98, 'nah'],
    [0.99, 'yua'],
    [0.998, 'tzh']
  ];
  for (let i = 0; i < mxCases.length; i++) {
    brain.humanStatementKeys = {};
    brain.pendingReplies = [];
    const [rv, expected] = mxCases[i];
    const m = withFixedRandom(rv, () => Deduction.processHumanStatement(st, brain, mxP.id, { kind: 'ask_where', targetId: st.players[0].id }));
    assert(m && m.langCode === expected && m.jaText && m.text && m.text !== m.jaText, `Mexico rolls ${expected} at rng=${rv} (got ${m && m.langCode})`);
  }

  const caCases = [
    [0.0, 'en'],
    [0.80, 'fr_ca'],
    [0.935, 'zh'],
    [0.955, 'pa'],
    [0.97, 'yue'],
    [0.985, 'es'],
    [0.998, 'ca_indig']
  ];
  for (let i = 0; i < caCases.length; i++) {
    brain.humanStatementKeys = {};
    brain.pendingReplies = [];
    const [rv, expected] = caCases[i];
    const m = withFixedRandom(rv, () => Deduction.processHumanStatement(st, brain, caP.id, { kind: 'ask_where', targetId: st.players[0].id }));
    assert(m && m.langCode === expected && m.jaText && m.text && m.text !== m.jaText, `Canada rolls ${expected} at rng=${rv} (got ${m && m.langCode})`);
  }

  // 10. Added countries: Egypt, Saudi Arabia, and Iran (with RTL flags)
  const egP = st.players[7];
  const saP = st.players[8];
  const irP = st.players[9];
  egP.countryId = 'egypt_ball'; egP.role = 'crewmate'; egP.alive = true;
  saP.countryId = 'saudi_ball'; saP.role = 'crewmate'; saP.alive = true;
  irP.countryId = 'iran_ball'; irP.role = 'crewmate'; irP.alive = true;

  const egCases = [
    [0.0, 'ar_eg', true],
    [0.95, 'en', false],
    [0.995, 'fr', false],
    [0.9988, 'fia', false],
    [0.9995, 'rmt', false],
    [0.9999, 'bej', false],
    [0.99999, 'siz', false]
  ];
  for (let i = 0; i < egCases.length; i++) {
    brain.humanStatementKeys = {};
    brain.pendingReplies = [];
    const [rv, expected, expRtl] = egCases[i];
    const m = withFixedRandom(rv, () => Deduction.processHumanStatement(st, brain, egP.id, { kind: 'ask_where', targetId: st.players[0].id }));
    assert(m && m.langCode === expected && m.jaText && m.text && m.text !== m.jaText, `Egypt rolls ${expected} at rng=${rv} (got ${m && m.langCode})`);
    assert.strictEqual(!!egP.spokenLang.rtl, expRtl, `Egypt ${expected} rtl=${expRtl}`);
  }

  const saCases = [
    [0.0, 'ar'],
    [0.81, 'bn'],
    [0.88, 'hi'],
    [0.93, 'ur'],
    [0.97, 'tl'],
    [0.99, 'ne'],
    [0.998, 'id']
  ];
  for (let i = 0; i < saCases.length; i++) {
    brain.humanStatementKeys = {};
    brain.pendingReplies = [];
    const [rv, expected] = saCases[i];
    const m = withFixedRandom(rv, () => Deduction.processHumanStatement(st, brain, saP.id, { kind: 'ask_where', targetId: st.players[0].id }));
    assert(m && m.langCode === expected && m.jaText && m.text && m.text !== m.jaText, `Saudi rolls ${expected} at rng=${rv} (got ${m && m.langCode})`);
  }

  const irCases = [
    [0.0, 'fa', true],
    [0.78, 'az', false],
    [0.88, 'ku', false],
    [0.935, 'glk', true],
    [0.965, 'mzn', true],
    [0.995, 'ar', true]
  ];
  for (let i = 0; i < irCases.length; i++) {
    brain.humanStatementKeys = {};
    brain.pendingReplies = [];
    const [rv, expected, expRtl] = irCases[i];
    const m = withFixedRandom(rv, () => Deduction.processHumanStatement(st, brain, irP.id, { kind: 'ask_where', targetId: st.players[0].id }));
    assert(m && m.langCode === expected && m.jaText && m.text && m.text !== m.jaText, `Iran rolls ${expected} at rng=${rv} (got ${m && m.langCode})`);
    assert.strictEqual(!!irP.spokenLang.rtl, expRtl, `Iran ${expected} rtl=${expRtl}`);
  }

  // 10b. Added country: Mongolia (all 7 entries, LTR Cyrillic/CJK)
  const mnP = st.players[6];
  mnP.countryId = 'mongolia_ball'; mnP.role = 'crewmate'; mnP.alive = true;
  const mnCases = [
    [0.0, 'mn'],
    [0.93, 'kk'],
    [0.96, 'xal'],
    [0.975, 'bua'],
    [0.987, 'tyv'],
    [0.992, 'zh'],
    [0.998, 'ru']
  ];
  for (let i = 0; i < mnCases.length; i++) {
    brain.humanStatementKeys = {};
    brain.pendingReplies = [];
    const [rv, expected] = mnCases[i];
    const m = withFixedRandom(rv, () => Deduction.processHumanStatement(st, brain, mnP.id, { kind: 'ask_where', targetId: st.players[0].id }));
    assert(m && m.langCode === expected && m.jaText && m.text && m.text !== m.jaText, `Mongolia rolls ${expected} at rng=${rv} (got ${m && m.langCode})`);
    assert.strictEqual(!!mnP.spokenLang.rtl, false, `Mongolia ${expected} rtl=false`);
  }

  // 10c. Added country: Palau (all 8 entries, LTR)
  const pwP = st.players[5];
  pwP.countryId = 'palau_ball'; pwP.role = 'crewmate'; pwP.alive = true;
  const pwCases = [
    [0.0, 'pau'],
    [0.70, 'en'],
    [0.88, 'tl'],
    [0.955, 'ja'],
    [0.975, 'zh'],
    [0.985, 'sov'],
    [0.991, 'tox'],
    [0.997, 'yap']
  ];
  for (let i = 0; i < pwCases.length; i++) {
    brain.humanStatementKeys = {};
    brain.pendingReplies = [];
    const [rv, expected] = pwCases[i];
    const m = withFixedRandom(rv, () => Deduction.processHumanStatement(st, brain, pwP.id, { kind: 'ask_where', targetId: st.players[0].id }));
    if (expected === 'ja') {
      assert(m && m.langCode === 'ja' && m.text, `Palau rolls ja at rng=${rv} (got ${m && m.langCode})`);
    } else {
      assert(m && m.langCode === expected && m.jaText && m.text && m.text !== m.jaText, `Palau rolls ${expected} at rng=${rv} (got ${m && m.langCode})`);
    }
    assert.strictEqual(!!pwP.spokenLang.rtl, false, `Palau ${expected} rtl=false`);
  }

  // 10d. Added country: UAE (all 10 entries, mixed RTL/LTR)
  const aeP = st.players[4];
  aeP.countryId = 'uae_ball'; aeP.role = 'crewmate'; aeP.alive = true;
  const aeCases = [
    [0.0, 'ar', true],
    [0.30, 'hi', false],
    [0.45, 'ml', false],
    [0.58, 'ta', false],
    [0.67, 'ur', true],
    [0.73, 'pa', false],
    [0.79, 'ps', true],
    [0.85, 'bn', false],
    [0.92, 'tl', false],
    [0.98, 'fa', true]
  ];
  for (let i = 0; i < aeCases.length; i++) {
    brain.humanStatementKeys = {};
    brain.pendingReplies = [];
    const [rv, expected, expRtl] = aeCases[i];
    const m = withFixedRandom(rv, () => Deduction.processHumanStatement(st, brain, aeP.id, { kind: 'ask_where', targetId: st.players[0].id }));
    assert(m && m.langCode === expected && m.jaText && m.text && m.text !== m.jaText, `UAE rolls ${expected} at rng=${rv} (got ${m && m.langCode})`);
    assert.strictEqual(!!aeP.spokenLang.rtl, expRtl, `UAE ${expected} rtl=${expRtl}`);
  }

  // 10e. Added country: Singapore (all 5 entries, LTR)
  const sgP = st.players[3];
  sgP.countryId = 'singapore_ball'; sgP.role = 'crewmate'; sgP.alive = true;
  const sgCases = [
    [0.0, 'en'],
    [0.70, 'zh'],
    [0.90, 'ms'],
    [0.95, 'nan'],
    [0.99, 'ta']
  ];
  for (let i = 0; i < sgCases.length; i++) {
    brain.humanStatementKeys = {};
    brain.pendingReplies = [];
    const [rv, expected] = sgCases[i];
    const m = withFixedRandom(rv, () => Deduction.processHumanStatement(st, brain, sgP.id, { kind: 'ask_where', targetId: st.players[0].id }));
    assert(m && m.langCode === expected && m.jaText && m.text && m.text !== m.jaText, `Singapore rolls ${expected} at rng=${rv} (got ${m && m.langCode})`);
    assert.strictEqual(!!sgP.spokenLang.rtl, false, `Singapore ${expected} rtl=false`);
  }

  // 10f. Added countries: Philippines (14 entries, all LTR) & Finland (13 entries, 100.5% normalized, ar/fa RTL)
  const phP = st.players[2];
  phP.countryId = 'philippines_ball'; phP.role = 'crewmate'; phP.alive = true;
  const phCases = [
    [0.0, 'tl'],
    [0.45, 'vis'],
    [0.60, 'hil'],
    [0.67, 'ilo'],
    [0.74, 'ceb'],
    [0.79, 'bcl'],
    [0.825, 'boh'],
    [0.855, 'tsg'],
    [0.88, 'mrw'],
    [0.91, 'cbk'],
    [0.935, 'war'],
    [0.96, 'pam'],
    [0.98, 'mdh'],
    [0.995, 'pag']
  ];
  for (let i = 0; i < phCases.length; i++) {
    brain.humanStatementKeys = {};
    brain.pendingReplies = [];
    const [rv, expected] = phCases[i];
    const m = withFixedRandom(rv, () => Deduction.processHumanStatement(st, brain, phP.id, { kind: 'ask_where', targetId: st.players[0].id }));
    assert(m && m.langCode === expected && m.jaText && m.text && m.text !== m.jaText, `Philippines rolls ${expected} at rng=${rv} (got ${m && m.langCode})`);
    assert.strictEqual(!!phP.spokenLang.rtl, false, `Philippines ${expected} rtl=false`);
  }

  const fiP = st.players[1];
  fiP.countryId = 'finland_ball'; fiP.role = 'crewmate'; fiP.alive = true;
  const fiCases = [
    [0.0, 'fi', false],
    [0.90, 'sv', false],
    [0.93045, 'se', false],
    [0.94, 'ru', false],
    [0.953, 'et', false],
    [0.961, 'uk', false],
    [0.969, 'ar', true],
    [0.977, 'en', false],
    [0.983, 'so', false],
    [0.9875, 'fa', true],
    [0.9915, 'zh', false],
    [0.995, 'sq', false],
    [0.9985, 'ku', false]
  ];
  for (let i = 0; i < fiCases.length; i++) {
    brain.humanStatementKeys = {};
    brain.pendingReplies = [];
    const [rv, expected, expRtl] = fiCases[i];
    const m = withFixedRandom(rv, () => Deduction.processHumanStatement(st, brain, fiP.id, { kind: 'ask_where', targetId: st.players[0].id }));
    assert(m && m.langCode === expected && m.jaText && m.text && m.text !== m.jaText, `Finland rolls ${expected} at rng=${rv} (got ${m && m.langCode})`);
    assert.strictEqual(!!fiP.spokenLang.rtl, expRtl, `Finland ${expected} rtl=${expRtl}`);
  }

  // 10g. Added countries: Taiwan (3 LTR), Norway (11 w/ ar/ur RTL), Iceland (9 LTR), Netherlands (8 w/ ar RTL), Belgium (7 w/ ar RTL)
  const batch10g = [
    ['taiwan_ball', [['zh_tw', false], ['nan', false], ['hak', false]]],
    ['norway_ball', [['nb', false], ['nn', false], ['se', false], ['fkv', false], ['rom', false], ['pl', false], ['lt', false], ['sv', false], ['so', false], ['ar', true], ['ur', true]]],
    ['iceland_ball', [['is', false], ['pl', false], ['lt', false], ['uk', false], ['ro', false], ['tl', false], ['de', false], ['da', false], ['en', false]]],
    ['netherlands_ball', [['nl', false], ['en', false], ['de', false], ['fr', false], ['es', false], ['fy', false], ['nds', false], ['ar', true]]],
    ['belgium_ball', [['nl', false], ['fr', false], ['en', false], ['de', false], ['it', false], ['es', false], ['ar', true]]]
  ];
  for (let g = 0; g < batch10g.length; g++) {
    const [cid, expectedList] = batch10g[g];
    const pl = st.players[1];
    pl.countryId = cid; pl.role = 'crewmate'; pl.alive = true;
    const tbl = Lang.getCountryTable(cid);
    assert.strictEqual(tbl.length, expectedList.length, `${cid} table length mismatch`);
    const totalPct = tbl.reduce((acc, e) => acc + e.pct, 0);
    let cum = 0;
    for (let i = 0; i < tbl.length; i++) {
      const [expCode, expRtl] = expectedList[i];
      const rv = (cum + tbl[i].pct * 0.5) / totalPct;
      cum += tbl[i].pct;
      brain.humanStatementKeys = {};
      brain.pendingReplies = [];
      const m = withFixedRandom(rv, () => Deduction.processHumanStatement(st, brain, pl.id, { kind: 'ask_where', targetId: st.players[0].id }));
      assert(m && m.langCode === expCode && m.jaText && m.text && m.text !== m.jaText, `${cid} rolls ${expCode} at rng=${rv.toFixed(5)} (got ${m && m.langCode})`);
      assert.strictEqual(!!pl.spokenLang.rtl, expRtl, `${cid} ${expCode} rtl=${expRtl}`);
    }
  }

  // 11. Default ja mode produces plain Japanese without langCode/jaText
  st.settings.languageMode = 'ja';
  const jaModeMsg = Deduction.processHumanStatement(st, brain, st.players[0].id, { kind: 'skip_suggest' });
  assert(jaModeMsg && !jaModeMsg.langCode && !jaModeMsg.jaText && jaModeMsg.text.indexOf('スキップ') !== -1, 'Default ja mode unaffected');

  console.log('✓ Country language mode per-utterance re-roll, jaText, speechLang, lieLog, and ja fallback verified');
}

testCrewHonestyAndVisualTaskWitness();
testImpostorLiesContradictionAndLieLog();
testHumanQuickQuestionsAndHumanImpostorLie();
testCpuCallerSpeaksFirst();
testNonSniperCleanRoundBalance();
testVentStealthWhileInsideVent();
testTapQuickChatLogicalReactionsAndAntiSpam();
testCountryLanguageModeAndFallback();
console.log('ALL DEDUCTION TESTS PASSED!');
