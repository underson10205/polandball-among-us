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

  function renderLobbyRoster(humans, totalPlayers, easyMode) {
    var el = document.getElementById('lobby-roster');
    if (!el) return;
    el.innerHTML = '';

    var total = totalPlayers || 10;
    var used = {};
    var i;
    for (i = 0; i < humans.length; i++) used[humans[i].countryId] = true;

    var cpuPool = [];
    for (i = 0; i < Data.COUNTRIES.length; i++) {
      if (!used[Data.COUNTRIES[i].id]) cpuPool.push(Data.COUNTRIES[i]);
    }

    for (i = 0; i < total; i++) {
      var chip = document.createElement('div');
      var h = i < humans.length ? humans[i] : null;
      chip.className = 'roster-chip' + (h ? ' human' : '');
      var cInfo = h ? Data.getCountry(h.countryId) : cpuPool.shift();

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
      if (isImp) {
        var partners = [];
        for (var j = 0; j < snapshot.players.length; j++) {
          var p = snapshot.players[j];
          if (p.id !== myId && impostorIds && impostorIds.indexOf(p.id) !== -1) {
            partners.push(Data.getCountryName(p.countryId, easy));
          }
        }
        var pText = partners.length ? (' / なかま: ' + partners.join(', ')) : '';
        desc.textContent = (easy
          ? 'みんなに バレないように タスクを じゃまして きぜつさせよう！ 会議では うまく ウソを ついてね！'
          : 'クルーになりすまし、ベントや妨害（サボタージュ）を使って勝利をつかめ！会議では上手にアリバイを工作しよう！') + pText;
      } else {
        desc.textContent = easy
          ? 'みんなで タスクを ぜんぶ おわらせるか、うそつき インポスターを かいぎで 見つけだそう！'
          : '船内のタスクをすべて完了するか、会議の推理でインポスター全員を追放しよう！';
      }
    }
    if (cv) {
      window.PBRenderer.renderBallToCanvas(cv, me.countryId, isImp ? 'angry' : 'happy', 0);
    }
  }

  function computeContextActions(snapshot, myId, myRole) {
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
        if (!tgt.alive || tgt.role === 'impostor' || tgt.id === myId) continue;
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

  function updateGameplayHud(snapshot, myId, myRole) {
    var easy = !!(snapshot.settings && snapshot.settings.easyJapanese);
    var tp = snapshot.taskProgress || { done: 0, total: 1, ratio: 0 };
    var pct = Math.round(tp.ratio * 100);
    var lbl = document.getElementById('hud-task-label');
    var fill = document.getElementById('hud-task-fill');
    if (lbl) lbl.textContent = (easy ? 'みんなの タスク: ' : '全体タスク: ') + pct + '%';
    if (fill) fill.style.width = pct + '%';

    var ctxAct = computeContextActions(snapshot, myId, myRole);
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

  function renderMeetingScreen(snapshot, myId, localUiState, handlers) {
    var m = snapshot.meeting;
    if (!m) return;
    var easy = !!(snapshot.settings && snapshot.settings.easyJapanese);

    var badge = document.getElementById('meeting-phase-badge');
    var title = document.getElementById('meeting-reason-title');
    var timerEl = document.getElementById('meeting-timer');
    if (badge) {
      if (m.subPhase === 'discuss') badge.textContent = easy ? '💬 はなしあい タイム' : '💬 話し合いタイム';
      else if (m.subPhase === 'voting') badge.textContent = easy ? '🗳️ とうひょう タイム！' : '🗳️ 投票タイム！';
      else badge.textContent = easy ? '📊 けっか はっぴょう' : '📊 投票結果';
    }
    if (title) {
      title.textContent = '第' + m.number + '回 会議' + (m.bodyRoomId ? ('（' + MapMod.getRoomName(m.bodyRoomId, easy) + '）') : '');
    }
    if (timerEl) timerEl.textContent = String(m.timer);

    var stampVer = localUiState.stampVer || 0;
    var voteCount = m.votes ? Object.keys(m.votes).length : 0;
    var claimCount = m.alibiClaims ? Object.keys(m.alibiClaims).length : 0;
    var contrCount = m.contradictions ? m.contradictions.length : 0;
    var sweatCount = m.sweatingIds ? Object.keys(m.sweatingIds).length : 0;
    var renderKey = [
      m.number,
      m.subPhase,
      m.messages.length,
      voteCount,
      claimCount,
      contrCount,
      sweatCount,
      stampVer,
      localUiState.quickTab || 'ask',
      localUiState.quickTargetId || '',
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
          card.className = 'm-player-card' + (!p.alive ? ' dead' : '') + (hasVoted ? ' voted-mark' : '');

          var cv = document.createElement('canvas');
          cv.width = 34;
          cv.height = 34;
          window.PBRenderer.renderBallToCanvas(cv, p.countryId, p.alive ? 'normal' : 'dead', 0);
          card.appendChild(cv);

          var info = document.createElement('div');
          info.className = 'm-player-info';
          var nm = document.createElement('div');
          nm.className = 'm-player-name';
          var sweat = (m.sweatingIds && m.sweatingIds[p.id]) ? ' 💦' : '';
          nm.textContent = Data.getCountryName(p.countryId, easy) + (p.id === myId ? '(自分)' : '') + sweat;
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
          } else {
            sub.textContent = p.isCpu ? 'CPU' : 'プレイヤー';
          }
          info.appendChild(sub);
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

    // Chat Log (append only new messages to avoid flicker)
    var chatLog = document.getElementById('meeting-chat-log');
    if (chatLog) {
      if (localUiState.lastRenderedMeetingNo !== m.number) {
        chatLog.innerHTML = '';
        localUiState.renderedMsgIds = {};
        localUiState.lastRenderedMeetingNo = m.number;
      }
      var added = false;
      for (i = 0; i < m.messages.length; i++) {
        var msg = m.messages[i];
        if (localUiState.renderedMsgIds[msg.id]) continue;
        // Hide ghost messages from living players
        if (msg.ghostOnly && iAmAlive) continue;

        localUiState.renderedMsgIds[msg.id] = true;
        added = true;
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
          var txtEl = document.createElement('div');
          txtEl.textContent = msg.text;
          box.appendChild(sName);
          box.appendChild(txtEl);
          row.appendChild(box);
        }
        chatLog.appendChild(row);
      }
      if (added) {
        chatLog.scrollTop = chatLog.scrollHeight;
      }
    }

    // Visual Alibi Map & Contradictions list
    var alibiCanvas = document.getElementById('alibi-canvas');
    if (alibiCanvas) {
      Renderer.renderAlibiMap(alibiCanvas, snapshot, easy);
    }
    var contrEl = document.getElementById('alibi-contradictions-list');
    if (contrEl) {
      contrEl.innerHTML = '';
      var list = m.contradictions || [];
      if (!list.length) {
        var ok = document.createElement('div');
        ok.style.color = '#94a3b8';
        ok.textContent = easy ? 'まだ むじゅん（ウソの あやしい点）は 見つかっていません。みんなに 質問してみよう！' : 'まだ証言の矛盾は見つかっていません。ワンタップ質問でアリバイを聞き出そう！';
        contrEl.appendChild(ok);
      } else {
        var grouped = {};
        var groupKeys = [];
        for (i = 0; i < list.length; i++) {
          var ct = list[i];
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
          var gItem = grouped[groupKeys[i]];
          var item = document.createElement('div');
          item.className = 'contradiction-item';
          var susP = snapshot.players.filter(function (x) { return x.id === gItem.suspectId; })[0];
          var sN = susP ? Data.getCountryName(susP.countryId, easy) : '?';
          var wNames = gItem.witnessIds.slice(0, 3).map(function (wid) {
            var wp = snapshot.players.filter(function (x) { return x.id === wid; })[0];
            return wp ? Data.getCountryName(wp.countryId, easy) : '?';
          });
          var extra = gItem.witnessIds.length > 3 ? (' ほか' + (gItem.witnessIds.length - 3) + '人') : '';
          item.textContent = '⚡ ' + sN + '：「' + MapMod.getRoomName(gItem.claimedRoom, easy) + '」主張 ⇔ ' + wNames.join('・') + extra + ' が「' + MapMod.getRoomName(gItem.seenRoom, easy) + '」で目撃！';
          contrEl.appendChild(item);
        }
      }
    }

    // Quick One-Tap Chat Builder
    renderQuickChatControls(snapshot, myId, localUiState, handlers.onQuickAction);
  }

  function renderQuickChatControls(snapshot, myId, localUiState, onQuickAction) {
    var box = document.getElementById('quick-chat-content');
    if (!box) return;
    var easy = !!(snapshot.settings && snapshot.settings.easyJapanese);
    var tab = localUiState.quickTab || 'ask';
    var aliveOthers = [];
    var me = null;
    var i;
    for (i = 0; i < snapshot.players.length; i++) {
      var p = snapshot.players[i];
      if (p.id === myId) me = p;
      else if (p.alive) aliveOthers.push(p);
    }

    box.innerHTML = '';
    if (!me || !me.alive) {
      var ghostNote = document.createElement('span');
      ghostNote.style.fontSize = '12px';
      ghostNote.style.color = '#94a3b8';
      ghostNote.textContent = '👻 きぜつ中は 下の入力欄から 幽霊チャット（幽霊どうしのみ）が おくれます';
      box.appendChild(ghostNote);
      return;
    }

    if (tab === 'ask') {
      if (!localUiState.quickTargetId && aliveOthers.length) {
        localUiState.quickTargetId = aliveOthers[0].id;
      }
      for (i = 0; i < aliveOthers.length; i++) {
        (function (p) {
          var ch = document.createElement('button');
          ch.type = 'button';
          ch.className = 'qchip' + (localUiState.quickTargetId === p.id ? ' active' : '');
          ch.textContent = Data.getCountryName(p.countryId, easy);
          ch.onclick = function () {
            localUiState.quickTargetId = p.id;
            renderQuickChatControls(snapshot, myId, localUiState, onQuickAction);
          };
          box.appendChild(ch);
        })(aliveOthers[i]);
      }
      if (localUiState.quickTargetId) {
        var askWhere = document.createElement('button');
        askWhere.type = 'button';
        askWhere.className = 'btn sm primary';
        askWhere.id = 'btn-q-ask-where';
        askWhere.textContent = '❓ どこにいたの？';
        askWhere.onclick = function () {
          onQuickAction({ kind: 'ask_where', targetId: localUiState.quickTargetId });
        };

        var askWith = document.createElement('button');
        askWith.type = 'button';
        askWith.className = 'btn sm accent';
        askWith.id = 'btn-q-ask-with';
        askWith.textContent = '👥 だれといたの？';
        askWith.onclick = function () {
          onQuickAction({ kind: 'ask_with', targetId: localUiState.quickTargetId });
        };

        box.appendChild(askWhere);
        box.appendChild(askWith);
      }
    } else if (tab === 'claim') {
      for (i = 0; i < MapMod.ROOMS.length; i++) {
        (function (rm) {
          var ch = document.createElement('button');
          ch.type = 'button';
          ch.className = 'qchip';
          ch.textContent = '📍 ' + (easy ? rm.kana : rm.name) + 'にいた！';
          ch.onclick = function () {
            onQuickAction({ kind: 'claim_location', roomId: rm.id });
          };
          box.appendChild(ch);
        })(MapMod.ROOMS[i]);
      }
      for (i = 0; i < aliveOthers.length; i++) {
        (function (p) {
          var vc = document.createElement('button');
          vc.type = 'button';
          vc.className = 'qchip';
          vc.style.borderColor = '#22c55e';
          vc.textContent = '〇 ' + Data.getCountryName(p.countryId, easy) + 'と一緒(シロ)';
          vc.onclick = function () {
            onQuickAction({ kind: 'claim_vouch', targetId: p.id });
          };
          box.appendChild(vc);
        })(aliveOthers[i]);
      }
    } else if (tab === 'suspect') {
      for (i = 0; i < aliveOthers.length; i++) {
        (function (p) {
          var sb = document.createElement('button');
          sb.type = 'button';
          sb.className = 'qchip';
          sb.style.borderColor = '#ef4444';
          sb.textContent = '🚨 ' + Data.getCountryName(p.countryId, easy) + 'があやしい！';
          sb.onclick = function () {
            onQuickAction({ kind: 'claim_suspect', targetId: p.id });
          };
          box.appendChild(sb);
        })(aliveOthers[i]);
      }
      if (localUiState.quickTargetId) {
        var ventBtn = document.createElement('button');
        ventBtn.type = 'button';
        ventBtn.className = 'btn sm danger';
        ventBtn.textContent = '🕳️ 選んだ人がベント/キルを見た！';
        ventBtn.onclick = function () {
          onQuickAction({ kind: 'claim_saw_vent', targetId: localUiState.quickTargetId });
        };
        box.appendChild(ventBtn);
      }
      var skipSug = document.createElement('button');
      skipSug.type = 'button';
      skipSug.className = 'btn sm warning';
      skipSug.textContent = '⏭️ スキップしよう';
      skipSug.onclick = function () {
        onQuickAction({ kind: 'skip_suggest' });
      };
      box.appendChild(skipSug);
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
          cl.textContent = '💬 発言：「' + ll.claimedText + '」';
          var tr = document.createElement('div');
          tr.className = 'lie-card-truth';
          tr.textContent = '❌ ウソ！ → ' + ll.truthText;

          card.appendChild(h);
          card.appendChild(cl);
          card.appendChild(tr);
          lieBox.appendChild(card);
        }
      }
    }

    // Final Roster
    var rBox = document.getElementById('gameover-roster');
    if (rBox) {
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
        var txt = document.createElement('span');
        txt.textContent = p.name + '（' + (pers ? pers.name : '') + '）' + (p.alive ? '' : ' 💫');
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
