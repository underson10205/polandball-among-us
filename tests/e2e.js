// Comprehensive Headless Chrome CDP E2E Test
// Covers: Desktop 1280x800 full game flow, Mobile 390x844 layout & overflow check,
// Visual Alibi Map, One-tap CPU questions, Lie Reveal screen, and 2-Tab Multiplayer Sync.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOT_DIR = '/tmp/pbamong_shots';
fs.mkdirSync(SHOT_DIR, { recursive: true });

async function createCdpSession(port, width, height) {
  const res = await fetch(`http://localhost:${port}/json/new?about:blank`, { method: 'PUT' }).catch(async () => {
    const list = await (await fetch(`http://localhost:${port}/json`)).json();
    return { json: async () => list.find((t) => t.type === 'page') };
  });
  const target = await res.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => { ws.onopen = r; });
  let id = 0;
  const pending = {};
  const errors = [];
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending[msg.id]) pending[msg.id](msg.result || msg.error);
    if (msg.method === 'Runtime.exceptionThrown') {
      errors.push('RuntimeException: ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      errors.push('ConsoleError: ' + msg.params.entry.text + (msg.params.entry.url ? (' (' + msg.params.entry.url + ')') : ''));
    }
  };
  const send = (method, params = {}) => new Promise((r) => {
    const i = ++id;
    pending[i] = r;
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) {
      errors.push('EvalException: ' + JSON.stringify(r.exceptionDetails));
    }
    return r.result && r.result.value;
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 600
  });
  return { ws, send, ev, errors };
}

async function saveShot(page, name) {
  const shot = await page.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(SHOT_DIR, name), Buffer.from(shot.data, 'base64'));
}

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', '8789'], {
    cwd: path.resolve(__dirname, '..'),
    stdio: 'ignore'
  });
  const chrome = spawn('google-chrome', [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--remote-debugging-port=9345',
    '--window-size=1280,800',
    'about:blank'
  ], { stdio: 'ignore' });

  try {
    await sleep(2200);

    // ==================== 1. DESKTOP E2E FLOW ====================
    const desk = await createCdpSession(9345, 1280, 800);
    await desk.send('Page.navigate', { url: 'http://localhost:8789/index.html' });
    await sleep(1200);

    // Solo lobby & country check
    await desk.ev("document.getElementById('btn-mode-solo').click()");
    await sleep(400);
    const countryCount = await desk.ev("document.querySelectorAll('#country-picker .country-tile').length");
    if (countryCount !== 35) throw new Error('Expected 35 country tiles, got ' + countryCount);
    const newTilesOk = await desk.ev("['china_ball','russia','north_korea','mexico_ball','canada_ball','egypt_ball','saudi_ball','iran_ball','mongolia_ball','palau_ball','uae_ball','singapore_ball','philippines_ball','finland_ball','taiwan_ball','norway_ball','iceland_ball','netherlands_ball','belgium_ball'].every(id => !!document.querySelector('#country-picker [data-country-id=\"' + id + '\"]'))");
    if (!newTilesOk) throw new Error('Missing expected new country tile in lobby');

    await desk.ev("document.querySelector('[data-country-id=\"japan\"]').click()");
    await desk.ev("document.getElementById('set-difficulty').value = 'easy'");
    await desk.ev("document.getElementById('set-grace').value = '0'");
    await desk.ev("document.getElementById('set-human-role').value = 'crew_only'");
    await desk.ev("document.getElementById('set-discuss').value = '90'");
    await desk.ev("document.getElementById('set-vote').value = '15'");
    await desk.ev("document.getElementById('set-discuss').dispatchEvent(new Event('change'))");
    const timerSettingsOk = await desk.ev("PBAmongApp.getHostState().settings.meetingDiscussSec === 90 && PBAmongApp.getHostState().settings.meetingVoteSec === 15");
    if (!timerSettingsOk) throw new Error('Discuss/vote lobby settings did not sync');

    // Verify dynamic CPU count selector updates roster, start button, and impostor label
    const cpuUiCheck = await desk.ev(`(() => {
      const sel = document.getElementById('set-cpu-count');
      const results = {};
      for (const val of ['0', '5', '20', '9']) {
        sel.value = val;
        sel.dispatchEvent(new Event('change'));
        results[val] = {
          roster: document.querySelectorAll('#lobby-roster .roster-chip').length,
          startText: document.getElementById('btn-start-match').textContent,
          impLabel: document.getElementById('lbl-set-impostors').textContent
        };
      }
      return results;
    })()`);
    if (
      cpuUiCheck['0'].roster !== 1 ||
      cpuUiCheck['0'].startText.indexOf('1人で練習') === -1 ||
      cpuUiCheck['0'].impLabel.indexOf('0人') === -1 ||
      cpuUiCheck['5'].roster !== 6 ||
      cpuUiCheck['5'].startText.indexOf('全6人') === -1 ||
      cpuUiCheck['20'].roster !== 21 ||
      cpuUiCheck['20'].startText.indexOf('全21人') === -1 ||
      cpuUiCheck['9'].roster !== 10
    ) {
      throw new Error('Dynamic CPU count lobby check failed: ' + JSON.stringify(cpuUiCheck));
    }

    // Verify CPU country shuffle button updates lobby roster without duplicates
    const shuffleCheck = await desk.ev(`(() => {
      const btn = document.getElementById('btn-shuffle-cpu');
      if (!btn || btn.classList.contains('hidden')) return { ok: false, reason: 'shuffle button missing or hidden' };
      const getCpuIds = () => Array.from(document.querySelectorAll('#lobby-roster .roster-chip:not(.human)')).map(el => el.getAttribute('data-country-id'));
      const before = getCpuIds();
      let changed = false;
      let after = before;
      for (let i = 0; i < 3; i++) {
        btn.click();
        after = getCpuIds();
        if (after.join(',') !== before.join(',')) { changed = true; break; }
      }
      const uniqueOk = new Set(after).size === after.length && after.indexOf('japan') === -1;
      return { ok: changed && uniqueOk && after.length === 9, changed, uniqueOk, before, after };
    })()`);
    if (!shuffleCheck.ok) throw new Error('CPU shuffle lobby check failed: ' + JSON.stringify(shuffleCheck));
    await saveShot(desk, '01_lobby.png');

    // Start 10-player match and verify match CPU countries match the randomized lobby roster
    await desk.ev("document.getElementById('btn-start-match').click()");
    await sleep(600);
    const revActive = await desk.ev("document.getElementById('screen-reveal').classList.contains('active')");
    if (!revActive) throw new Error('Expected reveal screen active');
    const matchCpuIds = await desk.ev("PBAmongApp.getHostState().players.filter(p => p.isCpu).map(p => p.countryId)");
    if (JSON.stringify(matchCpuIds) !== JSON.stringify(shuffleCheck.after)) {
      throw new Error('Match CPU countries did not match lobby roster: ' + JSON.stringify({ lobby: shuffleCheck.after, match: matchCpuIds }));
    }

    // Wait for gameplay phase
    await sleep(3500);
    const playActive = await desk.ev("document.getElementById('screen-play').classList.contains('active')");
    if (!playActive) throw new Error('Expected gameplay screen active');
    const zoomVisionOk = await desk.ev(`(() => {
      const crewVis = PBAmongRenderer.getVisionRadius({ alive: true }, 'crewmate', false) === 335;
      const darkVis = PBAmongRenderer.getVisionRadius({ alive: true }, 'crewmate', true) === 175;
      const impVis = PBAmongRenderer.getVisionRadius({ alive: true }, 'impostor', false) === 540;
      const zDesk = PBAmongRenderer.computeCameraZoom(1280, 800);
      const zMob = PBAmongRenderer.computeCameraZoom(390, 844);
      const zWide = PBAmongRenderer.computeCameraZoom(1920, 950);
      return crewVis && darkVis && impVis &&
        zDesk >= 1.6 && zDesk <= 1.9 &&
        zMob >= 1.15 && zMob <= 1.4 &&
        zWide >= 1.9 && zWide <= 2.3;
    })()`);
    if (!zoomVisionOk) throw new Error('Expected reverted vision radius (335/175/540) and ~2x camera zoom scale');
    await saveShot(desk, '02_play_desktop.png');

    // Verify iPad touch-action rules, double-tap zoom prevention, rapid button tap, and zoom reset
    const touchGuardOk = await desk.ev(`(async () => {
      const bodyTa = getComputedStyle(document.body).touchAction;
      const useTa = getComputedStyle(document.getElementById('btn-act-use')).touchAction;
      const canvasEl = document.getElementById('world-canvas');
      const canvasTa = getComputedStyle(canvasEl).touchAction;
      const resetBtn = document.getElementById('btn-zoom-reset');
      const resetHiddenInitially = !!(resetBtn && resetBtn.classList.contains('hidden'));

      function fireTouchTap(el, id, x, y) {
        const touchObj = new Touch({ identifier: id, target: el, clientX: x, clientY: y, pageX: x, pageY: y });
        const ts = new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [touchObj], targetTouches: [touchObj], changedTouches: [touchObj] });
        el.dispatchEvent(ts);
        const te = new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [touchObj] });
        el.dispatchEvent(te);
        return te.defaultPrevented;
      }

      // Double-tap on canvas: 1st tap not prevented, 2nd rapid tap prevented to block Safari zoom
      const firstPrev = fireTouchTap(canvasEl, 10, 300, 300);
      await new Promise(r => setTimeout(r, 60));
      const secondPrev = fireTouchTap(canvasEl, 11, 302, 301);

      // dblclick on canvas is prevented
      const dblEv = new MouseEvent('dblclick', { bubbles: true, cancelable: true, clientX: 300, clientY: 300 });
      canvasEl.dispatchEvent(dblEv);

      // Rapid double-tap on enabled HUD button prevents zoom while still triggering click on 2nd tap
      await new Promise(r => setTimeout(r, 400));
      const taskBtn = document.getElementById('btn-hud-tasks');
      let clickCount = 0;
      const onClickCounter = () => { clickCount++; };
      taskBtn.addEventListener('click', onClickCounter);
      const btnFirstPrev = fireTouchTap(taskBtn, 12, 600, 30);
      await new Promise(r => setTimeout(r, 60));
      const btnSecondPrev = fireTouchTap(taskBtn, 13, 600, 30);
      taskBtn.removeEventListener('click', onClickCounter);
      // Restore drawer hidden state if toggled
      document.getElementById('hud-task-drawer').classList.add('hidden');

      // Verify resetViewportZoom completes cleanly and restores base viewport meta
      PBAmongApp.resetViewportZoom();
      await new Promise(r => setTimeout(r, 80));
      const vpContent = document.querySelector('meta[name="viewport"]').getAttribute('content');

      return {
        ok: bodyTa === 'manipulation' &&
          useTa === 'none' &&
          canvasTa === 'none' &&
          resetHiddenInitially &&
          !firstPrev &&
          secondPrev &&
          dblEv.defaultPrevented &&
          !btnFirstPrev &&
          btnSecondPrev &&
          clickCount === 1 &&
          vpContent.includes('maximum-scale=1.0') &&
          vpContent.includes('user-scalable=no'),
        detail: { bodyTa, useTa, canvasTa, resetHiddenInitially, firstPrev, secondPrev, dblPrev: dblEv.defaultPrevented, btnFirstPrev, btnSecondPrev, clickCount, vpContent }
      };
    })()`);
    if (!touchGuardOk || !touchGuardOk.ok) {
      throw new Error('iPad touch zoom guard check failed: ' + JSON.stringify(touchGuardOk));
    }

    // Open HUD task drawer and map modal
    await desk.ev("document.getElementById('btn-hud-tasks').click()");
    const taskCount = await desk.ev("document.querySelectorAll('#hud-task-list li').length");
    if (taskCount < 3) throw new Error('Expected assigned tasks in drawer');
    await desk.ev("document.getElementById('btn-hud-map').click()");
    await sleep(250);
    const modalVisible = await desk.ev("!document.getElementById('modal-overlay').classList.contains('hidden')");
    if (!modalVisible) throw new Error('Map modal failed to open');
    await saveShot(desk, '09_map_modal.png');
    await desk.ev("document.querySelector('#modal-card button').click()");
    await sleep(150);

    // Move to an assigned task spot, open task mini-game modal, capture screenshot & close
    await desk.ev(`(() => {
      const st = PBAmongApp.getHostState();
      const p0 = st.players[0];
      const tk = p0.tasks.find(t => !t.done);
      const sp = PBAmongMap.TASK_SPOTS.find(s => s.id === tk.spotId);
      p0.x = sp.x;
      p0.y = sp.y;
    })()`);
    await sleep(200);
    await desk.ev("document.getElementById('btn-act-use').click()");
    await sleep(250);
    const taskPanelVisible = await desk.ev("!!document.querySelector('#modal-card .task-panel')");
    if (!taskPanelVisible) throw new Error('Task mini-game modal failed to open');
    await saveShot(desk, '08_task_modal.png');
    await desk.ev("document.querySelector('#modal-card .task-close-btn').click()");
    await sleep(150);

    // Move near Emergency button & call emergency meeting via button!
    await desk.ev(`(() => {
      const st = PBAmongApp.getHostState();
      st.emergencyCooldown = 0;
      const p0 = st.players[0];
      p0.x = PBAmongMap.EMERGENCY_BUTTON.x;
      p0.y = PBAmongMap.EMERGENCY_BUTTON.y + 20;
    })()`);
    await sleep(200);
    await desk.ev("document.getElementById('btn-act-use').click()");
    await sleep(300);

    const meetActive = await desk.ev("document.getElementById('screen-meeting').classList.contains('active')");
    if (!meetActive) throw new Error('Meeting screen did not open');

    // Verify caller-first spotlight prompt & 1.5x distinct voice profiles across all 35 countries
    const waitingCaller = await desk.ev("document.getElementById('meeting-spotlight').classList.contains('waiting-caller')");
    if (!waitingCaller) throw new Error('Expected waiting-caller spotlight when human opens meeting');
    const voiceCheck = await desk.ev(`(async () => {
      const profs = Object.values(PBAmongSpeech.VOICE_PROFILES);
      const allFast = profs.length === 35 && profs.every(p => p.rate >= 1.35 && p.rate <= 1.75);
      const p1 = PBAmongSpeech.getProfile('japan');
      const p2 = PBAmongSpeech.getProfile('usa');
      const cleaned = PBAmongSpeech.cleanText('武器庫（ぶきこ）で見た！') === '武器庫で見た！';
      const noRoomParens = PBAmongMap.ROOMS.every(r => !/[（(]/.test(r.name));

      const synth = window.speechSynthesis;
      const origSpeak = synth.speak.bind(synth);
      const origCancel = synth.cancel.bind(synth);
      const spoken = [];
      let cancelCount = 0;
      synth.speak = (utt) => { spoken.push(utt); if (utt.onstart) utt.onstart(); };
      synth.cancel = () => { cancelCount++; };
      try {
        PBAmongSpeech.stop();
        cancelCount = 0;
        PBAmongSpeech.speakMessage({ id: 'q1', senderId: 'p1', text: '一番目' }, 'japan', '日本');
        PBAmongSpeech.speakMessage({ id: 'q2', senderId: 'p2', text: '二番目' }, 'usa', 'アメリカ');
        const noMidCancel = cancelCount === 0;
        const firstOnlyStarted = spoken.length === 1 && PBAmongSpeech.isSpeaking() === true && PBAmongSpeech.getQueueLength() === 1;
        spoken[0].onend();
        await new Promise((r) => setTimeout(r, 340));
        const secondStartedAfterEnd = spoken.length === 2;
        spoken[1].onend();
        const doneNotSpeaking = PBAmongSpeech.isSpeaking() === false;
        const arPlan = PBAmongSpeech.prepareSpeechPlan('كنت في الكافتيريا أنجز المهام!', 'ar-SA', 'ar-SA', 6, {
          voices: [{ name: 'Zira', lang: 'en-US' }, { name: 'Ayumi', lang: 'ja-JP' }]
        });
        const arFallbackOk = !!(arPlan && arPlan.usedPhoneticFallback && arPlan.voice.lang === 'en-US' && !/[\u0600-\u06FF]/.test(arPlan.text));
        return allFast && p1.pitch !== p2.pitch && cleaned && noRoomParens &&
          noMidCancel && firstOnlyStarted && secondStartedAfterEnd && doneNotSpeaking && arFallbackOk;
      } finally {
        PBAmongSpeech.stop();
        synth.speak = origSpeak;
        synth.cancel = origCancel;
      }
    })()`);
    if (!voiceCheck) throw new Error('Expected 35 fast 1.5x voices, no furigana, and non-interrupting FIFO queue');

    // Advance speakers via "みんなに聞く / つぎの人へ" until CPUs speak & populate summary board
    let msgCountBefore = 0;
    let summaryCards = 0;
    for (let step = 0; step < 6; step++) {
      await desk.ev("document.getElementById('btn-meet-next').click()");
      await sleep(300);
      msgCountBefore = await desk.ev("document.querySelectorAll('#meeting-chat-log .chat-item').length");
      summaryCards = await desk.ev("document.querySelectorAll('#alibi-summary-board .summary-room-card, #alibi-summary-board .summary-contr-card').length");
      if (msgCountBefore >= 2 && summaryCards >= 1) break;
    }
    if (msgCountBefore < 2) throw new Error('Expected CPU testimonies after next-speaker clicks, got ' + msgCountBefore);

    // Verify summary board populated and map toggle switches back and forth
    if (summaryCards < 1) throw new Error('Expected alibi summary board cards');
    await desk.ev("document.getElementById('btn-toggle-alibi-view').click()");
    await sleep(200);
    const mapShown = await desk.ev("!document.getElementById('alibi-map-wrap').classList.contains('hidden')");
    if (!mapShown) throw new Error('Alibi map wrap did not open on toggle');
    await desk.ev("document.getElementById('btn-toggle-alibi-view').click()");
    await sleep(200);

    // Click stamp button on p1 & press one-tap question "Where were you?"
    await desk.ev("document.querySelector('[data-stamp-player=\"p1\"]').click()");
    const stampText = await desk.ev("document.querySelector('[data-stamp-player=\"p1\"]').textContent");
    if (stampText !== '〇シロ') throw new Error('Stamp button did not cycle to 〇シロ, got ' + stampText);

    await desk.ev("document.getElementById('btn-q-ask-where').click()");
    await sleep(1500);
    const msgCountAfter = await desk.ev("document.querySelectorAll('#meeting-chat-log .chat-item').length");
    if (msgCountAfter <= msgCountBefore) throw new Error('One-tap question + CPU reply did not appear');

    // Verify Suspect tab does NOT auto-select any country before user explicitly chooses one
    await desk.ev("document.querySelector('.qtab[data-qtab=\"suspect\"]').click()");
    await sleep(200);
    const preSelectState = await desk.ev(`(() => {
      const sus = document.getElementById('btn-q-suspect');
      const vent = document.getElementById('btn-q-saw-vent');
      const chips = document.querySelectorAll('#quick-chat-content .suspect-chip');
      const activeChips = document.querySelectorAll('#quick-chat-content .suspect-chip.active');
      return {
        susDisabled: !!(sus && sus.disabled),
        ventDisabled: !!(vent && vent.disabled),
        chipCount: chips.length,
        activeCount: activeChips.length
      };
    })()`);
    if (!preSelectState.susDisabled || !preSelectState.ventDisabled || preSelectState.activeCount !== 0 || preSelectState.chipCount < 2) {
      throw new Error('Suspect tab should require explicit country choice before enabling buttons: ' + JSON.stringify(preSelectState));
    }
    // Now explicitly pick the 2nd country chip and click vent/kill witness button
    const chosenCountry = await desk.ev(`(() => {
      const chips = document.querySelectorAll('#quick-chat-content .suspect-chip');
      const targetChip = chips[1];
      const name = targetChip.textContent.trim();
      targetChip.click();
      return name;
    })()`);
    await sleep(150);
    const postSelectState = await desk.ev(`(() => {
      const sus = document.getElementById('btn-q-suspect');
      const vent = document.getElementById('btn-q-saw-vent');
      return {
        susDisabled: !!(sus && sus.disabled),
        ventDisabled: !!(vent && vent.disabled),
        ventText: vent ? vent.textContent : ''
      };
    })()`);
    if (postSelectState.susDisabled || postSelectState.ventDisabled || postSelectState.ventText.indexOf(chosenCountry) === -1) {
      throw new Error('Suspect/vent button did not reflect chosen country ' + chosenCountry + ': ' + JSON.stringify(postSelectState));
    }
    await desk.ev("document.getElementById('btn-q-saw-vent').click()");
    await sleep(300);
    const witnessLogMatched = await desk.ev(`(() => {
      const items = Array.from(document.querySelectorAll('#meeting-chat-log .chat-item'));
      return items.some(el => el.classList.contains('tag-witness') && el.textContent.indexOf(${JSON.stringify(chosenCountry)}) !== -1);
    })()`);
    if (!witnessLogMatched) throw new Error('Witness message did not mention chosen country: ' + chosenCountry);
    await saveShot(desk, '03_meeting_desktop.png');

    // Trigger a corridor body report and verify exact corridor label + mini-map pin + alibi map pin
    await desk.ev(`(() => {
      const st = PBAmongApp.getHostState();
      st.phase = 'playing';
      st.meeting = null;
      st.roundGraceLeft = 0;
      const imp = st.players.find(p => p.role === 'impostor' && p.alive);
      const vic = st.players.find(p => p.role === 'crewmate' && p.id !== 'p0' && p.alive);
      const rep = st.players.find(p => p.id === 'p0');
      imp.killCooldown = 0;
      imp.x = 2680; imp.y = 400;
      vic.x = 2700; vic.y = 400;
      PBAmongEngine.tryKill(st, imp.id, vic.id);
      rep.x = 2730; rep.y = 400;
      PBAmongEngine.tryReport(st, rep.id);
    })()`);
    await sleep(350);
    const bodyCheck = await desk.ev(`(() => {
      const title = document.getElementById('meeting-reason-title').textContent;
      const cardTitle = document.querySelector('.summary-body-title');
      const miniCanvas = document.querySelector('.body-spot-mini-canvas');
      const ventBtnAfterNewMeeting = document.getElementById('btn-q-saw-vent');
      return {
        title,
        cardText: cardTitle ? cardTitle.textContent : '',
        hasMiniCanvas: !!miniCanvas,
        miniW: miniCanvas ? miniCanvas.width : 0,
        suspectResetOnNewMeeting: !!(ventBtnAfterNewMeeting && ventBtnAfterNewMeeting.disabled)
      };
    })()`);
    if (
      bodyCheck.title.indexOf('カフェテリアと武器庫の間の通路') === -1 ||
      bodyCheck.cardText.indexOf('カフェテリアと武器庫の間の通路') === -1 ||
      !bodyCheck.hasMiniCanvas ||
      !bodyCheck.suspectResetOnNewMeeting
    ) {
      throw new Error('Corridor body report UI or suspect reset failed: ' + JSON.stringify(bodyCheck));
    }
    await saveShot(desk, '11_meeting_corridor_body_summary.png');
    await desk.ev("document.getElementById('btn-toggle-alibi-view').click()");
    await sleep(250);
    await saveShot(desk, '12_meeting_corridor_body_map.png');
    await desk.ev("document.getElementById('btn-toggle-alibi-view').click()");
    await sleep(200);

    // Jump straight to voting via UI button, cast skip vote, verify gameover lie reveal
    await desk.ev("document.getElementById('btn-meet-vote-now').click()");
    await desk.ev(`(() => {
      const st = PBAmongApp.getHostState();
      // Inject an impostor lie in case match finishes early in E2E
      if (!st.lieLog.length) {
        const imp = st.players.find(p => p.role === 'impostor');
        st.lieLog.push({ meetingNo: 1, speakerId: imp.id, claimedText: 'ぼくは カフェテリアに いたよ！', claimedRoom: 'cafeteria', lieType: 'fake_alibi', truthText: '本当は 電気室付近を移動していた！' });
      }
    })()`);
    await sleep(250);
    await desk.ev("document.getElementById('btn-vote-skip').click()");
    await sleep(400);

    // Complete remaining crew tasks to reach gameover cleanly & check lie-reveal screen
    await desk.ev(`(() => {
      const st = PBAmongApp.getHostState();
      st.players.forEach(p => { if (p.role === 'crewmate') p.tasks.forEach(t => { t.done = true; }); });
      PBAmongEngine.checkVictory(st);
    })()`);
    await sleep(450);
    const goActive = await desk.ev("document.getElementById('screen-gameover').classList.contains('active')");
    if (!goActive) throw new Error('Gameover screen not active');
    const lieCards = await desk.ev("document.querySelectorAll('#lie-reveal-list .lie-card').length");
    if (lieCards < 1) throw new Error('Expected lie-reveal cards on gameover screen');
    await saveShot(desk, '04_gameover_desktop.png');
    console.log('✓ Desktop E2E flow passed');

    // ==================== 2. MOBILE PORTRAIT (390x844) LAYOUT CHECK ====================
    const mob = await createCdpSession(9345, 390, 844);
    await mob.send('Page.navigate', { url: 'http://localhost:8789/index.html' });
    await sleep(1000);
    await mob.ev("document.getElementById('btn-mode-solo').click()");
    await sleep(300);
    await mob.ev("document.getElementById('set-easy-jp').checked = true");
    await mob.ev("document.getElementById('set-grace').value = '0'");
    await mob.ev("document.getElementById('btn-start-match').click()");
    await sleep(4300);
    const mobOverflowPlay = await mob.ev("document.documentElement.scrollWidth > window.innerWidth + 2");
    if (mobOverflowPlay) throw new Error('Horizontal overflow detected on mobile gameplay');
    await saveShot(mob, '05_play_mobile.png');

    // Trigger meeting on mobile, advance speakers & check summary board tab
    await mob.ev(`(() => {
      const st = PBAmongApp.getHostState();
      st.emergencyCooldown = 0;
      st.players[0].x = PBAmongMap.EMERGENCY_BUTTON.x;
      st.players[0].y = PBAmongMap.EMERGENCY_BUTTON.y + 15;
      PBAmongEngine.tryEmergency(st, 'p0');
    })()`);
    await sleep(350);
    await mob.ev("document.getElementById('btn-meet-next').click()");
    await sleep(250);
    await mob.ev("document.getElementById('btn-meet-next').click()");
    await sleep(350);
    const mobOverflowMeet = await mob.ev("document.documentElement.scrollWidth > window.innerWidth + 2");
    if (mobOverflowMeet) throw new Error('Horizontal overflow detected on mobile meeting');
    await saveShot(mob, '06_meeting_mobile.png');
    await mob.ev("document.getElementById('tab-meet-map').click()");
    await sleep(250);
    await saveShot(mob, '07_meeting_mobile_map.png');
    console.log('✓ Mobile portrait 390x844 layout & overflow check passed');

    // ==================== 3. 2-TAB MULTIPLAYER E2E (BroadcastChannel) ====================
    const hostTab = await createCdpSession(9345, 1024, 768);
    await hostTab.send('Page.navigate', { url: 'http://localhost:8789/index.html' });
    await sleep(900);
    await hostTab.ev("document.getElementById('input-player-name').value = 'パパホスト'");
    await hostTab.ev("document.getElementById('btn-mode-host').click()");
    await sleep(1000);
    const roomCode = await hostTab.ev("document.getElementById('display-room-code').textContent.trim()");
    if (!roomCode || roomCode === '----') throw new Error('Host failed to allocate room code');

    const guestTab = await createCdpSession(9345, 1024, 768);
    await guestTab.send('Page.navigate', { url: `http://localhost:8789/index.html?room=${roomCode}` });
    await sleep(900);
    await guestTab.ev("document.getElementById('input-player-name').value = 'こどもゲスト'");
    await guestTab.ev("document.getElementById('btn-mode-join').click()");
    await sleep(900);

    const hostHumans = await hostTab.ev("PBAmongApp.getHostState().humans.length");
    if (hostHumans !== 2) throw new Error('Expected 2 humans in host lobby, got ' + hostHumans);

    await hostTab.ev("document.getElementById('btn-start-match').click()");
    let guestPlaying = false;
    for (let w = 0; w < 28; w++) {
      await sleep(250);
      guestPlaying = await guestTab.ev("document.getElementById('screen-play').classList.contains('active')");
      if (guestPlaying) break;
    }
    if (!guestPlaying) throw new Error('Guest did not transition to gameplay screen');

    // Verify guest does not receive secret roles of other players
    const guestLeakedRole = await guestTab.ev(`(() => {
      const snap = PBAmongApp.getSnapshot();
      const myId = PBAmongApp.getMyPlayerId();
      return snap.players.some(p => p.id !== myId && p.role !== undefined);
    })()`);
    if (guestLeakedRole) throw new Error('Guest received secret role of another player!');

    // Guest calls meeting -> synced to host -> guest sends quick chat -> synced to host!
    await hostTab.ev(`(() => {
      const st = PBAmongApp.getHostState();
      st.emergencyCooldown = 0;
      st.sabotage.active = null;
      const g = st.players.find(p => p.peerPid === 1);
      g.x = PBAmongMap.EMERGENCY_BUTTON.x;
      g.y = PBAmongMap.EMERGENCY_BUTTON.y + 15;
    })()`);
    let useReady = false;
    for (let w = 0; w < 25; w++) {
      await sleep(150);
      useReady = await guestTab.ev("!document.getElementById('btn-act-use').disabled && document.getElementById('lbl-use-text').textContent === 'かいぎ!'");
      if (useReady) break;
    }
    if (!useReady) throw new Error('Guest USE button did not become enabled near emergency button');
    await guestTab.ev("document.getElementById('btn-act-use').click()");

    let syncedMeet = false;
    for (let w = 0; w < 20; w++) {
      await sleep(150);
      const gm = await guestTab.ev("document.getElementById('screen-meeting').classList.contains('active')");
      const hm = await hostTab.ev("document.getElementById('screen-meeting').classList.contains('active')");
      if (gm && hm) { syncedMeet = true; break; }
    }
    if (!syncedMeet) throw new Error('Meeting did not sync between host and guest');

    await guestTab.ev("document.getElementById('btn-q-ask-where').click()");
    let hostGotQuestion = false;
    for (let w = 0; w < 20; w++) {
      await sleep(150);
      hostGotQuestion = await hostTab.ev("PBAmongApp.getHostState().meeting.messages.some(m => m.tag === 'question')");
      if (hostGotQuestion) break;
    }
    if (!hostGotQuestion) throw new Error('Guest question did not sync to host meeting log');

    // Verify fellow impostor red name visibility on guest (even with p.role omitted) & zero leak for crewmates
    const impVisCheck = await guestTab.ev(`(() => {
      const role = PBAmongApp.getMyRole();
      const impIds = PBAmongApp.getMyImpostorIds() || [];
      const liveRedCount = document.querySelectorAll('#meeting-player-grid .impostor-name').length;
      const liveOk = (role === 'impostor') ? (liveRedCount >= impIds.length && impIds.length >= 2) : (liveRedCount === 0);

      // Deterministic guest-impostor check with role-stripped snapshot (as guests receive!)
      const snap = JSON.parse(JSON.stringify(PBAmongApp.getSnapshot()));
      snap.players.forEach(p => { delete p.role; });
      const meP = snap.players[0];
      const partnerP = snap.players[1];
      meP.alive = true; meP.inVent = false; meP.killCooldown = 0; meP.x = 1000; meP.y = 1000;
      partnerP.alive = true; partnerP.x = 1020; partnerP.y = 1000;
      snap.roundGraceLeft = 0;
      for (let i = 2; i < snap.players.length; i++) { snap.players[i].x = 3000; snap.players[i].y = 2000; }
      const ctxAct = PBAmongUI.computeContextActions(snap, meP.id, 'impostor', [meP.id, partnerP.id]);
      const killSkippedPartner = !ctxAct.nearVictim;

      const tmpUi = {
        myRole: 'impostor',
        myImpostorIds: [meP.id, partnerP.id],
        stamps: {},
        quickTab: 'ask',
        lastMeetingRenderKey: ''
      };
      PBAmongUI.renderMeetingScreen(snap, meP.id, tmpUi, {
        onVote: () => {}, onNextSpeaker: () => {}, onStartVoting: () => {}, onQuickAction: () => {}
      });
      const simRedNames = Array.from(document.querySelectorAll('#meeting-player-grid .impostor-name')).map(el => el.textContent);
      return { liveOk, role, liveRedCount, killSkippedPartner, simRedCount: simRedNames.length, hasDevil: simRedNames.every(t => t.indexOf('😈') !== -1) };
    })()`);
    if (!impVisCheck.liveOk || !impVisCheck.killSkippedPartner || impVisCheck.simRedCount !== 2 || !impVisCheck.hasDevil) {
      throw new Error('Guest fellow-impostor visibility check failed: ' + JSON.stringify(impVisCheck));
    }

    // Verify iPad Landscape (1024x660 Safari usable height) meeting quick-chat usability
    await hostTab.send('Emulation.setDeviceMetricsOverride', {
      width: 1024,
      height: 660,
      deviceScaleFactor: 1,
      mobile: false
    });
    await sleep(250);
    const ipadCheck = await hostTab.ev(`(() => {
      const results = {};
      const tabs = ['ask', 'sighting', 'claim', 'suspect'];
      for (const t of tabs) {
        document.querySelector('.qtab[data-qtab="' + t + '"]').click();
        const box = document.getElementById('quick-chat-content');
        const dock = document.getElementById('quick-chat-actions');
        const form = document.getElementById('custom-chat-form');
        const rBox = box.getBoundingClientRect();
        const rDock = dock.getBoundingClientRect();
        const rForm = form.getBoundingClientRect();
        results[t] = {
          boxH: Math.round(rBox.height),
          dockH: Math.round(rDock.height),
          totalH: Math.round(rBox.height + rDock.height),
          formBottom: Math.round(rForm.bottom),
          btnCount: box.querySelectorAll('button').length + dock.querySelectorAll('button').length
        };
      }
      // Exercise Sighting tab: pick country + room -> verify flee-to & heading-to buttons are immediately visible in dock, then send once -> becomes disabled
      document.querySelector('.qtab[data-qtab="sighting"]').click();
      results.sightPreDisabled = !!document.getElementById('btn-q-saw-at').disabled;
      document.querySelectorAll('#quick-chat-content .sighting-chip')[0].click();
      document.querySelector('#quick-chat-content .room-chip[data-room-id="weapons"]').click();
      const fleeBtn = document.getElementById('btn-q-saw-flee-to');
      const rFlee = fleeBtn ? fleeBtn.getBoundingClientRect() : null;
      results.sightReady = !!(fleeBtn && !fleeBtn.disabled && document.getElementById('btn-q-saw-heading-to'));
      results.sightBtnVisible = !!(rFlee && rFlee.height >= 24 && rFlee.bottom <= 660);
      fleeBtn.click();
      results.sightDisabledAfterSend = !!document.getElementById('btn-q-saw-flee-to').disabled;

      // Exercise Claim Route Builder: pick cafeteria -> electrical -> verify route button visible without scrolling
      document.querySelector('.qtab[data-qtab="claim"]').click();
      document.querySelector('#quick-chat-content .route-chip[data-route-room="cafeteria"]').click();
      document.querySelector('#quick-chat-content .route-chip[data-route-room="electrical"]').click();
      const routeBtn = document.getElementById('btn-q-claim-route');
      const rRoute = routeBtn ? routeBtn.getBoundingClientRect() : null;
      results.routeText = routeBtn ? routeBtn.textContent : '';
      results.routeBtnVisible = !!(rRoute && rRoute.height >= 24 && rRoute.bottom <= 660);

      // Exercise Suspect anti-spam: pick country -> click suspect -> becomes disabled immediately
      document.querySelector('.qtab[data-qtab="suspect"]').click();
      document.querySelectorAll('#quick-chat-content .suspect-chip')[0].click();
      document.getElementById('btn-q-suspect').click();
      results.suspectDisabledAfterSend = !!document.getElementById('btn-q-suspect').disabled;

      document.querySelector('.qtab[data-qtab="sighting"]').click();
      return results;
    })()`);
    await saveShot(hostTab, '13_meeting_sighting_ipad.png');
    await hostTab.ev("document.querySelector('.qtab[data-qtab=\"claim\"]').click()");
    await sleep(150);
    await saveShot(hostTab, '14_meeting_claim_route_ipad.png');
    await hostTab.ev("document.querySelector('.qtab[data-qtab=\"ask\"]').click()");
    await sleep(150);
    const askBtnVisible = await hostTab.ev(`(() => {
      const askBtn = document.getElementById('btn-q-ask-where');
      const rAsk = askBtn ? askBtn.getBoundingClientRect() : null;
      return !!(rAsk && rAsk.height >= 24 && rAsk.bottom <= 660);
    })()`);
    await saveShot(hostTab, '10_meeting_ipad_landscape.png');
    if (
      ipadCheck.ask.totalH < 100 ||
      ipadCheck.sighting.totalH < 100 ||
      ipadCheck.claim.totalH < 100 ||
      ipadCheck.suspect.totalH < 100 ||
      ipadCheck.ask.formBottom > 660 ||
      !askBtnVisible ||
      !ipadCheck.sightPreDisabled ||
      !ipadCheck.sightReady ||
      !ipadCheck.sightBtnVisible ||
      !ipadCheck.sightDisabledAfterSend ||
      ipadCheck.routeText.indexOf('カフェテリア を通って 電気室') === -1 ||
      !ipadCheck.routeBtnVisible ||
      !ipadCheck.suspectDisabledAfterSend
    ) {
      throw new Error('Tap-only quick-chat or iPad layout check failed: ' + JSON.stringify(ipadCheck));
    }
    console.log('✓ 2-Tab Multiplayer BroadcastChannel sync, role secrecy, 4-tab tap chat, anti-spam & iPad 1024x660 layout passed');

    // ==================== 4. COUNTRY LANGUAGE MODE E2E ====================
    const langTab = await createCdpSession(9345, 1280, 800);
    await langTab.send('Page.navigate', { url: 'http://localhost:8789/index.html' });
    await sleep(900);
    await langTab.ev("document.getElementById('btn-mode-solo').click()");
    await sleep(300);
    await langTab.ev(`(() => {
      document.getElementById('set-language-mode').value = 'country';
      document.getElementById('set-language-mode').dispatchEvent(new Event('change'));
      document.getElementById('set-grace').value = '0';
      document.getElementById('btn-start-match').click();
    })()`);
    await sleep(300);
    const revealLangText = await langTab.ev(`(() => {
      const st = PBAmongApp.getHostState();
      PBAmongUI.renderRoleReveal(PBAmongEngine.buildPublicSnapshot(st, false), 'p0', st.players[0].role, []);
      return document.getElementById('reveal-desc').textContent;
    })()`);
    if (revealLangText.indexOf('話すたびに各国の割合で言語が変わる') === -1) {
      throw new Error('Role reveal missing per-utterance country language text: ' + revealLangText);
    }

    await sleep(4100);
    await langTab.ev(`(() => {
      const st = PBAmongApp.getHostState();
      const picks = ['poland', 'swiss_ball', 'germany', 'usa', 'turkey_ball'];
      const rest = PBAmongData.COUNTRIES.map(c => c.id).filter(id => picks.indexOf(id) === -1);
      st.players.forEach((p, idx) => {
        p.countryId = idx < picks.length ? picks[idx] : rest[idx - picks.length];
      });
      st.emergencyCooldown = 0;
      st.players[0].x = PBAmongMap.EMERGENCY_BUTTON.x;
      st.players[0].y = PBAmongMap.EMERGENCY_BUTTON.y + 15;
      PBAmongEngine.tryEmergency(st, 'p0');

      const origRandom = Math.random;
      const runWith = (val, fn) => {
        Math.random = () => val;
        try { return fn(); } finally { Math.random = origRandom; }
      };
      // Deterministic per-utterance rolls: pl (0.0), rm (0.998), tr (0.90), es (0.80), ar (0.975)
      runWith(0.0, () => PBAmongEngine.submitMeetingAction(st, 'p0', { kind: 'claim_route', fromRoomId: 'cafeteria', toRoomId: 'weapons' }));
      runWith(0.998, () => PBAmongEngine.submitMeetingAction(st, 'p1', { kind: 'claim_location', roomId: 'admin' }));
      runWith(0.90, () => PBAmongEngine.submitMeetingAction(st, 'p2', { kind: 'claim_location', roomId: 'reactor' }));
      runWith(0.80, () => PBAmongEngine.submitMeetingAction(st, 'p3', { kind: 'claim_suspect', targetId: 'p0' }));
      runWith(0.975, () => PBAmongEngine.submitMeetingAction(st, 'p4', { kind: 'skip_suggest' }));
    })()`);
    await sleep(500);
    const langUi = await langTab.ev(`(() => {
      const trBtn = document.getElementById('btn-meet-translate');
      const chatLog = document.getElementById('meeting-chat-log');
      const jaSubs = Array.from(document.querySelectorAll('#meeting-chat-log .chat-ja-sub'));
      const jaVisibleOn = jaSubs.length > 0 && jaSubs.every(el => getComputedStyle(el).display !== 'none');
      const spotSub = document.getElementById('spotlight-ja-sub');
      const spotSubVisible = !!(spotSub && !spotSub.classList.contains('hidden') && spotSub.textContent.indexOf('🇯🇵') !== -1);
      const rareTags = document.querySelectorAll('#meeting-player-grid .lang-tag.rare').length;
      const allTags = document.querySelectorAll('#meeting-player-grid .lang-tag').length;
      const chatBadges = document.querySelectorAll('#meeting-chat-log .chat-lang-badge').length;
      const overflow = document.documentElement.scrollWidth > window.innerWidth + 2;
      const rtlCount = Array.from(document.querySelectorAll('#meeting-chat-log [dir="auto"]')).length;
      return {
        trBtnVisible: !!(trBtn && !trBtn.classList.contains('hidden')),
        trBtnTextOn: trBtn ? trBtn.textContent : '',
        jaSubCount: jaSubs.length,
        jaVisibleOn,
        spotSubVisible,
        rareTags,
        allTags,
        chatBadges,
        rtlCount,
        overflow,
        hasHideClassBefore: chatLog.classList.contains('hide-ja-sub')
      };
    })()`);
    await saveShot(langTab, '15_meeting_country_lang.png');
    await langTab.ev("document.getElementById('btn-meet-translate').click()");
    await sleep(200);
    const langToggleOff = await langTab.ev(`(() => {
      const trBtn = document.getElementById('btn-meet-translate');
      const jaSubs = Array.from(document.querySelectorAll('#meeting-chat-log .chat-ja-sub'));
      const spotSub = document.getElementById('spotlight-ja-sub');
      return {
        trBtnTextOff: trBtn ? trBtn.textContent : '',
        hasHideClassAfter: document.getElementById('meeting-chat-log').classList.contains('hide-ja-sub'),
        allHidden: jaSubs.every(el => getComputedStyle(el).display === 'none'),
        spotHidden: !!(spotSub && spotSub.classList.contains('hidden'))
      };
    })()`);

    // Verify per-utterance language switching live in the SAME meeting: p1 (swiss_ball) switches from rm -> fr
    await langTab.ev(`(() => {
      const st = PBAmongApp.getHostState();
      const origRandom = Math.random;
      Math.random = () => 0.60;
      try {
        PBAmongEngine.submitMeetingAction(st, 'p1', { kind: 'ask_where', targetId: 'p0' });
      } finally {
        Math.random = origRandom;
      }
    })()`);
    await sleep(300);
    const switchCheck = await langTab.ev(`(() => {
      const st = PBAmongApp.getHostState();
      const p1Msgs = st.meeting.messages.filter(m => m.senderId === 'p1');
      const badges = Array.from(document.querySelectorAll('#meeting-chat-log .chat-lang-badge')).map(el => el.textContent);
      const cards = document.querySelectorAll('#meeting-player-grid .m-player-card');
      const p1CardTag = cards[1] ? (cards[1].querySelector('.lang-tag') || {}).textContent : '';
      return {
        p1MsgCount: p1Msgs.length,
        firstCode: p1Msgs[0] ? p1Msgs[0].langCode : '',
        lastCode: p1Msgs[p1Msgs.length - 1] ? p1Msgs[p1Msgs.length - 1].langCode : '',
        hasRmBadge: badges.some(t => t.indexOf('ロマンシュ語 0.4%') !== -1),
        hasFrBadge: badges.some(t => t.indexOf('フランス語 22.6%') !== -1),
        p1CardTag,
        cardUpdatedToFr: !!(p1CardTag && p1CardTag.indexOf('フランス語 22.6%') !== -1)
      };
    })()`);
    if (
      !langUi.trBtnVisible ||
      !langUi.jaVisibleOn ||
      !langUi.spotSubVisible ||
      langUi.allTags !== 10 ||
      langUi.rareTags < 3 ||
      langUi.chatBadges < 5 ||
      langUi.overflow ||
      langUi.hasHideClassBefore ||
      !langToggleOff.hasHideClassAfter ||
      !langToggleOff.allHidden ||
      !langToggleOff.spotHidden ||
      switchCheck.firstCode !== 'rm' ||
      switchCheck.lastCode !== 'fr' ||
      !switchCheck.hasRmBadge ||
      !switchCheck.hasFrBadge ||
      !switchCheck.cardUpdatedToFr
    ) {
      throw new Error('Country language UI or per-utterance switch check failed: ' + JSON.stringify({ langUi, langToggleOff, switchCheck }));
    }
    console.log('✓ Country language mode E2E, per-utterance switching (rm->fr), badges, rare highlights, RTL dir=auto & subtitle toggle passed');

    // ==================== 5. CPU COUNT 20 (21 PLAYERS) & CPU COUNT 0 (SOLO PRACTICE) E2E ====================
    const cpu20Tab = await createCdpSession(9345, 1280, 900);
    await cpu20Tab.send('Page.navigate', { url: 'http://localhost:8789/index.html' });
    await sleep(900);
    await cpu20Tab.ev("document.getElementById('btn-mode-solo').click()");
    await sleep(350);
    await cpu20Tab.ev(`(() => {
      const c = document.getElementById('set-cpu-count');
      c.value = '20';
      c.dispatchEvent(new Event('change'));
      const imp = document.getElementById('set-impostors');
      imp.value = '4';
      imp.dispatchEvent(new Event('change'));
      const g = document.getElementById('set-grace');
      g.value = '0';
      g.dispatchEvent(new Event('change'));
    })()`);
    await sleep(300);
    await saveShot(cpu20Tab, '10_lobby_20cpu.png');
    await cpu20Tab.ev("document.getElementById('btn-start-match').click()");
    let cpu20Playing = false;
    for (let w = 0; w < 30; w++) {
      await sleep(250);
      cpu20Playing = await cpu20Tab.ev("document.getElementById('screen-play').classList.contains('active')");
      if (cpu20Playing) break;
    }
    if (!cpu20Playing) throw new Error('20-CPU match did not enter gameplay');
    const cpu20Info = await cpu20Tab.ev(`(() => {
      const st = PBAmongApp.getHostState();
      return {
        total: st.players.length,
        cpus: st.players.filter(p => p.isCpu).length,
        imps: st.players.filter(p => p.role === 'impostor').length
      };
    })()`);
    if (cpu20Info.total !== 21 || cpu20Info.cpus !== 20 || cpu20Info.imps !== 4) {
      throw new Error('Unexpected 20-CPU match counts: ' + JSON.stringify(cpu20Info));
    }
    await cpu20Tab.ev(`(() => {
      const st = PBAmongApp.getHostState();
      st.emergencyCooldown = 0;
      st.players[0].x = PBAmongMap.EMERGENCY_BUTTON.x;
      st.players[0].y = PBAmongMap.EMERGENCY_BUTTON.y + 15;
      PBAmongEngine.tryEmergency(st, 'p0');
    })()`);
    await sleep(400);
    const meet21 = await cpu20Tab.ev(`({
      cards: document.querySelectorAll('#meeting-player-grid .m-player-card').length,
      overflow: document.documentElement.scrollWidth > window.innerWidth + 2
    })`);
    if (meet21.cards !== 21 || meet21.overflow) {
      throw new Error('21-player meeting check failed: ' + JSON.stringify(meet21));
    }
    await saveShot(cpu20Tab, '11_meeting_21players.png');

    // Solo practice: cpuCount = 0
    const cpu0Tab = await createCdpSession(9345, 1280, 800);
    await cpu0Tab.send('Page.navigate', { url: 'http://localhost:8789/index.html' });
    await sleep(800);
    await cpu0Tab.ev("document.getElementById('btn-mode-solo').click()");
    await sleep(300);
    await cpu0Tab.ev(`(() => {
      const c = document.getElementById('set-cpu-count');
      c.value = '0';
      c.dispatchEvent(new Event('change'));
    })()`);
    await sleep(200);
    await cpu0Tab.ev("document.getElementById('btn-start-match').click()");
    await sleep(4200);
    const cpu0Check = await cpu0Tab.ev(`(() => {
      const st = PBAmongApp.getHostState();
      return {
        playActive: document.getElementById('screen-play').classList.contains('active'),
        gameoverActive: document.getElementById('screen-gameover').classList.contains('active'),
        total: st.players.length,
        imps: st.players.filter(p => p.role === 'impostor').length
      };
    })()`);
    if (!cpu0Check.playActive || cpu0Check.gameoverActive || cpu0Check.total !== 1 || cpu0Check.imps !== 0) {
      throw new Error('0-CPU solo practice E2E check failed: ' + JSON.stringify(cpu0Check));
    }
    console.log('✓ Configurable CPU count E2E (20 CPUs / 21 players meeting & 0-CPU solo practice) passed');

    // Verify zero console/runtime errors across all sessions
    const allErrors = [...desk.errors, ...mob.errors, ...hostTab.errors, ...guestTab.errors, ...langTab.errors, ...cpu20Tab.errors, ...cpu0Tab.errors];
    if (allErrors.length) {
      throw new Error('Browser errors detected:\n' + allErrors.join('\n'));
    }

    console.log('ALL E2E TESTS PASSED WITH ZERO ERRORS!');
  } finally {
    chrome.kill('SIGKILL');
    srv.kill('SIGKILL');
  }
})();
