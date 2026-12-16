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

testCrewHonestyAndVisualTaskWitness();
testImpostorLiesContradictionAndLieLog();
testHumanQuickQuestionsAndHumanImpostorLie();
testCpuCallerSpeaksFirst();
console.log('ALL DEDUCTION TESTS PASSED!');
