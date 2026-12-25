// Main Application Coordinator (Host Master Loop + Guest PeerJS Sync + PC/Touch Controls)
window.PBAmongApp = (function () {
  'use strict';

  var Data = window.PBAmongData;
  var MapMod = window.PBAmongMap;
  var Engine = window.PBAmongEngine;
  var Net = window.PBAmongNet;
  var Audio = window.PBAmongAudio;
  var Speech = window.PBAmongSpeech;
  var Tasks = window.PBAmongTasks;
  var Renderer = window.PBAmongRenderer;
  var UI = window.PBAmongUI;

  var isSolo = true;
  var hostState = null;       // Only exists when solo or host
  var viewSnapshot = null;    // Latest snapshot used for rendering (host or guest)
  var myPlayerId = 'p0';
  var myRole = 'crewmate';
  var myImpostorIds = [];
  var myCountryId = 'poland';
  var lastRenderedPhase = 'lobby';

  var keysDown = {};
  var joyVec = { dx: 0, dy: 0 };
  var lastInputSent = { dx: 0, dy: 0 };
  var activeModal = null;     // { kind, ... }
  var taskHandle = null;

  var localUiState = {
    stamps: {},
    quickTab: 'ask',
    quickTargetId: null,
    suspectTargetId: null,
    sightingTargetId: null,
    sightingPlaceKind: null,
    sightingRoomId: null,
    sightingDir: null,
    claimSubMode: 'route',
    claimFromRoomId: null,
    claimToRoomId: null,
    claimPartnerId: null,
    lastRenderedMeetingNo: 0,
    renderedMsgIds: {},
    spokenMsgIds: {},
    showAlibiMap: false,
    showJaTranslation: true
  };

  var lastFrameMs = 0;
  var netBroadcastAccum = 0;
  var modalLiveTimer = null;

  function getInputName() {
    var el = document.getElementById('input-player-name');
    return (el && el.value.trim()) ? el.value.trim().slice(0, 12) : 'プレイヤー1';
  }

  function readSettingsFromDom() {
    var cpuEl = document.getElementById('set-cpu-count');
    var cpuCount = cpuEl ? Number(cpuEl.value) : 9;
    var humansCount = hostState ? hostState.humans.length : 1;
    var counts = Engine.resolvePlayerCounts(humansCount, {
      cpuCount: cpuCount,
      impostorCount: Number(document.getElementById('set-impostors').value)
    });
    return Data.cloneSettings({
      cpuCount: counts.requestedCpu,
      totalPlayers: counts.total,
      difficulty: document.getElementById('set-difficulty').value,
      impostorCount: Number(document.getElementById('set-impostors').value),
      humanRoleMode: document.getElementById('set-human-role').value,
      gracePeriodSec: Number(document.getElementById('set-grace').value),
      tasksPerCrew: Number(document.getElementById('set-tasks').value),
      meetingDiscussSec: Number(document.getElementById('set-discuss').value),
      meetingVoteSec: Number(document.getElementById('set-vote').value),
      languageMode: document.getElementById('set-language-mode') ? document.getElementById('set-language-mode').value : 'ja',
      easyJapanese: document.getElementById('set-easy-jp').checked,
      confirmEjects: document.getElementById('set-confirm-eject').checked
    });
  }

  function syncSettingsToDom(settings) {
    if (!settings) return;
    var cpuEl = document.getElementById('set-cpu-count');
    if (cpuEl) cpuEl.value = String(settings.cpuCount !== undefined ? settings.cpuCount : 9);
    document.getElementById('set-difficulty').value = settings.difficulty;
    document.getElementById('set-impostors').value = String(settings.impostorCount);
    document.getElementById('set-human-role').value = settings.humanRoleMode;
    document.getElementById('set-grace').value = String(settings.gracePeriodSec);
    document.getElementById('set-tasks').value = String(settings.tasksPerCrew);
    document.getElementById('set-discuss').value = String(settings.meetingDiscussSec);
    document.getElementById('set-vote').value = String(settings.meetingVoteSec);
    var langEl = document.getElementById('set-language-mode');
    if (langEl) langEl.value = settings.languageMode || 'ja';
    document.getElementById('set-easy-jp').checked = !!settings.easyJapanese;
    document.getElementById('set-confirm-eject').checked = !!settings.confirmEjects;
  }

  function setSettingsDisabled(disabled) {
    var ids = ['set-cpu-count', 'set-difficulty', 'set-impostors', 'set-human-role', 'set-grace', 'set-tasks', 'set-discuss', 'set-vote', 'set-language-mode', 'set-easy-jp', 'set-confirm-eject', 'btn-start-match'];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) el.disabled = !!disabled;
    }
  }

  function enterLobbyRoomView(showInvite, roomCode) {
    document.getElementById('lobby-entry').classList.add('hidden');
    document.getElementById('lobby-room').classList.remove('hidden');
    var inv = document.getElementById('room-invite-box');
    inv.classList.toggle('hidden', !showInvite);

    if (showInvite && roomCode) {
      document.getElementById('display-room-code').textContent = roomCode;
      var qrBox = document.getElementById('room-qr');
      qrBox.innerHTML = '';
      var url = location.href.split('?')[0] + '?room=' + encodeURIComponent(roomCode);
      if (typeof window.QRCode === 'function') {
        try {
          new window.QRCode(qrBox, { text: url, width: 72, height: 72, correctLevel: window.QRCode.CorrectLevel.M });
        } catch (e) {}
      }
      document.getElementById('btn-copy-link').onclick = function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url);
        }
        document.getElementById('room-status-text').textContent = '招待URLをコピーしました！（コード: ' + roomCode + '）';
      };
    }
  }

  function refreshLobbyView() {
    var snap = hostState ? Engine.buildPublicSnapshot(hostState, false) : viewSnapshot;
    if (!snap) return;
    var easy = !!(snap.settings && snap.settings.easyJapanese);
    var myPid = Net.isHost() ? 0 : Net.getMyPid();
    var humans = snap.humans || [];
    for (var i = 0; i < humans.length; i++) {
      if (humans[i].peerPid === myPid) {
        myCountryId = humans[i].countryId;
        break;
      }
    }

    UI.renderCountryPicker(myCountryId, humans, myPid, easy, function (chosenId) {
      myCountryId = chosenId;
      if (Net.isHost() && hostState) {
        Engine.addOrUpdateHuman(hostState, 0, getInputName(), chosenId);
        broadcastStateNow();
        refreshLobbyView();
      } else {
        Net.sendToHost({ type: 'lobby_select', countryId: chosenId, name: getInputName() });
      }
    });

    var counts = Engine.resolvePlayerCounts(humans.length, snap.settings);
    UI.renderLobbyRoster(humans, counts.total, easy, snap.lobbyCpuCountries);

    var shuffleBtn = document.getElementById('btn-shuffle-cpu');
    if (shuffleBtn) {
      shuffleBtn.classList.toggle('hidden', !Net.isHost() || counts.effectiveCpu <= 0);
    }

    var startBtn = document.getElementById('btn-start-match');
    if (startBtn) {
      startBtn.textContent = counts.total === 1
        ? '🚀 1人で練習スタート！（CPU 0人）'
        : ('🚀 宇宙へしゅっぱつ！（全' + counts.total + '人）');
    }

    var impLbl = document.getElementById('lbl-set-impostors');
    if (impLbl) {
      if (counts.total <= 1) {
        impLbl.textContent = '😈 インポスターの人数（1人練習モード：0人）';
      } else if (counts.effectiveImpostors < counts.requestedImpostors) {
        impLbl.textContent = '😈 インポスターの人数（全' + counts.total + '人中 → ' + counts.effectiveImpostors + '人に自動調整）';
      } else {
        impLbl.textContent = '😈 インポスターの人数（全' + counts.total + '人中：クルー' + (counts.total - counts.effectiveImpostors) + '人）';
      }
    }

    if (!Net.isHost()) {
      syncSettingsToDom(snap.settings);
      setSettingsDisabled(true);
      document.getElementById('room-status-text').textContent = 'ホストの開始を待っています...（人間 ' + humans.length + '人 ＋ CPU ' + counts.effectiveCpu + '人 = 全' + counts.total + '人）';
    } else {
      setSettingsDisabled(false);
      document.getElementById('room-status-text').textContent = isSolo
        ? (counts.effectiveCpu === 0
            ? '1人（CPU 0人・マップ練習モード）で出発OK！'
            : ('あなた1人 ＋ CPU ' + counts.effectiveCpu + '人（全' + counts.total + '人）で出発OK！'))
        : ('参加人間: ' + humans.length + '人 ＋ CPU ' + counts.effectiveCpu + '人（全' + counts.total + '人）' + (counts.capped ? (' ※全' + counts.maxPlayers + 'か国上限') : ''));
    }
  }

  function playEvents(events) {
    if (!events || !events.length) return;
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (ev.type === 'task_done') Audio.play('task');
      else if (ev.type === 'kill') Audio.play('kill');
      else if (ev.type === 'vent' || ev.type === 'vent_hop') Audio.play('vent');
      else if (ev.type === 'meeting_start') Audio.play('meeting');
      else if (ev.type === 'sabotage') Audio.play('sabotage');
      else if (ev.type === 'chat_msg') Audio.play('chat');
      else if (ev.type === 'vote_cast') Audio.play('vote');
      else if (ev.type === 'ejected') Audio.play('eject');
      else if (ev.type === 'gameover') {
        var didWin = (ev.winner === myRole);
        Audio.play(didWin ? 'win' : 'lose');
      }
    }
  }

  function broadcastStateNow() {
    if (!hostState || isSolo || !Net.isHost()) return;
    var events = hostState.events.splice(0, hostState.events.length);
    playEvents(events);

    var snapAlive = Engine.buildPublicSnapshot(hostState, false);
    var snapDead = null;
    var guestPids = Net.getConnectedGuestPids();
    for (var i = 0; i < guestPids.length; i++) {
      var pid = guestPids[i];
      var pl = Engine.getPlayerByPeerPid(hostState, pid);
      var isGhostGuest = pl && !pl.alive;
      if (isGhostGuest && !snapDead) {
        snapDead = Engine.buildPublicSnapshot(hostState, true);
      }
      Net.sendTo(pid, {
        type: 'snapshot',
        snapshot: isGhostGuest ? snapDead : snapAlive,
        events: events
      });
    }
  }

  function getMeetingHandlers() {
    return {
      onVote: function (targetId) { sendAction({ action: 'vote', targetId: targetId }); },
      onQuickAction: function (qAct) { sendAction({ action: 'meeting_msg', payload: qAct }); },
      onNextSpeaker: function () {
        if (Speech) Speech.stop();
        sendAction({ action: 'next_speaker' });
      },
      onStartVoting: function () {
        if (Speech) Speech.stop();
        sendAction({ action: 'start_voting' });
      }
    };
  }

  function applySnapshotAndScreen(snap) {
    viewSnapshot = snap;
    if (!snap) return;

    // Update local player's alive-based role reveal if host gave full snapshot
    for (var i = 0; i < snap.players.length; i++) {
      if (snap.players[i].id === myPlayerId && snap.players[i].role) {
        myRole = snap.players[i].role;
      }
    }
    localUiState.myRole = myRole;
    localUiState.myImpostorIds = myImpostorIds;

    if (snap.phase !== lastRenderedPhase) {
      closeModal();
      document.getElementById('hud-task-drawer').classList.add('hidden');
      if (snap.phase !== 'meeting' && Speech) {
        Speech.stop();
      }
      if (snap.phase === 'lobby') {
        UI.showScreen('screen-lobby');
        refreshLobbyView();
      } else if (snap.phase === 'role_reveal') {
        localUiState.stamps = {};
        localUiState.suspectTargetId = null;
        localUiState.sightingTargetId = null;
        localUiState.sightingPlaceKind = null;
        localUiState.sightingRoomId = null;
        localUiState.sightingDir = null;
        localUiState.claimSubMode = 'route';
        localUiState.claimFromRoomId = null;
        localUiState.claimToRoomId = null;
        localUiState.claimPartnerId = null;
        localUiState.sentActionKeys = {};
        localUiState.lastRenderedMeetingNo = 0;
        localUiState.renderedMsgIds = {};
        localUiState.spokenMsgIds = {};
        UI.showScreen('screen-reveal');
        UI.renderRoleReveal(snap, myPlayerId, myRole, myImpostorIds);
      } else if (snap.phase === 'playing') {
        UI.showScreen('screen-play');
      } else if (snap.phase === 'meeting') {
        localUiState.lastMeetingRenderKey = '';
        UI.showScreen('screen-meeting');
      } else if (snap.phase === 'ejection') {
        UI.showScreen('screen-eject');
      } else if (snap.phase === 'gameover') {
        UI.showScreen('screen-gameover');
        UI.renderGameOver(snap);
      }
      if (isViewportZoomed()) resetViewportZoom();
      lastRenderedPhase = snap.phase;
    }

    if (snap.phase === 'meeting') {
      UI.renderMeetingScreen(snap, myPlayerId, localUiState, getMeetingHandlers());
    }
  }

  function sendAction(msg) {
    Audio.unlock();
    if (Speech) Speech.unlock();
    if (Net.isHost() && hostState) {
      handleActionOnHost(myPlayerId, msg);
    } else {
      Net.sendToHost(Object.assign({ type: 'action' }, msg));
    }
  }

  function handleActionOnHost(playerId, msg) {
    if (!hostState || !msg) return;
    var act = msg.action;
    if (act === 'kill') Engine.tryKill(hostState, playerId, msg.targetId);
    else if (act === 'report') Engine.tryReport(hostState, playerId, msg.bodyId);
    else if (act === 'emergency') Engine.tryEmergency(hostState, playerId);
    else if (act === 'vent') Engine.tryVent(hostState, playerId, msg.targetVentId);
    else if (act === 'sabotage') Engine.trySabotage(hostState, playerId, msg.sabotageId, msg.roomId);
    else if (act === 'task_done') Engine.completeTask(hostState, playerId, msg.spotId);
    else if (act === 'fix_sabotage') Engine.fixSabotage(hostState, playerId, msg.sabotageId);
    else if (act === 'visual_task') {
      var vp = hostState.playersById[playerId];
      if (vp) vp.activeVisualTask = !!msg.active;
    } else if (act === 'meeting_msg') {
      Engine.submitMeetingAction(hostState, playerId, msg.payload);
    } else if (act === 'next_speaker') {
      if (Speech) Speech.stop();
      Engine.advanceMeetingSpeaker(hostState);
    } else if (act === 'start_voting') {
      if (Speech) Speech.stop();
      Engine.startMeetingVotingNow(hostState);
    } else if (act === 'vote') {
      Engine.castVote(hostState, playerId, msg.targetId);
    }
    broadcastStateNow();
    var me = hostState.playersById[myPlayerId];
    applySnapshotAndScreen(Engine.buildPublicSnapshot(hostState, myRole === 'impostor' || (me && !me.alive)));
  }

  function closeModal() {
    if (modalLiveTimer) {
      clearInterval(modalLiveTimer);
      modalLiveTimer = null;
    }
    if (taskHandle) {
      taskHandle.close();
      taskHandle = null;
    }
    activeModal = null;
    var ov = document.getElementById('modal-overlay');
    if (ov) ov.classList.add('hidden');
  }

  function openMapModal(kind) {
    if (!viewSnapshot) return;
    closeModal();
    activeModal = { kind: kind };
    var ov = document.getElementById('modal-overlay');
    var card = document.getElementById('modal-card');
    ov.classList.remove('hidden');
    card.innerHTML = '';

    var head = document.createElement('div');
    head.className = 'task-header';
    var title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = kind === 'security' ? '📹 かんしカメラ（4か所）' : (kind === 'admin' ? '📊 アドミンマップ（部屋の人数）' : '🗺️ うちゅうせん マップ');
    var cls = document.createElement('button');
    cls.className = 'btn sm danger';
    cls.textContent = '✕ とじる';
    cls.onclick = closeModal;
    head.appendChild(title);
    head.appendChild(cls);
    card.appendChild(head);

    var cv = document.createElement('canvas');
    cv.width = 500;
    cv.height = 338;
    cv.style.width = '100%';
    cv.style.height = 'auto';
    cv.style.borderRadius = '10px';
    card.appendChild(cv);

    function drawModalFrame() {
      if (!viewSnapshot) return;
      var easy = !!(viewSnapshot.settings && viewSnapshot.settings.easyJapanese);
      if (kind === 'security') {
        Renderer.renderSecurityCameras(cv, viewSnapshot, performance.now() / 1000);
      } else if (kind === 'admin') {
        Renderer.renderAdminMap(cv, viewSnapshot, easy);
      } else {
        // Regular map + highlight my position & incomplete tasks
        Renderer.renderAdminMap(cv, Object.assign({}, viewSnapshot, { players: [] }), easy);
        var ctx = cv.getContext('2d');
        var sx = cv.width / MapMod.WORLD_W;
        var sy = cv.height / MapMod.WORLD_H;
        var me = viewSnapshot.players.filter(function (p) { return p.id === myPlayerId; })[0];
        if (me) {
          if (me.tasks && myRole !== 'impostor') {
            for (var t = 0; t < me.tasks.length; t++) {
              if (me.tasks[t].done) continue;
              var sp = MapMod.TASK_SPOTS.filter(function (x) { return x.id === me.tasks[t].spotId; })[0];
              if (sp) {
                ctx.fillStyle = '#facc15';
                ctx.beginPath();
                ctx.arc(sp.x * sx, sp.y * sy, 7, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
          window.PBRenderer.drawBall(ctx, me.x * sx, me.y * sy, 12, me.countryId, { cached: true });
        }
      }
    }
    drawModalFrame();
    modalLiveTimer = setInterval(drawModalFrame, 120);
  }

  function openSabotageModal() {
    if (!viewSnapshot) return;
    closeModal();
    activeModal = { kind: 'sabotage' };
    var ov = document.getElementById('modal-overlay');
    var card = document.getElementById('modal-card');
    ov.classList.remove('hidden');
    card.innerHTML = '';

    var head = document.createElement('div');
    head.className = 'task-header';
    var title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = '⚠️ サボタージュ（妨害）をえらぶ';
    var cls = document.createElement('button');
    cls.className = 'btn sm danger';
    cls.textContent = '✕ とじる';
    cls.onclick = closeModal;
    head.appendChild(title);
    head.appendChild(cls);
    card.appendChild(head);

    var grid = document.createElement('div');
    grid.className = 'sub-menu-grid';
    var opts = [
      { id: 'lights', text: '💡 ていでん（電気室）' },
      { id: 'reactor', text: '☢️ リアクター異常' },
      { id: 'o2', text: '🫧 さんそ（O2）へらし' },
      { id: 'doors', text: '🚪 ちかくのドアを 10秒しめる' }
    ];
    opts.forEach(function (o) {
      var b = document.createElement('button');
      b.className = 'btn warning lg';
      b.textContent = o.text;
      b.onclick = function () {
        sendAction({ action: 'sabotage', sabotageId: o.id });
        closeModal();
      };
      grid.appendChild(b);
    });
    card.appendChild(grid);
  }

  function openVentModal(me) {
    if (!me || !me.ventId) return;
    var cur = MapMod.VENT_MAP[me.ventId];
    if (!cur) return;
    closeModal();
    activeModal = { kind: 'vent' };
    var ov = document.getElementById('modal-overlay');
    var card = document.getElementById('modal-card');
    ov.classList.remove('hidden');
    card.innerHTML = '';

    var head = document.createElement('div');
    head.className = 'task-header';
    var title = document.createElement('div');
    title.className = 'task-title';
    title.textContent = '🕳️ ベント移動（いま：' + MapMod.getRoomName(cur.roomId, false) + '）';
    var cls = document.createElement('button');
    cls.className = 'btn sm secondary';
    cls.textContent = '⬆️ そとに出る';
    cls.onclick = function () {
      sendAction({ action: 'vent', targetVentId: null });
      closeModal();
    };
    head.appendChild(title);
    head.appendChild(cls);
    card.appendChild(head);

    var grid = document.createElement('div');
    grid.className = 'sub-menu-grid';
    cur.targets.forEach(function (tid) {
      var tv = MapMod.VENT_MAP[tid];
      if (!tv) return;
      var b = document.createElement('button');
      b.className = 'btn accent lg';
      b.textContent = '🕳️ ' + MapMod.getRoomName(tv.roomId, false) + ' へ移動';
      b.onclick = function () {
        sendAction({ action: 'vent', targetVentId: tv.id });
        closeModal();
        var updatedMe = viewSnapshot && viewSnapshot.players.filter(function (p) { return p.id === myPlayerId; })[0];
        if (updatedMe && updatedMe.inVent) {
          setTimeout(function () { openVentModal(updatedMe); }, 80);
        }
      };
      grid.appendChild(b);
    });
    card.appendChild(grid);
  }

  function triggerUseAction() {
    if (!viewSnapshot || viewSnapshot.phase !== 'playing') return;
    var ctxAct = UI.computeContextActions(viewSnapshot, myPlayerId, myRole, myImpostorIds);
    var act = ctxAct.useAction;
    if (!act) return;
    Audio.unlock();

    if (act.type === 'emergency') {
      sendAction({ action: 'emergency' });
    } else if (act.type === 'security') {
      openMapModal('security');
    } else if (act.type === 'admin') {
      openMapModal('admin');
    } else if (act.type === 'fix_sabotage') {
      closeModal();
      var ov = document.getElementById('modal-overlay');
      var card = document.getElementById('modal-card');
      ov.classList.remove('hidden');
      activeModal = { kind: 'task' };
      taskHandle = Tasks.openTask(card, {
        taskId: 'sabotage_' + act.sabotageId,
        easyJapanese: !!(viewSnapshot.settings && viewSnapshot.settings.easyJapanese),
        onComplete: function () {
          sendAction({ action: 'fix_sabotage', sabotageId: act.sabotageId });
          closeModal();
        },
        onClose: closeModal
      });
    } else if (act.type === 'task') {
      closeModal();
      var ov2 = document.getElementById('modal-overlay');
      var card2 = document.getElementById('modal-card');
      ov2.classList.remove('hidden');
      activeModal = { kind: 'task' };
      taskHandle = Tasks.openTask(card2, {
        taskId: act.taskId,
        easyJapanese: !!(viewSnapshot.settings && viewSnapshot.settings.easyJapanese),
        onVisualActive: function (flag) {
          sendAction({ action: 'visual_task', active: flag });
        },
        onComplete: function () {
          sendAction({ action: 'task_done', spotId: act.spotId });
          closeModal();
        },
        onClose: closeModal
      });
    }
  }

  function computeKeyboardVector() {
    var dx = 0;
    var dy = 0;
    if (keysDown.ArrowLeft || keysDown.KeyA) dx -= 1;
    if (keysDown.ArrowRight || keysDown.KeyD) dx += 1;
    if (keysDown.ArrowUp || keysDown.KeyW) dy -= 1;
    if (keysDown.ArrowDown || keysDown.KeyS) dy += 1;
    if (dx === 0 && dy === 0) {
      dx = joyVec.dx;
      dy = joyVec.dy;
    }
    var len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    return { dx: dx, dy: dy };
  }

  var lastSimMs = 0;

  function hostSimTick() {
    if (!Net.isHost() || !hostState || hostState.phase === 'lobby') {
      lastSimMs = Date.now();
      return;
    }
    var now = Date.now();
    if (!lastSimMs) lastSimMs = now;
    var elapsed = (now - lastSimMs) / 1000;
    lastSimMs = now;
    if (elapsed <= 0) return;

    // Step in chunks up to 0.1s (cap catch-up at 1.2s per tick if background throttled)
    var speechBusy = !!(Speech && Speech.isSpeaking());
    var rem = Math.min(1.2, elapsed);
    while (rem > 0.001 && hostState.phase !== 'gameover') {
      var stepDt = Math.min(0.1, rem);
      Engine.step(hostState, stepDt, { speechBusy: speechBusy });
      rem -= stepDt;
    }

    var evs = hostState.events.splice(0, hostState.events.length);
    playEvents(evs);

    if (hostState.phase !== 'gameover' || lastRenderedPhase !== 'gameover' || evs.length > 0) {
      var meHost = hostState.playersById[myPlayerId];
      var hostReveal = myRole === 'impostor' || (meHost && !meHost.alive);
      var snapForHost = Engine.buildPublicSnapshot(hostState, hostReveal);
      applySnapshotAndScreen(snapForHost);

      if (!isSolo) {
        var snapAlive = Engine.buildPublicSnapshot(hostState, false);
        var snapDead = null;
        var guestPids = Net.getConnectedGuestPids();
        for (var g = 0; g < guestPids.length; g++) {
          var pid = guestPids[g];
          var gp = Engine.getPlayerByPeerPid(hostState, pid);
          var isGhost = gp && !gp.alive;
          if (isGhost && !snapDead) snapDead = Engine.buildPublicSnapshot(hostState, true);
          Net.sendTo(pid, {
            type: 'snapshot',
            snapshot: isGhost ? snapDead : snapAlive,
            events: evs
          });
        }
      }
    }
  }

  function mainLoop(nowMs) {
    if (!lastFrameMs) lastFrameMs = nowMs;
    lastFrameMs = nowMs;

    // 1. Apply local movement input when playing
    if (viewSnapshot && viewSnapshot.phase === 'playing' && !activeModal) {
      var vec = computeKeyboardVector();
      if (Net.isHost() && hostState) {
        Engine.setPlayerInput(hostState, myPlayerId, vec.dx, vec.dy);
      } else if (Math.abs(vec.dx - lastInputSent.dx) > 0.05 || Math.abs(vec.dy - lastInputSent.dy) > 0.05) {
        lastInputSent = vec;
        Net.sendToHost({ type: 'input', dx: vec.dx, dy: vec.dy });
      }
    } else if (viewSnapshot && viewSnapshot.phase === 'playing' && activeModal) {
      if (Net.isHost() && hostState) Engine.setPlayerInput(hostState, myPlayerId, 0, 0);
      else if (lastInputSent.dx !== 0 || lastInputSent.dy !== 0) {
        lastInputSent = { dx: 0, dy: 0 };
        Net.sendToHost({ type: 'input', dx: 0, dy: 0 });
      }
    }

    // 2. Render current phase canvas
    if (viewSnapshot) {
      var tSec = nowMs / 1000;
      if (viewSnapshot.phase === 'playing') {
        Renderer.renderWorld(document.getElementById('world-canvas'), viewSnapshot, myPlayerId, myRole, tSec, myImpostorIds);
        UI.updateGameplayHud(viewSnapshot, myPlayerId, myRole, myImpostorIds);
      } else if (viewSnapshot.phase === 'ejection') {
        UI.renderEjectionFrame(viewSnapshot, tSec);
      }
    }

    requestAnimationFrame(mainLoop);
  }

  var VIEWPORT_BASE_CONTENT = 'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover';
  var zoomResetTimer = null;

  function isViewportZoomed() {
    return !!(window.visualViewport && window.visualViewport.scale > 1.03);
  }

  function syncZoomResetUi() {
    var btn = document.getElementById('btn-zoom-reset');
    var zoomed = isViewportZoomed();
    if (document.body) {
      document.body.classList.toggle('vp-zoomed', zoomed);
    }
    if (!btn) return;
    if (zoomed && window.visualViewport) {
      var vv = window.visualViewport;
      var invScale = 1 / Math.max(1, vv.scale);
      btn.classList.remove('hidden');
      btn.style.left = Math.round(vv.offsetLeft + vv.width / 2) + 'px';
      btn.style.top = Math.round(vv.offsetTop + 12 * invScale) + 'px';
      btn.style.transform = 'translateX(-50%) scale(' + invScale.toFixed(4) + ')';
    } else {
      btn.classList.add('hidden');
      btn.style.left = '';
      btn.style.top = '';
      btn.style.transform = '';
    }
  }

  function resetViewportZoom() {
    try {
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        var tag = document.activeElement.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
          document.activeElement.blur();
        }
      }
    } catch (e) {}

    var meta = document.querySelector('meta[name="viewport"]');
    if (meta) {
      // Slightly toggling maximum-scale forces iOS/iPadOS Safari to re-evaluate and snap scale back to 1.0
      meta.setAttribute('content', 'width=device-width, initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0001, user-scalable=no, viewport-fit=cover');
      if (zoomResetTimer) clearTimeout(zoomResetTimer);
      zoomResetTimer = setTimeout(function () {
        zoomResetTimer = null;
        meta.setAttribute('content', VIEWPORT_BASE_CONTENT);
        try { window.scrollTo(0, 0); } catch (e) {}
        syncZoomResetUi();
      }, 40);
    }
    try { window.scrollTo(0, 0); } catch (e) {}
    syncZoomResetUi();
  }

  function setupTouchZoomGuard() {
    var lastTapTime = 0;
    var lastTapX = 0;
    var lastTapY = 0;
    var tapId = null;
    var tapStartX = 0;
    var tapStartY = 0;
    var tapMoved = false;

    function isInputLike(el) {
      if (!el || !el.tagName) return false;
      var tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION';
    }

    function isInJoystick(el) {
      return !!(el && el.closest && el.closest('.joystick-zone'));
    }

    function isPlayScreenActive() {
      var sp = document.getElementById('screen-play');
      return !!(sp && sp.classList.contains('active'));
    }

    function findTouch(list, id) {
      if (!list) return null;
      for (var i = 0; i < list.length; i++) {
        if (list[i].identifier === id) return list[i];
      }
      return null;
    }

    document.addEventListener('touchstart', function (e) {
      if (!e.changedTouches || e.changedTouches.length !== 1) return;
      var t = e.changedTouches[0];
      if (isInJoystick(t.target) || isInputLike(t.target)) return;
      // Ignore if two non-joystick fingers touch at once (pinch start)
      var nonJoyCount = 0;
      if (e.touches) {
        for (var i = 0; i < e.touches.length; i++) {
          if (!isInJoystick(e.touches[i].target)) nonJoyCount++;
        }
      }
      if (nonJoyCount === 1) {
        tapId = t.identifier;
        tapStartX = t.clientX;
        tapStartY = t.clientY;
        tapMoved = false;
      } else {
        tapId = null;
        tapMoved = true;
      }
    }, { passive: true });

    document.addEventListener('touchmove', function (e) {
      if (!e.touches) return;
      if (tapId !== null) {
        var tracked = findTouch(e.touches, tapId);
        if (tracked) {
          var dx = tracked.clientX - tapStartX;
          var dy = tracked.clientY - tapStartY;
          if (Math.abs(dx) > 12 || Math.abs(dy) > 12) {
            tapMoved = true;
          }
        }
      }
      if (e.touches.length > 1 && !isViewportZoomed() && isPlayScreenActive()) {
        // Prevent accidental two-finger pinch zoom during gameplay unless already zoomed
        var nonJoyTouches = 0;
        for (var i = 0; i < e.touches.length; i++) {
          if (!isInJoystick(e.touches[i].target)) nonJoyTouches++;
        }
        if (nonJoyTouches >= 2 && e.cancelable) {
          e.preventDefault();
        }
      }
    }, { passive: false });

    document.addEventListener('touchend', function (e) {
      if (tapId === null || !e.changedTouches) return;
      var ended = findTouch(e.changedTouches, tapId);
      if (!ended) return;
      tapId = null;

      var target = e.target;
      if (isInJoystick(target) || isInputLike(target)) {
        lastTapTime = 0;
        return;
      }
      if (tapMoved) {
        lastTapTime = 0;
        return;
      }

      var now = Date.now();
      var cx = ended.clientX;
      var cy = ended.clientY;
      var dt = now - lastTapTime;
      var dist = Math.hypot(cx - lastTapX, cy - lastTapY);

      if (lastTapTime > 0 && dt >= 0 && dt < 350 && dist < 80) {
        // Rapid second+ tap: prevent iOS/iPadOS Safari double-tap zoom
        lastTapTime = now;
        lastTapX = cx;
        lastTapY = cy;
        if (e.cancelable) {
          e.preventDefault();
          var clickable = target && target.closest
            ? target.closest('button, a, label, .country-tile, .wire-node, .num-cell, .leaf-dot, .asteroid-btn')
            : null;
          if (clickable && !clickable.disabled) {
            clickable.click();
          }
        }
      } else {
        lastTapTime = now;
        lastTapX = cx;
        lastTapY = cy;
      }
    }, { passive: false });

    document.addEventListener('touchcancel', function (e) {
      if (tapId !== null && findTouch(e.changedTouches, tapId)) {
        tapId = null;
        tapMoved = false;
      }
    });

    document.addEventListener('dblclick', function (e) {
      if (isInputLike(e.target)) return;
      if (isPlayScreenActive() && e.cancelable) {
        e.preventDefault();
      }
    }, { passive: false });

    // Safari / iPadOS pinch gesture guard: block zoom-in, but allow pinch-out if already zoomed
    document.addEventListener('gesturestart', function (e) {
      if (!isViewportZoomed() && e.cancelable) {
        e.preventDefault();
      }
    }, { passive: false });
    document.addEventListener('gesturechange', function (e) {
      var zoomingIn = typeof e.scale !== 'number' || e.scale >= 1.0;
      if ((!isViewportZoomed() || zoomingIn) && e.cancelable) {
        e.preventDefault();
      }
    }, { passive: false });

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncZoomResetUi);
      window.visualViewport.addEventListener('scroll', syncZoomResetUi);
    }
    window.addEventListener('orientationchange', function () {
      setTimeout(function () {
        if (isViewportZoomed()) resetViewportZoom();
        else syncZoomResetUi();
      }, 250);
    });

    var resetBtn = document.getElementById('btn-zoom-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        resetViewportZoom();
      });
    }
    syncZoomResetUi();
  }

  function setupJoystick() {
    var zone = document.getElementById('touch-joystick');
    var knob = document.getElementById('joystick-knob');
    if (!zone || !knob) return;
    var active = false;
    var activeTouchId = null;

    function findTouchById(touchList, id) {
      if (!touchList) return null;
      for (var i = 0; i < touchList.length; i++) {
        if (touchList[i].identifier === id) return touchList[i];
      }
      return null;
    }

    function updateStick(clientX, clientY) {
      var rect = zone.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var maxR = rect.width * 0.38;
      var dx = clientX - cx;
      var dy = clientY - cy;
      var d = Math.hypot(dx, dy);
      if (d > maxR) {
        dx = (dx / d) * maxR;
        dy = (dy / d) * maxR;
      }
      knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
      joyVec = { dx: dx / maxR, dy: dy / maxR };
    }

    function resetStick() {
      active = false;
      activeTouchId = null;
      joyVec = { dx: 0, dy: 0 };
      knob.style.transform = 'translate(-50%, -50%)';
    }

    zone.addEventListener('touchstart', function (e) {
      if (activeTouchId !== null) return;
      var t = (e.changedTouches && e.changedTouches[0]) || (e.touches && e.touches[0]);
      if (t) {
        active = true;
        activeTouchId = t.identifier;
        Audio.unlock();
        updateStick(t.clientX, t.clientY);
        if (e.cancelable) e.preventDefault();
      }
    }, { passive: false });
    zone.addEventListener('touchmove', function (e) {
      if (!active || activeTouchId === null) return;
      var t = findTouchById(e.touches, activeTouchId);
      if (t) {
        updateStick(t.clientX, t.clientY);
        if (e.cancelable) e.preventDefault();
      }
    }, { passive: false });
    zone.addEventListener('touchend', function (e) {
      if (activeTouchId === null) return;
      if (findTouchById(e.changedTouches, activeTouchId)) {
        resetStick();
      }
    });
    zone.addEventListener('touchcancel', function (e) {
      if (activeTouchId === null) return;
      if (findTouchById(e.changedTouches, activeTouchId)) {
        resetStick();
      }
    });

    zone.addEventListener('mousedown', function (e) {
      active = true;
      Audio.unlock();
      updateStick(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', function (e) {
      if (active && activeTouchId === null) updateStick(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', function () {
      if (active && activeTouchId === null) resetStick();
    });
  }

  function setupNetworkingCallbacks() {
    Net.on('status', function (msg) {
      var es = document.getElementById('entry-status');
      if (es) es.textContent = msg;
    });

    Net.on('error', function (msg) {
      var es = document.getElementById('entry-status');
      if (es) es.textContent = msg;
      alert(msg);
    });

    Net.on('peerJoin', function (pid, name) {
      if (!hostState) return;
      Engine.addOrUpdateHuman(hostState, pid, name, null);
      broadcastStateNow();
      refreshLobbyView();
    });

    Net.on('peerLeave', function (pid) {
      if (!hostState) return;
      Engine.handlePlayerDisconnect(hostState, pid);
      broadcastStateNow();
      refreshLobbyView();
    });

    Net.on('message', function (data, fromPid) {
      if (!data) return;
      if (Net.isHost()) {
        if (!hostState) return;
        if (data.type === 'hello' || data.type === 'lobby_select') {
          Engine.addOrUpdateHuman(hostState, fromPid, data.name, data.countryId);
          broadcastStateNow();
          refreshLobbyView();
        } else if (data.type === 'input') {
          var gp = Engine.getPlayerByPeerPid(hostState, fromPid);
          if (gp) Engine.setPlayerInput(hostState, gp.id, data.dx, data.dy);
        } else if (data.type === 'action') {
          var gp2 = Engine.getPlayerByPeerPid(hostState, fromPid);
          if (gp2) handleActionOnHost(gp2.id, data);
        }
      } else {
        // Guest receives state from Host
        if (data.type === 'private_init') {
          myPlayerId = data.myPlayerId;
          myRole = data.role;
          myImpostorIds = data.impostorIds || [];
          localUiState.myRole = myRole;
          localUiState.myImpostorIds = myImpostorIds;
          if (viewSnapshot && viewSnapshot.phase === 'role_reveal') {
            UI.renderRoleReveal(viewSnapshot, myPlayerId, myRole, myImpostorIds);
          }
        } else if (data.type === 'snapshot') {
          if (data.events) playEvents(data.events);
          applySnapshotAndScreen(data.snapshot);
          if (data.snapshot.phase === 'lobby') refreshLobbyView();
        }
      }
    });
  }

  function bindEvents() {
    document.getElementById('btn-mode-solo').onclick = function () {
      Audio.unlock();
      if (Speech) Speech.unlock();
      Audio.play('click');
      Net.cleanup();
      isSolo = true;
      hostState = Engine.createLobbyState(getInputName(), myCountryId);
      viewSnapshot = Engine.buildPublicSnapshot(hostState, false);
      enterLobbyRoomView(false, '');
      syncSettingsToDom(hostState.settings);
      refreshLobbyView();
    };

    document.getElementById('btn-mode-host').onclick = function () {
      Audio.unlock();
      if (Speech) Speech.unlock();
      Audio.play('click');
      isSolo = false;
      document.getElementById('entry-status').textContent = 'ルームを作成しています...';
      Net.hostRoom().then(function (res) {
        hostState = Engine.createLobbyState(getInputName(), myCountryId);
        viewSnapshot = Engine.buildPublicSnapshot(hostState, false);
        enterLobbyRoomView(true, res.roomCode);
        syncSettingsToDom(hostState.settings);
        refreshLobbyView();
      });
    };

    document.getElementById('btn-mode-join').onclick = function () {
      Audio.unlock();
      if (Speech) Speech.unlock();
      Audio.play('click');
      var code = document.getElementById('input-room-code').value.trim();
      if (!code) {
        document.getElementById('entry-status').textContent = '4桁のルーム番号を入れてください';
        return;
      }
      isSolo = false;
      document.getElementById('entry-status').textContent = '接続しています...';
      Net.joinRoom(code, getInputName()).then(function () {
        hostState = null;
        enterLobbyRoomView(false, code);
      }).catch(function (err) {
        document.getElementById('entry-status').textContent = err.message || '接続できませんでした';
      });
    };

    document.getElementById('btn-leave-room').onclick = function () {
      Net.cleanup();
      hostState = null;
      viewSnapshot = null;
      lastRenderedPhase = 'lobby';
      document.getElementById('lobby-room').classList.add('hidden');
      document.getElementById('lobby-entry').classList.remove('hidden');
      UI.showScreen('screen-lobby');
    };

    // Host settings change sync
    var setIds = ['set-cpu-count', 'set-difficulty', 'set-impostors', 'set-human-role', 'set-grace', 'set-tasks', 'set-discuss', 'set-vote', 'set-language-mode', 'set-easy-jp', 'set-confirm-eject'];
    setIds.forEach(function (id) {
      document.getElementById(id).onchange = function () {
        if (!hostState) return;
        hostState.settings = readSettingsFromDom();
        broadcastStateNow();
        refreshLobbyView();
      };
    });

    document.getElementById('btn-shuffle-cpu').onclick = function () {
      if (!Net.isHost() || !hostState) return;
      Engine.randomizeLobbyCpuCountries(hostState);
      broadcastStateNow();
      refreshLobbyView();
    };

    document.getElementById('btn-start-match').onclick = function () {
      if (!hostState) return;
      Audio.unlock();
      if (Speech) Speech.unlock();
      lastSimMs = Date.now();
      hostState.settings = readSettingsFromDom();
      Engine.addOrUpdateHuman(hostState, 0, getInputName(), myCountryId);
      Engine.startMatch(hostState, hostState.settings);

      var hostPriv = Engine.buildPrivateInit(hostState, 'p0');
      myPlayerId = hostPriv.myPlayerId;
      myRole = hostPriv.role;
      myImpostorIds = hostPriv.impostorIds;

      if (!isSolo) {
        var gpids = Net.getConnectedGuestPids();
        for (var i = 0; i < gpids.length; i++) {
          var gp = Engine.getPlayerByPeerPid(hostState, gpids[i]);
          if (gp) {
            Net.sendTo(gpids[i], Object.assign({ type: 'private_init' }, Engine.buildPrivateInit(hostState, gp.id)));
          }
        }
      }
      broadcastStateNow();
      applySnapshotAndScreen(Engine.buildPublicSnapshot(hostState, myRole === 'impostor'));
    };

    // Gameplay HUD Buttons
    document.getElementById('btn-hud-tasks').onclick = function () {
      document.getElementById('hud-task-drawer').classList.toggle('hidden');
    };
    document.getElementById('btn-hud-map').onclick = function () {
      if (activeModal && activeModal.kind === 'map') closeModal();
      else openMapModal('map');
    };
    document.getElementById('btn-hud-jp').onclick = function () {
      if (!viewSnapshot || !viewSnapshot.settings) return;
      viewSnapshot.settings.easyJapanese = !viewSnapshot.settings.easyJapanese;
      if (hostState) hostState.settings.easyJapanese = viewSnapshot.settings.easyJapanese;
    };
    document.getElementById('btn-hud-mute').onclick = function () {
      var m = Audio.toggleMute();
      document.getElementById('btn-hud-mute').textContent = m ? '🔇' : '🔊';
    };
    document.getElementById('btn-hud-exit').onclick = function () {
      if (hostState) {
        hostState.phase = 'lobby';
        Engine.randomizeLobbyCpuCountries(hostState);
        broadcastStateNow();
      } else {
        Net.cleanup();
      }
      lastRenderedPhase = 'lobby';
      UI.showScreen('screen-lobby');
      refreshLobbyView();
    };

    document.getElementById('btn-act-use').onclick = triggerUseAction;
    document.getElementById('btn-act-report').onclick = function () {
      if (!viewSnapshot) return;
      var ctxAct = UI.computeContextActions(viewSnapshot, myPlayerId, myRole, myImpostorIds);
      if (ctxAct.nearBody) sendAction({ action: 'report', bodyId: ctxAct.nearBody.id });
    };
    document.getElementById('btn-act-kill').onclick = function () {
      if (!viewSnapshot) return;
      var ctxAct = UI.computeContextActions(viewSnapshot, myPlayerId, myRole, myImpostorIds);
      if (ctxAct.nearVictim) sendAction({ action: 'kill', targetId: ctxAct.nearVictim.id });
    };
    document.getElementById('btn-act-vent').onclick = function () {
      if (!viewSnapshot) return;
      var ctxAct = UI.computeContextActions(viewSnapshot, myPlayerId, myRole, myImpostorIds);
      if (!ctxAct.nearVent) return;
      if (ctxAct.me.inVent) {
        openVentModal(ctxAct.me);
      } else {
        sendAction({ action: 'vent', targetVentId: ctxAct.nearVent.id });
        setTimeout(function () {
          var me2 = viewSnapshot && viewSnapshot.players.filter(function (p) { return p.id === myPlayerId; })[0];
          if (me2 && me2.inVent) openVentModal(me2);
        }, 80);
      }
    };
    document.getElementById('btn-act-sabotage').onclick = openSabotageModal;

    // Meeting Tabs & Voice / View toggles
    var qtabs = document.querySelectorAll('.qtab');
    for (var qt = 0; qt < qtabs.length; qt++) {
      (function (btn) {
        btn.onclick = function () {
          for (var j = 0; j < qtabs.length; j++) qtabs[j].classList.remove('active');
          btn.classList.add('active');
          localUiState.quickTab = btn.getAttribute('data-qtab');
          if (viewSnapshot) {
            UI.renderMeetingScreen(viewSnapshot, myPlayerId, localUiState, getMeetingHandlers());
          }
        };
      })(qtabs[qt]);
    }

    document.getElementById('tab-meet-vote').onclick = function () {
      document.querySelector('.meeting-body').classList.remove('show-map');
      document.getElementById('tab-meet-vote').className = 'btn sm primary';
      document.getElementById('tab-meet-map').className = 'btn sm secondary';
    };
    document.getElementById('tab-meet-map').onclick = function () {
      document.querySelector('.meeting-body').classList.add('show-map');
      document.getElementById('tab-meet-vote').className = 'btn sm secondary';
      document.getElementById('tab-meet-map').className = 'btn sm primary';
    };

    var translateBtn = document.getElementById('btn-meet-translate');
    if (translateBtn) {
      translateBtn.onclick = function () {
        localUiState.showJaTranslation = !localUiState.showJaTranslation;
        translateBtn.textContent = localUiState.showJaTranslation ? '🌐 日本語訳ON' : '🌐 日本語訳OFF';
        var chatLogEl = document.getElementById('meeting-chat-log');
        if (chatLogEl) chatLogEl.classList.toggle('hide-ja-sub', !localUiState.showJaTranslation);
        if (viewSnapshot && viewSnapshot.phase === 'meeting') {
          UI.renderMeetingScreen(viewSnapshot, myPlayerId, localUiState, getMeetingHandlers());
        }
      };
    }

    var voiceBtn = document.getElementById('btn-meet-voice');
    if (voiceBtn) {
      voiceBtn.onclick = function () {
        if (!Speech) return;
        Speech.unlock();
        var on = Speech.toggle();
        voiceBtn.textContent = on ? '🔊 音声ON' : '🔇 音声OFF';
      };
    }

    var toggleAlibiBtn = document.getElementById('btn-toggle-alibi-view');
    if (toggleAlibiBtn) {
      toggleAlibiBtn.onclick = function () {
        localUiState.showAlibiMap = !localUiState.showAlibiMap;
        if (viewSnapshot && viewSnapshot.phase === 'meeting') {
          UI.renderMeetingScreen(viewSnapshot, myPlayerId, localUiState, getMeetingHandlers());
        }
      };
    }

    document.getElementById('custom-chat-form').onsubmit = function (e) {
      e.preventDefault();
      var inp = document.getElementById('input-custom-chat');
      var txt = inp.value.trim();
      if (!txt) return;
      inp.value = '';
      sendAction({ action: 'meeting_msg', payload: { kind: 'custom_text', text: txt } });
    };

    document.getElementById('btn-play-again').onclick = function () {
      if (Net.isHost() && hostState) {
        hostState.phase = 'lobby';
        Engine.randomizeLobbyCpuCountries(hostState);
        broadcastStateNow();
        applySnapshotAndScreen(Engine.buildPublicSnapshot(hostState, false));
      } else {
        UI.showScreen('screen-lobby');
        lastRenderedPhase = 'lobby';
        refreshLobbyView();
      }
    };

    // Keyboard Controls
    window.addEventListener('keydown', function (e) {
      var tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      keysDown[e.code] = true;
      if (!viewSnapshot || viewSnapshot.phase !== 'playing') return;
      if (e.code === 'KeyE' || e.code === 'Space') {
        e.preventDefault();
        triggerUseAction();
      } else if (e.code === 'KeyR') {
        document.getElementById('btn-act-report').click();
      } else if (e.code === 'KeyQ') {
        document.getElementById('btn-act-kill').click();
      } else if (e.code === 'KeyV') {
        document.getElementById('btn-act-vent').click();
      } else if (e.code === 'KeyM') {
        document.getElementById('btn-hud-map').click();
      } else if (e.code === 'Escape') {
        closeModal();
      }
    });

    window.addEventListener('keyup', function (e) {
      keysDown[e.code] = false;
    });
  }

  function init() {
    UI.initHeroBalls();
    setupTouchZoomGuard();
    setupJoystick();
    setupNetworkingCallbacks();
    bindEvents();

    // Pre-fill room code if invited via ?room=XXXX
    try {
      var params = new URLSearchParams(window.location.search);
      var roomParam = params.get('room');
      if (roomParam) {
        document.getElementById('input-room-code').value = roomParam;
        document.getElementById('entry-status').textContent = '招待コード ' + roomParam + ' が入っています。「参加」を押してね！';
      }
    } catch (e) {}

    setInterval(hostSimTick, 50);
    requestAnimationFrame(mainLoop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return {
    getHostState: function () { return hostState; },
    getSnapshot: function () { return viewSnapshot; },
    getMyPlayerId: function () { return myPlayerId; },
    getMyRole: function () { return myRole; },
    getMyImpostorIds: function () { return myImpostorIds; },
    sendAction: sendAction,
    resetViewportZoom: resetViewportZoom
  };
})();
