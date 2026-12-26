const assert = require('assert');
const Lang = require('../js/languages.js');
const Data = require('../js/data.js');

const EXPECTED_TABLES = {
  poland: [
    ['ポーランド語', 96.03],
    ['英語', 1.94],
    ['シレジア語', 1.23],
    ['ドイツ語', 0.57],
    ['カシューブ語', 0.23]
  ],
  japan: [
    ['日本語', 98.33],
    ['中国語', 0.77],
    ['ベトナム語', 0.57],
    ['韓国語', 0.33]
  ],
  usa: [
    ['英語', 77],
    ['スペイン語', 14],
    ['中国語やタガログ語など', 9]
  ],
  france: [
    ['フランス語', 89],
    ['英語', 6.25],
    ['スペイン語', 2],
    ['ドイツ語', 0.75],
    ['アラビア語', 0.75],
    ['イタリア語', 0.75],
    ['ポルトガル語', 0.5]
  ],
  uk: [
    ['英語', 96.8],
    ['ポーランド語', 1.1],
    ['ルーマニア語', 0.8],
    ['パンジャーブ語', 0.5],
    ['ウルドゥー語', 0.5],
    ['アラビア語', 0.3]
  ],
  germany: [
    ['ドイツ語', 88.5],
    ['トルコ語', 4.5],
    ['ロシア語', 4],
    ['アラビア語', 3]
  ],
  italy: [
    ['イタリア語', 94.375],
    ['英語', 3.5],
    ['フランス語', 0.875],
    ['スペイン語', 0.5],
    ['ドイツ語', 0.375],
    ['サルデーニャ語', 0.25],
    ['チェコ語', 0.125]
  ],
  sweden: [
    ['スウェーデン語', 90],
    ['英語', 7.4],
    ['ドイツ語', 1],
    ['スペイン語', 0.4],
    ['フランス語', 0.4],
    ['デンマーク語', 0.4],
    ['フィンランド語', 0.2],
    ['イタリア語', 0.1],
    ['アラビア語', 0.1]
  ],
  spain: [
    ['スペイン語', 92],
    ['英語', 3.25],
    ['カタルーニャ語', 2],
    ['フランス語', 0.875],
    ['ガリシア語', 0.75],
    ['イタリア語', 0.25],
    ['バスク語', 0.25],
    ['ドイツ語', 0.25],
    ['ポルトガル語', 0.125],
    ['アラビア語', 0.125],
    ['ルーマニア語', 0.125]
  ],
  brazil_ball: [
    ['ポルトガル語', 97.57],
    ['ドイツ語系（フンスリュック語・東ポメラニア語等）', 1.4],
    ['イタリア語系（タリアン語等）', 0.4],
    ['ブラジル先住民言語（全295言語合計）', 0.23],
    ['スペイン語', 0.2],
    ['日本語', 0.2]
  ],
  swiss_ball: [
    ['ドイツ語', 54.7],
    ['フランス語', 22.6],
    ['イタリア語', 7.8],
    ['英語', 6.5],
    ['アルバニア語', 3.4],
    ['スペイン語', 2.5],
    ['セルビア語・クロアチア語', 2.1],
    ['ロマンシュ語', 0.4]
  ],
  korea_ball: [
    ['韓国語', 96.95],
    ['中国語', 1.75],
    ['ベトナム語', 0.64],
    ['英語', 0.35],
    ['タイ語', 0.31]
  ],
  greece_ball: [
    ['ギリシャ語', 74],
    ['英語', 17.5],
    ['ドイツ語', 2],
    ['フランス語', 2],
    ['トルコ語', 1],
    ['アルバニア語', 1],
    ['イタリア語', 1],
    ['ロシア語', 0.5],
    ['スペイン語', 0.5],
    ['ルーマニア語', 0.5]
  ],
  turkey_ball: [
    ['トルコ語', 85.11],
    ['クルド語', 11.97],
    ['アラビア語', 1.38],
    ['ザザ語', 1.01],
    ['バルカン諸語', 0.23],
    ['ラズ語', 0.12],
    ['チェルケス語', 0.11],
    ['アルメニア語', 0.07]
  ],
  argentina_ball: [
    ['スペイン語', 96.61],
    ['イタリア語', 1.7],
    ['アルゼンチン先住民言語（合計）', 0.83],
    ['ドイツ語系', 0.43],
    ['イディッシュ語', 0.43]
  ],
  portugal: [
    ['ポルトガル語', 95.75],
    ['英語', 2.9],
    ['フランス語', 0.7],
    ['スペイン語', 0.5],
    ['イタリア語', 0.1],
    ['ドイツ語', 0.05]
  ],
  china_ball: [
    ['中国語（簡体字）', 99.4],
    ['中国語（繁体字）', 0.6]
  ],
  russia: [
    ['ロシア語', 93.2],
    ['タタール語', 2.8],
    ['チェチェン語', 1.1],
    ['バシキール語', 0.9],
    ['アヴァール語', 0.6],
    ['チュヴァシ語', 0.5],
    ['アルメニア語', 0.5],
    ['カバルダ・チェルケス語', 0.4]
  ],
  north_korea: [
    ['朝鮮語', 99.8],
    ['中国語', 0.2]
  ],
  mexico_ball: [
    ['スペイン語', 97.48],
    ['ナワトル語', 1.38],
    ['ユカテク・マヤ語', 0.65],
    ['ツェルタル語', 0.49]
  ],
  canada_ball: [
    ['英語', 71.9],
    ['フランス語', 20.9],
    ['北京語', 1.9],
    ['パンジャーブ語', 1.8],
    ['広東語', 1.5],
    ['スペイン語', 1.5],
    ['カナダ先住民言語', 0.5]
  ],
  egypt_ball: [
    ['アラビア語', 91.236],
    ['英語', 8],
    ['フランス語', 0.6],
    ['ノビイン語・ケンジ語', 0.086],
    ['ドマリ語', 0.06],
    ['ベジャ語', 0.014],
    ['シワ語', 0.004]
  ],
  saudi_ball: [
    ['アラビア語', 78.2],
    ['ベンガル語', 6.58],
    ['ヒンディー語・マラヤーラム語・テルグ語等', 5.86],
    ['ウルドゥー語・パンジャーブ語等', 5.64],
    ['タガログ語等', 2.26],
    ['ネパール語等', 0.92],
    ['インドネシア語等', 0.54]
  ],
  iran_ball: [
    ['ペルシア語', 72.6],
    ['アゼリー語（アゼルバイジャン語）', 13],
    ['クルド語', 7],
    ['ギラキ語', 3.6],
    ['マーザンダラーン語（タバリー語）', 3],
    ['アラビア語', 1.8]
  ],
  mongolia_ball: [
    ['モンゴル語', 91.4],
    ['カザフ語', 4],
    ['オイラト語', 1.5],
    ['ブリヤート語', 1.5],
    ['トゥバ語', 0.6],
    ['中国語', 0.5],
    ['ロシア語', 0.5]
  ],
  palau_ball: [
    ['パラオ語', 65.2],
    ['英語', 19.1],
    ['フィリピン諸語', 9.9],
    ['日本語', 2.7],
    ['中国語', 1.3],
    ['ソンソロル語', 0.6],
    ['トビ語', 0.6],
    ['ヤップ語', 0.6]
  ],
  uae_ball: [
    ['アラビア語', 27.1],
    ['ヒンディー語', 13],
    ['マラヤーラム語', 13],
    ['タミル語', 12],
    ['ウルドゥー語', 5.6],
    ['パンジャーブ語', 5.6],
    ['パシュトー語', 5.5],
    ['ベンガル語', 7.4],
    ['タガログ語', 6.1],
    ['ペルシア語', 4.7]
  ],
  singapore_ball: [
    ['英語', 59],
    ['北京語', 27],
    ['マレー語', 7],
    ['中国語諸方言', 5],
    ['タミル語', 2]
  ],
  philippines_ball: [
    ['タガログ語', 40.3],
    ['ビサヤ語', 16],
    ['ヒリガイノン語', 7.3],
    ['イロカノ語', 7.1],
    ['セブアノ語', 6.5],
    ['ビコール語', 3.9],
    ['ボホラノ語', 2.8],
    ['タウスグ語', 2.8],
    ['マラナオ語', 2.8],
    ['チャバカノ語', 2.8],
    ['ワライ語', 2.6],
    ['カパンパンガン語', 2.4],
    ['マギンダナオ語', 1.4],
    ['パンガシナン語', 1.3]
  ],
  finland_ball: [
    ['フィンランド語', 88.49],
    ['スウェーデン語', 5],
    ['サーミ諸語', 0.04],
    ['ロシア語', 1.82],
    ['エストニア語', 0.86],
    ['ウクライナ語', 0.83],
    ['アラビア語', 0.8],
    ['英語', 0.69],
    ['ソマリ語', 0.5],
    ['ペルシア語', 0.43],
    ['中国語', 0.36],
    ['アルバニア語', 0.35],
    ['クルド語', 0.33]
  ],
  taiwan_ball: [
    ['国語（台湾華語）', 66.8],
    ['台湾語（閩南語）', 31.7],
    ['客家語', 1.5]
  ],
  norway_ball: [
    ['ノルウェー語(ブークモール)', 80],
    ['ノルウェー語(ニーノシュク)', 10],
    ['サーミ諸語', 0.3],
    ['クヴェン語', 0.1],
    ['ロマ語', 0.1],
    ['ポーランド語', 1.6],
    ['リトアニア語', 1.6],
    ['スウェーデン語', 1.6],
    ['ソマリ語', 1.6],
    ['アラビア語', 1.6],
    ['ウルドゥー語', 1.5]
  ],
  iceland_ball: [
    ['アイスランド語', 82.1],
    ['ポーランド語', 5.9],
    ['リトアニア語', 1.2],
    ['ウクライナ語', 1.2],
    ['ルーマニア語', 1.92],
    ['フィリピン諸語', 1.92],
    ['ドイツ語', 1.92],
    ['デンマーク語', 1.92],
    ['英語', 1.92]
  ],
  netherlands_ball: [
    ['オランダ語', 70.2],
    ['英語', 17.2],
    ['ドイツ語', 8.6],
    ['フランス語', 2.4],
    ['スペイン語', 0.6],
    ['フリジア語', 0.6],
    ['低ザクセン語', 0.2],
    ['アラビア語', 0.2]
  ],
  belgium_ball: [
    ['オランダ語', 51],
    ['フランス語', 39],
    ['英語', 3],
    ['ドイツ語', 1.75],
    ['イタリア語', 1.75],
    ['スペイン語', 1.75],
    ['アラビア語', 1.75]
  ]
};

function testExactTablesAndSums() {
  const dataIds = Data.COUNTRIES.map((c) => c.id).sort();
  const tableIds = Object.keys(Lang.COUNTRY_LANGUAGE_TABLES).sort();
  assert.deepStrictEqual(tableIds, dataIds, 'COUNTRY_LANGUAGE_TABLES keys must match Data.COUNTRIES');
  assert.deepStrictEqual(Object.keys(EXPECTED_TABLES).sort(), dataIds, 'Expected tables cover all 35 countries');

  const seenCodes = new Set();
  for (const cid of Object.keys(EXPECTED_TABLES)) {
    const tbl = Lang.getCountryTable(cid);
    const exp = EXPECTED_TABLES[cid];
    assert.strictEqual(tbl.length, exp.length, `${cid} entry count mismatch`);
    let sum = 0;
    for (let i = 0; i < exp.length; i++) {
      assert.strictEqual(tbl[i].label, exp[i][0], `${cid}[${i}] label mismatch`);
      assert.strictEqual(tbl[i].pct, exp[i][1], `${cid}[${i}] pct mismatch`);
      assert(Lang.LANG_PACKS[tbl[i].code], `${cid}[${i}] missing LANG_PACK for ${tbl[i].code}`);
      seenCodes.add(tbl[i].code);
      sum += tbl[i].pct;
    }
    const expectedSum = cid === 'iran_ball' ? 101 : (cid === 'finland_ball' ? 100.5 : 100);
    assert(Math.abs(sum - expectedSum) < 1e-6, `${cid} percentages must sum to ${expectedSum}, got ${sum}`);
  }
  console.log(`✓ Exact 35-country tables verified (${seenCodes.size} distinct codes used; iran_ball=101%, finland_ball=100.5% normalized proportionally)`);
}

function testAllPacksAndTemplates() {
  const codes = Object.keys(Lang.LANG_PACKS);
  const keys = Object.keys(Lang.LANG_PACKS.en.tpl);
  assert(codes.length >= 118, `Expected >= 118 packs, got ${codes.length}`);
  assert(keys.length >= 58, `Expected >= 58 template keys, got ${keys.length}`);

  const dummyState = {
    players: [
      { id: 'p0', countryId: 'poland' },
      { id: 'p1', countryId: 'japan' }
    ],
    playersById: {
      p0: { id: 'p0', countryId: 'poland' },
      p1: { id: 'p1', countryId: 'japan' }
    }
  };

  for (const code of codes) {
    const pk = Lang.getLanguagePack(code);
    assert(pk && pk.speechLang && pk.fallbackSpeechLang, `${code} must have speechLang and fallbackSpeechLang`);
    for (const key of keys) {
      const txt = Lang.formatUtterance(code, {
        key,
        targetId: 'p0',
        witnessId: 'p1',
        roomId: 'cafeteria',
        roomId2: 'weapons',
        dir: 'right',
        bodyInCorridor: key === 'caller_body',
        sweating: false
      }, dummyState);
      assert(txt && txt.length > 0, `${code}.${key} produced empty text`);
      assert(!/\{[a-z0-9_]+\}/i.test(txt), `${code}.${key} left stray placeholder: ${txt}`);
    }
    const sw = Lang.formatUtterance(code, { key: 'alibi', roomId: 'admin', sweating: true }, dummyState);
    assert(sw.indexOf('💦 ') === 0, `${code} sweating utterance should start with sweat emoji`);
  }
  console.log(`✓ All ${codes.length} language packs x ${keys.length} templates verified (0 stray placeholders)`);
}

function testBoundaryDrawsAndMonteCarlo() {
  for (const cid of Object.keys(EXPECTED_TABLES)) {
    const tbl = Lang.getCountryTable(cid);
    const first = Lang.pickCountryLanguage(cid, () => 0);
    const last = Lang.pickCountryLanguage(cid, () => 0.99999);
    assert.strictEqual(first.code, tbl[0].code, `${cid} rng=0 should pick first entry`);
    assert.strictEqual(last.code, tbl[tbl.length - 1].code, `${cid} rng=0.99999 should pick last entry`);
  }

  // Deterministic LCG for reproducible Monte Carlo check across 10,000 samples
  let seed = 123456789;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const N = 10000;
  for (const cid of ['poland', 'usa', 'swiss_ball', 'turkey_ball', 'china_ball', 'russia', 'north_korea', 'mexico_ball', 'canada_ball', 'egypt_ball', 'saudi_ball', 'iran_ball', 'mongolia_ball', 'palau_ball', 'uae_ball', 'singapore_ball', 'philippines_ball', 'finland_ball', 'taiwan_ball', 'norway_ball', 'iceland_ball', 'netherlands_ball', 'belgium_ball']) {
    const counts = {};
    for (let i = 0; i < N; i++) {
      const picked = Lang.pickCountryLanguage(cid, rng);
      counts[picked.code] = (counts[picked.code] || 0) + 1;
    }
    const tbl = Lang.getCountryTable(cid);
    const totalPct = tbl.reduce((acc, e) => acc + e.pct, 0);
    for (const entry of tbl) {
      const obsPct = ((counts[entry.code] || 0) / N) * 100;
      const expPct = (entry.pct / totalPct) * 100;
      assert(Math.abs(obsPct - expPct) < 2.0, `${cid}.${entry.code} expected ~${expPct.toFixed(2)}%, got ${obsPct.toFixed(2)}%`);
    }
  }
  console.log('✓ Boundary draws (0, 0.99999) and Monte Carlo (10,000 samples) verified');
}

function testNoEnglishFallbackForNonEnglishPacks() {
  const en = Lang.LANG_PACKS.en;
  const tplKeys = Object.keys(en.tpl);
  const roomIds = Object.keys(en.rooms);
  const countryIds = Object.keys(en.countries);
  const dirIds = Object.keys(en.dirs);
  const enPhrases = /\b(I was in|I saw|I found|I went|Wait!|Hold on!|Not enough proof|hallway near|someone|Agreed, no solid)\b/i;

  const resolveNonEn = (startCode, field, subKey) => {
    let cur = startCode;
    const seen = new Set();
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      assert(cur !== 'en' && cur !== 'en_gb', `${startCode} must not inherit from ${cur}`);
      const pk = Lang.LANG_PACKS[cur];
      if (!pk) break;
      if (field) {
        if (pk[field] && pk[field][subKey] !== undefined && pk[field][subKey] !== null) return cur;
      } else {
        if (pk[subKey] !== undefined && pk[subKey] !== null) return cur;
      }
      cur = pk.inherits;
    }
    return null;
  };

  const dummyState = {
    players: [
      { id: 'p0', countryId: 'germany' },
      { id: 'p1', countryId: 'poland' }
    ],
    playersById: {
      p0: { id: 'p0', countryId: 'germany' },
      p1: { id: 'p1', countryId: 'poland' }
    }
  };

  let checked = 0;
  for (const code of Object.keys(Lang.LANG_PACKS)) {
    if (code === 'en' || code === 'en_gb') continue;
    checked++;

    // Ensure inheritance chain never reaches en/en_gb
    let cur = Lang.LANG_PACKS[code].inherits;
    const seen = new Set([code]);
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      assert(cur !== 'en' && cur !== 'en_gb', `${code} inherits from ${cur}`);
      cur = Lang.LANG_PACKS[cur] ? Lang.LANG_PACKS[cur].inherits : null;
    }

    for (const k of tplKeys) {
      assert(resolveNonEn(code, 'tpl', k), `${code} missing non-English tpl.${k}`);
    }
    for (const r of roomIds) {
      assert(resolveNonEn(code, 'rooms', r), `${code} missing non-English rooms.${r}`);
    }
    for (const cn of countryIds) {
      assert(resolveNonEn(code, 'countries', cn), `${code} missing non-English countries.${cn}`);
    }
    for (const d of dirIds) {
      assert(resolveNonEn(code, 'dirs', d), `${code} missing non-English dirs.${d}`);
    }
    assert(resolveNonEn(code, null, 'corridorFmt'), `${code} missing non-English corridorFmt`);

    assert.notStrictEqual(Lang.getCountryName(code, 'germany'), 'Germany', `${code} must not reuse English BASE_COUNTRIES`);
    assert.notStrictEqual(Lang.getRoomName(code, 'weapons'), 'Weapons', `${code} must not reuse English BASE_ROOMS`);

    for (const k of tplKeys) {
      const spec = {
        key: k,
        targetId: 'p0',
        witnessId: 'p1',
        roomId: 'weapons',
        roomId2: 'electrical',
        dir: 'right',
        bodyInCorridor: k === 'caller_body',
        sweating: false
      };
      const out = Lang.formatUtterance(code, spec, dummyState);
      const enOut = Lang.formatUtterance('en', spec, dummyState);
      assert.notStrictEqual(out, enOut, `${code}.${k} matched English output: ${out}`);
      assert(!enPhrases.test(out), `${code}.${k} contains English fallback phrase: ${out}`);
    }
  }
  console.log(`✓ Zero English fallback verified across all ${checked} non-English packs`);
}

testExactTablesAndSums();
testAllPacksAndTemplates();
testBoundaryDrawsAndMonteCarlo();
testNoEnglishFallbackForNonEnglishPacks();
console.log('ALL LANGUAGE TESTS PASSED!');
