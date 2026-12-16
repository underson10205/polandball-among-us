// 8 Crewmate Mini-Game Tasks + 3 Sabotage Fix Mini-Games (Touch & Mouse friendly)
window.PBAmongTasks = (function () {
  'use strict';

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function openTask(container, opts) {
    var taskId = opts.taskId;
    var easy = !!opts.easyJapanese;
    var onComplete = opts.onComplete || function () {};
    var onClose = opts.onClose || function () {};
    var onVisual = opts.onVisualActive || function () {};

    container.innerHTML = '';
    var activeTimer = null;
    var closed = false;

    function finish() {
      if (closed) return;
      closed = true;
      if (activeTimer) {
        clearInterval(activeTimer);
        activeTimer = null;
      }
      onVisual(false);
      onComplete();
    }

    function cancel() {
      if (closed) return;
      closed = true;
      if (activeTimer) {
        clearInterval(activeTimer);
        activeTimer = null;
      }
      onVisual(false);
      onClose();
    }

    var wrap = document.createElement('div');
    wrap.className = 'task-panel';
    wrap.setAttribute('data-task-id', taskId);

    var header = document.createElement('div');
    header.className = 'task-header';
    var titleEl = document.createElement('div');
    titleEl.className = 'task-title';
    var closeBtn = document.createElement('button');
    closeBtn.className = 'btn sm danger task-close-btn';
    closeBtn.textContent = '✕ とじる';
    closeBtn.onclick = cancel;
    header.appendChild(titleEl);
    header.appendChild(closeBtn);
    wrap.appendChild(header);

    var body = document.createElement('div');
    body.className = 'task-body';
    wrap.appendChild(body);
    container.appendChild(wrap);

    if (taskId === 'wiring') {
      titleEl.textContent = easy ? '🔌 おなじ いろを つなごう！' : '🔌 配線（はいせん）つなぎ — 同じ色をつなごう！';
      var colors = [
        { id: 'red', hex: '#ef4444', label: 'あか' },
        { id: 'blue', hex: '#3b82f6', label: 'あお' },
        { id: 'yellow', hex: '#facc15', label: 'き' },
        { id: 'green', hex: '#22c55e', label: 'みどり' }
      ];
      var leftList = shuffle(colors);
      var rightList = shuffle(colors);
      var selectedLeft = null;
      var matched = {};

      var info = document.createElement('p');
      info.className = 'task-hint';
      info.textContent = easy ? 'ひだり → みぎ の じゅんに おなじ いろを タップ！' : '左の丸をタップしてから、右の同じ色の丸をタップしてね！';
      body.appendChild(info);

      var board = document.createElement('div');
      board.className = 'wire-board';
      var leftCol = document.createElement('div');
      leftCol.className = 'wire-col';
      var rightCol = document.createElement('div');
      rightCol.className = 'wire-col';

      function refreshWires() {
        var lBtns = leftCol.querySelectorAll('button');
        var rBtns = rightCol.querySelectorAll('button');
        var i;
        for (i = 0; i < lBtns.length; i++) {
          var cid = lBtns[i].getAttribute('data-color');
          lBtns[i].classList.toggle('selected', selectedLeft === cid);
          lBtns[i].classList.toggle('done', !!matched[cid]);
        }
        for (i = 0; i < rBtns.length; i++) {
          var rcid = rBtns[i].getAttribute('data-color');
          rBtns[i].classList.toggle('done', !!matched[rcid]);
        }
      }

      leftList.forEach(function (c) {
        var b = document.createElement('button');
        b.className = 'wire-node';
        b.setAttribute('data-color', c.id);
        b.style.background = c.hex;
        b.textContent = c.label;
        b.onclick = function () {
          if (matched[c.id]) return;
          selectedLeft = c.id;
          refreshWires();
        };
        leftCol.appendChild(b);
      });

      rightList.forEach(function (c) {
        var b = document.createElement('button');
        b.className = 'wire-node';
        b.setAttribute('data-color', c.id);
        b.style.background = c.hex;
        b.textContent = c.label;
        b.onclick = function () {
          if (matched[c.id]) return;
          if (selectedLeft === c.id) {
            matched[c.id] = true;
            selectedLeft = null;
            refreshWires();
            if (Object.keys(matched).length === 4) {
              setTimeout(finish, 220);
            }
          } else {
            selectedLeft = null;
            refreshWires();
          }
        };
        rightCol.appendChild(b);
      });

      board.appendChild(leftCol);
      board.appendChild(rightCol);
      body.appendChild(board);
    } else if (taskId === 'medscan') {
      titleEl.textContent = easy ? '🩺 からだ スキャン（シロ かくてい！）' : '🩺 医務室スキャン（見られると白確定！）';
      var hint = document.createElement('p');
      hint.className = 'task-hint';
      hint.textContent = easy ? 'スキャン中 キャラが ピカピカ ひかるよ！' : 'スタートを押すと体から光の輪が出て、周りの人にクルー証明できるよ！';
      body.appendChild(hint);

      var progWrap = document.createElement('div');
      progWrap.className = 'task-progress-bar';
      var progFill = document.createElement('div');
      progFill.className = 'task-progress-fill';
      progWrap.appendChild(progFill);
      body.appendChild(progWrap);

      var statusLbl = document.createElement('div');
      statusLbl.className = 'task-big-status';
      statusLbl.textContent = 'じゅんび OK！';
      body.appendChild(statusLbl);

      var startBtn = document.createElement('button');
      startBtn.className = 'btn primary lg task-action-main';
      startBtn.textContent = '🩺 スキャン スタート！';
      startBtn.onclick = function () {
        startBtn.disabled = true;
        onVisual(true);
        var pct = 0;
        statusLbl.textContent = 'スキャンちゅう… ピカピカ！✨';
        activeTimer = setInterval(function () {
          pct += 10;
          progFill.style.width = Math.min(100, pct) + '%';
          if (pct >= 100) {
            statusLbl.textContent = 'スキャン かんりょう！ あなたは シロ！〇';
            clearInterval(activeTimer);
            activeTimer = null;
            setTimeout(finish, 300);
          }
        }, 250);
      };
      body.appendChild(startBtn);
    } else if (taskId === 'asteroids') {
      titleEl.textContent = easy ? '☄️ いんせき を うちおとせ！（シロ かくてい！）' : '☄️ 隕石うちおとし（レーザーで白確定！）';
      var astHint = document.createElement('p');
      astHint.className = 'task-hint';
      astHint.textContent = easy ? '5つの いんせきを タップして こわそう！' : '宇宙の窓に浮かぶ隕石を5個タップして撃ち落とそう！';
      body.appendChild(astHint);
      onVisual(true);

      var sky = document.createElement('div');
      sky.className = 'asteroid-sky';
      var leftCount = 5;
      var counterEl = document.createElement('div');
      counterEl.className = 'task-big-status';
      counterEl.textContent = 'のこり: ' + leftCount + ' こ';
      body.appendChild(sky);
      body.appendChild(counterEl);

      for (var a = 0; a < 5; a++) {
        (function (idx) {
          var rock = document.createElement('button');
          rock.className = 'asteroid-btn';
          rock.textContent = '☄️';
          rock.style.left = (10 + ((idx * 19 + Math.random() * 12) % 72)) + '%';
          rock.style.top = (14 + ((idx * 23 + Math.random() * 14) % 64)) + '%';
          rock.onclick = function () {
            if (rock.disabled) return;
            rock.disabled = true;
            rock.textContent = '💥';
            rock.classList.add('hit');
            leftCount--;
            counterEl.textContent = leftCount > 0 ? ('のこり: ' + leftCount + ' こ') : 'ミッション クリア！✨';
            if (leftCount <= 0) {
              setTimeout(finish, 260);
            }
          };
          sky.appendChild(rock);
        })(a);
      }
    } else if (taskId === 'card_swipe') {
      titleEl.textContent = easy ? '💳 カードを ピッと とおそう！' : '💳 IDカード認証';
      var ch = document.createElement('p');
      ch.className = 'task-hint';
      ch.textContent = easy ? 'スライダーを みぎに ぐいーっと うごかしてね！' : 'スライダーを右端までスライドするか、下のスワイプボタンを押してね！';
      body.appendChild(ch);

      var range = document.createElement('input');
      range.type = 'range';
      range.min = '0';
      range.max = '100';
      range.value = '0';
      range.className = 'card-slider';
      body.appendChild(range);

      var cardBtn = document.createElement('button');
      cardBtn.className = 'btn primary lg task-action-main';
      cardBtn.textContent = '💳 カードを スッと とおす！';
      cardBtn.onclick = function () {
        range.value = '100';
        cardBtn.textContent = '✅ にんしょう OK！';
        cardBtn.disabled = true;
        setTimeout(finish, 240);
      };
      range.oninput = function () {
        if (Number(range.value) >= 95) {
          cardBtn.click();
        }
      };
      body.appendChild(cardBtn);
    } else if (taskId === 'trash') {
      titleEl.textContent = easy ? '🗑️ ゴミを すてよう！' : '🗑️ ゴミ捨てダストシュート';
      var th = document.createElement('p');
      th.className = 'task-hint';
      th.textContent = easy ? 'レバーを 4かい おして ゴミを だそう！' : 'レバーボタンを4回押してゴミを宇宙へ押し出そう！';
      body.appendChild(th);

      var tBar = document.createElement('div');
      tBar.className = 'task-progress-bar';
      var tFill = document.createElement('div');
      tFill.className = 'task-progress-fill';
      tBar.appendChild(tFill);
      body.appendChild(tBar);

      var hits = 0;
      var leverBtn = document.createElement('button');
      leverBtn.className = 'btn warning lg task-action-main';
      leverBtn.textContent = '⬇️ レバーを ひく！（0 / 4）';
      leverBtn.onclick = function () {
        hits++;
        tFill.style.width = Math.min(100, hits * 25) + '%';
        leverBtn.textContent = '⬇️ レバーを ひく！（' + hits + ' / 4）';
        if (hits >= 4) {
          leverBtn.disabled = true;
          leverBtn.textContent = '✨ ピッカピカに なった！';
          setTimeout(finish, 240);
        }
      };
      body.appendChild(leverBtn);
    } else if (taskId === 'fuel') {
      titleEl.textContent = easy ? '⛽ ねんりょうを まんたんに しよう！' : '⛽ 燃料タンク補給';
      var fh = document.createElement('p');
      fh.className = 'task-hint';
      fh.textContent = easy ? 'ボタンを ポンポン おして 100% に しよう！' : '補給ボタンをタップしてタンクを100%にしよう！';
      body.appendChild(fh);

      var fBar = document.createElement('div');
      fBar.className = 'task-progress-bar';
      var fFill = document.createElement('div');
      fFill.className = 'task-progress-fill fuel';
      fBar.appendChild(fFill);
      body.appendChild(fBar);

      var fuelPct = 0;
      var fuelBtn = document.createElement('button');
      fuelBtn.className = 'btn accent lg task-action-main';
      fuelBtn.textContent = '⛽ ねんりょうを いれる！（0%）';
      fuelBtn.onclick = function () {
        fuelPct = Math.min(100, fuelPct + 25);
        fFill.style.width = fuelPct + '%';
        fuelBtn.textContent = '⛽ ねんりょうを いれる！（' + fuelPct + '%）';
        if (fuelPct >= 100) {
          fuelBtn.disabled = true;
          fuelBtn.textContent = '✅ まんたん！';
          setTimeout(finish, 240);
        }
      };
      body.appendChild(fuelBtn);
    } else if (taskId === 'numbers') {
      titleEl.textContent = easy ? '🔢 1 から 10 まで じゅんばんに おそう！' : '🔢 1〜10 順番パネルロック解除';
      var nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      var nextNum = 1;
      var nStatus = document.createElement('div');
      nStatus.className = 'task-big-status';
      nStatus.textContent = 'つぎの すうじ: 1';
      body.appendChild(nStatus);

      var grid = document.createElement('div');
      grid.className = 'num-grid';
      nums.forEach(function (val) {
        var nb = document.createElement('button');
        nb.className = 'num-cell';
        nb.textContent = String(val);
        nb.onclick = function () {
          if (val === nextNum) {
            nb.disabled = true;
            nb.classList.add('done');
            nextNum++;
            if (nextNum > 10) {
              nStatus.textContent = '✅ ロック かいじょ！';
              setTimeout(finish, 220);
            } else {
              nStatus.textContent = 'つぎの すうじ: ' + nextNum;
            }
          }
        };
        grid.appendChild(nb);
      });
      body.appendChild(grid);
    } else if (taskId === 'leaves') {
      titleEl.textContent = easy ? '🍃 はっぱを 5まい おそうじ しよう！' : '🍃 O2フィルターの葉っぱお掃除';
      var lh = document.createElement('p');
      lh.className = 'task-hint';
      lh.textContent = easy ? 'はっぱを タップして きれいにしてね！' : '浮いている葉っぱを5枚タップして取り除こう！';
      body.appendChild(lh);

      var lBox = document.createElement('div');
      lBox.className = 'asteroid-sky leaves-sky';
      body.appendChild(lBox);
      var remLeaves = 5;
      for (var l = 0; l < 5; l++) {
        (function (idx) {
          var lf = document.createElement('button');
          lf.className = 'asteroid-btn';
          lf.textContent = idx % 2 === 0 ? '🍃' : '🍂';
          lf.style.left = (12 + idx * 17) + '%';
          lf.style.top = (18 + ((idx * 27) % 58)) + '%';
          lf.onclick = function () {
            if (lf.disabled) return;
            lf.disabled = true;
            lf.style.opacity = '0';
            remLeaves--;
            if (remLeaves <= 0) setTimeout(finish, 220);
          };
          lBox.appendChild(lf);
        })(l);
      }
    } else if (taskId === 'sabotage_lights') {
      titleEl.textContent = easy ? '💡 でんきを なおそう！（ぜんぶ オン！）' : '💡 停電修理 — スイッチを全部ONにしよう！';
      var sStates = [false, true, false, false, true];
      var sGrid = document.createElement('div');
      sGrid.className = 'switch-grid';

      function renderSwitches() {
        sGrid.innerHTML = '';
        var allOn = true;
        for (var i = 0; i < 5; i++) {
          if (!sStates[i]) allOn = false;
          (function (idx) {
            var sw = document.createElement('button');
            sw.className = 'switch-btn ' + (sStates[idx] ? 'on' : 'off');
            sw.textContent = sStates[idx] ? 'ON 💡' : 'OFF';
            sw.onclick = function () {
              sStates[idx] = !sStates[idx];
              renderSwitches();
            };
            sGrid.appendChild(sw);
          })(i);
        }
        if (allOn) setTimeout(finish, 220);
      }
      renderSwitches();
      body.appendChild(sGrid);
    } else if (taskId === 'sabotage_reactor') {
      titleEl.textContent = easy ? '☢️ リアクターを とめよう！' : '☢️ リアクターメルトダウン解除';
      var rh = document.createElement('p');
      rh.className = 'task-hint';
      rh.textContent = easy ? 'ボタンを 3かい おして メルトダウンを とめよう！' : '緊急解除ボタンを3回タップして炉心を安定させよう！';
      body.appendChild(rh);

      var rBar = document.createElement('div');
      rBar.className = 'task-progress-bar';
      var rFill = document.createElement('div');
      rFill.className = 'task-progress-fill';
      rBar.appendChild(rFill);
      body.appendChild(rBar);

      var rStep = 0;
      var rBtn = document.createElement('button');
      rBtn.className = 'btn danger lg task-action-main';
      rBtn.textContent = '✋ てのひら スキャン！（0 / 3）';
      rBtn.onclick = function () {
        rStep++;
        rFill.style.width = Math.min(100, Math.round((rStep / 3) * 100)) + '%';
        rBtn.textContent = '✋ てのひら スキャン！（' + rStep + ' / 3）';
        if (rStep >= 3) {
          rBtn.disabled = true;
          rBtn.textContent = '✅ リアクター あんてい！';
          setTimeout(finish, 220);
        }
      };
      body.appendChild(rBtn);
    } else if (taskId === 'sabotage_o2') {
      var code = String(1000 + Math.floor(Math.random() * 9000));
      titleEl.textContent = easy ? '🫧 さんそ コードを いれよう！' : '🫧 O2（酸素）供給復旧';
      var codeBox = document.createElement('div');
      codeBox.className = 'o2-code-memo';
      codeBox.textContent = 'コード: ' + code;
      body.appendChild(codeBox);

      var entered = '';
      var disp = document.createElement('div');
      disp.className = 'o2-code-disp';
      disp.textContent = '----';
      body.appendChild(disp);

      var pad = document.createElement('div');
      pad.className = 'o2-keypad';
      var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'];
      keys.forEach(function (k) {
        var kb = document.createElement('button');
        kb.className = 'num-cell';
        kb.textContent = k;
        kb.onclick = function () {
          if (k === 'C') {
            entered = '';
          } else if (k === 'OK') {
            if (entered === code) {
              disp.textContent = '✅ OK!';
              setTimeout(finish, 200);
              return;
            }
            entered = '';
          } else if (entered.length < 4) {
            entered += k;
            if (entered === code) {
              disp.textContent = entered + ' ✅';
              setTimeout(finish, 200);
              return;
            }
          }
          disp.textContent = entered || '----';
        };
        pad.appendChild(kb);
      });
      body.appendChild(pad);
    }

    return { close: cancel };
  }

  return {
    openTask: openTask
  };
})();
