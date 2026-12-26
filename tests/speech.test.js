const assert = require('assert');
const Lang = require('../js/languages.js');
const Speech = require('../js/speech.js');

function testArabicOnJapanesePcVoices() {
  const jpPcVoices = [
    { name: 'Microsoft Ayumi', lang: 'ja-JP', voiceURI: 'ayumi' },
    { name: 'Microsoft Zira', lang: 'en-US', voiceURI: 'zira' }
  ];

  // Standard Arabic (ar)
  const arText = 'كنت في الكافتيريا أنجز المهام!';
  const pAr = Speech.prepareSpeechPlan(arText, 'ar-SA', 'ar-SA', 6, { voices: jpPcVoices });
  assert.strictEqual(pAr.usedNativeVoice, false, 'No native Arabic voice on JP PC');
  assert.strictEqual(pAr.usedPhoneticFallback, true, 'Must use phonetic fallback');
  assert.strictEqual(pAr.voice.lang, 'en-US', 'Prefers en-US voice for phonetic Latin');
  assert(!/[\u0600-\u06FF]/.test(pAr.text), `Zero Arabic chars allowed in en-US fallback: ${pAr.text}`);
  assert(/kuntu/i.test(pAr.text) && /al-kafitiriya/i.test(pAr.text), `Expected phonetic Arabic words, got: ${pAr.text}`);

  // Egyptian Arabic (ar_eg)
  const egText = 'يا جماعة! لقيت مصر في الكافتيريا! مفيش دليل لسه، فين؟';
  const pEg = Speech.prepareSpeechPlan(egText, 'ar-EG', 'ar-SA', 5, { voices: jpPcVoices });
  assert.strictEqual(pEg.usedPhoneticFallback, true, 'Egyptian Arabic uses phonetic fallback');
  assert.strictEqual(pEg.voice.lang, 'en-US', 'Uses en-US voice');
  assert(!/[\u0600-\u06FF]/.test(pEg.text), `Zero Arabic chars allowed: ${pEg.text}`);
  assert(/gamaa/i.test(pEg.text) && /mafeesh/i.test(pEg.text), `Expected Egyptian phonetic tokens, got: ${pEg.text}`);

  // Arabic wajadtu
  const bodyText = 'وجدت بولندا ملقى في الممر قرب الأسلحة!';
  const pBody = Speech.prepareSpeechPlan(bodyText, 'ar-SA', 'ar-SA', 0, { voices: jpPcVoices });
  assert(/wajadtu/i.test(pBody.text) && !/[\u0600-\u06FF]/.test(pBody.text), `Expected wajadtu phonetic output: ${pBody.text}`);

  console.log('✓ Arabic & Egyptian Arabic phonetic fallback on JP PC ([ja-JP, en-US]) verified');
}

function testArabicOnJapaneseOnlyVoices() {
  const jaOnly = [{ name: 'Microsoft Ayumi', lang: 'ja-JP', voiceURI: 'ayumi' }];
  const p = Speech.prepareSpeechPlan('كنت في الكافتيريا أنجز المهام!', 'ar-SA', 'ar-SA', 6, { voices: jaOnly });
  assert.strictEqual(p.usedPhoneticFallback, true, 'Must use phonetic fallback on ja-only device');
  assert.strictEqual(p.voice.lang, 'ja-JP', 'Uses ja-JP voice');
  assert(!/[\u0600-\u06FF]/.test(p.text), `Zero Arabic chars allowed in ja-JP fallback: ${p.text}`);
  assert(/[ァ-ヶー]/.test(p.text), `Expected Katakana output for ja-only device, got: ${p.text}`);
  console.log('✓ Arabic Katakana fallback on ja-JP-only device verified:', p.text);
}

function testArabicNativeVoiceOnIpad() {
  const ipadVoices = [
    { name: 'Majed', lang: 'ar-001', voiceURI: 'majed' },
    { name: 'Kyoko', lang: 'ja-JP', voiceURI: 'kyoko' }
  ];
  const arText = 'كنت في الكافتيريا أنجز المهام!';
  const p = Speech.prepareSpeechPlan(arText, 'ar-SA', 'ar-SA', 6, { voices: ipadVoices });
  assert.strictEqual(p.usedNativeVoice, true, 'Should use native Apple Arabic voice ar-001');
  assert.strictEqual(p.usedPhoneticFallback, false, 'Should not transliterate when native voice exists');
  assert.strictEqual(p.voice.lang, 'ar-001', 'Picked ar-001 voice');
  assert.strictEqual(p.text, arText, 'Preserves original Arabic text for native voice');
  console.log('✓ Native Arabic voice (ar-001) selected and preserved on iPad-like device');
}

function testPersianAndUrduNormalizationAndFallback() {
  const arOnlyIpad = [{ name: 'Majed', lang: 'ar-001', voiceURI: 'majed' }];
  const faSample = 'مشکوک! این‌جا پیش کی بودی؟ گپ چپ';
  const pFa = Speech.prepareSpeechPlan(faSample, 'fa-IR', 'ar-SA', 0, { voices: arOnlyIpad });
  assert.strictEqual(pFa.usedNativeVoice, true, 'fa falls back to compatible ar-001');
  assert.strictEqual(pFa.voice.lang, 'ar-001', 'Picked ar-001');
  assert(!/[پچژگکیہٹڈڑںےھ]/.test(pFa.text), `Non-Arabic Perso-Arabic glyphs must be normalized: ${pFa.text}`);

  const urSample = 'مجھے کہاں تھا؟ کچھ نہیں پتا گڑبڑ';
  const pUr = Speech.prepareSpeechPlan(urSample, 'ur-PK', 'ar-SA', 0, { voices: arOnlyIpad });
  assert.strictEqual(pUr.usedNativeVoice, true, 'ur falls back to compatible ar-001');
  assert(!/[پچژگکیہٹڈڑںےھ]/.test(pUr.text), `Non-Arabic Urdu glyphs must be normalized: ${pUr.text}`);

  const jpPcVoices = [
    { name: 'Microsoft Ayumi', lang: 'ja-JP', voiceURI: 'ayumi' },
    { name: 'Microsoft Zira', lang: 'en-US', voiceURI: 'zira' }
  ];
  for (const [code, sLang] of [['fa', 'fa-IR'], ['glk', 'fa-IR'], ['mzn', 'fa-IR'], ['ur', 'ur-PK']]) {
    const sample = Lang.formatUtterance(code, { key: 'alibi', roomId: 'cafeteria' }, {
      players: [{ id: 'p0', countryId: 'iran_ball' }],
      playersById: { p0: { id: 'p0', countryId: 'iran_ball' } }
    });
    const plan = Speech.prepareSpeechPlan(sample, sLang, 'ar-SA', 0, { voices: jpPcVoices });
    assert.strictEqual(plan.usedPhoneticFallback, true, `${code} must use phonetic fallback when no ar/fa/ur voice`);
    assert(!/[\u0600-\u06FF]/.test(plan.text), `${code} leaked Arabic-block chars: ${plan.text}`);
  }
  console.log('✓ Persian (fa/glk/mzn) & Urdu (ur) ar-001 normalization and JP PC phonetic fallback verified');
}

function testExhaustive77PacksAudit() {
  const jpPcVoices = [
    { name: 'Microsoft Ayumi', lang: 'ja-JP', voiceURI: 'ayumi' },
    { name: 'Microsoft Zira', lang: 'en-US', voiceURI: 'zira' }
  ];
  const dummyState = {
    players: [
      { id: 'p0', countryId: 'poland' },
      { id: 'p1', countryId: 'egypt_ball' }
    ],
    playersById: {
      p0: { id: 'p0', countryId: 'poland' },
      p1: { id: 'p1', countryId: 'egypt_ball' }
    }
  };
  const keys = ['caller_body', 'alibi', 'contradiction', 'claim_suspect', 'ask_where', 'skip_suggest'];
  const nonLatinRe = /[\u0370-\u06FF\u0900-\u0E7F\uAC00-\uD7AF]/;
  const codes = Object.keys(Lang.LANG_PACKS);
  assert(codes.length >= 118, `Expected >= 118 packs, got ${codes.length}`);

  let checks = 0;
  for (const code of codes) {
    const pk = Lang.getLanguagePack(code);
    for (const key of keys) {
      const raw = Lang.formatUtterance(code, {
        key,
        targetId: 'p0',
        witnessId: 'p1',
        roomId: 'cafeteria',
        roomId2: 'weapons',
        dir: 'right',
        bodyInCorridor: key === 'caller_body'
      }, dummyState);
      const isForeign = pk.speechLang.toLowerCase().indexOf('ja') !== 0;
      const body = Speech.cleanText(raw, isForeign);
      const plan = Speech.prepareSpeechPlan(body, pk.speechLang, pk.fallbackSpeechLang, 0, { voices: jpPcVoices });
      assert(plan.text && plan.text.trim().length > 0, `${code}.${key} produced empty speech text`);
      if (plan.voice && plan.voice.lang === 'en-US') {
        assert(!nonLatinRe.test(plan.text), `${code}.${key} leaked non-Latin chars into en-US voice: ${plan.text}`);
      }
      checks++;
    }
  }
  console.log(`✓ Exhaustive ${codes.length}-pack x ${keys.length}-template speech audit passed (${checks} checks, 0 leaked non-Latin glyphs)`);
}

async function testRuntimeOnerrorAutoRetry() {
  const calls = [];
  const voices = [
    { name: 'Broken Arabic', lang: 'ar-SA', voiceURI: 'broken-ar' },
    { name: 'Microsoft Zira', lang: 'en-US', voiceURI: 'zira' }
  ];

  const prevWindow = globalThis.window;
  function FakeUtterance(text) {
    this.text = text;
    this.lang = '';
    this.voice = null;
    this.pitch = 1;
    this.rate = 1;
    this.onstart = null;
    this.onend = null;
    this.onerror = null;
  }
  const fakeSynth = {
    getVoices: () => voices,
    speaking: false,
    pending: false,
    onvoiceschanged: null,
    cancel: () => {},
    speak: (utt) => {
      calls.push({ text: utt.text, lang: utt.lang, voice: utt.voice && utt.voice.name });
      if (utt.lang === 'ar-SA') {
        if (utt.onerror) utt.onerror();
      } else {
        if (utt.onstart) utt.onstart();
        if (utt.onend) utt.onend();
      }
    }
  };

  // Re-require speech.js with mocked window so hasSynth() detects fakeSynth cleanly
  delete require.cache[require.resolve('../js/speech.js')];
  globalThis.window = {
    speechSynthesis: fakeSynth,
    SpeechSynthesisUtterance: FakeUtterance
  };
  try {
    const MockSpeech = require('../js/speech.js');
    MockSpeech.resetFailedVoices();
    MockSpeech.stop();
    MockSpeech.speakMessage({
      id: 'retry_ar_1',
      senderId: 'p1',
      text: 'كنت في الكافتيريا أنجز المهام!',
      speechLang: 'ar-SA',
      fallbackSpeechLang: 'ar-SA'
    }, 'saudi_ball', 'サウジアラビア');

    assert.strictEqual(calls.length, 2, `Expected 2 calls (ar-SA fail -> en-US retry), got ${JSON.stringify(calls)}`);
    assert.strictEqual(calls[0].lang, 'ar-SA', 'First attempt used ar-SA');
    assert.strictEqual(calls[1].lang, 'en-US', 'Retry automatically switched to en-US');
    assert(!/[\u0600-\u06FF]/.test(calls[1].text), `Retry text must be phonetic ASCII: ${calls[1].text}`);
    assert.strictEqual(MockSpeech.isSpeaking(), false, 'Queue finishes cleanly after retry');
    console.log('✓ Runtime onerror auto-retry (ar-SA -> en-US phonetic fallback) verified');
  } finally {
    globalThis.window = prevWindow;
    delete require.cache[require.resolve('../js/speech.js')];
  }
}

function testMongolianCyrillicPacks() {
  const jpPcVoices = [
    { name: 'Microsoft Ayumi', lang: 'ja-JP', voiceURI: 'ayumi' },
    { name: 'Microsoft Zira', lang: 'en-US', voiceURI: 'zira' }
  ];
  const ruVoices = [
    { name: 'Irina', lang: 'ru-RU', voiceURI: 'irina' },
    { name: 'Microsoft Zira', lang: 'en-US', voiceURI: 'zira' }
  ];
  const dummyState = {
    players: [{ id: 'p0', countryId: 'uk' }, { id: 'p1', countryId: 'mongolia_ball' }],
    playersById: {
      p0: { id: 'p0', countryId: 'uk' },
      p1: { id: 'p1', countryId: 'mongolia_ball' }
    }
  };
  const cases = [
    ['mn', 'mn-MN'],
    ['kk', 'kk-KZ'],
    ['xal', 'xal-MN'],
    ['bua', 'bua-RU'],
    ['tyv', 'tyv-RU']
  ];
  for (const [code, sLang] of cases) {
    const sample = Lang.formatUtterance(code, { key: 'saw_at', targetId: 'p0', roomId: 'cafeteria' }, dummyState);
    const pEn = Speech.prepareSpeechPlan(sample, sLang, 'ru-RU', 0, { voices: jpPcVoices });
    assert.strictEqual(pEn.usedPhoneticFallback, true, `${code} uses phonetic fallback without ru/mn/kk voice`);
    assert.strictEqual(pEn.voice.lang, 'en-US', `${code} falls back to en-US voice`);
    assert(!/[\u0400-\u04FF]/.test(pEn.text), `${code} leaked Cyrillic chars: ${pEn.text}`);
    if (code === 'kk') {
      assert(/Ulybritaniya/i.test(pEn.text), `Expected Kazakh Ұлыбритания -> Ulybritaniya, got: ${pEn.text}`);
    }
    const pRu = Speech.prepareSpeechPlan(sample, sLang, 'ru-RU', 0, { voices: ruVoices });
    assert.strictEqual(pRu.usedNativeVoice, true, `${code} matches compatible ru-RU voice`);
    assert.strictEqual(pRu.voice.lang, 'ru-RU', `${code} picked ru-RU voice`);
    assert.strictEqual(pRu.text, sample, `${code} preserves Cyrillic for ru-RU voice`);
  }
  console.log('✓ Mongolia Cyrillic packs (mn, kk w/ Ұ, xal, bua, tyv) phonetic fallback and ru-RU voice matching verified');
}

function testPalauMicronesianPacks() {
  const jpPcVoices = [
    { name: 'Microsoft Ayumi', lang: 'ja-JP', voiceURI: 'ayumi' },
    { name: 'Microsoft Zira', lang: 'en-US', voiceURI: 'zira' }
  ];
  const idVoices = [
    { name: 'Damayanti', lang: 'id-ID', voiceURI: 'damayanti' },
    { name: 'Microsoft Zira', lang: 'en-US', voiceURI: 'zira' }
  ];
  const dummyState = {
    players: [{ id: 'p0', countryId: 'japan' }, { id: 'p1', countryId: 'palau_ball' }],
    playersById: {
      p0: { id: 'p0', countryId: 'japan' },
      p1: { id: 'p1', countryId: 'palau_ball' }
    }
  };
  const nonLatinRe = /[\u0370-\u06FF\u0900-\u0E7F\uAC00-\uD7AF]/;
  const cases = [
    ['pau', 'pau-PW'],
    ['sov', 'sov-PW'],
    ['tox', 'tox-PW'],
    ['yap', 'yap-FM']
  ];
  for (const [code, sLang] of cases) {
    const sample = Lang.formatUtterance(code, { key: 'saw_at', targetId: 'p0', roomId: 'cafeteria' }, dummyState);
    const pEn = Speech.prepareSpeechPlan(sample, sLang, 'id-ID', 1, { voices: jpPcVoices });
    assert.strictEqual(pEn.voice.lang, 'en-US', `${code} falls back to en-US voice`);
    assert(pEn.text && pEn.text.trim().length > 0, `${code} produces non-empty speech text`);
    assert(!nonLatinRe.test(pEn.text), `${code} leaked non-Latin chars: ${pEn.text}`);

    const pId = Speech.prepareSpeechPlan(sample, sLang, 'id-ID', 1, { voices: idVoices });
    assert.strictEqual(pId.usedNativeVoice, true, `${code} selects fallback id-ID voice when available`);
    assert.strictEqual(pId.voice.lang, 'id-ID', `${code} picked id-ID voice`);
    assert.strictEqual(pId.text, sample, `${code} preserves Latin text for id-ID voice`);
  }
  console.log('✓ Palau Micronesian packs (pau, sov, tox, yap) Latin speech & id-ID fallback verified');
}

function testUaeNewScriptPacks() {
  const jpPcVoices = [
    { name: 'Microsoft Ayumi', lang: 'ja-JP', voiceURI: 'ayumi' },
    { name: 'Microsoft Zira', lang: 'en-US', voiceURI: 'zira' }
  ];
  const jaOnly = [{ name: 'Microsoft Ayumi', lang: 'ja-JP', voiceURI: 'ayumi' }];
  const mlVoices = [{ name: 'Sobhana', lang: 'ml-IN', voiceURI: 'sobhana' }];
  const taVoices = [{ name: 'Pallavi', lang: 'ta-IN', voiceURI: 'pallavi' }];
  const arOnlyIpad = [{ name: 'Majed', lang: 'ar-001', voiceURI: 'majed' }];

  const dummyState = {
    players: [{ id: 'p0', countryId: 'japan' }, { id: 'p1', countryId: 'uae_ball' }],
    playersById: {
      p0: { id: 'p0', countryId: 'japan' },
      p1: { id: 'p1', countryId: 'uae_ball' }
    }
  };

  // Malayalam (ml)
  const mlText = Lang.formatUtterance('ml', { key: 'saw_at', targetId: 'p0', roomId: 'cafeteria' }, dummyState);
  assert.strictEqual(Speech.detectPrimaryScript(mlText), 'malayalam', 'Detects Malayalam script');
  const mlNat = Speech.prepareSpeechPlan(mlText, 'ml-IN', 'ml-IN', 2, { voices: mlVoices });
  assert.strictEqual(mlNat.usedNativeVoice, true, 'ml uses native ml-IN voice when available');
  assert.strictEqual(mlNat.voice.lang, 'ml-IN', 'ml picked ml-IN voice');
  const mlEn = Speech.prepareSpeechPlan(mlText, 'ml-IN', 'ml-IN', 2, { voices: jpPcVoices });
  assert.strictEqual(mlEn.usedPhoneticFallback, true, 'ml uses phonetic fallback on JP PC');
  assert(!/[\u0D00-\u0D7F]/.test(mlEn.text), `ml leaked Malayalam chars: ${mlEn.text}`);
  const mlJa = Speech.prepareSpeechPlan(mlText, 'ml-IN', 'ml-IN', 2, { voices: jaOnly });
  assert(!/[\u0D00-\u0D7F]/.test(mlJa.text) && /[ァ-ヶー]/.test(mlJa.text), `ml Katakana fallback failed: ${mlJa.text}`);

  // Tamil (ta)
  const taText = Lang.formatUtterance('ta', { key: 'saw_at', targetId: 'p0', roomId: 'cafeteria' }, dummyState);
  assert.strictEqual(Speech.detectPrimaryScript(taText), 'tamil', 'Detects Tamil script');
  const taNat = Speech.prepareSpeechPlan(taText, 'ta-IN', 'ta-IN', 2, { voices: taVoices });
  assert.strictEqual(taNat.usedNativeVoice, true, 'ta uses native ta-IN voice when available');
  assert.strictEqual(taNat.voice.lang, 'ta-IN', 'ta picked ta-IN voice');
  const taEn = Speech.prepareSpeechPlan(taText, 'ta-IN', 'ta-IN', 2, { voices: jpPcVoices });
  assert.strictEqual(taEn.usedPhoneticFallback, true, 'ta uses phonetic fallback on JP PC');
  assert(!/[\u0B80-\u0BFF]/.test(taEn.text), `ta leaked Tamil chars: ${taEn.text}`);
  const taJa = Speech.prepareSpeechPlan(taText, 'ta-IN', 'ta-IN', 2, { voices: jaOnly });
  assert(!/[\u0B80-\u0BFF]/.test(taJa.text) && /[ァ-ヶー]/.test(taJa.text), `ta Katakana fallback failed: ${taJa.text}`);

  // Pashto (ps)
  const psSample = 'ټول واورئ! څه ځای کې ډېر ړوند ږغ ښه ګڼلې ۍ';
  const psAr = Speech.prepareSpeechPlan(psSample, 'ps-AF', 'ar-SA', 2, { voices: arOnlyIpad });
  assert.strictEqual(psAr.usedNativeVoice, true, 'ps falls back to compatible ar-001');
  assert(!/[ټڅځډړږښګڼېۍۀ\u200C]/.test(psAr.text), `ps non-Arabic glyphs must be normalized: ${psAr.text}`);
  const psText = Lang.formatUtterance('ps', { key: 'saw_at', targetId: 'p0', roomId: 'cafeteria' }, dummyState);
  const psEn = Speech.prepareSpeechPlan(psText, 'ps-AF', 'ar-SA', 2, { voices: jpPcVoices });
  assert.strictEqual(psEn.usedPhoneticFallback, true, 'ps uses phonetic fallback on JP PC');
  assert(!/[\u0600-\u06FF]/.test(psEn.text), `ps leaked Perso-Arabic chars: ${psEn.text}`);

  console.log('✓ UAE packs (ml Malayalam, ta Tamil, ps Pashto) script detection, native/ar-001 norm, Latin & Katakana fallback verified');
}

function testSingaporePacks() {
  const jpPcVoices = [
    { name: 'Microsoft Ayumi', lang: 'ja-JP', voiceURI: 'ayumi' },
    { name: 'Microsoft Zira', lang: 'en-US', voiceURI: 'zira' }
  ];
  const msVoices = [{ name: 'Yasmin', lang: 'ms-MY', voiceURI: 'yasmin' }];
  const idVoices = [{ name: 'Damayanti', lang: 'id-ID', voiceURI: 'damayanti' }];
  const twVoices = [{ name: 'Meijia', lang: 'zh-TW', voiceURI: 'meijia' }];

  const dummyState = {
    players: [{ id: 'p0', countryId: 'japan' }, { id: 'p1', countryId: 'singapore_ball' }],
    playersById: {
      p0: { id: 'p0', countryId: 'japan' },
      p1: { id: 'p1', countryId: 'singapore_ball' }
    }
  };
  const nonLatinRe = /[\u0370-\u06FF\u0900-\u0E7F\uAC00-\uD7AF]/;

  // Malay (ms)
  const msText = Lang.formatUtterance('ms', { key: 'saw_at', targetId: 'p0', roomId: 'cafeteria' }, dummyState);
  const msNat = Speech.prepareSpeechPlan(msText, 'ms-MY', 'id-ID', 3, { voices: msVoices });
  assert.strictEqual(msNat.usedNativeVoice, true, 'ms uses native ms-MY voice');
  assert.strictEqual(msNat.voice.lang, 'ms-MY', 'ms picked ms-MY voice');
  const msId = Speech.prepareSpeechPlan(msText, 'ms-MY', 'id-ID', 3, { voices: idVoices });
  assert.strictEqual(msId.usedNativeVoice, true, 'ms falls back to compatible id-ID voice');
  assert.strictEqual(msId.voice.lang, 'id-ID', 'ms picked id-ID voice');
  const msEn = Speech.prepareSpeechPlan(msText, 'ms-MY', 'id-ID', 3, { voices: jpPcVoices });
  assert.strictEqual(msEn.voice.lang, 'en-US', 'ms falls back to en-US on JP PC');
  assert(!nonLatinRe.test(msEn.text), `ms leaked non-Latin chars: ${msEn.text}`);

  // Hokkien / Min Nan (nan)
  const nanText = Lang.formatUtterance('nan', { key: 'saw_at', targetId: 'p0', roomId: 'cafeteria' }, dummyState);
  assert.strictEqual(Speech.detectPrimaryScript(nanText), 'han', 'Detects Han script for nan');
  const nanTw = Speech.prepareSpeechPlan(nanText, 'nan-SG', 'zh-TW', 3, { voices: twVoices });
  assert.strictEqual(nanTw.usedNativeVoice, true, 'nan uses compatible zh-TW voice when available');
  assert.strictEqual(nanTw.voice.lang, 'zh-TW', 'nan picked zh-TW voice');
  const nanJp = Speech.prepareSpeechPlan(nanText, 'nan-SG', 'zh-TW', 3, { voices: jpPcVoices });
  assert.strictEqual(nanJp.voice.lang, 'ja-JP', 'nan falls back cleanly to ja-JP on JP PC');
  assert(nanJp.text && nanJp.text.trim().length > 0, 'nan speech text is non-empty');

  console.log('✓ Singapore packs (ms Malay, nan Hokkien/Min Nan) voice matching & fallbacks verified');
}

function testPhilippinesAndFinlandPacks() {
  const jpPcVoices = [
    { name: 'Microsoft Ayumi', lang: 'ja-JP', voiceURI: 'ayumi' },
    { name: 'Microsoft Zira', lang: 'en-US', voiceURI: 'zira' }
  ];
  const ukVoices = [{ name: 'Ostap', lang: 'uk-UA', voiceURI: 'ostap' }];
  const ruVoices = [{ name: 'Irina', lang: 'ru-RU', voiceURI: 'irina' }];
  const fiVoices = [{ name: 'Harri', lang: 'fi-FI', voiceURI: 'harri' }];
  const filVoices = [{ name: 'Blessica', lang: 'fil-PH', voiceURI: 'blessica' }];
  const esVoices = [{ name: 'Helena', lang: 'es-ES', voiceURI: 'helena' }];
  const msVoices = [{ name: 'Yasmin', lang: 'ms-MY', voiceURI: 'yasmin' }];

  const dummyState = {
    players: [{ id: 'p0', countryId: 'philippines_ball' }, { id: 'p1', countryId: 'finland_ball' }],
    playersById: {
      p0: { id: 'p0', countryId: 'philippines_ball' },
      p1: { id: 'p1', countryId: 'finland_ball' }
    }
  };
  const nonLatinRe = /[\u0370-\u06FF\u0900-\u0E7F\uAC00-\uD7AF]/;

  // Ukrainian (uk) incl. ґ/Ґ
  const ukText = Lang.formatUtterance('uk', { key: 'saw_at', targetId: 'p0', roomId: 'cafeteria' }, dummyState) + ' ґудзик Ґ';
  const ukNat = Speech.prepareSpeechPlan(ukText, 'uk-UA', 'ru-RU', 5, { voices: ukVoices });
  assert.strictEqual(ukNat.usedNativeVoice, true, 'uk uses native uk-UA voice');
  const ukRu = Speech.prepareSpeechPlan(ukText, 'uk-UA', 'ru-RU', 5, { voices: ruVoices });
  assert.strictEqual(ukRu.usedNativeVoice, true, 'uk falls back to ru-RU');
  const ukEn = Speech.prepareSpeechPlan(ukText, 'uk-UA', 'ru-RU', 5, { voices: jpPcVoices });
  assert(!/[\u0400-\u04FF]/.test(ukEn.text), `uk leaked Cyrillic chars: ${ukEn.text}`);
  assert(/gudzik g/i.test(ukEn.text), `uk ґ should transliterate to g: ${ukEn.text}`);

  // Northern Sámi (se) & Estonian (et) -> fi-FI fallback & en-US on JP PC
  for (const [code, sLang] of [['se', 'se-FI'], ['et', 'et-EE']]) {
    const t = Lang.formatUtterance(code, { key: 'saw_at', targetId: 'p0', roomId: 'cafeteria' }, dummyState);
    const pFi = Speech.prepareSpeechPlan(t, sLang, 'fi-FI', 5, { voices: fiVoices });
    assert.strictEqual(pFi.voice.lang, 'fi-FI', `${code} falls back to fi-FI`);
    const pEn = Speech.prepareSpeechPlan(t, sLang, 'fi-FI', 5, { voices: jpPcVoices });
    assert.strictEqual(pEn.voice.lang, 'en-US', `${code} falls back to en-US on JP PC`);
    assert(!nonLatinRe.test(pEn.text), `${code} leaked non-Latin chars: ${pEn.text}`);
  }

  // Sample Philippine packs (vis -> fil-PH, cbk -> es-ES, tsg -> ms-MY)
  for (const [code, sLang, fbLang, voices] of [
    ['vis', 'vis-PH', 'fil-PH', filVoices],
    ['cbk', 'cbk-PH', 'es-ES', esVoices],
    ['tsg', 'tsg-PH', 'ms-MY', msVoices]
  ]) {
    const t = Lang.formatUtterance(code, { key: 'saw_at', targetId: 'p1', roomId: 'cafeteria' }, dummyState);
    const pFb = Speech.prepareSpeechPlan(t, sLang, fbLang, 4, { voices });
    assert.strictEqual(pFb.voice.lang, fbLang, `${code} falls back to ${fbLang}`);
    const pEn = Speech.prepareSpeechPlan(t, sLang, fbLang, 4, { voices: jpPcVoices });
    assert.strictEqual(pEn.voice.lang, 'en-US', `${code} falls back to en-US on JP PC`);
    assert(!nonLatinRe.test(pEn.text), `${code} leaked non-Latin chars: ${pEn.text}`);
  }

  console.log('✓ Philippines & Finland packs (uk w/ ґ, se, et, vis, cbk, tsg) verified');
}

function testTaiwanNordicBeneluxPacks() {
  const jpPcVoices = [
    { name: 'Microsoft Ayumi', lang: 'ja-JP', voiceURI: 'ayumi' },
    { name: 'Microsoft Zira', lang: 'en-US', voiceURI: 'zira' }
  ];
  const twVoices = [{ name: 'Meijia', lang: 'zh-TW', voiceURI: 'meijia' }];
  const nbVoices = [{ name: 'Pernille', lang: 'nb-NO', voiceURI: 'pernille' }];
  const fiVoices = [{ name: 'Harri', lang: 'fi-FI', voiceURI: 'harri' }];
  const ltVoices = [{ name: 'Ona', lang: 'lt-LT', voiceURI: 'ona' }];
  const isVoices = [{ name: 'Gudrun', lang: 'is-IS', voiceURI: 'gudrun' }];
  const nlVoices = [{ name: 'Colette', lang: 'nl-NL', voiceURI: 'colette' }];

  const dummyState = {
    players: [{ id: 'p0', countryId: 'taiwan_ball' }, { id: 'p1', countryId: 'norway_ball' }],
    playersById: {
      p0: { id: 'p0', countryId: 'taiwan_ball' },
      p1: { id: 'p1', countryId: 'norway_ball' }
    }
  };
  const nonLatinRe = /[\u0370-\u06FF\u0900-\u0E7F\uAC00-\uD7AF]/;

  // Taiwanese Hakka (hak): han script, zh-TW native match, ja-JP fallback on JP PC
  const hakText = Lang.formatUtterance('hak', { key: 'saw_at', targetId: 'p0', roomId: 'cafeteria' }, dummyState);
  assert.strictEqual(Speech.detectPrimaryScript(hakText), 'han', 'Detects Han script for hak');
  const hakTw = Speech.prepareSpeechPlan(hakText, 'hak-TW', 'zh-TW', 6, { voices: twVoices });
  assert.strictEqual(hakTw.usedNativeVoice, true, 'hak matches compatible zh-TW voice');
  assert.strictEqual(hakTw.voice.lang, 'zh-TW', 'hak picked zh-TW voice');
  const hakJp = Speech.prepareSpeechPlan(hakText, 'hak-TW', 'zh-TW', 6, { voices: jpPcVoices });
  assert.strictEqual(hakJp.voice.lang, 'ja-JP', 'hak falls back cleanly to ja-JP on JP PC');
  assert(hakJp.text && hakJp.text.trim().length > 0, 'hak speech text non-empty');

  const cases = [
    ['nb', 'nb-NO', 'nb-NO', nbVoices],
    ['nn', 'nn-NO', 'nb-NO', nbVoices],
    ['fkv', 'fkv-NO', 'fi-FI', fiVoices],
    ['rom', 'rom-NO', 'nb-NO', nbVoices],
    ['lt', 'lt-LT', 'lt-LT', ltVoices],
    ['is', 'is-IS', 'is-IS', isVoices],
    ['nl', 'nl-NL', 'nl-NL', nlVoices],
    ['fy', 'fy-NL', 'nl-NL', nlVoices],
    ['nds', 'nds-NL', 'nl-NL', nlVoices]
  ];
  for (const [code, sLang, fbLang, voices] of cases) {
    const t = Lang.formatUtterance(code, { key: 'saw_at', targetId: 'p0', roomId: 'cafeteria' }, dummyState);
    const pNat = Speech.prepareSpeechPlan(t, sLang, fbLang, 7, { voices });
    assert.strictEqual(pNat.usedNativeVoice, true, `${code} matches ${fbLang}`);
    assert.strictEqual(pNat.voice.lang, fbLang, `${code} picked ${fbLang}`);
    const pEn = Speech.prepareSpeechPlan(t, sLang, fbLang, 7, { voices: jpPcVoices });
    assert.strictEqual(pEn.voice.lang, 'en-US', `${code} falls back to en-US on JP PC`);
    assert(!nonLatinRe.test(pEn.text), `${code} leaked non-Latin chars: ${pEn.text}`);
  }
  console.log('✓ Taiwan, Norway, Iceland, Netherlands, Belgium packs (hak, nb, nn, fkv, rom, lt, is, nl, fy, nds) verified');
}

(async () => {
  testArabicOnJapanesePcVoices();
  testArabicOnJapaneseOnlyVoices();
  testArabicNativeVoiceOnIpad();
  testPersianAndUrduNormalizationAndFallback();
  testMongolianCyrillicPacks();
  testPalauMicronesianPacks();
  testUaeNewScriptPacks();
  testSingaporePacks();
  testPhilippinesAndFinlandPacks();
  testTaiwanNordicBeneluxPacks();
  testExhaustive77PacksAudit();
  await testRuntimeOnerrorAutoRetry();
  console.log('ALL SPEECH TESTS PASSED!');
})();
