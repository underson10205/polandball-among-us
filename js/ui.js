// UI DOM Controller for Lobby, Reveal, Gameplay HUD, Modals, Meeting/Quick-Chat, Ejection, and Lie-Reveal
window.PBAmongUI = (function () {
  'use strict';

  var Data = window.PBAmongData;
  var MapMod = window.PBAmongMap;
  var Renderer = window.PBAmongRenderer;

  var STAMP_CYCLE = ['', 'white', 'sus', 'black'];
  var STAMP_LABELS = { '': '？', white: '〇シロ', sus: '△怪', black: '✕クロ' };
  var STAMP_CLASSES = { '': '', white: 's-white', sus: 's-sus', black: 's-black' };

  function showScreen(screenId) {
    var all = document.querySelectorAll('.screen');
    for (var i = 0; i < all.length; i++) {
      all[i].classList.toggle('active', all[i].id === screenId);
    }
  }

  function initHeroBalls() {
    var host = document.getElementById('hero-balls');
    if (!host) return;
    host.innerHTML = '';
    var ids = ['poland', 'japan', 'usa', 'uk'];
    for (var i = 0; i < ids.length; i++) {
      var cv = document.createElement('canvas');
      cv.width = 56;
      cv.height = 56;
      window.PBRenderer.renderBallToCanvas(cv, ids[i], i === 0 ? 'happy' : 'normal', i * 0.5);
      host.appendChild(cv);
    }
  }

  function renderCountryPicker(selectedId, humans, myPeerPid, easyMode, onSelect) {
    var grid = document.getElementById('country-picker');
    if (!grid) return;
    grid.innerHTML = '';

    var takenByOther = {};
    if (humans) {
      for (var i = 0; i < humans.length; i++) {
        if (humans[i].peerPid !== myPeerPid) {
          takenByOther[humans[i].countryId] = humans[i].name;
        }
      }
    }

    for (var c = 0; c < Data.COUNTRIES.length; c++) {
      (function (country) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'country-tile';
        btn.setAttribute('data-country-id', country.id);
        var takenName = takenByOther[country.id];
        if (country.id === selectedId) btn.classList.add('selected');
        if (takenName) btn.classList.add('taken');

        var cv = document.createElement('canvas');
        cv.width = 48;
        cv.height = 48;
        window.PBRenderer.renderBallToCanvas(cv, country.id, country.id === selectedId ? 'happy' : 'normal', 0);
        btn.appendChild(cv);

        var lbl = document.createElement('span');
        lbl.textContent = easyMode ? country.kana : country.name;
        btn.appendChild(lbl);

        if (takenName) {
          var sub = document.createElement('small');
          sub.textContent = takenName;
          sub.style.color = '#fbbf24';
          sub.style.fontSize = '10px';
          btn.appendChild(sub);
        }

        btn.onclick = function () {
          if (takenName) return;
          onSelect(country.id);
        };
        grid.appendChild(btn);
      })(Data.COUNTRIES[c]);
    }
  }

  function renderLobbyRoster(humans, totalPlayers, easyMode, lobbyCpuCountries) {
    var el = document.getElementById('lobby-roster');
    if (!el) return;
    el.innerHTML = '';

    var total = (totalPlayers !== undefined && totalPlayers !== null) ? Math.max(1, totalPlayers) : 10;
    var heading = document.getElementById('lobby-roster-heading');
    if (heading) {
      var cpuN = Math.max(0, total - humans.length);
      heading.textContent = '👥 参加者リスト（全' + total + '人：人間' + humans.length + '人' + (cpuN > 0 ? ('＋CPU' + cpuN + '人') : '・CPUなし') + '）';
    }
    var used = {};
    var added = {};
    var i;
    for (i = 0; i < humans.length; i++) used[humans[i].countryId] = true;

    var cpuPool = [];
    if (Array.isArray(lobbyCpuCountries)) {
      for (i = 0; i < lobbyCpuCountries.length; i++) {
        var cid = lobbyCpuCountries[i];
        if (used[cid] || added[cid]) continue;
        var info = Data.getCountry(cid);
        if (info && info.id === cid) {
          added[cid] = true;
          cpuPool.push(info);
        }
      }
    }
    var leftover = [];
    for (i = 0; i < Data.COUNTRIES.length; i++) {
      var cObj = Data.COUNTRIES[i];
      if (!used[cObj.id] && !added[cObj.id]) {
        leftover.push(cObj);
      }
    }
    for (i = leftover.length - 1; i > 0; i--) {
      var rj = Math.floor(Math.random() * (i + 1));
      var tmpC = leftover[i];
      leftover[i] = leftover[rj];
      leftover[rj] = tmpC;
    }
    for (i = 0; i < leftover.length; i++) {
      cpuPool.push(leftover[i]);
    }

    for (i = 0; i < total; i++) {
      var chip = document.createElement('div');
      var h = i < humans.length ? humans[i] : null;
      chip.className = 'roster-chip' + (h ? ' human' : '');
      var cInfo = h ? Data.getCountry(h.countryId) : (cpuPool.length ? cpuPool.shift() : Data.COUNTRIES[i % Data.COUNTRIES.length]);
      if (cInfo && cInfo.id) chip.setAttribute('data-country-id', cInfo.id);

      var icon = document.createElement('span');
      icon.textContent = cInfo ? cInfo.emoji : '🌍';
      chip.appendChild(icon);

      var nm = document.createElement('span');
      nm.textContent = h ? (h.name + '（' + (easyMode ? cInfo.kana : cInfo.name) + '）') : ((easyMode ? cInfo.kana : cInfo.name) + ' CPU');
      chip.appendChild(nm);

      var badge = document.createElement('span');
      badge.className = 'roster-badge';
      badge.textContent = h ? (h.peerPid === 0 ? 'ホスト' : '参加者') : 'CPU';
      chip.appendChild(badge);
      el.appendChild(chip);
    }
  }

  function renderRoleReveal(snapshot, myId, myRole, impostorIds) {
    var me = null;
    for (var i = 0; i < snapshot.players.length; i++) {
      if (snapshot.players[i].id === myId) { me = snapshot.players[i]; break; }
    }
    if (!me) return;
    var easy = !!(snapshot.settings && snapshot.settings.easyJapanese);
    var card = document.querySelector('.reveal-card');
    var badge = document.getElementById('reveal-role-badge');
    var title = document.getElementById('reveal-title');
    var desc = document.getElementById('reveal-desc');
    var cv = document.getElementById('reveal-canvas');

    var isImp = myRole === 'impostor';
    if (card) card.classList.toggle('impostor', isImp);
    if (badge) badge.textContent = isImp ? 'IMPOSTOR' : 'CREWMATE';
    if (title) {
      title.textContent = isImp
        ? (easy ? 'あなたは インポスター です！' : 'あなたは インポスター（裏切り者）です！')
        : (easy ? 'あなたは クルーメイト です！' : 'あなたは クルーメイト（乗組員）です！');
    }

    if (desc) {
      var baseDesc = '';
      if (isImp) {
        var partners = [];
        for (var j = 0; j < snapshot.players.length; j++) {
          var p = snapshot.players[j];
          if (p.id !== myId && impostorIds && impostorIds.indexOf(p.id) !== -1) {
            partners.push(Data.getCountryName(p.countryId, easy));
          }
        }
        var pText = partners.length ? (' / なかま: ' + partners.join(', ')) : '';
        baseDesc = (easy
          ? 'みんなに バレないように タスクを じゃまして きぜつさせよう！ 会議では うまく ウソを ついてね！'
          : 'クルーになりすまし、ベントや妨害（サボタージュ）を使って勝利をつかめ！会議では上手にアリバイを工作しよう！') + pText;
      } else {
        baseDesc = easy
          ? 'みんなで タスクを ぜんぶ おわらせるか、うそつき インポスターを かいぎで 見つけだそう！'
          : '船内のタスクをすべて完了するか、会議の推理でインポスター全員を追放しよう！';
      }
      if (snapshot.settings && snapshot.settings.languageMode === 'country') {
        baseDesc += ' / 🌐 国ごとの言語モード（話すたびに各国の割合で言語が変わるよ！）';
      }
      desc.textContent = baseDesc;
    }
    if (cv) {
      window.PBRenderer.renderBallToCanvas(cv, me.countryId, isImp ? 'angry' : 'happy', 0);
    }
  }

  function computeContextActions(snapshot, myId, myRole, impostorIds) {
    var me = null;
    var i;
    for (i = 0; i < snapshot.players.length; i++) {
      if (snapshot.players[i].id === myId) { me = snapshot.players[i]; break; }
    }
    if (!me) return {};

    var useAction = null;
    // Priority 1: Sabotage fix spot (alive only)
    if (me.alive && snapshot.sabotage && snapshot.sabotage.active) {
      for (i = 0; i < MapMod.SABOTAGE_FIX_SPOTS.length; i++) {
        var fs = MapMod.SABOTAGE_FIX_SPOTS[i];
        if (fs.sabotageId === snapshot.sabotage.active && Math.hypot(me.x - fs.x, me.y - fs.y) <= 84) {
          useAction = { type: 'fix_sabotage', sabotageId: fs.sabotageId, label: 'なおす!' };
          break;
        }
      }
    }

    // Priority 2: My incomplete tasks (alive or ghost crewmate!)
    if (!useAction && myRole !== 'impostor' && me.tasks) {
      for (i = 0; i < me.tasks.length; i++) {
        if (me.tasks[i].done) continue;
        for (var j = 0; j < MapMod.TASK_SPOTS.length; j++) {
          var sp = MapMod.TASK_SPOTS[j];
          if (sp.id === me.tasks[i].spotId && Math.hypot(me.x - sp.x, me.y - sp.y) <= 80) {
            useAction = { type: 'task', spotId: sp.id, taskId: sp.taskId, label: 'タスク' };
            break;
          }
        }
        if (useAction) break;
      }
    }

    // Priority 3: Emergency button, Security Cam, Admin Map (alive only)
    if (!useAction && me.alive) {
      if (!me.emergencyUsed && snapshot.emergencyCooldown <= 0 && (!snapshot.sabotage || !snapshot.sabotage.active) &&
          Math.hypot(me.x - MapMod.EMERGENCY_BUTTON.x, me.y - MapMod.EMERGENCY_BUTTON.y) <= 88) {
        useAction = { type: 'emergency', label: 'かいぎ!' };
      } else if (Math.hypot(me.x - MapMod.SECURITY_CAM_CONSOLE.x, me.y - MapMod.SECURITY_CAM_CONSOLE.y) <= 78) {
        useAction = { type: 'security', label: 'カメラ' };
      } else if (Math.hypot(me.x - MapMod.ADMIN_CONSOLE.x, me.y - MapMod.ADMIN_CONSOLE.y) <= 80) {
        useAction = { type: 'admin', label: 'アドミン' };
      }
    }

    // Nearest body for REPORT
    var nearBody = null;
    if (me.alive && snapshot.bodies) {
      for (i = 0; i < snapshot.bodies.length; i++) {
        if (Math.hypot(me.x - snapshot.bodies[i].x, me.y - snapshot.bodies[i].y) <= 130) {
          nearBody = snapshot.bodies[i];
          break;
        }
      }
    }

    // Nearest crew target for KILL (impostor alive only)
    var nearVictim = null;
    if (me.alive && myRole === 'impostor' && !me.inVent && snapshot.roundGraceLeft <= 0 && me.killCooldown <= 0) {
      var bestD = 92;
      for (i = 0; i < snapshot.players.length; i++) {
        var tgt = snapshot.players[i];
        var isFellowImp = (tgt.role === 'impostor') || (impostorIds && impostorIds.indexOf(tgt.id) !== -1);
        if (!tgt.alive || isFellowImp || tgt.id === myId) continue;
        var d = Math.hypot(me.x - tgt.x, me.y - tgt.y);
        if (d <= bestD) {
          bestD = d;
          nearVictim = tgt;
        }
      }
    }

    // Nearest vent for VENT (impostor alive only)
    var nearVent = null;
    if (me.alive && myRole === 'impostor') {
      if (me.inVent) {
        nearVent = MapMod.VENT_MAP[me.ventId] || true;
      } else {
        for (i = 0; i < MapMod.VENTS.length; i++) {
          if (Math.hypot(me.x - MapMod.VENTS[i].x, me.y - MapMod.VENTS[i].y) <= 74) {
            nearVent = MapMod.VENTS[i];
            break;
          }
        }
      }
    }

    return {
      me: me,
      useAction: useAction,
      nearBody: nearBody,
      nearVictim: nearVictim,
      nearVent: nearVent
    };
  }

  function updateGameplayHud(snapshot, myId, myRole, impostorIds) {
    var easy = !!(snapshot.settings && snapshot.settings.easyJapanese);
    var tp = snapshot.taskProgress || { done: 0, total: 1, ratio: 0 };
    var pct = Math.round(tp.ratio * 100);
    var lbl = document.getElementById('hud-task-label');
    var fill = document.getElementById('hud-task-fill');
    if (lbl) lbl.textContent = (easy ? 'みんなの タスク: ' : '全体タスク: ') + pct + '%';
    if (fill) fill.style.width = pct + '%';

    var ctxAct = computeContextActions(snapshot, myId, myRole, impostorIds);
    var me = ctxAct.me;
    if (!me) return ctxAct;

    var roomPill = document.getElementById('hud-room-name');
    if (roomPill) {
      var rid = MapMod.getRoomAt(me.x, me.y);
      roomPill.textContent = MapMod.getRoomName(rid, easy);
    }

    var gracePill = document.getElementById('hud-grace-pill');
    if (gracePill) {
      if (snapshot.roundGraceLeft > 0) {
        gracePill.classList.remove('hidden');
        gracePill.textContent = '🛡️ あんぜんタイム ' + snapshot.roundGraceLeft + 's';
      } else {
        gracePill.classList.add('hidden');
      }
    }

    var alertEl = document.getElementById('hud-alert-banner');
    if (alertEl) {
      if (snapshot.sabotage && snapshot.sabotage.active) {
        var sabInfo = Data.SABOTAGES[snapshot.sabotage.active];
        var timerStr = (snapshot.sabotage.timer > 0) ? (' (' + Math.ceil(snapshot.sabotage.timer) + 's!)') : '';
        alertEl.textContent = (sabInfo ? sabInfo.icon + ' ' + (easy ? sabInfo.kana : sabInfo.name) : '⚠️ 緊急異常') + timerStr;
        alertEl.classList.remove('hidden');
      } else {
        alertEl.classList.add('hidden');
      }
    }

    var ghostBanner = document.getElementById('hud-ghost-banner');
    if (ghostBanner) {
      ghostBanner.classList.toggle('hidden', !!me.alive);
    }

    // Update Task Drawer list only when changed
    var taskUl = document.getElementById('hud-task-list');
    if (taskUl && me.tasks) {
      var taskSig = (easy ? '1:' : '0:') + me.tasks.map(function (x) { return x.done ? '1' : '0'; }).join('');
      if (taskUl.getAttribute('data-sig') !== taskSig) {
        taskUl.setAttribute('data-sig', taskSig);
        taskUl.innerHTML = '';
        for (var t = 0; t < me.tasks.length; t++) {
          var tk = me.tasks[t];
          var tDef = Data.TASK_MAP[tk.taskId];
          var li = document.createElement('li');
          if (tk.done) li.className = 'done';
          li.textContent = (tk.done ? '✅ ' : '⬜ ') +
            MapMod.getRoomName(tk.roomId, easy) + '：' +
            (tDef ? (easy ? tDef.kana : tDef.name) : tk.taskId);
          taskUl.appendChild(li);
        }
      }
    }

    // Action Buttons
    var btnUse = document.getElementById('btn-act-use');
    var lblUse = document.getElementById('lbl-use-text');
    var btnRep = document.getElementById('btn-act-report');
    var btnKill = document.getElementById('btn-act-kill');
    var lblKill = document.getElementById('lbl-kill-cd');
    var btnVent = document.getElementById('btn-act-vent');
    var btnSab = document.getElementById('btn-act-sabotage');

    if (btnUse) {
      btnUse.disabled = !ctxAct.useAction;
      if (lblUse) lblUse.textContent = ctxAct.useAction ? ctxAct.useAction.label : 'つかう';
    }
    if (btnRep) {
      btnRep.disabled = !ctxAct.nearBody;
    }

    var showImp = myRole === 'impostor' && me.alive;
    if (btnKill) {
      btnKill.classList.toggle('hidden', !showImp);
      btnKill.disabled = !ctxAct.nearVictim;
      if (lblKill) {
        if (snapshot.roundGraceLeft > 0) lblKill.textContent = '🛡️' + snapshot.roundGraceLeft + 's';
        else if (me.killCooldown > 0) lblKill.textContent = Math.ceil(me.killCooldown) + 's';
        else lblKill.textContent = easy ? 'きぜつ' : 'たおす';
      }
    }
    if (btnVent) {
      btnVent.classList.toggle('hidden', !showImp);
      btnVent.disabled = !ctxAct.nearVent;
    }
    if (btnSab) {
      btnSab.classList.toggle('hidden', !showImp);
      btnSab.disabled = !!(snapshot.sabotage && snapshot.sabotage.active) || snapshot.sabotageCooldown > 0;
    }

    return ctxAct;
  }

  function getTagLabel(tag) {
    if (tag === 'contradiction') return '⚡ ツッコミ';
    if (tag === 'witness') return '🚨 もくげき！';
    if (tag === 'caller') return '🎤 会議をひらいた人';
    if (tag === 'vouch') return '〇 シロ証明';
    if (tag === 'suspect') return '👀 あやしい？';
    if (tag === 'question') return '❓ しつもん';
    if (tag === 'defense') return '💦 いいわけ';
    if (tag === 'skip') return '⏭️ スキップ提案';
    if (tag === 'system') return '📢 おしらせ';
    return '📍 アリバイ';
  }

  function renderSpotlight(snapshot, myId, easy, handlers, localUiState) {
    var m = snapshot.meeting;
    if (!m) return;
    var spotBox = document.getElementById('meeting-spotlight');
    var spCanvas = document.getElementById('spotlight-canvas');
    var tagEl = document.getElementById('spotlight-tag');
    var nameEl = document.getElementById('spotlight-name');
    var textEl = document.getElementById('spotlight-text');
    var jaSubEl = document.getElementById('spotlight-ja-sub');
    var nextBtn = document.getElementById('btn-meet-next');
    var voteNowBtn = document.getElementById('btn-meet-vote-now');
    if (!spotBox || !tagEl || !nameEl || !textEl) return;

    var isCountryMode = !!(snapshot.settings && snapshot.settings.languageMode === 'country');
    var showJa = !localUiState || localUiState.showJaTranslation !== false;
    spotBox.className = 'meeting-spotlight';
    if (jaSubEl) {
      jaSubEl.classList.add('hidden');
      jaSubEl.textContent = '';
    }
    textEl.setAttribute('dir', 'auto');
    var msg = m.currentSpeakerMsg;

    if (m.waitingForCaller && m.subPhase === 'discuss') {
      spotBox.classList.add('waiting-caller');
      var callerP = null;
      for (var c = 0; c < snapshot.players.length; c++) {
        if (snapshot.players[c].id === m.callerId) { callerP = snapshot.players[c]; break; }
      }
      var cName = callerP ? Data.getCountryName(callerP.countryId, easy) : 'みんな';
      if (spCanvas && callerP) {
        window.PBRenderer.renderBallToCanvas(spCanvas, callerP.countryId, 'normal', 0);
      }
      if (m.callerId === myId) {
        tagEl.textContent = '🎤 あなたのばん！（残り ' + (m.callerWaitTimer || 0) + 's）';
        nameEl.textContent = 'あなた（' + cName + '）';
        textEl.textContent = easy
          ? 'ボタンをおした あなたから 先に はなそう！（下のボタンで発言するか「みんなに聞く」をおしてね）'
          : '会議をひらいたあなたから先に話そう！下のボタンで発言するか「みんなに聞く」を押してね';
      } else {
        tagEl.textContent = '🎤 まっています（' + (m.callerWaitTimer || 0) + 's）';
        nameEl.textContent = cName;
        textEl.textContent = cName + ' が最初に話すのを待っています…';
      }
    } else if (msg) {
      if (msg.tag) spotBox.classList.add('tag-' + msg.tag);
      var sender = null;
      for (var s = 0; s < snapshot.players.length; s++) {
        if (snapshot.players[s].id === msg.senderId) { sender = snapshot.players[s]; break; }
      }
      if (spCanvas) {
        var cId = sender ? sender.countryId : 'poland';
        window.PBRenderer.renderBallToCanvas(spCanvas, cId, msg.sweating ? 'hurt' : 'happy', 0);
      }
      tagEl.textContent = msg.isCallerOpening ? '🎤 会議をひらいた人' : getTagLabel(msg.tag);
      var langNote = '';
      if (isCountryMode && msg.langLabel) {
        var spRare = (typeof msg.langPct === 'number') && msg.langPct < 5;
        langNote = ' [' + (spRare ? '✨' : '') + (msg.langShortLabel || msg.langLabel) + (typeof msg.langPct === 'number' ? (' ' + msg.langPct + '%') : '') + ']';
      }
      nameEl.textContent = sender
        ? (Data.getCountryName(sender.countryId, easy) + langNote + (msg.sweating ? ' 💦' : ''))
        : (easy ? 'おしらせ' : '宇宙船システム');
      textEl.textContent = msg.text;
      if (jaSubEl && showJa && msg.jaText && msg.jaText !== msg.text) {
        jaSubEl.textContent = '🇯🇵 ' + msg.jaText;
        jaSubEl.classList.remove('hidden');
      }
    }

    if (nextBtn) {
      nextBtn.disabled = m.subPhase !== 'discuss' || !!m.allCpusFinished;
      nextBtn.textContent = m.waitingForCaller
        ? '⏭️ みんなに聞く'
        : (m.allCpusFinished ? '✅ 全員発言済' : '⏭️ つぎの人へ');
      nextBtn.onclick = function () {
        if (handlers.onNextSpeaker) handlers.onNextSpeaker();
      };
    }
    if (voteNowBtn) {
      voteNowBtn.disabled = m.subPhase !== 'discuss';
      voteNowBtn.textContent = (m.allCpusFinished && m.subPhase === 'discuss') ? '🗳️ 話し合い終了→投票へ' : '🗳️ 投票へ';
      voteNowBtn.className = (m.allCpusFinished && m.subPhase === 'discuss') ? 'btn sm warning' : 'btn sm primary';
      voteNowBtn.onclick = function () {
        if (handlers.onStartVoting) handlers.onStartVoting();
      };
    }
  }

  function renderAlibiSummaryBoard(snapshot, easy) {
    var board = document.getElementById('alibi-summary-board');
    if (!board) return;
    var m = snapshot.meeting;
    if (!m) return;
    board.innerHTML = '';

    var pMap = {};
    var i;
    for (i = 0; i < snapshot.players.length; i++) {
      pMap[snapshot.players[i].id] = snapshot.players[i];
    }

    var contradictions = m.contradictions || [];
    var suspectFlags = {};

    // Section 0: Exact Body Discovery Spot (Room or Corridor + exact map pin)
    if (m.reason === 'body' && ((m.bodyX !== null && m.bodyX !== undefined) || m.bodyRoomId)) {
      var bodyCard = document.createElement('div');
      bodyCard.className = 'summary-body-card';

      var bodyLocText = (easy ? m.bodyLocationKana : m.bodyLocationLabel) ||
        (m.bodyRoomId ? MapMod.getRoomName(m.bodyRoomId, easy) : '');
      var victimText = m.victimCountryId ? ('（' + Data.getCountryName(m.victimCountryId, easy) + '）') : '';
      var bodyTitle = document.createElement('div');
      bodyTitle.className = 'summary-body-title';
      bodyTitle.textContent = (easy ? '📍 げんば：' : '📍 発見現場：') + bodyLocText + victimText;
      bodyCard.appendChild(bodyTitle);

      var spotCv = document.createElement('canvas');
      spotCv.className = 'body-spot-mini-canvas';
      spotCv.width = 480;
      spotCv.height = 295;
      bodyCard.appendChild(spotCv);
      Renderer.renderBodySpotMap(spotCv, snapshot, easy);

      board.appendChild(bodyCard);
    }

    // Section 1: Clear Contradictions (Lies detected!)
    var sec1Title = document.createElement('div');
    sec1Title.className = 'summary-section-title';
    sec1Title.textContent = '⚡ 見つけたウソ・話の食い違い';
    board.appendChild(sec1Title);

    if (!contradictions.length) {
      var noContr = document.createElement('div');
      noContr.className = 'summary-empty';
      noContr.textContent = easy
        ? 'まだ ウソの しょうこは 見つかっていないよ。みんなの 話を 聞いてみよう！'
        : 'まだ話の食い違いは見つかっていません。みんなの証言やワンタップ質問で確かめよう！';
      board.appendChild(noContr);
    } else {
      var grouped = {};
      var groupKeys = [];
      for (i = 0; i < contradictions.length; i++) {
        var ct = contradictions[i];
        suspectFlags[ct.suspectId] = true;
        var gk = ct.suspectId + '|' + ct.claimedRoom + '|' + ct.seenRoom;
        if (!grouped[gk]) {
          grouped[gk] = { suspectId: ct.suspectId, claimedRoom: ct.claimedRoom, seenRoom: ct.seenRoom, witnessIds: [] };
          groupKeys.push(gk);
        }
        if (grouped[gk].witnessIds.indexOf(ct.witnessId) === -1) {
          grouped[gk].witnessIds.push(ct.witnessId);
        }
      }
      for (i = 0; i < groupKeys.length; i++) {
        var g = grouped[groupKeys[i]];
        var susP = pMap[g.suspectId];
        var sN = susP ? Data.getCountryName(susP.countryId, easy) : '?';
        var wNames = g.witnessIds.slice(0, 3).map(function (wid) {
          return pMap[wid] ? Data.getCountryName(pMap[wid].countryId, easy) : '?';
        });
        var extra = g.witnessIds.length > 3 ? (' ほか' + (g.witnessIds.length - 3) + '人') : '';

        var card = document.createElement('div');
        card.className = 'summary-contr-card';
        var cTitle = document.createElement('div');
        cTitle.className = 'summary-contr-title';
        cTitle.textContent = '🚨 ' + sN + ' の話がおかしい！';
        var cClaim = document.createElement('div');
        cClaim.textContent = '・本人の話：「' + MapMod.getRoomName(g.claimedRoom, easy) + '」にいた';
        var cSeen = document.createElement('div');
        cSeen.textContent = '・目撃情報：' + wNames.join('・') + extra + ' が「' + MapMod.getRoomName(g.seenRoom, easy) + '」で見た！';
        card.appendChild(cTitle);
        card.appendChild(cClaim);
        card.appendChild(cSeen);
        board.appendChild(card);
      }
    }

    // Section 2: Grouped Room Alibis
    var sec2Title = document.createElement('div');
    sec2Title.className = 'summary-section-title';
    sec2Title.textContent = '📍 みんなが「いた」と言った場所';
    board.appendChild(sec2Title);

    var claims = m.alibiClaims || {};
    var byRoom = {};
    var roomKeys = [];
    for (var pid in claims) {
      if (!Object.prototype.hasOwnProperty.call(claims, pid)) continue;
      var cl = claims[pid];
      if (!cl || !cl.roomId) continue;
      if (!byRoom[cl.roomId]) {
        byRoom[cl.roomId] = [];
        roomKeys.push(cl.roomId);
      }
      byRoom[cl.roomId].push(pid);
    }

    if (!roomKeys.length) {
      var noClaims = document.createElement('div');
      noClaims.className = 'summary-empty';
      noClaims.textContent = 'これからみんなが「どこにいたか」を順番に話します…';
      board.appendChild(noClaims);
    } else {
      for (i = 0; i < roomKeys.length; i++) {
        var rid = roomKeys[i];
        var rCard = document.createElement('div');
        rCard.className = 'summary-room-card';
        var rTitle = document.createElement('div');
        rTitle.className = 'summary-room-name';
        rTitle.textContent = '📍 ' + MapMod.getRoomName(rid, easy);
        rCard.appendChild(rTitle);

        var chips = document.createElement('div');
        chips.className = 'summary-room-chips';
        var list = byRoom[rid];
        for (var j = 0; j < list.length; j++) {
          var pl = pMap[list[j]];
          if (!pl) continue;
          var chip = document.createElement('div');
          chip.className = 'summary-person-chip' + (suspectFlags[pl.id] ? ' suspect-flag' : '');
          var cv = document.createElement('canvas');
          cv.width = 22;
          cv.height = 22;
          window.PBRenderer.renderBallToCanvas(cv, pl.countryId, pl.alive ? 'normal' : 'dead', 0);
          chip.appendChild(cv);

          var nm = document.createElement('span');
          nm.textContent = Data.getCountryName(pl.countryId, easy) + (suspectFlags[pl.id] ? ' ⚡ウソかも' : '');
          chip.appendChild(nm);
          chips.appendChild(chip);
        }
        rCard.appendChild(chips);
        board.appendChild(rCard);
      }
    }
  }

  function renderMeetingScreen(snapshot, myId, localUiState, handlers) {
    var m = snapshot.meeting;
    if (!m) return;
    var easy = !!(snapshot.settings && snapshot.settings.easyJapanese);
    var isCountryMode = !!(snapshot.settings && snapshot.settings.languageMode === 'country');
    var showJa = localUiState.showJaTranslation !== false;

    var trBtn = document.getElementById('btn-meet-translate');
    if (trBtn) {
      trBtn.classList.toggle('hidden', !isCountryMode);
      trBtn.textContent = showJa ? '🌐 日本語訳ON' : '🌐 日本語訳OFF';
    }
    var chatLogPre = document.getElementById('meeting-chat-log');
    if (chatLogPre) {
      chatLogPre.classList.toggle('hide-ja-sub', !showJa);
    }

    var badge = document.getElementById('meeting-phase-badge');
    var title = document.getElementById('meeting-reason-title');
    var timerEl = document.getElementById('meeting-timer');
    if (badge) {
      if (m.subPhase === 'discuss') badge.textContent = easy ? '💬 はなしあい タイム' : '💬 話し合いタイム';
      else if (m.subPhase === 'voting') badge.textContent = easy ? '🗳️ とうひょう タイム！' : '🗳️ 投票タイム！';
      else badge.textContent = easy ? '📊 けっか はっぴょう' : '📊 投票結果';
    }
    if (title) {
      var bodyLocTitle = (easy ? m.bodyLocationKana : m.bodyLocationLabel) || (m.bodyRoomId ? MapMod.getRoomName(m.bodyRoomId, easy) : '');
      title.textContent = '第' + m.number + '回 会議' + (bodyLocTitle ? ('（' + bodyLocTitle + '）') : '');
    }
    if (timerEl) timerEl.textContent = String(m.timer);

    // Lightweight update of spotlight countdown/waiting guide every tick
    renderSpotlight(snapshot, myId, easy, handlers, localUiState);

    var stampVer = localUiState.stampVer || 0;
    var voteCount = m.votes ? Object.keys(m.votes).length : 0;
    var claimCount = m.alibiClaims ? Object.keys(m.alibiClaims).length : 0;
    var contrCount = m.contradictions ? m.contradictions.length : 0;
    var sweatCount = m.sweatingIds ? Object.keys(m.sweatingIds).length : 0;
    var renderKey = [
      m.number,
      m.subPhase,
      m.waitingForCaller ? 1 : 0,
      m.allCpusFinished ? 1 : 0,
      m.messages.length,
      voteCount,
      claimCount,
      contrCount,
      sweatCount,
      stampVer,
      localUiState.quickTab || 'ask',
      localUiState.quickTargetId || '',
      localUiState.suspectTargetId || '',
      localUiState.sightingTargetId || '',
      localUiState.sightingPlaceKind || '',
      localUiState.sightingRoomId || '',
      localUiState.sightingDir || '',
      localUiState.claimSubMode || 'route',
      localUiState.claimFromRoomId || '',
      localUiState.claimToRoomId || '',
      localUiState.claimPartnerId || '',
      localUiState.myRole || '',
      (localUiState.myImpostorIds || []).join(','),
      localUiState.showAlibiMap ? 1 : 0,
      showJa ? 1 : 0,
      isCountryMode ? 1 : 0,
      isCountryMode ? snapshot.players.map(function (pl) { return pl.spokenLang ? pl.spokenLang.code : ''; }).join(',') : '',
      easy ? 1 : 0
    ].join('|');

    if (localUiState.lastMeetingRenderKey === renderKey) {
      return;
    }
    localUiState.lastMeetingRenderKey = renderKey;

    var me = null;
    var i;
    for (i = 0; i < snapshot.players.length; i++) {
      if (snapshot.players[i].id === myId) { me = snapshot.players[i]; break; }
    }
    var iAmAlive = !!(me && me.alive);
    var myRoleLocal = localUiState.myRole || (me && me.role) || 'crewmate';
    var myImpIds = localUiState.myImpostorIds || [];
    var alreadyVoted = !!(m.votes && m.votes[myId]);
    var canVoteNow = iAmAlive && m.subPhase === 'voting' && !alreadyVoted;

    var skipBtn = document.getElementById('btn-vote-skip');
    if (skipBtn) {
      skipBtn.disabled = !canVoteNow;
      skipBtn.onclick = function () { handlers.onVote('skip'); };
    }

    // Player Cards + Stamps + Voting
    var pGrid = document.getElementById('meeting-player-grid');
    if (pGrid) {
      pGrid.innerHTML = '';
      for (i = 0; i < snapshot.players.length; i++) {
        (function (p) {
          var card = document.createElement('div');
          var hasVoted = !!(m.votes && m.votes[p.id]);
          var isKnownImp = (p.role === 'impostor') || (myRoleLocal === 'impostor' && myImpIds.indexOf(p.id) !== -1);
          var showImpMark = (myRoleLocal === 'impostor' || !iAmAlive) && isKnownImp;
          card.className = 'm-player-card' + (!p.alive ? ' dead' : '') + (hasVoted ? ' voted-mark' : '') + (showImpMark ? ' impostor-card' : '');

          var cv = document.createElement('canvas');
          cv.width = 34;
          cv.height = 34;
          window.PBRenderer.renderBallToCanvas(cv, p.countryId, p.alive ? 'normal' : 'dead', 0);
          card.appendChild(cv);

          var info = document.createElement('div');
          info.className = 'm-player-info';
          var nm = document.createElement('div');
          nm.className = 'm-player-name' + (showImpMark ? ' impostor-name' : '');
          var sweat = (m.sweatingIds && m.sweatingIds[p.id]) ? ' 💦' : '';
          nm.textContent = (showImpMark ? '😈 ' : '') + Data.getCountryName(p.countryId, easy) + (p.id === myId ? '(自分)' : '') + sweat;
          info.appendChild(nm);

          var sub = document.createElement('div');
          sub.className = 'm-player-sub';
          if (!p.alive) {
            sub.textContent = '💫 きぜつ';
          } else if (m.subPhase === 'vote_result' && m.result && m.result.counts) {
            sub.textContent = '🗳️ ' + (m.result.counts[p.id] || 0) + '票';
          } else if (hasVoted) {
            sub.textContent = '✅ とうひょう済';
          } else if (m.alibiClaims && m.alibiClaims[p.id]) {
            sub.textContent = '📍 ' + MapMod.getRoomName(m.alibiClaims[p.id].roomId, easy);
          } else if (showImpMark && p.id !== myId && myRoleLocal === 'impostor') {
            sub.textContent = easy ? '😈 インポスターなかま' : '😈 インポスター仲間';
          } else {
            sub.textContent = p.isCpu ? 'CPU' : 'プレイヤー';
          }
          info.appendChild(sub);

          if (isCountryMode && p.spokenLang) {
            var lTag = document.createElement('div');
            var isRare = p.spokenLang.pct < 5;
            lTag.className = 'lang-tag' + (isRare ? ' rare' : '');
            lTag.title = p.spokenLang.label + '（' + p.spokenLang.pct + '%）';
            lTag.textContent = (isRare ? '✨' : '🌐') + (p.spokenLang.shortLabel || p.spokenLang.label) + ' ' + p.spokenLang.pct + '%';
            info.appendChild(lTag);
          }
          card.appendChild(info);

          // Personal Deduction Stamp Button (White / Sus / Black)
          var stVal = (localUiState.stamps && localUiState.stamps[p.id]) || '';
          var stBtn = document.createElement('button');
          stBtn.type = 'button';
          stBtn.className = 'stamp-btn ' + (STAMP_CLASSES[stVal] || '');
          stBtn.setAttribute('data-stamp-player', p.id);
          stBtn.textContent = STAMP_LABELS[stVal] || '？';
          stBtn.onclick = function () {
            var idx = STAMP_CYCLE.indexOf(stVal);
            localUiState.stamps[p.id] = STAMP_CYCLE[(idx + 1) % STAMP_CYCLE.length];
            localUiState.stampVer = (localUiState.stampVer || 0) + 1;
            renderMeetingScreen(snapshot, myId, localUiState, handlers);
          };
          card.appendChild(stBtn);

          if (p.alive) {
            var vBtn = document.createElement('button');
            vBtn.type = 'button';
            vBtn.className = 'vote-btn';
            vBtn.setAttribute('data-vote-player', p.id);
            vBtn.textContent = '投票';
            vBtn.disabled = !canVoteNow;
            vBtn.onclick = function () { handlers.onVote(p.id); };
            card.appendChild(vBtn);
          }

          pGrid.appendChild(card);
        })(snapshot.players[i]);
      }
    }

    // Chat Log (append only new messages + enqueue speech synthesis sequentially)
    var chatLog = document.getElementById('meeting-chat-log');
    var newPublicMsgs = [];
    if (chatLog) {
      if (localUiState.lastRenderedMeetingNo !== m.number) {
        chatLog.innerHTML = '';
        localUiState.renderedMsgIds = {};
        localUiState.spokenMsgIds = {};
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
        localUiState.lastRenderedMeetingNo = m.number;
        if (window.PBAmongSpeech) window.PBAmongSpeech.stop();
      }
      var added = false;
      for (i = 0; i < m.messages.length; i++) {
        var msg = m.messages[i];
        if (localUiState.renderedMsgIds[msg.id]) continue;
        // Hide ghost messages from living players
        if (msg.ghostOnly && iAmAlive) continue;

        localUiState.renderedMsgIds[msg.id] = true;
        added = true;
        if (!msg.ghostOnly) newPublicMsgs.push(msg);

        var row = document.createElement('div');
        row.className = 'chat-item tag-' + (msg.tag || 'chat');

        if (msg.senderId === 'system') {
          row.textContent = '📢 ' + msg.text;
        } else {
          var sender = null;
          for (var sp = 0; sp < snapshot.players.length; sp++) {
            if (snapshot.players[sp].id === msg.senderId) { sender = snapshot.players[sp]; break; }
          }
          var av = document.createElement('canvas');
          av.width = 28;
          av.height = 28;
          if (sender) {
            window.PBRenderer.renderBallToCanvas(av, sender.countryId, msg.sweating ? 'hurt' : 'normal', 0);
          }
          row.appendChild(av);

          var box = document.createElement('div');
          var sName = document.createElement('div');
          sName.className = 'chat-sender';
          sName.textContent = (sender ? Data.getCountryName(sender.countryId, easy) : 'だれか') + (msg.sweating ? ' 💦' : '');
          if (isCountryMode && msg.langLabel) {
            var cBadge = document.createElement('span');
            var cRare = (typeof msg.langPct === 'number') && msg.langPct < 5;
            cBadge.className = 'chat-lang-badge' + (cRare ? ' rare' : '');
            cBadge.title = msg.langLabel + (typeof msg.langPct === 'number' ? ('（' + msg.langPct + '%）') : '');
            cBadge.textContent = (cRare ? '✨' : '') + (msg.langShortLabel || msg.langLabel) + (typeof msg.langPct === 'number' ? (' ' + msg.langPct + '%') : '');
            sName.appendChild(cBadge);
          }
          var txtEl = document.createElement('div');
          txtEl.setAttribute('dir', 'auto');
          txtEl.textContent = msg.text;
          box.appendChild(sName);
          box.appendChild(txtEl);
          if (msg.jaText && msg.jaText !== msg.text) {
            var jaEl = document.createElement('div');
            jaEl.className = 'chat-ja-sub';
            jaEl.textContent = '🇯🇵 ' + msg.jaText;
            box.appendChild(jaEl);
          }
          row.appendChild(box);
        }
        chatLog.appendChild(row);
      }
      if (added) {
        chatLog.scrollTop = chatLog.scrollHeight;
      }
    }

    if (newPublicMsgs.length && window.PBAmongSpeech) {
      if (!localUiState.spokenMsgIds) localUiState.spokenMsgIds = {};
      for (var nmi = 0; nmi < newPublicMsgs.length; nmi++) {
        var pm = newPublicMsgs[nmi];
        if (localUiState.spokenMsgIds[pm.id]) continue;
        localUiState.spokenMsgIds[pm.id] = true;
        var spPlayer = null;
        for (i = 0; i < snapshot.players.length; i++) {
          if (snapshot.players[i].id === pm.senderId) { spPlayer = snapshot.players[i]; break; }
        }
        var spCountry = spPlayer ? spPlayer.countryId : null;
        var spName = spPlayer ? Data.getCountryName(spPlayer.countryId, easy) : '';
        window.PBAmongSpeech.speakMessage(pm, spCountry, spName);
      }
    }

    // Summary Board vs Map Toggle
    var sumBoard = document.getElementById('alibi-summary-board');
    var mapWrap = document.getElementById('alibi-map-wrap');
    var toggleBtn = document.getElementById('btn-toggle-alibi-view');
    if (sumBoard && mapWrap) {
      sumBoard.classList.toggle('hidden', !!localUiState.showAlibiMap);
      mapWrap.classList.toggle('hidden', !localUiState.showAlibiMap);
    }
    if (toggleBtn) {
      toggleBtn.textContent = localUiState.showAlibiMap ? '📋 まとめでみる' : '🗺️ 地図でみる';
    }

    if (localUiState.showAlibiMap) {
      var alibiCanvas = document.getElementById('alibi-canvas');
      if (alibiCanvas) Renderer.renderAlibiMap(alibiCanvas, snapshot, easy);
    } else {
      renderAlibiSummaryBoard(snapshot, easy);
    }

    // Quick One-Tap Chat Builder
    renderQuickChatControls(snapshot, myId, localUiState, handlers.onQuickAction);
  }

  function renderQuickChatControls(snapshot, myId, localUiState, onQuickAction) {
    var box = document.getElementById('quick-chat-content');
    var actionDock = document.getElementById('quick-chat-actions') || box;
    if (!box) return;
    var easy = !!(snapshot.settings && snapshot.settings.easyJapanese);
    var tab = localUiState.quickTab || 'ask';
    var m = snapshot.meeting || {};
    var aliveOthers = [];
    var me = null;
    var i;
    for (i = 0; i < snapshot.players.length; i++) {
      var p = snapshot.players[i];
      if (p.id === myId) me = p;
      else if (p.alive) aliveOthers.push(p);
    }

    function findAliveById(pid) {
      if (!pid) return null;
      for (var k = 0; k < aliveOthers.length; k++) {
        if (aliveOthers[k].id === pid) return aliveOthers[k];
      }
      return null;
    }

    function actionKey(qAct) {
      return [
        qAct.kind || '',
        qAct.targetId || '',
        qAct.roomId || '',
        qAct.fromRoomId || '',
        qAct.toRoomId || '',
        qAct.direction || '',
        qAct.fleeing ? '1' : '0'
      ].join('|');
    }

    function isSent(qAct) {
      return !!(localUiState.sentActionKeys && localUiState.sentActionKeys[actionKey(qAct)]);
    }

    function sendOnce(qAct) {
      if (!localUiState.sentActionKeys) localUiState.sentActionKeys = {};
      var k = actionKey(qAct);
      if (localUiState.sentActionKeys[k]) return;
      localUiState.sentActionKeys[k] = true;
      onQuickAction(qAct);
      renderQuickChatControls(snapshot, myId, localUiState, onQuickAction);
    }

    function bindOnceBtn(btn, qAct, label) {
      var sent = isSent(qAct);
      btn.disabled = sent;
      btn.textContent = label + (sent ? '（発言済み）' : '');
      btn.onclick = function () {
        sendOnce(qAct);
      };
    }

    box.innerHTML = '';
    if (actionDock && actionDock !== box) actionDock.innerHTML = '';
    if (!me || !me.alive) {
      var ghostNote = document.createElement('span');
      ghostNote.style.fontSize = '12px';
      ghostNote.style.color = '#94a3b8';
      ghostNote.textContent = '👻 きぜつ中は 下の入力欄から 幽霊チャット（幽霊どうしのみ）が おくれます';
      box.appendChild(ghostNote);
      return;
    }

    if (tab === 'ask') {
      var askTarget = findAliveById(localUiState.quickTargetId);
      if (!askTarget && aliveOthers.length) {
        askTarget = aliveOthers[0];
        localUiState.quickTargetId = askTarget.id;
      } else if (!askTarget) {
        localUiState.quickTargetId = null;
      }
      for (i = 0; i < aliveOthers.length; i++) {
        (function (pl) {
          var ch = document.createElement('button');
          ch.type = 'button';
          ch.className = 'qchip' + (localUiState.quickTargetId === pl.id ? ' active' : '');
          ch.textContent = Data.getCountryName(pl.countryId, easy);
          ch.onclick = function () {
            localUiState.quickTargetId = pl.id;
            renderQuickChatControls(snapshot, myId, localUiState, onQuickAction);
          };
          box.appendChild(ch);
        })(aliveOthers[i]);
      }
      if (askTarget) {
        var askTargetName = Data.getCountryName(askTarget.countryId, easy);
        var askRow = document.createElement('div');
        askRow.className = 'quick-action-row';

        var askWhere = document.createElement('button');
        askWhere.type = 'button';
        askWhere.className = 'btn sm primary';
        askWhere.id = 'btn-q-ask-where';
        askWhere.textContent = '❓ ' + askTargetName + ' はどこにいたの？';
        askWhere.onclick = function () {
          onQuickAction({ kind: 'ask_where', targetId: askTarget.id });
        };

        var askWith = document.createElement('button');
        askWith.type = 'button';
        askWith.className = 'btn sm accent';
        askWith.id = 'btn-q-ask-with';
        askWith.textContent = '👥 ' + askTargetName + ' はだれといたの？';
        askWith.onclick = function () {
          onQuickAction({ kind: 'ask_with', targetId: askTarget.id });
        };

        var askSaw = document.createElement('button');
        askSaw.type = 'button';
        askSaw.className = 'btn sm secondary';
        askSaw.id = 'btn-q-ask-saw';
        askSaw.textContent = '👀 ' + askTargetName + ' はだれかを見た？';
        askSaw.onclick = function () {
          onQuickAction({ kind: 'ask_saw', targetId: askTarget.id });
        };

        askRow.appendChild(askWhere);
        askRow.appendChild(askWith);
        askRow.appendChild(askSaw);
        actionDock.appendChild(askRow);
      }
    } else if (tab === 'sighting') {
      var sightTarget = findAliveById(localUiState.sightingTargetId);
      if (!sightTarget) localUiState.sightingTargetId = null;
      var sightTargetName = sightTarget ? Data.getCountryName(sightTarget.countryId, easy) : '';

      var placeKind = localUiState.sightingPlaceKind || null;
      var placeRoomId = localUiState.sightingRoomId || null;
      var placeDir = localUiState.sightingDir || null;
      if (placeKind === 'body' && m.reason !== 'body') {
        placeKind = null;
        localUiState.sightingPlaceKind = null;
      }

      var DIR_ITEMS = [
        { id: 'up', label: easy ? '⬆️ うえ（北）' : '⬆️ 上（北）方向', short: easy ? 'うえ方向' : '上（北）方向' },
        { id: 'down', label: easy ? '⬇️ した（南）' : '⬇️ 下（南）方向', short: easy ? 'した方向' : '下（南）方向' },
        { id: 'left', label: easy ? '⬅️ ひだり（西）' : '⬅️ 左（西）方向', short: easy ? 'ひだり方向' : '左（西）方向' },
        { id: 'right', label: easy ? '➡️ みぎ（東）' : '➡️ 右（東）方向', short: easy ? 'みぎ方向' : '右（東）方向' }
      ];
      var placeLabel = '';
      if (placeKind === 'body') {
        placeLabel = easy ? (m.bodyLocationKana || 'はっけんげんば') : (m.bodyLocationLabel || '発見現場');
      } else if (placeKind === 'room' && placeRoomId) {
        placeLabel = MapMod.getRoomName(placeRoomId, easy);
      } else if (placeKind === 'dir' && placeDir) {
        for (i = 0; i < DIR_ITEMS.length; i++) {
          if (DIR_ITEMS[i].id === placeDir) { placeLabel = DIR_ITEMS[i].short; break; }
        }
      }

      var sHint = document.createElement('div');
      sHint.className = 'qpick-hint';
      if (sightTarget && placeLabel) {
        sHint.textContent = '✅ 「' + sightTargetName + ' × ' + placeLabel + '」準備OK！ 下のボタンで発言しよう';
      } else if (sightTarget) {
        sHint.textContent = '🎯 ' + sightTargetName + ' をどこで見た？ ②場所か方向をえらんでね';
      } else if (placeLabel) {
        sHint.textContent = '📍 「' + placeLabel + '」を選択中 — ①だれを見たか国をえらんでね';
      } else {
        sHint.textContent = easy
          ? '👇 ①みた国をえらぶ → ②ばしょ・ほうこうをえらぶ → ③ボタンではつげん！'
          : '👇 ①見た国をえらぶ → ②場所または方向をえらぶ → ③ボタンで発言！';
      }
      box.appendChild(sHint);

      // Step 1: Country chips (explicit selection, never auto-selected)
      var lbl1 = document.createElement('div');
      lbl1.className = 'qgroup-label';
      lbl1.textContent = '① だれを見た？';
      box.appendChild(lbl1);

      for (i = 0; i < aliveOthers.length; i++) {
        (function (pl) {
          var ch = document.createElement('button');
          ch.type = 'button';
          ch.className = 'qchip sighting-chip' + (localUiState.sightingTargetId === pl.id ? ' active' : '');
          ch.setAttribute('data-player-id', pl.id);
          ch.textContent = Data.getCountryName(pl.countryId, easy);
          ch.onclick = function () {
            localUiState.sightingTargetId = (localUiState.sightingTargetId === pl.id) ? null : pl.id;
            renderQuickChatControls(snapshot, myId, localUiState, onQuickAction);
          };
          box.appendChild(ch);
        })(aliveOthers[i]);
      }

      // Step 2: Body spot + Direction + Room chips
      var lbl2 = document.createElement('div');
      lbl2.className = 'qgroup-label';
      lbl2.textContent = '② どこで・どっちの方向？';
      box.appendChild(lbl2);

      if (m.reason === 'body' && (m.bodyRoomId || m.bodyLocationLabel)) {
        var bChip = document.createElement('button');
        bChip.type = 'button';
        bChip.className = 'qchip body-chip' + (placeKind === 'body' ? ' active' : '');
        bChip.setAttribute('data-place', 'body');
        bChip.textContent = easy ? '📍 はっけんげんば' : '📍 発見現場';
        bChip.onclick = function () {
          if (localUiState.sightingPlaceKind === 'body') {
            localUiState.sightingPlaceKind = null;
            localUiState.sightingRoomId = null;
          } else {
            localUiState.sightingPlaceKind = 'body';
            localUiState.sightingRoomId = m.bodyRoomId || 'cafeteria';
            localUiState.sightingDir = null;
          }
          renderQuickChatControls(snapshot, myId, localUiState, onQuickAction);
        };
        box.appendChild(bChip);
      }

      for (i = 0; i < DIR_ITEMS.length; i++) {
        (function (di) {
          var dc = document.createElement('button');
          dc.type = 'button';
          dc.className = 'qchip dir-chip' + (placeKind === 'dir' && placeDir === di.id ? ' active' : '');
          dc.setAttribute('data-dir', di.id);
          dc.textContent = di.label;
          dc.onclick = function () {
            if (localUiState.sightingPlaceKind === 'dir' && localUiState.sightingDir === di.id) {
              localUiState.sightingPlaceKind = null;
              localUiState.sightingDir = null;
            } else {
              localUiState.sightingPlaceKind = 'dir';
              localUiState.sightingDir = di.id;
              localUiState.sightingRoomId = null;
            }
            renderQuickChatControls(snapshot, myId, localUiState, onQuickAction);
          };
          box.appendChild(dc);
        })(DIR_ITEMS[i]);
      }

      for (i = 0; i < MapMod.ROOMS.length; i++) {
        (function (rm) {
          var rc = document.createElement('button');
          rc.type = 'button';
          rc.className = 'qchip room-chip' + (placeKind === 'room' && placeRoomId === rm.id ? ' active' : '');
          rc.setAttribute('data-room-id', rm.id);
          rc.textContent = (easy ? rm.kana : rm.name);
          rc.onclick = function () {
            if (localUiState.sightingPlaceKind === 'room' && localUiState.sightingRoomId === rm.id) {
              localUiState.sightingPlaceKind = null;
              localUiState.sightingRoomId = null;
            } else {
              localUiState.sightingPlaceKind = 'room';
              localUiState.sightingRoomId = rm.id;
              localUiState.sightingDir = null;
            }
            renderQuickChatControls(snapshot, myId, localUiState, onQuickAction);
          };
          box.appendChild(rc);
        })(MapMod.ROOMS[i]);
      }

      // Step 3: Action buttons reflecting exact selection
      var sightRow = document.createElement('div');
      sightRow.className = 'quick-action-row';
      var isBodyMeet = (m.reason === 'body');

      if (sightTarget && placeKind === 'dir' && placeDir) {
        var dirFleeBtn = document.createElement('button');
        dirFleeBtn.type = 'button';
        dirFleeBtn.id = 'btn-q-saw-dir-flee';
        dirFleeBtn.className = 'btn sm danger';
        bindOnceBtn(
          dirFleeBtn,
          { kind: 'claim_saw_direction', targetId: sightTarget.id, direction: placeDir, fleeing: true },
          '🏃 ' + sightTargetName + ' が' + (isBodyMeet ? '現場から ' : ' ') + placeLabel + ' へ走り去った！'
        );
        sightRow.appendChild(dirFleeBtn);

        var dirGoBtn = document.createElement('button');
        dirGoBtn.type = 'button';
        dirGoBtn.id = 'btn-q-saw-dir-go';
        dirGoBtn.className = 'btn sm primary';
        bindOnceBtn(
          dirGoBtn,
          { kind: 'claim_saw_direction', targetId: sightTarget.id, direction: placeDir, fleeing: false },
          '🚶 ' + sightTargetName + ' が ' + placeLabel + ' へ向かって行くのを見た！'
        );
        sightRow.appendChild(dirGoBtn);
      } else if (sightTarget && placeKind === 'body' && placeRoomId) {
        var bAtBtn = document.createElement('button');
        bAtBtn.type = 'button';
        bAtBtn.id = 'btn-q-saw-at';
        bAtBtn.className = 'btn sm primary';
        bindOnceBtn(
          bAtBtn,
          { kind: 'claim_saw_at', targetId: sightTarget.id, roomId: placeRoomId, isBodySpot: true },
          '👀 ' + sightTargetName + ' を現場で見たよ！'
        );
        sightRow.appendChild(bAtBtn);

        var bFleeBtn = document.createElement('button');
        bFleeBtn.type = 'button';
        bFleeBtn.id = 'btn-q-saw-flee';
        bFleeBtn.className = 'btn sm danger';
        bindOnceBtn(
          bFleeBtn,
          { kind: 'claim_saw_flee', targetId: sightTarget.id, roomId: placeRoomId, isBodySpot: true },
          '🏃 ' + sightTargetName + ' が現場から走り去るのを見た！'
        );
        sightRow.appendChild(bFleeBtn);
      } else if (sightTarget && placeKind === 'room' && placeRoomId) {
        var atBtn = document.createElement('button');
        atBtn.type = 'button';
        atBtn.id = 'btn-q-saw-at';
        atBtn.className = 'btn sm primary';
        bindOnceBtn(
          atBtn,
          { kind: 'claim_saw_at', targetId: sightTarget.id, roomId: placeRoomId },
          '👀 ' + sightTargetName + ' を ' + placeLabel + ' で見たよ！'
        );
        sightRow.appendChild(atBtn);

        var fleeToBtn = document.createElement('button');
        fleeToBtn.type = 'button';
        fleeToBtn.id = 'btn-q-saw-flee-to';
        fleeToBtn.className = 'btn sm danger';
        bindOnceBtn(
          fleeToBtn,
          { kind: 'claim_saw_flee_to', targetId: sightTarget.id, roomId: placeRoomId },
          isBodyMeet
            ? ('🏃 現場近くで ' + sightTargetName + ' が ' + placeLabel + ' へ走り去るのとすれ違った！')
            : ('🏃 ' + sightTargetName + ' が ' + placeLabel + ' へ走り去るのを見た！')
        );
        sightRow.appendChild(fleeToBtn);

        var headToBtn = document.createElement('button');
        headToBtn.type = 'button';
        headToBtn.id = 'btn-q-saw-heading-to';
        headToBtn.className = 'btn sm secondary';
        bindOnceBtn(
          headToBtn,
          { kind: 'claim_saw_heading_to', targetId: sightTarget.id, roomId: placeRoomId },
          '🚶 ' + sightTargetName + ' が ' + placeLabel + ' へ向かって行くのを見た！'
        );
        sightRow.appendChild(headToBtn);

        var fleeFromBtn = document.createElement('button');
        fleeFromBtn.type = 'button';
        fleeFromBtn.id = 'btn-q-saw-flee';
        fleeFromBtn.className = 'btn sm warning';
        bindOnceBtn(
          fleeFromBtn,
          { kind: 'claim_saw_flee', targetId: sightTarget.id, roomId: placeRoomId },
          '💨 ' + sightTargetName + ' が ' + placeLabel + ' から走り去るのを見た！'
        );
        sightRow.appendChild(fleeFromBtn);

        if (placeRoomId === 'medbay' || placeRoomId === 'weapons') {
          var visBtn = document.createElement('button');
          visBtn.type = 'button';
          visBtn.id = 'btn-q-saw-visual';
          visBtn.className = 'btn sm accent';
          bindOnceBtn(
            visBtn,
            { kind: 'claim_saw_visual', targetId: sightTarget.id, roomId: placeRoomId },
            '✨ ' + sightTargetName + ' が ' + placeLabel + ' で白確定タスクしてた！(シロ)'
          );
          sightRow.appendChild(visBtn);
        }
      } else {
        var disAt = document.createElement('button');
        disAt.type = 'button';
        disAt.id = 'btn-q-saw-at';
        disAt.className = 'btn sm primary';
        disAt.disabled = true;
        disAt.textContent = '👀 国と場所をえらんでね（見たよ）';
        sightRow.appendChild(disAt);

        var disFlee = document.createElement('button');
        disFlee.type = 'button';
        disFlee.id = 'btn-q-saw-flee-to';
        disFlee.className = 'btn sm danger';
        disFlee.disabled = true;
        disFlee.textContent = '🏃 国と場所/方向をえらんでね（走り去った）';
        sightRow.appendChild(disFlee);
      }
      actionDock.appendChild(sightRow);
    } else if (tab === 'claim') {
      var subMode = localUiState.claimSubMode || 'route';
      var subBar = document.createElement('div');
      subBar.className = 'qsub-tabs';

      var subRoute = document.createElement('button');
      subRoute.type = 'button';
      subRoute.className = 'qsub-btn' + (subMode === 'route' ? ' active' : '');
      subRoute.setAttribute('data-claim-sub', 'route');
      subRoute.textContent = '🚶 場所・移動ルート';
      subRoute.onclick = function () {
        localUiState.claimSubMode = 'route';
        renderQuickChatControls(snapshot, myId, localUiState, onQuickAction);
      };

      var subPartner = document.createElement('button');
      subPartner.type = 'button';
      subPartner.className = 'qsub-btn' + (subMode === 'partner' ? ' active' : '');
      subPartner.setAttribute('data-claim-sub', 'partner');
      subPartner.textContent = '🤝 一緒だった人';
      subPartner.onclick = function () {
        localUiState.claimSubMode = 'partner';
        renderQuickChatControls(snapshot, myId, localUiState, onQuickAction);
      };

      subBar.appendChild(subRoute);
      subBar.appendChild(subPartner);
      box.appendChild(subBar);

      if (subMode === 'route') {
        var fromId = localUiState.claimFromRoomId || null;
        var toId = localUiState.claimToRoomId || null;
        var fromName = fromId ? MapMod.getRoomName(fromId, easy) : '';
        var toName = toId ? MapMod.getRoomName(toId, easy) : '';

        var rHint = document.createElement('div');
        rHint.className = 'qpick-hint';
        if (fromId && toId) {
          rHint.textContent = '🚶 ルート準備OK：「' + fromName + ' を通って ' + toName + ' へ」';
        } else if (fromId) {
          rHint.textContent = '📍 「' + fromName + '」を選択中 — そのまま発言するか、2つ目の場所をえらんでルートにしよう';
        } else {
          rHint.textContent = easy
            ? '👇 いたばしょを1こ（または とおったばしょ→いったばしょの 2こ）えらんでね！'
            : '👇 いた場所を1つ、または「通った場所 → 行った場所」の2つを選んでね！';
        }
        box.appendChild(rHint);

        for (i = 0; i < MapMod.ROOMS.length; i++) {
          (function (rm) {
            var ch = document.createElement('button');
            ch.type = 'button';
            var isFrom = (fromId === rm.id);
            var isTo = (toId === rm.id);
            ch.className = 'qchip route-chip' + (isFrom ? ' active route-from' : '') + (isTo ? ' active route-to' : '');
            ch.setAttribute('data-route-room', rm.id);
            var prefix = isFrom ? '① ' : (isTo ? '② ' : '');
            ch.textContent = prefix + (easy ? rm.kana : rm.name);
            ch.onclick = function () {
              if (!localUiState.claimFromRoomId) {
                localUiState.claimFromRoomId = rm.id;
              } else if (localUiState.claimFromRoomId === rm.id) {
                localUiState.claimFromRoomId = localUiState.claimToRoomId;
                localUiState.claimToRoomId = null;
              } else if (localUiState.claimToRoomId === rm.id) {
                localUiState.claimToRoomId = null;
              } else {
                localUiState.claimToRoomId = rm.id;
              }
              renderQuickChatControls(snapshot, myId, localUiState, onQuickAction);
            };
            box.appendChild(ch);
          })(MapMod.ROOMS[i]);
        }

        var cRow = document.createElement('div');
        cRow.className = 'quick-action-row';

        if (fromId && toId) {
          var routeBtn = document.createElement('button');
          routeBtn.type = 'button';
          routeBtn.id = 'btn-q-claim-route';
          routeBtn.className = 'btn sm primary';
          bindOnceBtn(routeBtn, { kind: 'claim_route', fromRoomId: fromId, toRoomId: toId }, '🚶 ' + fromName + ' を通って ' + toName + ' に行ったよ！');
          cRow.appendChild(routeBtn);
        } else {
          var locBtn = document.createElement('button');
          locBtn.type = 'button';
          locBtn.id = 'btn-q-claim-loc';
          locBtn.className = 'btn sm primary';
          if (fromId) {
            bindOnceBtn(locBtn, { kind: 'claim_location', roomId: fromId }, '📍 ' + fromName + ' にいたよ！');
          } else {
            locBtn.disabled = true;
            locBtn.textContent = '📍 場所を1〜2個えらんでね';
          }
          cRow.appendChild(locBtn);
        }

        if (fromId || toId) {
          var clrBtn = document.createElement('button');
          clrBtn.type = 'button';
          clrBtn.id = 'btn-q-claim-clear';
          clrBtn.className = 'btn sm secondary';
          clrBtn.textContent = '✕ クリア';
          clrBtn.onclick = function () {
            localUiState.claimFromRoomId = null;
            localUiState.claimToRoomId = null;
            renderQuickChatControls(snapshot, myId, localUiState, onQuickAction);
          };
          cRow.appendChild(clrBtn);
        }

        var innoBtn = document.createElement('button');
        innoBtn.type = 'button';
        innoBtn.id = 'btn-q-claim-innocent';
        innoBtn.className = 'btn sm accent';
        bindOnceBtn(innoBtn, { kind: 'claim_innocent' }, '🙋 ぼくはクルーだよ');
        cRow.appendChild(innoBtn);
        actionDock.appendChild(cRow);
      } else {
        var partnerTarget = findAliveById(localUiState.claimPartnerId);
        if (!partnerTarget) localUiState.claimPartnerId = null;
        var partnerName = partnerTarget ? Data.getCountryName(partnerTarget.countryId, easy) : '';

        var pHint = document.createElement('div');
        pHint.className = 'qpick-hint';
        pHint.textContent = partnerTarget
          ? ('🤝 ' + partnerName + ' を選択中 — 下のボタンで発言しよう')
          : '👇 一緒だった（または一緒じゃなかった）国をえらんでね';
        box.appendChild(pHint);

        for (i = 0; i < aliveOthers.length; i++) {
          (function (pl) {
            var pc = document.createElement('button');
            pc.type = 'button';
            pc.className = 'qchip partner-chip' + (localUiState.claimPartnerId === pl.id ? ' active' : '');
            pc.setAttribute('data-player-id', pl.id);
            pc.textContent = Data.getCountryName(pl.countryId, easy);
            pc.onclick = function () {
              localUiState.claimPartnerId = (localUiState.claimPartnerId === pl.id) ? null : pl.id;
              renderQuickChatControls(snapshot, myId, localUiState, onQuickAction);
            };
            box.appendChild(pc);
          })(aliveOthers[i]);
        }

        var pRow = document.createElement('div');
        pRow.className = 'quick-action-row';

        var vouchBtn = document.createElement('button');
        vouchBtn.type = 'button';
        vouchBtn.id = 'btn-q-claim-vouch';
        vouchBtn.className = 'btn sm accent';
        if (partnerTarget) {
          bindOnceBtn(vouchBtn, { kind: 'claim_vouch', targetId: partnerTarget.id }, '〇 ' + partnerName + ' と一緒だった（シロ）');
        } else {
          vouchBtn.disabled = true;
          vouchBtn.textContent = '〇 国をえらんでね（一緒だった）';
        }
        pRow.appendChild(vouchBtn);

        var notWithBtn = document.createElement('button');
        notWithBtn.type = 'button';
        notWithBtn.id = 'btn-q-claim-not-with';
        notWithBtn.className = 'btn sm danger';
        if (partnerTarget) {
          bindOnceBtn(notWithBtn, { kind: 'claim_not_with', targetId: partnerTarget.id }, '🙅 ' + partnerName + ' とは一緒じゃなかった！');
        } else {
          notWithBtn.disabled = true;
          notWithBtn.textContent = '🙅 国をえらんでね（別行動だった）';
        }
        pRow.appendChild(notWithBtn);
        actionDock.appendChild(pRow);
      }
    } else if (tab === 'suspect') {
      var suspectTarget = findAliveById(localUiState.suspectTargetId);
      if (!suspectTarget) {
        localUiState.suspectTargetId = null;
      }
      var suspectTargetName = suspectTarget ? Data.getCountryName(suspectTarget.countryId, easy) : '';

      var pickHint = document.createElement('div');
      pickHint.className = 'qpick-hint';
      pickHint.textContent = suspectTarget
        ? (easy
          ? ('🎯 ' + suspectTargetName + ' を えらんでいるよ！ 下のボタンで はつげんしよう')
          : ('🎯 ' + suspectTargetName + ' を選択中 — 下のボタンで発言しよう'))
        : (easy
          ? '👇 まず だれのことか 国をえらんでね！'
          : '👇 まず対象の国を選んでからボタンを押してね');
      box.appendChild(pickHint);

      for (i = 0; i < aliveOthers.length; i++) {
        (function (pl) {
          var sb = document.createElement('button');
          sb.type = 'button';
          sb.className = 'qchip suspect-chip' + (localUiState.suspectTargetId === pl.id ? ' active' : '');
          sb.setAttribute('data-player-id', pl.id);
          sb.textContent = Data.getCountryName(pl.countryId, easy);
          sb.onclick = function () {
            localUiState.suspectTargetId = (localUiState.suspectTargetId === pl.id) ? null : pl.id;
            renderQuickChatControls(snapshot, myId, localUiState, onQuickAction);
          };
          box.appendChild(sb);
        })(aliveOthers[i]);
      }
      var susRow = document.createElement('div');
      susRow.className = 'quick-action-row';

      var susAct = suspectTarget ? { kind: 'claim_suspect', targetId: suspectTarget.id } : null;
      var susSent = susAct ? isSent(susAct) : false;
      var susBtn = document.createElement('button');
      susBtn.type = 'button';
      susBtn.id = 'btn-q-suspect';
      susBtn.className = 'btn sm danger';
      susBtn.disabled = !suspectTarget || susSent;
      susBtn.textContent = suspectTarget
        ? ('🚨 ' + suspectTargetName + ' があやしい！' + (susSent ? '（発言済み）' : ''))
        : '🚨 国をえらんでね（あやしい）';
      susBtn.onclick = function () {
        if (!susAct) return;
        sendOnce(susAct);
      };
      susRow.appendChild(susBtn);

      var ventAct = suspectTarget ? { kind: 'claim_saw_vent', targetId: suspectTarget.id } : null;
      var ventSent = ventAct ? isSent(ventAct) : false;
      var ventBtn = document.createElement('button');
      ventBtn.type = 'button';
      ventBtn.id = 'btn-q-saw-vent';
      ventBtn.className = 'btn sm danger';
      ventBtn.disabled = !suspectTarget || ventSent;
      ventBtn.textContent = suspectTarget
        ? ('🕳️ ' + suspectTargetName + ' がベント/キルを見た！' + (ventSent ? '（発言済み）' : ''))
        : '🕳️ 国をえらんでね（ベント/キル目撃）';
      ventBtn.onclick = function () {
        if (!ventAct) return;
        sendOnce(ventAct);
      };
      susRow.appendChild(ventBtn);

      var lieAct = suspectTarget ? { kind: 'claim_lying', targetId: suspectTarget.id } : null;
      var lieSent = lieAct ? isSent(lieAct) : false;
      var lieBtn = document.createElement('button');
      lieBtn.type = 'button';
      lieBtn.id = 'btn-q-lying';
      lieBtn.className = 'btn sm danger';
      lieBtn.disabled = !suspectTarget || lieSent;
      lieBtn.textContent = suspectTarget
        ? ('⚡ ' + suspectTargetName + ' の話はおかしい！' + (lieSent ? '（発言済み）' : ''))
        : '⚡ 国をえらんでね（話が矛盾）';
      lieBtn.onclick = function () {
        if (!lieAct) return;
        sendOnce(lieAct);
      };
      susRow.appendChild(lieBtn);

      var defAct = suspectTarget ? { kind: 'claim_defend', targetId: suspectTarget.id } : null;
      var defSent = defAct ? isSent(defAct) : false;
      var defBtn = document.createElement('button');
      defBtn.type = 'button';
      defBtn.id = 'btn-q-defend';
      defBtn.className = 'btn sm accent';
      defBtn.disabled = !suspectTarget || defSent;
      defBtn.textContent = suspectTarget
        ? ('🛡️ ' + suspectTargetName + ' はシロだと思う（かばう）' + (defSent ? '（発言済み）' : ''))
        : '🛡️ 国をえらんでね（かばう）';
      defBtn.onclick = function () {
        if (!defAct) return;
        sendOnce(defAct);
      };
      susRow.appendChild(defBtn);

      var skipAct = { kind: 'skip_suggest' };
      var skipSent = isSent(skipAct);
      var skipSug = document.createElement('button');
      skipSug.type = 'button';
      skipSug.id = 'btn-q-skip';
      skipSug.className = 'btn sm warning';
      skipSug.disabled = skipSent;
      skipSug.textContent = '⏭️ スキップしよう' + (skipSent ? '（発言済み）' : '');
      skipSug.onclick = function () {
        sendOnce(skipAct);
      };
      susRow.appendChild(skipSug);
      actionDock.appendChild(susRow);
    }
  }

  function renderEjectionFrame(snapshot, timeSec) {
    var ej = snapshot.ejection;
    if (!ej) return;
    var easy = !!(snapshot.settings && snapshot.settings.easyJapanese);
    var mainEl = document.getElementById('eject-main-text');
    var subEl = document.getElementById('eject-sub-text');
    var cv = document.getElementById('eject-canvas');

    var cName = Data.getCountryName(ej.countryId, easy);
    if (mainEl) {
      mainEl.textContent = easy
        ? (cName + ' は パラシュートで うちゅうへ ふわふわ〜！')
        : (cName + ' は パラシュートで 宇宙船から 追放された...');
    }
    if (subEl) {
      if (snapshot.settings && snapshot.settings.confirmEjects) {
        subEl.textContent = ej.wasImpostor
          ? (cName + ' は インポスター だった！（のこり ' + ej.remainingImpostors + ' 人）')
          : (cName + ' は インポスター ではなかった…（のこり ' + ej.remainingImpostors + ' 人）');
      } else {
        subEl.textContent = '正体は ひみつ！（インポスターは まだ いるかも…）';
      }
    }

    if (cv) {
      var ctx = cv.getContext('2d');
      var w = cv.width;
      var h = cv.height;
      ctx.fillStyle = '#050811';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#ffffff';
      for (var s = 0; s < 32; s++) {
        var sx = ((s * 97 + timeSec * 25) % w);
        var sy = ((s * 61) % h);
        ctx.fillRect(sx, sy, 2, 2);
      }

      var x = 70 + ((timeSec * 105) % (w - 110));
      var y = h * 0.54 + Math.sin(timeSec * 3) * 18;

      // Cute comical parachute above floating Polandball!
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 20, y - 34);
      ctx.lineTo(x, y - 4);
      ctx.moveTo(x + 20, y - 34);
      ctx.lineTo(x, y - 4);
      ctx.stroke();

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(x, y - 34, 24, Math.PI, 0);
      ctx.closePath();
      ctx.fill();

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(timeSec * 2.5) * 0.35);
      window.PBRenderer.drawBall(ctx, 0, 0, 22, ej.countryId, {
        mood: 'hurt',
        time: timeSec,
        cached: true
      });
      ctx.restore();
    }
  }

  function renderGameOver(snapshot) {
    var easy = !!(snapshot.settings && snapshot.settings.easyJapanese);
    var banner = document.getElementById('gameover-banner');
    var title = document.getElementById('gameover-title');
    var reason = document.getElementById('gameover-reason');
    var isImpWin = snapshot.winner === 'impostor';

    if (banner) banner.classList.toggle('impostor', isImpWin);
    if (title) {
      title.textContent = isImpWin
        ? (easy ? '😈 インポスターの かち！' : '😈 インポスターの 勝利！')
        : (easy ? '🎉 クルーの かち！' : '🎉 クルーメイトの 勝利！');
    }
    if (reason) {
      var mapReason = {
        ejected_all: easy ? 'うそつき インポスターを ぜんいん おいだした！' : 'インポスターを全員追放することに成功した！',
        tasks_complete: easy ? 'みんなで タスクを 100% おわらせた！' : '全クルーが協力してタスクを100%完了した！',
        outnumbered: easy ? 'インポスターと おなじ かずになっちゃった…' : 'クルーの数がインポスターと同数以下になってしまった…',
        sabotage_reactor: 'リアクター異常を時間内に止められなかった…',
        sabotage_o2: '酸素（O2）切れになってしまった…'
      };
      reason.textContent = mapReason[snapshot.winReason] || '';
    }

    // Lie Reveal List
    var lieBox = document.getElementById('lie-reveal-list');
    if (lieBox) {
      lieBox.innerHTML = '';
      var lies = snapshot.lieLog || [];
      if (!lies.length) {
        var none = document.createElement('div');
        none.className = 'lie-card';
        none.style.borderColor = '#3b82f6';
        none.textContent = 'この試合では、インポスターが嘘を言う前に決着がつきました！';
        lieBox.appendChild(none);
      } else {
        for (var i = 0; i < lies.length; i++) {
          var ll = lies[i];
          var sp = snapshot.players.filter(function (x) { return x.id === ll.speakerId; })[0];
          var cName = sp ? Data.getCountryName(sp.countryId, easy) : '?';
          var card = document.createElement('div');
          card.className = 'lie-card';

          var h = document.createElement('div');
          h.className = 'lie-card-head';
          h.textContent = '第' + ll.meetingNo + '回会議 — ' + cName + ' のウソ！';
          var cl = document.createElement('div');
          cl.className = 'lie-card-claim';
          cl.textContent = '💬 発言：「' + (ll.claimedNativeText || ll.claimedText) + '」';
          card.appendChild(h);
          card.appendChild(cl);
          if (ll.claimedNativeText && ll.claimedNativeText !== ll.claimedText) {
            var clJa = document.createElement('div');
            clJa.className = 'lie-card-ja';
            clJa.textContent = '🇯🇵 日本語訳：「' + ll.claimedText + '」' + (ll.langLabel ? (' [' + ll.langLabel + ']') : '');
            card.appendChild(clJa);
          }
          var tr = document.createElement('div');
          tr.className = 'lie-card-truth';
          tr.textContent = '❌ ウソ！ → ' + ll.truthText;
          card.appendChild(tr);
          lieBox.appendChild(card);
        }
      }
    }

    // Final Roster
    var rTitle = document.getElementById('gameover-roster-title');
    if (rTitle) {
      rTitle.textContent = '👥 全' + snapshot.players.length + '人の 正体と性格';
    }
    var rBox = document.getElementById('gameover-roster');
    if (rBox) {
      var isCountryMode = !!(snapshot.settings && snapshot.settings.languageMode === 'country');
      rBox.innerHTML = '';
      for (var r = 0; r < snapshot.players.length; r++) {
        var p = snapshot.players[r];
        var row = document.createElement('div');
        row.className = 'go-row' + (p.role === 'impostor' ? ' impostor' : '');
        var cv = document.createElement('canvas');
        cv.width = 30;
        cv.height = 30;
        window.PBRenderer.renderBallToCanvas(cv, p.countryId, p.role === 'impostor' ? 'angry' : 'happy', 0);
        row.appendChild(cv);

        var pers = Data.PERSONALITIES[p.personality || 'cautious'];
        var langSuffix = (isCountryMode && p.spokenLang)
          ? (' / 🌐 最後: ' + p.spokenLang.label + ' (' + p.spokenLang.pct + '%)')
          : '';
        var txt = document.createElement('span');
        txt.textContent = p.name + '（' + (pers ? pers.name : '') + '）' + langSuffix + (p.alive ? '' : ' 💫');
        row.appendChild(txt);

        var tag = document.createElement('span');
        tag.className = 'go-role-tag';
        tag.textContent = p.role === 'impostor' ? '😈 インポスター' : '🚀 クルー';
        row.appendChild(tag);
        rBox.appendChild(row);
      }
    }
  }

  return {
    showScreen: showScreen,
    initHeroBalls: initHeroBalls,
    renderCountryPicker: renderCountryPicker,
    renderLobbyRoster: renderLobbyRoster,
    renderRoleReveal: renderRoleReveal,
    computeContextActions: computeContextActions,
    updateGameplayHud: updateGameplayHud,
    renderMeetingScreen: renderMeetingScreen,
    renderEjectionFrame: renderEjectionFrame,
    renderGameOver: renderGameOver
  };
})();
