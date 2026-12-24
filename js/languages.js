// Per-country demographic language distributions and native meeting utterance packs (ES2019 safe)
(function (root) {
  'use strict';

  var COUNTRY_LANGUAGE_TABLES = {
    poland: [
      { code: 'pl', label: 'ポーランド語', shortLabel: 'ポーランド語', pct: 96.03 },
      { code: 'en', label: '英語', shortLabel: '英語', pct: 1.94 },
      { code: 'szl', label: 'シレジア語', shortLabel: 'シレジア語', pct: 1.23 },
      { code: 'de', label: 'ドイツ語', shortLabel: 'ドイツ語', pct: 0.57 },
      { code: 'csb', label: 'カシューブ語', shortLabel: 'カシューブ語', pct: 0.23 }
    ],
    japan: [
      { code: 'ja', label: '日本語', shortLabel: '日本語', pct: 98.33 },
      { code: 'zh', label: '中国語', shortLabel: '中国語', pct: 0.77 },
      { code: 'vi', label: 'ベトナム語', shortLabel: 'ベトナム語', pct: 0.57 },
      { code: 'ko', label: '韓国語', shortLabel: '韓国語', pct: 0.33 }
    ],
    usa: [
      { code: 'en', label: '英語', shortLabel: '英語', pct: 77 },
      { code: 'es', label: 'スペイン語', shortLabel: 'スペイン語', pct: 14 },
      { code: 'tl', label: '中国語やタガログ語など', shortLabel: '中国語・タガログ語等', pct: 9 }
    ],
    france: [
      { code: 'fr', label: 'フランス語', shortLabel: 'フランス語', pct: 89 },
      { code: 'en', label: '英語', shortLabel: '英語', pct: 6.25 },
      { code: 'es', label: 'スペイン語', shortLabel: 'スペイン語', pct: 2 },
      { code: 'de', label: 'ドイツ語', shortLabel: 'ドイツ語', pct: 0.75 },
      { code: 'ar', label: 'アラビア語', shortLabel: 'アラビア語', pct: 0.75 },
      { code: 'it', label: 'イタリア語', shortLabel: 'イタリア語', pct: 0.75 },
      { code: 'pt', label: 'ポルトガル語', shortLabel: 'ポルトガル語', pct: 0.5 }
    ],
    uk: [
      { code: 'en_gb', label: '英語', shortLabel: '英語', pct: 96.8 },
      { code: 'pl', label: 'ポーランド語', shortLabel: 'ポーランド語', pct: 1.1 },
      { code: 'ro', label: 'ルーマニア語', shortLabel: 'ルーマニア語', pct: 0.8 },
      { code: 'pa', label: 'パンジャーブ語', shortLabel: 'パンジャーブ語', pct: 0.5 },
      { code: 'ur', label: 'ウルドゥー語', shortLabel: 'ウルドゥー語', pct: 0.5 },
      { code: 'ar', label: 'アラビア語', shortLabel: 'アラビア語', pct: 0.3 }
    ],
    germany: [
      { code: 'de', label: 'ドイツ語', shortLabel: 'ドイツ語', pct: 88.5 },
      { code: 'tr', label: 'トルコ語', shortLabel: 'トルコ語', pct: 4.5 },
      { code: 'ru', label: 'ロシア語', shortLabel: 'ロシア語', pct: 4 },
      { code: 'ar', label: 'アラビア語', shortLabel: 'アラビア語', pct: 3 }
    ],
    italy: [
      { code: 'it', label: 'イタリア語', shortLabel: 'イタリア語', pct: 94.375 },
      { code: 'en', label: '英語', shortLabel: '英語', pct: 3.5 },
      { code: 'fr', label: 'フランス語', shortLabel: 'フランス語', pct: 0.875 },
      { code: 'es', label: 'スペイン語', shortLabel: 'スペイン語', pct: 0.5 },
      { code: 'de', label: 'ドイツ語', shortLabel: 'ドイツ語', pct: 0.375 },
      { code: 'sc', label: 'サルデーニャ語', shortLabel: 'サルデーニャ語', pct: 0.25 },
      { code: 'cs', label: 'チェコ語', shortLabel: 'チェコ語', pct: 0.125 }
    ],
    sweden: [
      { code: 'sv', label: 'スウェーデン語', shortLabel: 'スウェーデン語', pct: 90 },
      { code: 'en', label: '英語', shortLabel: '英語', pct: 7.4 },
      { code: 'de', label: 'ドイツ語', shortLabel: 'ドイツ語', pct: 1 },
      { code: 'es', label: 'スペイン語', shortLabel: 'スペイン語', pct: 0.4 },
      { code: 'fr', label: 'フランス語', shortLabel: 'フランス語', pct: 0.4 },
      { code: 'da', label: 'デンマーク語', shortLabel: 'デンマーク語', pct: 0.4 },
      { code: 'fi', label: 'フィンランド語', shortLabel: 'フィンランド語', pct: 0.2 },
      { code: 'it', label: 'イタリア語', shortLabel: 'イタリア語', pct: 0.1 },
      { code: 'ar', label: 'アラビア語', shortLabel: 'アラビア語', pct: 0.1 }
    ],
    spain: [
      { code: 'es', label: 'スペイン語', shortLabel: 'スペイン語', pct: 92 },
      { code: 'en', label: '英語', shortLabel: '英語', pct: 3.25 },
      { code: 'ca', label: 'カタルーニャ語', shortLabel: 'カタルーニャ語', pct: 2 },
      { code: 'fr', label: 'フランス語', shortLabel: 'フランス語', pct: 0.875 },
      { code: 'gl', label: 'ガリシア語', shortLabel: 'ガリシア語', pct: 0.75 },
      { code: 'it', label: 'イタリア語', shortLabel: 'イタリア語', pct: 0.25 },
      { code: 'eu', label: 'バスク語', shortLabel: 'バスク語', pct: 0.25 },
      { code: 'de', label: 'ドイツ語', shortLabel: 'ドイツ語', pct: 0.25 },
      { code: 'pt', label: 'ポルトガル語', shortLabel: 'ポルトガル語', pct: 0.125 },
      { code: 'ar', label: 'アラビア語', shortLabel: 'アラビア語', pct: 0.125 },
      { code: 'ro', label: 'ルーマニア語', shortLabel: 'ルーマニア語', pct: 0.125 }
    ],
    brazil_ball: [
      { code: 'pt_br', label: 'ポルトガル語', shortLabel: 'ポルトガル語', pct: 97.57 },
      { code: 'de_br', label: 'ドイツ語系（フンスリュック語・東ポメラニア語等）', shortLabel: 'ドイツ語系', pct: 1.4 },
      { code: 'it_br', label: 'イタリア語系（タリアン語等）', shortLabel: 'イタリア語系', pct: 0.4 },
      { code: 'br_indig', label: 'ブラジル先住民言語（全295言語合計）', shortLabel: 'ブラジル先住民語', pct: 0.23 },
      { code: 'es', label: 'スペイン語', shortLabel: 'スペイン語', pct: 0.2 },
      { code: 'ja', label: '日本語', shortLabel: '日本語', pct: 0.2 }
    ],
    swiss_ball: [
      { code: 'de_ch', label: 'ドイツ語', shortLabel: 'ドイツ語', pct: 54.7 },
      { code: 'fr', label: 'フランス語', shortLabel: 'フランス語', pct: 22.6 },
      { code: 'it', label: 'イタリア語', shortLabel: 'イタリア語', pct: 7.8 },
      { code: 'en', label: '英語', shortLabel: '英語', pct: 6.5 },
      { code: 'sq', label: 'アルバニア語', shortLabel: 'アルバニア語', pct: 3.4 },
      { code: 'es', label: 'スペイン語', shortLabel: 'スペイン語', pct: 2.5 },
      { code: 'sh', label: 'セルビア語・クロアチア語', shortLabel: 'セルビア・クロアチア語', pct: 2.1 },
      { code: 'rm', label: 'ロマンシュ語', shortLabel: 'ロマンシュ語', pct: 0.4 }
    ],
    korea_ball: [
      { code: 'ko', label: '韓国語', shortLabel: '韓国語', pct: 96.95 },
      { code: 'zh', label: '中国語', shortLabel: '中国語', pct: 1.75 },
      { code: 'vi', label: 'ベトナム語', shortLabel: 'ベトナム語', pct: 0.64 },
      { code: 'en', label: '英語', shortLabel: '英語', pct: 0.35 },
      { code: 'th', label: 'タイ語', shortLabel: 'タイ語', pct: 0.31 }
    ],
    greece_ball: [
      { code: 'el', label: 'ギリシャ語', shortLabel: 'ギリシャ語', pct: 74 },
      { code: 'en', label: '英語', shortLabel: '英語', pct: 17.5 },
      { code: 'de', label: 'ドイツ語', shortLabel: 'ドイツ語', pct: 2 },
      { code: 'fr', label: 'フランス語', shortLabel: 'フランス語', pct: 2 },
      { code: 'tr', label: 'トルコ語', shortLabel: 'トルコ語', pct: 1 },
      { code: 'sq', label: 'アルバニア語', shortLabel: 'アルバニア語', pct: 1 },
      { code: 'it', label: 'イタリア語', shortLabel: 'イタリア語', pct: 1 },
      { code: 'ru', label: 'ロシア語', shortLabel: 'ロシア語', pct: 0.5 },
      { code: 'es', label: 'スペイン語', shortLabel: 'スペイン語', pct: 0.5 },
      { code: 'ro', label: 'ルーマニア語', shortLabel: 'ルーマニア語', pct: 0.5 }
    ],
    turkey_ball: [
      { code: 'tr', label: 'トルコ語', shortLabel: 'トルコ語', pct: 85.11 },
      { code: 'ku', label: 'クルド語', shortLabel: 'クルド語', pct: 11.97 },
      { code: 'ar', label: 'アラビア語', shortLabel: 'アラビア語', pct: 1.38 },
      { code: 'zza', label: 'ザザ語', shortLabel: 'ザザ語', pct: 1.01 },
      { code: 'balkan', label: 'バルカン諸語', shortLabel: 'バルカン諸語', pct: 0.23 },
      { code: 'lzz', label: 'ラズ語', shortLabel: 'ラズ語', pct: 0.12 },
      { code: 'ady', label: 'チェルケス語', shortLabel: 'チェルケス語', pct: 0.11 },
      { code: 'hy', label: 'アルメニア語', shortLabel: 'アルメニア語', pct: 0.07 }
    ],
    argentina_ball: [
      { code: 'es_ar', label: 'スペイン語', shortLabel: 'スペイン語', pct: 96.61 },
      { code: 'it', label: 'イタリア語', shortLabel: 'イタリア語', pct: 1.7 },
      { code: 'ar_indig', label: 'アルゼンチン先住民言語（合計）', shortLabel: 'アルゼンチン先住民語', pct: 0.83 },
      { code: 'de_ar', label: 'ドイツ語系', shortLabel: 'ドイツ語系', pct: 0.43 },
      { code: 'yi', label: 'イディッシュ語', shortLabel: 'イディッシュ語', pct: 0.43 }
    ],
    portugal: [
      { code: 'pt', label: 'ポルトガル語', shortLabel: 'ポルトガル語', pct: 95.75 },
      { code: 'en', label: '英語', shortLabel: '英語', pct: 2.9 },
      { code: 'fr', label: 'フランス語', shortLabel: 'フランス語', pct: 0.7 },
      { code: 'es', label: 'スペイン語', shortLabel: 'スペイン語', pct: 0.5 },
      { code: 'it', label: 'イタリア語', shortLabel: 'イタリア語', pct: 0.1 },
      { code: 'de', label: 'ドイツ語', shortLabel: 'ドイツ語', pct: 0.05 }
    ]
  };

  var BASE_ROOMS = {
    upper_engine: 'Upper Engine',
    medbay: 'MedBay',
    cafeteria: 'Cafeteria',
    weapons: 'Weapons',
    reactor: 'Reactor',
    security: 'Security',
    electrical: 'Electrical',
    admin: 'Admin',
    o2: 'O2',
    navigation: 'Navigation',
    storage: 'Storage',
    shields: 'Shields'
  };

  var BASE_COUNTRIES = {
    poland: 'Poland',
    japan: 'Japan',
    usa: 'USA',
    uk: 'UK',
    france: 'France',
    germany: 'Germany',
    italy: 'Italy',
    sweden: 'Sweden',
    spain: 'Spain',
    brazil_ball: 'Brazil',
    swiss_ball: 'Switzerland',
    korea_ball: 'South Korea',
    greece_ball: 'Greece',
    turkey_ball: 'Turkey',
    argentina_ball: 'Argentina',
    portugal: 'Portugal'
  };

  function makePack(speechLang, fallbackSpeechLang, opts) {
    return {
      speechLang: speechLang,
      fallbackSpeechLang: fallbackSpeechLang || speechLang,
      rtl: !!(opts && opts.rtl),
      inherits: (opts && opts.inherits) || null,
      rooms: (opts && opts.rooms) || null,
      countries: (opts && opts.countries) || null,
      dirs: (opts && opts.dirs) || null,
      corridorFmt: (opts && opts.corridorFmt) || null,
      tpl: (opts && opts.tpl) || null
    };
  }

  var LANG_PACKS = {
    en: makePack('en-US', 'en-US', {
      rooms: BASE_ROOMS,
      countries: BASE_COUNTRIES,
      dirs: { up: 'North (Up)', down: 'South (Down)', left: 'West (Left)', right: 'East (Right)' },
      corridorFmt: 'hallway near {r}',
      tpl: {
        caller_body: 'I found {p} down in {loc}!',
        caller_emergency: 'Everyone listen! I pressed the emergency button!',
        saw_kill: 'Emergency! I saw {p} eliminate someone in {r}!!',
        saw_vent: 'I saw {p} jump into a vent in {r}!!',
        saw_flee: 'I saw {p} running away from {r}!',
        saw_flee_to: 'I passed {p} rushing toward {r}!',
        saw_heading_to: 'I saw {p} heading toward {r}.',
        saw_at: 'I saw {p} in {r}!',
        saw_visual: '{p} did a visual task in {r}, definitely safe! 〇',
        saw_dir_flee: 'I saw {p} fleeing {d}!',
        saw_dir_go: 'I saw {p} heading {d}.',
        contradiction: 'Hold on! {p} claimed {r}, but {w} saw them in {r2}!',
        vouch_visual: '{p} did a visual task in {r}, totally crew! 〇',
        vouch_partner: '{p} was with me in {r}, safe! 〇',
        vouch_same_room: 'Yeah, I saw {p} in {r} too! Alibi checks out!',
        vouch_route: 'Yes! I passed {p} in {r}, the route matches!',
        vouch_defend: 'Wait! {p} was with me in {r}, I think they are safe!',
        vouch_thanks: 'Thanks for vouching! I was just doing tasks!',
        alibi: 'I was in {r} doing tasks!',
        alibi_move: 'I went {r} → {r2}!',
        alibi_with: 'I was with {p} in {r}.',
        alibi_alone: 'I was alone in {r}, nobody else there.',
        alibi_forget: 'Uh, I think I was in {r}... not totally sure!',
        alibi_saw_person: 'I saw {p} there.',
        alibi_saw_none: 'I was in {r} and did not see anyone.',
        alibi_route: 'I went through {r} to {r2}!',
        claim_innocent: 'I am definitely crew! I was doing tasks in {r}!',
        claim_not_with: 'No! I was NOT with {p}!',
        deny: 'No! That is wrong, I was really in {r}!',
        deny_flee: 'I was not running away! I was heading to {r} for tasks!',
        deny_vent: 'No way! I never vented! I was in {r}!',
        deny_room: 'I was not in {r}! I stayed in {r2}!',
        deny_pass_through: 'Oh, I just passed through {r} on my way to {r2}!',
        frame: '{p} was acting suspicious near {r}!',
        claim_suspect: 'I think {p} is suspicious! ✕',
        claim_lying: '{p} is contradicting themselves! Lying?!',
        claim_saw_vent: 'I saw {p} vent or kill!!',
        claim_defend: 'I think {p} is safe! Do not vote yet!',
        ask_where: '{p}, where were you?',
        ask_with: '{p}, who were you with?',
        ask_saw: '{p}, did you see anyone?',
        ask_evidence: 'Wait, where is the proof against {p}?',
        ask_body_room: 'Whoa, {p} was in {r} near the body?! What were you doing?',
        corroborate_body: 'I also saw {p} in {r} near the body! Super sus!',
        corroborate_safe: 'I saw {p} in {r} too, far from the body.',
        corroborate_flee: 'True! I saw {p} rushing into {r}! Route matches!!',
        corroborate_dir_flee: 'Yes! I saw {p} in {r} to the {d}! Matches the escape!!',
        corroborate_dir_go: 'Yeah, I saw {p} in {r} to the {d} too!',
        counter_witness: 'Wait! {p} was in {r} then! Maybe mistaken?',
        counter_dir: 'Hold on! {p} was on the opposite side in {r}!',
        counter_visual: 'Wait! {p} was in {r}, not doing a visual task!',
        counter_vouch: 'Wait! I have proof against {p}! Defending them is sus...',
        note_dir_flee: 'Got it! Did anyone to the {d} see {p}?',
        note_dir_go: 'Noted, {p} headed {d}. Let us compare!',
        note_flee_to: 'Got it! Did anyone in {r} see {p} run past?',
        note_heading_to: 'Noted, {p} headed to {r}. Let us check!',
        agree_suspect: 'Yeah, I suspected {p} too! Let us vote?',
        skip_suggest: 'Not enough proof yet, let us skip!',
        agree_skip: 'Agreed, no solid proof yet. Skip for now!',
        disagree_skip: 'No, {p} is way too suspicious! Let us vote!'
      }
    }),

    en_gb: makePack('en-GB', 'en-US', {
      inherits: 'en',
      tpl: {
        caller_body: 'Blimey! I found {p} down in {loc}!',
        caller_emergency: 'Listen up everyone! I hit the emergency button!',
        alibi: 'I was in {r} cracking on with tasks, mate.',
        skip_suggest: 'Not enough evidence yet, shall we skip?',
        agree_skip: 'Quite right, best to skip this round.'
      }
    }),

    ja: makePack('ja-JP', 'ja-JP', {
      rooms: {
        upper_engine: 'アッパーエンジン', medbay: '医務室', cafeteria: 'カフェテリア', weapons: '武器庫',
        reactor: 'リアクター', security: 'セキュリティ', electrical: '電気室', admin: 'アドミン',
        o2: 'O2', navigation: 'ナビゲーション', storage: 'ストレージ', shields: 'シールド'
      },
      countries: {
        poland: 'ポーランド', japan: '日本', usa: 'アメリカ', uk: 'イギリス',
        france: 'フランス', germany: 'ドイツ', italy: 'イタリア', sweden: 'スウェーデン',
        spain: 'スペイン', brazil_ball: 'ブラジル', swiss_ball: 'スイス', korea_ball: '韓国',
        greece_ball: 'ギリシャ', turkey_ball: 'トルコ', argentina_ball: 'アルゼンチン', portugal: 'ポルトガル'
      },
      dirs: { up: '上（北）方向', down: '下（南）方向', left: '左（西）方向', right: '右（東）方向' },
      corridorFmt: '{r}近くの通路',
      tpl: {
        caller_body: 'ぼくが {loc} で倒れた {p} を見つけたんだ！',
        caller_emergency: 'みんな聞いて！ ぼくが緊急会議のボタンを押したんだ！',
        saw_kill: '緊急事態！ {r} で {p} がキルするのを目撃した！！',
        saw_vent: '目撃した！ {r} で {p} がベントに入ったぞ！！',
        saw_flee: 'さっき {r} から {p} が慌てて出ていくのを見たよ！',
        saw_flee_to: '{p} が {r} に向かって走り去るのとすれ違ったよ！',
        saw_heading_to: '{p} が {r} へ向かって行くのを見たよ！',
        saw_at: '{p} を {r} で見たよ！',
        saw_visual: '{p} は {r} で白確定タスクをしてたから絶対クルーだよ！〇',
        saw_dir_flee: '{p} が {d} へ走り去っていくのを見たよ！',
        saw_dir_go: '{p} が {d} へ向かって行くのを見たよ！',
        contradiction: 'ちょっと待って！ {p} は「{r}」と言ったけど、{w} は {r2} で見たよ！',
        vouch_visual: '{p} は {r} で白確定タスクをしてたから絶対クルーだよ！〇',
        vouch_partner: '{p} は {r} でずっと一緒だったからシロだよ！〇',
        vouch_same_room: 'うん！ ぼくも {r} で {p} を見たよ！ 話が一致してるね！',
        vouch_route: 'うん！ ぼくもちょうど {r} で {p} とすれ違ったよ！ ルート一致してるね！',
        vouch_defend: '待って！ {p} は {r} でずっと一緒だったから、ぼくはシロ寄りだと思うよ！',
        vouch_thanks: '信じてくれてありがとう！ ぼくは本当にタスクをこなしてただけなんだ！',
        alibi: 'ぼくは {r} でタスクをしてたよ！',
        alibi_move: 'ぼくは {r} → {r2} にいたよ！',
        alibi_with: '{r} で {p} と一緒だったよ！',
        alibi_alone: '{r} で一人だったから、誰とも一緒じゃなかったな。',
        alibi_forget: 'えーっと、たしか {r} で作業してた…はず！たぶん！',
        alibi_saw_person: 'そこで {p} を見たよ。',
        alibi_saw_none: '{r} にいたけど、誰ともすれ違わなかったな。',
        alibi_route: 'ぼくは {r} を通って {r2} に行ったよ！',
        claim_innocent: 'ぼくは本当にクルーだよ！ {r} で真面目にタスクを進めてたんだ！',
        claim_not_with: '違うよ！ {p} とは一緒じゃなかったよ！',
        deny: 'いや、それは見間違いだよ！ ぼくは本当に {r} にいたんだ！',
        deny_flee: '逃げたわけじゃないよ！ 次のタスクのために {r} へ急いでただけなんだって！',
        deny_vent: 'えっ！？ ぼくはベントなんて入ってないよ！ {r} にいたんだ！',
        deny_room: 'えっ！？ ぼくは {r} には行ってないよ！ ずっと {r2} にいたんだ！',
        deny_pass_through: 'あっ、移動の途中で {r} を通ったかも！ でもその後本当に {r2} にいたよ！',
        frame: '{p} が {r} 付近でキョロキョロしてたのが怪しいと思うな。',
        claim_suspect: '{p} が怪しいと思う！✕',
        claim_lying: '{p} の話は矛盾してるよ！ ウソついてない！？',
        claim_saw_vent: '{p} がベントに入るかキルするのを見た！！',
        claim_defend: '{p} はシロだと思うよ！ まだ投票しないほうがいい！',
        ask_where: '{p}、さっきどこにいたの？',
        ask_with: '{p}、誰と一緒だったの？',
        ask_saw: '{p}、さっき誰かを見かけた？',
        ask_evidence: 'うーん、まだ具体的な根拠がないから決めつけられないよ！',
        ask_body_room: 'えっ、{p} が現場の {r} にいたの！？ そこで何してたの？',
        corroborate_body: 'ぼくも現場の {r} で {p} を見たよ！ かなり怪しいね！',
        corroborate_safe: 'うん、ぼくも {r} で {p} を見たよ！ 現場から離れてるからシロ寄りだね！',
        corroborate_flee: 'あっ！ ぼくも {r} に {p} が急いで入ってくるのを見たよ！ 一致してる！！',
        corroborate_dir_flee: 'あっ！ ぼくも{d}の {r} で {p} を見たよ！ 逃げた方向と一致してる！！',
        corroborate_dir_go: 'うん！ ぼくも{d}の {r} で {p} を見たよ！ 方向が一致してるね！',
        counter_witness: 'ちょっと待って！ {p} はその頃 {r} にいたよ！ 見間違いじゃないかな？',
        counter_dir: 'ちょっと待って！ {p} は反対側の {r} にいたよ！ 見間違いじゃないかな？',
        counter_visual: 'ちょっと待って！ {p} はさっき {r} にいたよ？ 白確定タスクはしてないはず！',
        counter_vouch: 'いや待って！ ぼくは {p} の怪しい証拠を持ってるよ！',
        note_dir_flee: 'なるほど！ {d}へ逃げたなら、そっちの部屋で {p} を見なかった？',
        note_dir_go: 'なるほど、{p} は{d}へ向かっていたんだね！',
        note_flee_to: 'なるほど！ {r} へ向かって走り去ったなら、誰か {p} を見なかった？',
        note_heading_to: 'なるほど、{p} は {r} へ向かっていたんだね！',
        agree_suspect: 'うん、ぼくも {p} の動きは怪しいと思ってた！',
        skip_suggest: 'まだ確証がないから今回はスキップしよう！',
        agree_skip: 'そうだね、まだ決定的な証拠がないから今回はスキップしよう！',
        disagree_skip: 'いや、今回は {p} がかなり怪しいから投票しよう！'
      }
    }),

    pl: makePack('pl-PL', 'pl-PL', {
      rooms: {
        upper_engine: 'Górny Silnik', medbay: 'Medyk', cafeteria: 'Stołówka', weapons: 'Uzbrojenie',
        reactor: 'Reaktor', security: 'Ochrona', electrical: 'Elektryk', admin: 'Admin',
        o2: 'Tlen (O2)', navigation: 'Nawigacja', storage: 'Magazyn', shields: 'Tarcze'
      },
      countries: {
        poland: 'Polska', japan: 'Japonia', usa: 'USA', uk: 'Wielka Brytania', france: 'Francja',
        germany: 'Niemcy', italy: 'Włochy', sweden: 'Szwecja', spain: 'Hiszpania',
        brazil_ball: 'Brazylia', swiss_ball: 'Szwajcaria', korea_ball: 'Korea',
        greece_ball: 'Grecja', turkey_ball: 'Turcja', argentina_ball: 'Argentyna', portugal: 'Portugalia'
      },
      dirs: { up: 'północ (góra)', down: 'południe (dół)', left: 'zachód (lewo)', right: 'wschód (prawo)' },
      corridorFmt: 'korytarz koło {r}',
      tpl: {
        caller_body: 'Znalazłem ciało {p} w {loc}!',
        caller_emergency: 'Słuchajcie! Wcisnąłem przycisk awaryjny!',
        saw_kill: 'Alarm! Widziałem jak {p} zabił w {r}!!',
        saw_vent: 'Widziałem jak {p} wszedł do wenta w {r}!!',
        saw_flee: 'Widziałem jak {p} uciekał z {r}!',
        saw_flee_to: 'Minąłem {p}, biegł w stronę {r}!',
        saw_heading_to: 'Widziałem, że {p} szedł w stronę {r}.',
        saw_at: 'Widziałem {p} w {r}!',
        saw_visual: '{p} robił widoczne zadanie w {r}, czysty! 〇',
        saw_dir_flee: 'Widziałem jak {p} uciekał na {d}!',
        saw_dir_go: 'Widziałem jak {p} szedł na {d}.',
        contradiction: 'Chwila! {p} mówi {r}, ale {w} widział go w {r2}!',
        vouch_visual: '{p} robił widoczne zadanie w {r}, na pewno czysty! 〇',
        vouch_partner: '{p} był ze mną w {r}, czysty! 〇',
        vouch_same_room: 'Tak, też widziałem {p} w {r}! Zgadza się!',
        vouch_route: 'Tak, minąłem {p} w {r}, trasa się zgadza!',
        vouch_defend: 'Czekajcie! {p} był ze mną w {r}, chyba jest czysty!',
        vouch_thanks: 'Dzięki! Naprawdę robiłem tylko zadania!',
        alibi: 'Byłem w {r} i robiłem zadania!',
        alibi_move: 'Szedłem z {r} do {r2}!',
        alibi_with: 'Byłem z {p} w {r}.',
        alibi_alone: 'Byłem sam w {r}.',
        alibi_forget: 'Chyba byłem w {r}, nie jestem pewien…',
        alibi_saw_person: 'Widziałem tam {p}.',
        alibi_saw_none: 'W {r} nikogo nie spotkałem.',
        alibi_route: 'Przeszedłem przez {r} do {r2}!',
        claim_innocent: 'Jestem z załogi! Robiłem zadania w {r}!',
        claim_not_with: 'Nieprawda! Nie byłem z {p}!',
        deny: 'To nieprawda! Naprawdę byłem w {r}!',
        deny_flee: 'Nie uciekałem! Biegłem do zadania w {r}!',
        deny_vent: 'Nie wchodziłem do wenta! Byłem w {r}!',
        deny_room: 'Nie byłem w {r}! Zostałem w {r2}!',
        deny_pass_through: 'Tylko przechodziłem przez {r} do {r2}!',
        frame: '{p} dziwnie się kręcił koło {r}!',
        claim_suspect: 'Myślę, że {p} jest podejrzany! ✕',
        claim_lying: '{p} kłamie! To się nie zgadza!',
        claim_saw_vent: 'Widziałem jak {p} wszedł do wenta albo zabił!!',
        claim_defend: 'Myślę, że {p} jest czysty! Nie głosujmy jeszcze!',
        ask_where: '{p}, gdzie byłeś?',
        ask_with: '{p}, z kim byłeś?',
        ask_saw: '{p}, widziałeś kogoś?',
        ask_evidence: 'Chwila, gdzie są dowody na {p}?',
        ask_body_room: '{p} był przy ciele w {r}?! Co tam robiłeś?',
        corroborate_body: 'Też widziałem {p} w {r}! Bardzo podejrzane!',
        corroborate_safe: 'Też widziałem {p} w {r}, daleko od ciała.',
        corroborate_flee: 'Tak! Widziałem jak {p} wbiegał do {r}!!',
        corroborate_dir_flee: 'Tak! Widziałem {p} w {r} na {d}! Zgadza się!!',
        corroborate_dir_go: 'Tak, też widziałem {p} w {r} na {d}!',
        counter_witness: 'Czekaj! {p} był wtedy w {r}! Pomyłka?',
        counter_dir: 'Ale {p} był po drugiej stronie, w {r}!',
        counter_visual: 'Chwila! {p} był w {r}, nie robił widocznego zadania!',
        counter_vouch: 'Nie! Mam dowody na {p}!',
        note_dir_flee: 'Aha! Czy ktoś na {d} widział {p}?',
        note_dir_go: 'Okej, {p} szedł na {d}.',
        note_flee_to: 'Aha! Czy ktoś w {r} widział {p}?',
        note_heading_to: 'Okej, {p} szedł do {r}.',
        agree_suspect: 'Tak, {p} też mi się wydaje podejrzany!',
        skip_suggest: 'Nie ma dowodów, pomijamy!',
        agree_skip: 'Zgoda, jeszcze brak dowodów, skip!',
        disagree_skip: 'Nie, {p} jest zbyt podejrzany, głosujmy!'
      }
    }),

    szl: makePack('pl-PL', 'pl-PL', {
      inherits: 'pl',
      corridorFmt: 'chody kole {r}',
      tpl: {
        caller_body: 'Znołdżech {p} w {loc}!',
        caller_emergency: 'Słuchejcie! Nacisnąłech guzik!',
        alibi: 'Bōłech w {r} i robiōłech robota!',
        alibi_route: 'Przeszōłech bez {r} do {r2}!',
        claim_suspect: 'Myśla, iże {p} je podejrzany! ✕',
        skip_suggest: 'Niy ma dowodōw, dajmy skip!',
        agree_skip: 'Jo, brakuje dowodōw, skipujmy!'
      }
    }),

    csb: makePack('pl-PL', 'pl-PL', {
      inherits: 'pl',
      corridorFmt: 'chòdnik kòle {r}',
      tpl: {
        caller_body: 'Nalôzł jem {p} w {loc}!',
        caller_emergency: 'Słëchôjta! Nacësnął jem knąpã!',
        alibi: 'Béł jem w {r} i robił jem dzeła!',
        alibi_route: 'Przeszedł jem przez {r} do {r2}!',
        claim_suspect: 'Mëszlã, że {p} je pòdejrzóny! ✕',
        skip_suggest: 'Nie ma dowodów, pòmijómë!',
        agree_skip: 'Jo, pòčkómë i dôjmë skip!'
      }
    }),

    de: makePack('de-DE', 'de-DE', {
      rooms: {
        upper_engine: 'Oberer Antrieb', medbay: 'Krankenstation', cafeteria: 'Cafeteria', weapons: 'Waffenkammer',
        reactor: 'Reaktor', security: 'Sicherheit', electrical: 'Elektrik', admin: 'Verwaltung',
        o2: 'Sauerstoff', navigation: 'Navigation', storage: 'Lager', shields: 'Schilde'
      },
      countries: {
        poland: 'Polen', japan: 'Japan', usa: 'USA', uk: 'Großbritannien', france: 'Frankreich',
        germany: 'Deutschland', italy: 'Italien', sweden: 'Schweden', spain: 'Spanien',
        brazil_ball: 'Brasilien', swiss_ball: 'Schweiz', korea_ball: 'Südkorea',
        greece_ball: 'Griechenland', turkey_ball: 'Türkei', argentina_ball: 'Argentinien', portugal: 'Portugal'
      },
      dirs: { up: 'Norden (oben)', down: 'Süden (unten)', left: 'Westen (links)', right: 'Osten (rechts)' },
      corridorFmt: 'Gang bei {r}',
      tpl: {
        caller_body: 'Ich habe {p} in {loc} gefunden!',
        caller_emergency: 'Alle herhören! Ich habe den Notknopf gedrückt!',
        saw_kill: 'Alarm! Ich sah wie {p} jemanden in {r} erwischt hat!!',
        saw_vent: 'Ich habe gesehen, wie {p} in {r} in den Schacht ging!!',
        saw_flee: '{p} rannte hastig aus {r} weg!',
        saw_flee_to: 'Ich habe {p} auf dem Weg Richtung {r} fliehen sehen!',
        saw_heading_to: 'Ich sah {p} Richtung {r} gehen.',
        saw_at: 'Ich habe {p} in {r} gesehen!',
        saw_visual: '{p} hat eine sichtbare Aufgabe in {r} gemacht, sicher! 〇',
        saw_dir_flee: 'Ich sah {p} nach {d} fliehen!',
        saw_dir_go: 'Ich sah {p} nach {d} gehen.',
        contradiction: 'Moment mal! {p} sagt {r}, aber {w} sah ihn in {r2}!',
        vouch_visual: '{p} hat eine sichere Aufgabe in {r} gemacht! 〇',
        vouch_partner: '{p} war die ganze Zeit mit mir in {r}! 〇',
        vouch_same_room: 'Ja, ich habe {p} auch in {r} gesehen! Stimmt!',
        vouch_route: 'Stimmt, ich traf {p} in {r}! Die Route passt!',
        vouch_defend: 'Wartet! {p} war mit mir in {r}, ich halte ihn für sicher!',
        vouch_thanks: 'Danke! Ich habe wirklich nur Aufgaben gemacht!',
        alibi: 'Ich war in {r} bei Aufgaben!',
        alibi_move: 'Ich ging von {r} nach {r2}!',
        alibi_with: 'Ich war mit {p} in {r}.',
        alibi_alone: 'Ich war allein in {r}.',
        alibi_forget: 'Äh, ich glaube ich war in {r}, nicht sicher…',
        alibi_saw_person: 'Dort habe ich {p} gesehen.',
        alibi_saw_none: 'In {r} habe ich niemanden gesehen.',
        alibi_route: 'Ich ging über {r} nach {r2}!',
        claim_innocent: 'Ich bin wirklich Crew! Ich arbeitete in {r}!',
        claim_not_with: 'Nein! Ich war NICHT mit {p} zusammen!',
        deny: 'Nein, das stimmt nicht! Ich war in {r}!',
        deny_flee: 'Ich bin nicht geflohen! Ich musste zur Aufgabe in {r}!',
        deny_vent: 'Niemals! Ich benutze keinen Schacht! Ich war in {r}!',
        deny_room: 'Ich war gar nicht in {r}! Ich blieb in {r2}!',
        deny_pass_through: 'Ach, ich bin nur durch {r} nach {r2} gelaufen!',
        frame: '{p} schlich verdächtig bei {r} herum!',
        claim_suspect: 'Ich finde {p} sehr verdächtig! ✕',
        claim_lying: '{p} widerspricht sich! Lügst du?!',
        claim_saw_vent: 'Ich sah {p} im Schacht oder beim Kill!!',
        claim_defend: 'Ich halte {p} für sicher! Noch nicht wählen!',
        ask_where: '{p}, wo warst du?',
        ask_with: '{p}, mit wem warst du?',
        ask_saw: '{p}, hast du jemanden gesehen?',
        ask_evidence: 'Moment, ohne Beweis gegen {p} kann ich nichts sagen!',
        ask_body_room: '{p} war beim Fundort in {r}?! Was hast du da gemacht?',
        corroborate_body: 'Ich sah {p} auch in {r}! Sehr verdächtig!',
        corroborate_safe: 'Ich sah {p} auch in {r}, weit weg vom Tatort.',
        corroborate_flee: 'Stimmt! {p} rannte nach {r}! Passt genau!!',
        corroborate_dir_flee: 'Ja! Ich sah {p} in {r} im {d}! Passt zur Flucht!!',
        corroborate_dir_go: 'Stimmt, ich sah {p} in {r} im {d}!',
        counter_witness: 'Moment! {p} war da in {r}! Vielleicht geirrt?',
        counter_dir: 'Wartet! {p} war auf der Gegenseite in {r}!',
        counter_visual: 'Moment! {p} war in {r}, keine sichtbare Aufgabe!',
        counter_vouch: 'Nein, ich habe Beweise gegen {p}!',
        note_dir_flee: 'Verstanden! Hat jemand im {d} {p} gesehen?',
        note_dir_go: 'Notiert, {p} ging nach {d}.',
        note_flee_to: 'Verstanden! Hat jemand in {r} {p} rennen sehen?',
        note_heading_to: 'Notiert, {p} wollte nach {r}.',
        agree_suspect: 'Ja, {p} kam mir auch komisch vor!',
        skip_suggest: 'Noch kein Beweis, lass uns überspringen!',
        agree_skip: 'Einverstanden, ohne Beweis überspringen wir!',
        disagree_skip: 'Nein, {p} ist zu verdächtig, lass uns abstimmen!'
      }
    }),

    de_ch: makePack('de-CH', 'de-DE', {
      inherits: 'de',
      tpl: {
        caller_body: 'Grüezi! Ich ha {p} in {loc} gfunde!',
        caller_emergency: 'Alli lose! Ich ha de Notchnopf druckt!',
        skip_suggest: 'No kei Bewiis, tue mer skippe!',
        agree_skip: 'Guet, mir skippe die Rundi!'
      }
    }),

    de_br: makePack('de-DE', 'de-DE', {
      inherits: 'de',
      tpl: {
        caller_body: 'Ich hon {p} in {loc} funn!',
        caller_emergency: 'Hört mol all! Ich hon de Notknopp gedrückt!',
        alibi: 'Ich war in {r} un hon geschafft!',
        skip_suggest: 'Noch ken Beweis, mache mer skip!'
      }
    }),

    de_ar: makePack('de-DE', 'de-DE', {
      inherits: 'de',
      tpl: {
        caller_body: 'Ich hab {p} in {loc} gefunden, Leute!',
        alibi: 'Ich war echt in {r} bei meiner Aufgabe!'
      }
    }),

    fr: makePack('fr-FR', 'fr-FR', {
      rooms: {
        upper_engine: 'Moteur sup.', medbay: 'Infirmerie', cafeteria: 'Cafétéria', weapons: 'Armurerie',
        reactor: 'Réacteur', security: 'Sécurité', electrical: 'Électricité', admin: 'Admin',
        o2: 'O2', navigation: 'Navigation', storage: 'Entrepôt', shields: 'Boucliers'
      },
      countries: {
        poland: 'Pologne', japan: 'Japon', usa: 'États-Unis', uk: 'Royaume-Uni', france: 'France',
        germany: 'Allemagne', italy: 'Italie', sweden: 'Suède', spain: 'Espagne',
        brazil_ball: 'Brésil', swiss_ball: 'Suisse', korea_ball: 'Corée du Sud',
        greece_ball: 'Grèce', turkey_ball: 'Turquie', argentina_ball: 'Argentine', portugal: 'Portugal'
      },
      dirs: { up: 'le nord (haut)', down: 'le sud (bas)', left: 'l’ouest (gauche)', right: 'l’est (droite)' },
      corridorFmt: 'couloir près de {r}',
      tpl: {
        caller_body: 'J’ai trouvé {p} à terre dans {loc} !',
        caller_emergency: 'Écoutez ! J’ai appuyé sur le bouton d’urgence !',
        saw_kill: 'Urgence ! J’ai vu {p} attaquer dans {r} !!',
        saw_vent: 'J’ai vu {p} entrer dans un conduit à {r} !!',
        saw_flee: 'J’ai vu {p} s’enfuir de {r} !',
        saw_flee_to: 'J’ai croisé {p} qui courait vers {r} !',
        saw_heading_to: 'J’ai vu {p} aller vers {r}.',
        saw_at: 'J’ai vu {p} dans {r} !',
        saw_visual: '{p} a fait une tâche visuelle à {r}, sûr ! 〇',
        saw_dir_flee: 'J’ai vu {p} fuir vers {d} !',
        saw_dir_go: 'J’ai vu {p} partir vers {d}.',
        contradiction: 'Attendez ! {p} dit {r}, mais {w} l’a vu dans {r2} !',
        vouch_visual: '{p} a fait une tâche visuelle à {r}, innocent ! 〇',
        vouch_partner: '{p} était avec moi dans {r}, innocent ! 〇',
        vouch_same_room: 'Oui, j’ai aussi vu {p} dans {r} !',
        vouch_route: 'Oui, j’ai croisé {p} dans {r}, ça correspond !',
        vouch_defend: 'Attendez, {p} était avec moi dans {r}, plutôt sûr !',
        vouch_thanks: 'Merci ! Je faisais juste mes tâches !',
        alibi: 'J’étais dans {r} pour mes tâches !',
        alibi_move: 'Je suis allé de {r} à {r2} !',
        alibi_with: 'J’étais avec {p} dans {r}.',
        alibi_alone: 'J’étais seul dans {r}.',
        alibi_forget: 'Euh, je crois que j’étais dans {r}…',
        alibi_saw_person: 'J’y ai vu {p}.',
        alibi_saw_none: 'Je n’ai croisé personne dans {r}.',
        alibi_route: 'Je suis passé par {r} vers {r2} !',
        claim_innocent: 'Je suis membre d’équipage ! J’étais dans {r} !',
        claim_not_with: 'Faux ! Je n’étais PAS avec {p} !',
        deny: 'Non, c’est faux ! J’étais vraiment dans {r} !',
        deny_flee: 'Je ne fuyais pas ! J’allais faire une tâche à {r} !',
        deny_vent: 'Jamais ! Je n’ai pas pris de conduit ! J’étais à {r} !',
        deny_room: 'Je n’étais pas à {r} ! Je suis resté à {r2} !',
        deny_pass_through: 'Je suis juste passé par {r} vers {r2} !',
        frame: '{p} rôdait bizarrement près de {r} !',
        claim_suspect: 'Je trouve {p} très suspect ! ✕',
        claim_lying: '{p} se contredit ! Tu mens ?',
        claim_saw_vent: 'J’ai vu {p} utiliser un conduit ou éliminer !!',
        claim_defend: 'Je pense que {p} est innocent !',
        ask_where: '{p}, où étais-tu ?',
        ask_with: '{p}, avec qui étais-tu ?',
        ask_saw: '{p}, as-tu vu quelqu’un ?',
        ask_evidence: 'Sans preuve contre {p}, on ne peut pas accuser !',
        ask_body_room: '{p} était près du corps à {r} ?!',
        corroborate_body: 'J’ai aussi vu {p} à {r} ! Très suspect !',
        corroborate_safe: 'Je l’ai aussi vu à {r}, loin du corps.',
        corroborate_flee: 'Oui ! {p} a couru vers {r} ! Ça concorde !!',
        corroborate_dir_flee: 'Oui ! J’ai vu {p} à {r} vers {d} !!',
        corroborate_dir_go: 'Oui, j’ai vu {p} à {r} vers {d} !',
        counter_witness: 'Attends ! {p} était à {r} ! Erreur ?',
        counter_dir: 'Mais {p} était à l’opposé, à {r} !',
        counter_visual: 'Attends ! {p} était à {r}, pas de tâche visuelle !',
        counter_vouch: 'Non, j’ai des preuves contre {p} !',
        note_dir_flee: 'Noté ! Quelqu’un vers {d} a vu {p} ?',
        note_dir_go: 'Noté, {p} allait vers {d}.',
        note_flee_to: 'Noté ! Quelqu’un à {r} a vu {p} ?',
        note_heading_to: 'Noté, {p} allait vers {r}.',
        agree_suspect: 'Oui, {p} me semble suspect aussi !',
        skip_suggest: 'Pas assez de preuves, passons !',
        agree_skip: 'D’accord, on skip ce tour !',
        disagree_skip: 'Non, {p} est trop suspect, votons !'
      }
    }),

    es: makePack('es-ES', 'es-ES', {
      rooms: {
        upper_engine: 'Motor Sup.', medbay: 'Enfermería', cafeteria: 'Cafetería', weapons: 'Armas',
        reactor: 'Reactor', security: 'Seguridad', electrical: 'Electricidad', admin: 'Admin',
        o2: 'O2', navigation: 'Navegación', storage: 'Almacén', shields: 'Escudos'
      },
      countries: {
        poland: 'Polonia', japan: 'Japón', usa: 'EE. UU.', uk: 'Reino Unido', france: 'Francia',
        germany: 'Alemania', italy: 'Italia', sweden: 'Suecia', spain: 'España',
        brazil_ball: 'Brasil', swiss_ball: 'Suiza', korea_ball: 'Corea',
        greece_ball: 'Grecia', turkey_ball: 'Turquía', argentina_ball: 'Argentina', portugal: 'Portugal'
      },
      dirs: { up: 'norte (arriba)', down: 'sur (abajo)', left: 'oeste (izquierda)', right: 'este (derecha)' },
      corridorFmt: 'pasillo cerca de {r}',
      tpl: {
        caller_body: '¡Encontré a {p} caído en {loc}!',
        caller_emergency: '¡Escuchen todos! ¡Pulsé el botón de emergencia!',
        saw_kill: '¡Emergencia! ¡Vi a {p} eliminar a alguien en {r}!!',
        saw_vent: '¡Vi a {p} meterse en la alcantarilla en {r}!!',
        saw_flee: '¡Vi a {p} huyendo de {r}!',
        saw_flee_to: '¡Me crucé con {p} corriendo hacia {r}!',
        saw_heading_to: 'Vi a {p} yendo hacia {r}.',
        saw_at: '¡Vi a {p} en {r}!',
        saw_visual: '¡{p} hizo tarea visual en {r}, es inocente! 〇',
        saw_dir_flee: '¡Vi a {p} huir hacia {d}!',
        saw_dir_go: 'Vi a {p} ir hacia {d}.',
        contradiction: '¡Espera! {p} dice {r}, pero {w} lo vio en {r2}!',
        vouch_visual: '¡{p} hizo tarea visual en {r}, limpio! 〇',
        vouch_partner: '¡{p} estuvo conmigo en {r}, inocente! 〇',
        vouch_same_room: '¡Sí, yo también vi a {p} en {r}!',
        vouch_route: '¡Sí, me crucé con {p} en {r}, coincide!',
        vouch_defend: '¡Esperen! {p} estuvo conmigo en {r}, es inocente!',
        vouch_thanks: '¡Gracias! ¡Solo estaba haciendo tareas!',
        alibi: '¡Estaba en {r} haciendo tareas!',
        alibi_move: '¡Fui de {r} a {r2}!',
        alibi_with: 'Estuve con {p} en {r}.',
        alibi_alone: 'Estuve solo en {r}.',
        alibi_forget: 'Creo que estaba en {r}, no estoy seguro…',
        alibi_saw_person: 'Allí vi a {p}.',
        alibi_saw_none: 'No vi a nadie en {r}.',
        alibi_route: '¡Pasé por {r} hacia {r2}!',
        claim_innocent: '¡Soy tripulante! ¡Trabajaba en {r}!',
        claim_not_with: '¡Mentira! ¡NO estuve con {p}!',
        deny: '¡No! ¡Yo estaba realmente en {r}!',
        deny_flee: '¡No huía! ¡Iba rápido a {r} para una tarea!',
        deny_vent: '¡Nunca usé la alcantarilla! ¡Estaba en {r}!',
        deny_room: '¡No estuve en {r}! ¡Estaba en {r2}!',
        deny_pass_through: '¡Solo pasé por {r} camino a {r2}!',
        frame: '¡{p} se veía raro cerca de {r}!',
        claim_suspect: '¡Sospecho de {p}! ✕',
        claim_lying: '¡{p} se contradice! ¿Mientes?',
        claim_saw_vent: '¡Vi a {p} usar alcantarilla o atacar!!',
        claim_defend: '¡Creo que {p} es inocente!',
        ask_where: '{p}, ¿dónde estabas?',
        ask_with: '{p}, ¿con quién estabas?',
        ask_saw: '{p}, ¿viste a alguien?',
        ask_evidence: '¿Dónde están las pruebas contra {p}?',
        ask_body_room: '¿{p} estaba en {r} cerca del cuerpo?',
        corroborate_body: '¡También vi a {p} en {r}! ¡Muy sospechoso!',
        corroborate_safe: 'También vi a {p} en {r}, lejos del cuerpo.',
        corroborate_flee: '¡Sí! ¡Vi a {p} entrar corriendo en {r}!!',
        corroborate_dir_flee: '¡Sí! ¡Vi a {p} en {r} hacia {d}!!',
        corroborate_dir_go: '¡Sí, también vi a {p} en {r} hacia {d}!',
        counter_witness: '¡Espera! ¡{p} estaba en {r}!',
        counter_dir: '¡Pero {p} estaba al lado opuesto, en {r}!',
        counter_visual: '¡Espera! {p} estaba en {r}, no hizo tarea visual!',
        counter_vouch: '¡No, tengo pruebas contra {p}!',
        note_dir_flee: '¿Alguien hacia {d} vio a {p}?',
        note_dir_go: 'Anotado, {p} iba hacia {d}.',
        note_flee_to: '¿Alguien en {r} vio correr a {p}?',
        note_heading_to: 'Anotado, {p} iba hacia {r}.',
        agree_suspect: '¡Sí, a mí también me parece sospechoso {p}!',
        skip_suggest: 'Sin pruebas aún, ¡hagamos skip!',
        agree_skip: 'De acuerdo, ¡mejor skip esta ronda!',
        disagree_skip: '¡No, {p} es muy sospechoso! ¡Votemos!'
      }
    }),

    es_ar: makePack('es-AR', 'es-ES', {
      inherits: 'es',
      tpl: {
        caller_body: '¡Che! ¡Encontré a {p} en {loc}!',
        caller_emergency: '¡Che, escuchen todos! ¡Apreté el botón!',
        ask_where: '{p}, ¿dónde andabas, che?',
        skip_suggest: 'No hay pruebas todavía, ¡hagamos skip, che!'
      }
    }),

    it: makePack('it-IT', 'it-IT', {
      rooms: {
        upper_engine: 'Motore Sup.', medbay: 'Infermeria', cafeteria: 'Caffetteria', weapons: 'Armi',
        reactor: 'Reattore', security: 'Sicurezza', electrical: 'Elettricità', admin: 'Admin',
        o2: 'O2', navigation: 'Navigazione', storage: 'Magazzino', shields: 'Scudi'
      },
      countries: {
        poland: 'Polonia', japan: 'Giappone', usa: 'USA', uk: 'Regno Unito', france: 'Francia',
        germany: 'Germania', italy: 'Italia', sweden: 'Svezia', spain: 'Spagna',
        brazil_ball: 'Brasile', swiss_ball: 'Svizzera', korea_ball: 'Corea',
        greece_ball: 'Grecia', turkey_ball: 'Turchia', argentina_ball: 'Argentina', portugal: 'Portogallo'
      },
      dirs: { up: 'nord (su)', down: 'sud (giù)', left: 'ovest (sinistra)', right: 'est (destra)' },
      corridorFmt: 'corridoio vicino a {r}',
      tpl: {
        caller_body: 'Mamma mia! Ho trovato {p} in {loc}!',
        caller_emergency: 'Ascoltate! Ho premuto il pulsante!',
        saw_kill: 'Emergenza! Ho visto {p} colpire in {r}!!',
        saw_vent: 'Ho visto {p} entrare nella botola in {r}!!',
        saw_flee: 'Ho visto {p} scappare da {r}!',
        saw_flee_to: 'Ho incrociato {p} che correva verso {r}!',
        saw_heading_to: 'Ho visto {p} andare verso {r}.',
        saw_at: 'Ho visto {p} in {r}!',
        saw_visual: '{p} ha fatto il compito visivo in {r}, sicuro! 〇',
        saw_dir_flee: 'Ho visto {p} fuggire verso {d}!',
        saw_dir_go: 'Ho visto {p} andare verso {d}.',
        contradiction: 'Aspetta! {p} dice {r}, ma {w} l’ha visto in {r2}!',
        vouch_visual: '{p} ha fatto compito visivo in {r}! 〇',
        vouch_partner: '{p} era con me in {r}, pulito! 〇',
        vouch_same_room: 'Sì, anch’io ho visto {p} in {r}!',
        vouch_route: 'Sì, ho incrociato {p} in {r}, torna tutto!',
        vouch_defend: 'Aspettate! {p} era con me in {r}!',
        vouch_thanks: 'Grazie! Facevo solo i miei compiti!',
        alibi: 'Ero in {r} a fare i compiti!',
        alibi_move: 'Sono andato da {r} a {r2}!',
        alibi_with: 'Ero con {p} in {r}.',
        alibi_alone: 'Ero da solo in {r}.',
        alibi_forget: 'Mah, forse ero in {r}…',
        alibi_saw_person: 'Lì ho visto {p}.',
        alibi_saw_none: 'In {r} non ho visto nessuno.',
        alibi_route: 'Sono passato da {r} per andare a {r2}!',
        claim_innocent: 'Sono innocente! Ero in {r}!',
        claim_not_with: 'No! Non ero con {p}!',
        deny: 'No! Ero davvero in {r}!',
        deny_flee: 'Non scappavo! Correvo a {r} per un compito!',
        deny_vent: 'Mai usato la botola! Ero in {r}!',
        deny_room: 'Non ero in {r}! Ero in {r2}!',
        deny_pass_through: 'Sono solo passato da {r} verso {r2}!',
        frame: '{p} girava strano vicino a {r}!',
        claim_suspect: 'Secondo me {p} è sospetto! ✕',
        claim_lying: '{p} si contraddice! Stai mentendo?',
        claim_saw_vent: 'Ho visto {p} nella botola o attaccare!!',
        claim_defend: 'Secondo me {p} è pulito!',
        ask_where: '{p}, dove eri?',
        ask_with: '{p}, con chi eri?',
        ask_saw: '{p}, hai visto qualcuno?',
        ask_evidence: 'Aspetta, servono prove contro {p}!',
        ask_body_room: '{p} era in {r} vicino al corpo?!',
        corroborate_body: 'Anche io ho visto {p} in {r}! Sospetto!',
        corroborate_safe: 'L’ho visto in {r}, lontano dal corpo.',
        corroborate_flee: 'Sì! {p} è corso in {r}!!',
        corroborate_dir_flee: 'Sì! L’ho visto in {r} verso {d}!!',
        corroborate_dir_go: 'Sì, visto in {r} verso {d}!',
        counter_witness: 'Aspetta! {p} era in {r}!',
        counter_dir: 'Ma {p} era dalla parte opposta in {r}!',
        counter_visual: 'Aspetta! {p} era in {r}, niente compito visivo!',
        counter_vouch: 'No, ho prove contro {p}!',
        note_dir_flee: 'Qualcuno verso {d} ha visto {p}?',
        note_dir_go: 'Capito, {p} andava verso {d}.',
        note_flee_to: 'Qualcuno in {r} ha visto {p}?',
        note_heading_to: 'Capito, {p} andava a {r}.',
        agree_suspect: 'Sì, anch’io sospetto di {p}!',
        skip_suggest: 'Niente prove, facciamo skip!',
        agree_skip: 'D’accordo, skip per ora!',
        disagree_skip: 'No, {p} è troppo sospetto, votiamo!'
      }
    }),

    it_br: makePack('it-IT', 'it-IT', {
      inherits: 'it',
      tpl: {
        caller_body: 'Osti! Go catà {p} in {loc}!',
        alibi: 'Ero in {r} a laorar!',
        skip_suggest: 'Sensa proe, femo skip!'
      }
    }),

    pt: makePack('pt-PT', 'pt-PT', {
      rooms: {
        upper_engine: 'Motor Sup.', medbay: 'Enfermaria', cafeteria: 'Cafetaria', weapons: 'Armas',
        reactor: 'Reator', security: 'Segurança', electrical: 'Elétrica', admin: 'Admin',
        o2: 'O2', navigation: 'Navegação', storage: 'Armazém', shields: 'Escudos'
      },
      countries: {
        poland: 'Polónia', japan: 'Japão', usa: 'EUA', uk: 'Reino Unido', france: 'França',
        germany: 'Alemanha', italy: 'Itália', sweden: 'Suécia', spain: 'Espanha',
        brazil_ball: 'Brasil', swiss_ball: 'Suíça', korea_ball: 'Coreia',
        greece_ball: 'Grécia', turkey_ball: 'Turquia', argentina_ball: 'Argentina', portugal: 'Portugal'
      },
      dirs: { up: 'norte (cima)', down: 'sul (baixo)', left: 'oeste (esquerda)', right: 'leste (direita)' },
      corridorFmt: 'corredor perto de {r}',
      tpl: {
        caller_body: 'Encontrei {p} caído em {loc}!',
        caller_emergency: 'Ouçam todos! Carreguei no botão!',
        saw_kill: 'Emergência! Vi {p} atacar em {r}!!',
        saw_vent: 'Vi {p} entrar no tubo em {r}!!',
        saw_flee: 'Vi {p} a fugir de {r}!',
        saw_flee_to: 'Cruzei-me com {p} a correr para {r}!',
        saw_heading_to: 'Vi {p} a ir para {r}.',
        saw_at: 'Vi {p} em {r}!',
        saw_visual: '{p} fez tarefa visual em {r}, inocente! 〇',
        saw_dir_flee: 'Vi {p} a fugir para {d}!',
        saw_dir_go: 'Vi {p} a ir para {d}.',
        contradiction: 'Espera! {p} diz {r}, mas {w} viu-o em {r2}!',
        vouch_visual: '{p} fez tarefa visual em {r}, seguro! 〇',
        vouch_partner: '{p} esteve comigo em {r}! 〇',
        vouch_same_room: 'Sim, também vi {p} em {r}!',
        vouch_route: 'Sim, cruzei-me com {p} em {r}, bate certo!',
        vouch_defend: 'Esperem! {p} esteve comigo em {r}!',
        vouch_thanks: 'Obrigado! Só estava a fazer tarefas!',
        alibi: 'Estava em {r} a fazer tarefas!',
        alibi_move: 'Fui de {r} para {r2}!',
        alibi_with: 'Estava com {p} em {r}.',
        alibi_alone: 'Estava sozinho em {r}.',
        alibi_forget: 'Acho que estava em {r}…',
        alibi_saw_person: 'Vi {p} por lá.',
        alibi_saw_none: 'Não vi ninguém em {r}.',
        alibi_route: 'Passei por {r} até {r2}!',
        claim_innocent: 'Sou tripulante! Estava em {r}!',
        claim_not_with: 'Não! Não estava com {p}!',
        deny: 'É mentira! Eu estava mesmo em {r}!',
        deny_flee: 'Não fugia! Ia para uma tarefa em {r}!',
        deny_vent: 'Nunca entrei no tubo! Estava em {r}!',
        deny_room: 'Não fui a {r}! Fiquei em {r2}!',
        deny_pass_through: 'Só passei por {r} a caminho de {r2}!',
        frame: '{p} andava estranho perto de {r}!',
        claim_suspect: 'Acho que {p} é suspeito! ✕',
        claim_lying: '{p} está a contradizer-se!',
        claim_saw_vent: 'Vi {p} no tubo ou a atacar!!',
        claim_defend: 'Acho que {p} é inocente!',
        ask_where: '{p}, onde estavas?',
        ask_with: '{p}, com quem estavas?',
        ask_saw: '{p}, viste alguém?',
        ask_evidence: 'Onde estão as provas contra {p}?',
        ask_body_room: '{p} estava em {r} perto do corpo?!',
        corroborate_body: 'Também vi {p} em {r}! Suspeito!',
        corroborate_safe: 'Vi {p} em {r}, longe do corpo.',
        corroborate_flee: 'Sim! {p} correu para {r}!!',
        corroborate_dir_flee: 'Sim! Vi {p} em {r} para {d}!!',
        corroborate_dir_go: 'Sim, vi {p} em {r} para {d}!',
        counter_witness: 'Espera! {p} estava em {r}!',
        counter_dir: 'Mas {p} estava do lado oposto em {r}!',
        counter_visual: 'Espera! {p} estava em {r}, sem tarefa visual!',
        counter_vouch: 'Não, tenho provas contra {p}!',
        note_dir_flee: 'Alguém para {d} viu {p}?',
        note_dir_go: 'Anotado, {p} ia para {d}.',
        note_flee_to: 'Alguém em {r} viu {p}?',
        note_heading_to: 'Anotado, {p} ia para {r}.',
        agree_suspect: 'Sim, também desconfio de {p}!',
        skip_suggest: 'Ainda sem provas, vamos dar skip!',
        agree_skip: 'Concordo, vamos saltar esta vez!',
        disagree_skip: 'Não, {p} é demasiado suspeito!'
      }
    }),

    pt_br: makePack('pt-BR', 'pt-PT', {
      inherits: 'pt',
      countries: { poland: 'Polônia', korea_ball: 'Coreia' },
      tpl: {
        caller_body: 'Gente, achei {p} caído em {loc}!',
        caller_emergency: 'Ô pessoal! Apertei o botão de emergência!',
        saw_vent: 'Vi {p} entrando na ventilação em {r}!!',
        alibi: 'Eu tava em {r} fazendo task!',
        ask_where: '{p}, onde você tava?',
        skip_suggest: 'Sem prova ainda, bora pular!'
      }
    }),

    zh: makePack('zh-CN', 'zh-CN', {
      rooms: {
        upper_engine: '上引擎室', medbay: '医疗室', cafeteria: '餐厅', weapons: '武器室',
        reactor: '反应堆', security: '监控室', electrical: '电力室', admin: '管理室',
        o2: '氧气室', navigation: '导航室', storage: '储藏室', shields: '护盾室'
      },
      countries: {
        poland: '波兰', japan: '日本', usa: '美国', uk: '英国', france: '法国',
        germany: '德国', italy: '意大利', sweden: '瑞典', spain: '西班牙',
        brazil_ball: '巴西', swiss_ball: '瑞士', korea_ball: '韩国',
        greece_ball: '希腊', turkey_ball: '土耳其', argentina_ball: '阿根廷', portugal: '葡萄牙'
      },
      dirs: { up: '北边(上)', down: '南边(下)', left: '西边(左)', right: '东边(右)' },
      corridorFmt: '{r}附近的走廊',
      tpl: {
        caller_body: '我在{loc}发现了{p}！',
        caller_emergency: '大家听我说！我按了紧急按钮！',
        saw_kill: '紧急！我看到{p}在{r}动手了！！',
        saw_vent: '我看到{p}在{r}钻管道了！！',
        saw_flee: '我看到{p}从{r}慌张跑出来了！',
        saw_flee_to: '我碰见{p}往{r}方向跑走了！',
        saw_heading_to: '我看到{p}正往{r}走。',
        saw_at: '我在{r}看到{p}了！',
        saw_visual: '{p}在{r}做了可视化任务，好人！〇',
        saw_dir_flee: '我看到{p}往{d}跑走了！',
        saw_dir_go: '我看到{p}往{d}走去了。',
        contradiction: '等等！{p}说在{r}，但{w}在{r2}看到了他！',
        vouch_visual: '{p}在{r}做了可视化任务，确定好人！〇',
        vouch_partner: '{p}和我在{r}在一起，好人！〇',
        vouch_same_room: '对，我也在{r}看到{p}了！',
        vouch_route: '对，我在{r}遇到{p}了，路线吻合！',
        vouch_defend: '等等！{p}和我在{r}，应该是好人！',
        vouch_thanks: '谢谢！我真的在做任务！',
        alibi: '我在{r}做任务！',
        alibi_move: '我从{r}去了{r2}！',
        alibi_with: '我和{p}在{r}在一起。',
        alibi_alone: '我一个人在{r}。',
        alibi_forget: '呃，我好像在{r}……不太确定！',
        alibi_saw_person: '我在那里看到{p}了。',
        alibi_saw_none: '我在{r}没看到任何人。',
        alibi_route: '我经过{r}去了{r2}！',
        claim_innocent: '我是好人！一直在{r}做任务！',
        claim_not_with: '不对！我没和{p}在一起！',
        deny: '不是我！我真的在{r}！',
        deny_flee: '我没逃跑！我只是赶去{r}做任务！',
        deny_vent: '我没钻管道！我在{r}！',
        deny_room: '我没去{r}！我一直在{r2}！',
        deny_pass_through: '我只是路过{r}去{r2}的！',
        frame: '{p}在{r}附近晃来晃去很可疑！',
        claim_suspect: '我觉得{p}很可疑！✕',
        claim_lying: '{p}的话有矛盾！你在撒谎吗？',
        claim_saw_vent: '我看到{p}钻管道或动手了！！',
        claim_defend: '我觉得{p}是好人！先别投！',
        ask_where: '{p}，你刚才在哪？',
        ask_with: '{p}，你和谁在一起？',
        ask_saw: '{p}，你看到谁了吗？',
        ask_evidence: '没有证据不能乱怀疑{p}吧！',
        ask_body_room: '{p}在现场{r}吗？！在做什么？',
        corroborate_body: '我也在{r}看到{p}了！很可疑！',
        corroborate_safe: '我也在{r}看到{p}了，离现场远。',
        corroborate_flee: '对！我看到{p}跑进{r}了！！',
        corroborate_dir_flee: '对！我在{d}的{r}看到{p}了！！',
        corroborate_dir_go: '对，我也在{d}的{r}看到{p}了！',
        counter_witness: '等等！{p}那会儿在{r}！',
        counter_dir: '但是{p}在反方向的{r}啊！',
        counter_visual: '等等！{p}在{r}，没做可视化任务！',
        counter_vouch: '不对，我有{p}的疑点！',
        note_dir_flee: '有人在{d}看到{p}了吗？',
        note_dir_go: '记下了，{p}往{d}去了。',
        note_flee_to: '有人在{r}看到{p}吗？',
        note_heading_to: '记下了，{p}去{r}了。',
        agree_suspect: '嗯，我也觉得{p}可疑！',
        skip_suggest: '没证据先跳过吧！',
        agree_skip: '同意，先跳过观察一下！',
        disagree_skip: '不行，{p}太可疑了，投票吧！'
      }
    }),

    ko: makePack('ko-KR', 'ko-KR', {
      rooms: {
        upper_engine: '상단 엔진', medbay: '의무실', cafeteria: '식당', weapons: '무기고',
        reactor: '원자로', security: '보안실', electrical: '전기실', admin: '관리실',
        o2: '산소실', navigation: '항해실', storage: '창고', shields: '보호막실'
      },
      countries: {
        poland: '폴란드', japan: '일본', usa: '미국', uk: '영국', france: '프랑스',
        germany: '독일', italy: '이탈리아', sweden: '스웨덴', spain: '스페인',
        brazil_ball: '브라질', swiss_ball: '스위스', korea_ball: '한국',
        greece_ball: '그리스', turkey_ball: '튀르키예', argentina_ball: '아르헨티나', portugal: '포르투갈'
      },
      dirs: { up: '북쪽(위)', down: '남쪽(아래)', left: '서쪽(왼쪽)', right: '동쪽(오른쪽)' },
      corridorFmt: '{r} 근처 통로',
      tpl: {
        caller_body: '{loc}에서 {p} 발견했어요!',
        caller_emergency: '다들 들어보세요! 긴급 버튼 눌렀어요!',
        saw_kill: '비상! {r}에서 {p}가 킬하는 걸 봤어요!!',
        saw_vent: '{r}에서 {p}가 벤트 타는 걸 봤어요!!',
        saw_flee: '{r}에서 {p}가 급하게 도망가는 걸 봤어요!',
        saw_flee_to: '{p}가 {r} 쪽으로 달려가는 걸 마주쳤어요!',
        saw_heading_to: '{p}가 {r} 쪽으로 가고 있었어요.',
        saw_at: '{r}에서 {p} 봤어요!',
        saw_visual: '{p}는 {r}에서 확시 미션 했어요! 시민! 〇',
        saw_dir_flee: '{p}가 {d}으로 도망쳤어요!',
        saw_dir_go: '{p}가 {d}으로 갔어요.',
        contradiction: '잠깐! {p}는 {r}라는데, {w}는 {r2}에서 봤대요!',
        vouch_visual: '{p}는 {r}에서 확시했어요! 〇',
        vouch_partner: '{p}랑 {r}에 같이 있었어요! 시민! 〇',
        vouch_same_room: '네, 저도 {r}에서 {p} 봤어요!',
        vouch_route: '맞아요, {r}에서 {p} 마주쳤어요!',
        vouch_defend: '잠깐만요! {p}랑 {r}에 있었어요!',
        vouch_thanks: '믿어줘서 고마워요! 미션만 했어요!',
        alibi: '{r}에서 미션 하고 있었어요!',
        alibi_move: '{r}에서 {r2}로 이동했어요!',
        alibi_with: '{r}에서 {p}랑 같이 있었어요.',
        alibi_alone: '{r}에 혼자 있었어요.',
        alibi_forget: '어, {r}에 있었던 것 같은데…',
        alibi_saw_person: '거기서 {p} 봤어요.',
        alibi_saw_none: '{r}에 아무도 없었어요.',
        alibi_route: '{r} 지나서 {r2} 갔어요!',
        claim_innocent: '저 시민이에요! {r}에서 미션했어요!',
        claim_not_with: '아니요! {p}랑 같이 안 있었어요!',
        deny: '아닌데요! 저 진짜 {r}에 있었어요!',
        deny_flee: '도망간 게 아니라 {r} 미션하러 간 거예요!',
        deny_vent: '벤트 안 탔어요! {r}에 있었어요!',
        deny_room: '{r} 안 갔어요! {r2}에 있었어요!',
        deny_pass_through: '{r} 잠깐 지나서 {r2} 간 거예요!',
        frame: '{p}가 {r} 근처에서 수상하게 서성였어요!',
        claim_suspect: '{p}가 수상한 것 같아요! ✕',
        claim_lying: '{p} 말이 앞뒤가 안 맞아요!',
        claim_saw_vent: '{p}가 벤트나 킬하는 걸 봤어요!!',
        claim_defend: '{p}는 시민 같아요! 아직 투표하지 마요!',
        ask_where: '{p}, 아까 어디 있었어요?',
        ask_with: '{p}, 누구랑 있었어요?',
        ask_saw: '{p}, 누구 봤어요?',
        ask_evidence: '{p} 의심할 근거가 아직 부족해요!',
        ask_body_room: '{p}가 현장 {r}에 있었어요?!',
        corroborate_body: '저도 {r}에서 {p} 봤어요! 수상해요!',
        corroborate_safe: '저도 {r}에서 {p} 봤는데 멀었어요.',
        corroborate_flee: '맞아요! {p}가 {r}로 뛰어들어갔어요!!',
        corroborate_dir_flee: '맞아요! {d} {r}에서 {p} 봤어요!!',
        corroborate_dir_go: '네, {d} {r}에서 {p} 봤어요!',
        counter_witness: '잠깐! {p}는 그때 {r}에 있었어요!',
        counter_dir: '반대쪽 {r}에 있었는데요!',
        counter_visual: '{p}는 {r}에 있어서 확시 안 했어요!',
        counter_vouch: '아니요, {p}가 수상한 증거가 있어요!',
        note_dir_flee: '{d} 쪽에서 {p} 보신 분?',
        note_dir_go: '알겠어요, {p}는 {d}으로 갔네요.',
        note_flee_to: '{r}에서 {p} 보신 분?',
        note_heading_to: '알겠어요, {p}는 {r} 갔네요.',
        agree_suspect: '네, 저도 {p} 수상했어요!',
        skip_suggest: '아직 확실치 않으니 스킵해요!',
        agree_skip: '좋아요, 이번엔 스킵해요!',
        disagree_skip: '아니요, {p} 너무 수상해요! 투표해요!'
      }
    }),

    vi: makePack('vi-VN', 'vi-VN', {
      rooms: {
        upper_engine: 'Động cơ trên', medbay: 'Phòng y tế', cafeteria: 'Căn tin', weapons: 'Kho vũ khí',
        reactor: 'Lò phản ứng', security: 'An ninh', electrical: 'Phòng điện', admin: 'Quản trị',
        o2: 'O2', navigation: 'Điều hướng', storage: 'Kho hàng', shields: 'Khiên'
      },
      countries: {
        poland: 'Ba Lan', japan: 'Nhật Bản', usa: 'Mỹ', uk: 'Anh', france: 'Pháp',
        germany: 'Đức', italy: 'Ý', sweden: 'Thụy Điển', spain: 'Tây Ban Nha',
        brazil_ball: 'Brazil', swiss_ball: 'Thụy Sĩ', korea_ball: 'Hàn Quốc',
        greece_ball: 'Hy Lạp', turkey_ball: 'Thổ Nhĩ Kỳ', argentina_ball: 'Argentina', portugal: 'Bồ Đào Nha'
      },
      dirs: { up: 'hướng Bắc (trên)', down: 'hướng Nam (dưới)', left: 'hướng Tây (trái)', right: 'hướng Đông (phải)' },
      corridorFmt: 'hành lang gần {r}',
      tpl: {
        caller_body: 'Tôi thấy {p} nằm ở {loc}!',
        caller_emergency: 'Mọi người nghe đây! Tôi bấm nút khẩn cấp!',
        saw_kill: 'Khẩn cấp! Tôi thấy {p} ra tay ở {r}!!',
        saw_vent: 'Tôi thấy {p} chui cống ở {r}!!',
        saw_flee: 'Tôi thấy {p} chạy khỏi {r}!',
        saw_flee_to: 'Tôi gặp {p} chạy vội về {r}!',
        saw_heading_to: 'Tôi thấy {p} đi về phía {r}.',
        saw_at: 'Tôi thấy {p} ở {r}!',
        saw_visual: '{p} làm nhiệm vụ hiện hình ở {r}, vô tội! 〇',
        saw_dir_flee: 'Tôi thấy {p} chạy về {d}!',
        saw_dir_go: 'Tôi thấy {p} đi về {d}.',
        contradiction: 'Khoan đã! {p} nói ở {r}, nhưng {w} thấy ở {r2}!',
        vouch_visual: '{p} làm nhiệm vụ an toàn ở {r}! 〇',
        vouch_partner: '{p} đi cùng tôi ở {r}! 〇',
        vouch_same_room: 'Đúng, tôi cũng thấy {p} ở {r}!',
        vouch_route: 'Đúng, tôi gặp {p} ở {r}, khớp rồi!',
        vouch_defend: 'Khoan! {p} ở cùng tôi ở {r}!',
        vouch_thanks: 'Cảm ơn! Tôi chỉ làm nhiệm vụ thôi!',
        alibi: 'Tôi ở {r} làm nhiệm vụ!',
        alibi_move: 'Tôi đi từ {r} qua {r2}!',
        alibi_with: 'Tôi ở cùng {p} tại {r}.',
        alibi_alone: 'Tôi ở một mình tại {r}.',
        alibi_forget: 'Tôi nghĩ mình ở {r}…',
        alibi_saw_person: 'Tôi thấy {p} ở đó.',
        alibi_saw_none: 'Không thấy ai ở {r}.',
        alibi_route: 'Tôi đi qua {r} đến {r2}!',
        claim_innocent: 'Tôi là phi hành đoàn! Ở {r}!',
        claim_not_with: 'Không! Tôi KHÔNG đi với {p}!',
        deny: 'Không đúng! Tôi thật sự ở {r}!',
        deny_flee: 'Không chạy trốn! Tôi đi làm nhiệm vụ ở {r}!',
        deny_vent: 'Tôi không chui cống! Tôi ở {r}!',
        deny_room: 'Tôi không tới {r}! Tôi ở {r2}!',
        deny_pass_through: 'Tôi chỉ đi ngang {r} đến {r2}!',
        frame: '{p} cứ lảng vảng đáng ngờ quanh {r}!',
        claim_suspect: 'Tôi nghi {p}! ✕',
        claim_lying: '{p} nói mâu thuẫn! Nói dối à?',
        claim_saw_vent: 'Tôi thấy {p} chui cống hoặc ra tay!!',
        claim_defend: 'Tôi nghĩ {p} vô tội!',
        ask_where: '{p}, vừa nãy ở đâu?',
        ask_with: '{p}, đi với ai?',
        ask_saw: '{p}, có thấy ai không?',
        ask_evidence: 'Chưa có bằng chứng chống lại {p}!',
        ask_body_room: '{p} ở {r} gần hiện trường à?!',
        corroborate_body: 'Tôi cũng thấy {p} ở {r}! Đáng nghi!',
        corroborate_safe: 'Tôi cũng thấy {p} ở {r}, xa hiện trường.',
        corroborate_flee: 'Đúng! {p} chạy vào {r}!!',
        corroborate_dir_flee: 'Đúng! Thấy {p} ở {r} phía {d}!!',
        corroborate_dir_go: 'Đúng, thấy {p} ở {r} phía {d}!',
        counter_witness: 'Khoan! {p} lúc đó ở {r}!',
        counter_dir: '{p} ở phía ngược lại, tại {r}!',
        counter_visual: '{p} ở {r}, đâu làm nhiệm vụ hiện hình!',
        counter_vouch: 'Không, tôi có bằng chứng nghi {p}!',
        note_dir_flee: 'Ai ở {d} thấy {p} không?',
        note_dir_go: 'Rõ, {p} đi về {d}.',
        note_flee_to: 'Ai ở {r} thấy {p} không?',
        note_heading_to: 'Rõ, {p} đi tới {r}.',
        agree_suspect: 'Ừ, tôi cũng nghi {p}!',
        skip_suggest: 'Chưa đủ bằng chứng, bỏ qua nhé!',
        agree_skip: 'Đồng ý, skip lượt này!',
        disagree_skip: 'Không, {p} quá đáng nghi, vote đi!'
      }
    }),

    tl: makePack('fil-PH', 'fil-PH', {
      rooms: {
        upper_engine: 'Makina sa Taas', medbay: 'Klinika', cafeteria: 'Kainan', weapons: 'Sandatahan',
        reactor: 'Reaktor', security: 'Seguridad', electrical: 'Kuryente', admin: 'Admin',
        o2: 'Oksiheno', navigation: 'Nabigasyon', storage: 'Bodega', shields: 'Kalasag'
      },
      countries: {
        poland: 'Polonya', japan: 'Hapon', usa: 'Amerika', uk: 'Britanya', france: 'Pransya',
        germany: 'Alemanya', italy: 'Italya', sweden: 'Suwesya', spain: 'Espanya',
        brazil_ball: 'Brasil', swiss_ball: 'Suwisa', korea_ball: 'Korea',
        greece_ball: 'Gresya', turkey_ball: 'Turkiya', argentina_ball: 'Arhentina', portugal: 'Portugal'
      },
      dirs: { up: 'Hilaga (taas)', down: 'Timog (baba)', left: 'Kanluran (kaliwa)', right: 'Silangan (kanan)' },
      corridorFmt: 'daanan malapit sa {r}',
      tpl: {
        caller_body: 'Nakita ko si {p} na nakahandusay sa {loc}!',
        caller_emergency: 'Makinig lahat! Pinindot ko ang buton ng emerhensiya!',
        saw_kill: 'Emerhensiya! Nakita ko si {p} na umatake sa {r}!!',
        saw_vent: 'Nakita ko si {p} pumasok sa lagusan sa {r}!!',
        saw_flee: 'Nakita ko si {p} tumatakbo galing {r}!',
        saw_flee_to: 'Nakasalubong ko si {p} papunta sa {r}!',
        saw_heading_to: 'Nakita ko si {p} papunta sa {r}.',
        saw_at: 'Nakita ko si {p} sa {r}!',
        saw_visual: 'Gumawa si {p} ng malinaw na gawain sa {r}, ligtas! 〇',
        saw_dir_flee: 'Nakita ko si {p} tumatakbo pa-{d}!',
        saw_dir_go: 'Nakita ko si {p} papunta pa-{d}.',
        contradiction: 'Teka! Sabi ni {p} {r}, pero nakita siya ni {w} sa {r2}!',
        vouch_visual: 'Gumawa si {p} ng malinaw na gawain sa {r}, kakampi! 〇',
        vouch_partner: 'Kasama ko si {p} sa {r}, ligtas! 〇',
        vouch_same_room: 'Oo, nakita ko rin si {p} sa {r}!',
        vouch_route: 'Oo, nakasalubong ko si {p} sa {r}, tugma ang ruta!',
        vouch_defend: 'Teka! Kasama ko si {p} sa {r}!',
        vouch_thanks: 'Salamat! Gumagawa lang ako ng gawain!',
        alibi: 'Nasa {r} ako gumagawa ng gawain!',
        alibi_move: 'Galing ako sa {r} papunta sa {r2}!',
        alibi_with: 'Kasama ko si {p} sa {r}.',
        alibi_alone: 'Mag-isa lang ako sa {r}.',
        alibi_forget: 'Parang nasa {r} ako kanina…',
        alibi_saw_person: 'Nakita ko roon si {p}.',
        alibi_saw_none: 'Wala akong nakitang tao sa {r}.',
        alibi_route: 'Dumaan ako sa {r} papuntang {r2}!',
        claim_innocent: 'Kakampi ako! Nasa {r} ako kanina!',
        claim_not_with: 'Hindi! HINDI ko kasama si {p}!',
        deny: 'Mali! Nasa {r} talaga ako!',
        deny_flee: 'Hindi ako tumatakas! Nagmamadali lang ako sa {r}!',
        deny_vent: 'Hindi ako pumasok sa lagusan! Nasa {r} ako!',
        deny_room: 'Wala ako sa {r}! Nasa {r2} lang ako!',
        deny_pass_through: 'Dumaan lang ako sa {r} papuntang {r2}!',
        frame: 'Kahina-hinala ang kilos ni {p} malapit sa {r}!',
        claim_suspect: 'Mukhang kahina-hinala si {p}! ✕',
        claim_lying: 'Salungat ang sinabi ni {p}! Nagsisinungaling ka ba?',
        claim_saw_vent: 'Nakita ko si {p} sa lagusan o umatake!!',
        claim_defend: 'Sa tingin ko inosente si {p}!',
        ask_where: '{p}, nasaan ka kanina?',
        ask_with: '{p}, sino ang kasama mo?',
        ask_saw: '{p}, may nakita ka ba?',
        ask_evidence: 'Teka, nasaan ang patunay laban kay {p}?',
        ask_body_room: 'Nasa {r} si {p} malapit sa bangkay?!',
        corroborate_body: 'Nakita ko rin si {p} sa {r}! Kahina-hinala!',
        corroborate_safe: 'Nakita ko si {p} sa {r}, malayo sa lugar.',
        corroborate_flee: 'Totoo! Tumakbo si {p} sa {r}!!',
        corroborate_dir_flee: 'Oo! Nakita ko si {p} sa {r} pa-{d}!!',
        corroborate_dir_go: 'Oo, nakita ko si {p} sa {r} pa-{d}!',
        counter_witness: 'Teka! Nasa {r} si {p} noong oras na iyon!',
        counter_dir: 'Nasa kabilang dako si {p} sa {r}!',
        counter_visual: 'Teka! Nasa {r} si {p}, walang malinaw na gawain!',
        counter_vouch: 'Hindi, may patunay ako laban kay {p}!',
        note_dir_flee: 'May nakakita ba kay {p} sa {d}?',
        note_dir_go: 'Sige, papunta si {p} sa {d}.',
        note_flee_to: 'May nakakita ba kay {p} sa {r}?',
        note_heading_to: 'Sige, papunta si {p} sa {r}.',
        agree_suspect: 'Oo, duda rin ako kay {p}!',
        skip_suggest: 'Wala pang patunay, laktawan muna!',
        agree_skip: 'Sige, laktawan muna natin ngayon!',
        disagree_skip: 'Hindi, sobrang kahina-hinala si {p}! Bumoto na!'
      }
    }),

    ar: makePack('ar-SA', 'ar-SA', {
      rtl: true,
      rooms: {
        upper_engine: 'المحرك العلوي', medbay: 'العيادة', cafeteria: 'الكافتيريا', weapons: 'الأسلحة',
        reactor: 'المفاعل', security: 'الأمن', electrical: 'الكهرباء', admin: 'الإدارة',
        o2: 'الأكسجين', navigation: 'الملاحة', storage: 'المخزن', shields: 'الدروع'
      },
      countries: {
        poland: 'بولندا', japan: 'اليابان', usa: 'أمريكا', uk: 'بريطانيا', france: 'فرنسا',
        germany: 'ألمانيا', italy: 'إيطاليا', sweden: 'السويد', spain: 'إسبانيا',
        brazil_ball: 'البرازيل', swiss_ball: 'سويسرا', korea_ball: 'كوريا',
        greece_ball: 'اليونان', turkey_ball: 'تركيا', argentina_ball: 'الأرجنتين', portugal: 'البرتغال'
      },
      dirs: { up: 'الشمال (فوق)', down: 'الجنوب (تحت)', left: 'الغرب (يسار)', right: 'الشرق (يمين)' },
      corridorFmt: 'الممر قرب {r}',
      tpl: {
        caller_body: 'وجدت {p} ملقى في {loc}!',
        caller_emergency: 'اسمعوا جميعاً! ضغطت زر الطوارئ!',
        saw_kill: 'طارئ! رأيت {p} يهاجم في {r}!!',
        saw_vent: 'رأيت {p} يدخل الفتحة في {r}!!',
        saw_flee: 'رأيت {p} يهرب من {r}!',
        saw_flee_to: 'مررت بـ {p} وهو يركض نحو {r}!',
        saw_heading_to: 'رأيت {p} يتجه نحو {r}.',
        saw_at: 'رأيت {p} في {r}!',
        saw_visual: '{p} أنهى مهمة مرئية في {r}، بريء! 〇',
        saw_dir_flee: 'رأيت {p} يهرب نحو {d}!',
        saw_dir_go: 'رأيت {p} يتجه نحو {d}.',
        contradiction: 'لحظة! {p} قال {r} لكن {w} رآه في {r2}!',
        vouch_visual: '{p} قام بمهمة مرئية في {r}، آمن! 〇',
        vouch_partner: '{p} كان معي في {r}! 〇',
        vouch_same_room: 'نعم، رأيت {p} في {r} أيضاً!',
        vouch_route: 'نعم، قابلت {p} في {r}!',
        vouch_defend: 'انتظروا! {p} كان معي في {r}!',
        vouch_thanks: 'شكراً! كنت أنجز مهامي فقط!',
        alibi: 'كنت في {r} أنجز المهام!',
        alibi_move: 'انتقلت من {r} إلى {r2}!',
        alibi_with: 'كنت مع {p} في {r}.',
        alibi_alone: 'كنت وحدي في {r}.',
        alibi_forget: 'أعتقد أنني كنت في {r}…',
        alibi_saw_person: 'رأيت {p} هناك.',
        alibi_saw_none: 'لم أر أحداً في {r}.',
        alibi_route: 'مررت عبر {r} إلى {r2}!',
        claim_innocent: 'أنا بريء! كنت في {r}!',
        claim_not_with: 'كلا! لم أكن مع {p}!',
        deny: 'غير صحيح! كنت حقاً في {r}!',
        deny_flee: 'لم أهرب! كنت أركض لمهمة في {r}!',
        deny_vent: 'لم أستخدم الفتحة أبداً! كنت في {r}!',
        deny_room: 'لم أذهب إلى {r}! بقيت في {r2}!',
        deny_pass_through: 'مررت سريعاً عبر {r} نحو {r2}!',
        frame: '{p} كان يتصرف بريبية قرب {r}!',
        claim_suspect: 'أشك في {p}! ✕',
        claim_lying: 'كلام {p} متناقض! هل تكذب؟',
        claim_saw_vent: 'رأيت {p} يدخل الفتحة أو يهاجم!!',
        claim_defend: 'أعتقد أن {p} بريء!',
        ask_where: '{p}، أين كنت؟',
        ask_with: '{p}، مع من كنت؟',
        ask_saw: '{p}، هل رأيت أحداً؟',
        ask_evidence: 'لا يوجد دليل كافٍ ضد {p}!',
        ask_body_room: '{p} كان في {r} قرب الضحية؟!',
        corroborate_body: 'أنا أيضاً رأيت {p} في {r}! مريب!',
        corroborate_safe: 'رأيت {p} في {r} بعيداً عن الموقع.',
        corroborate_flee: 'نعم! رأيت {p} يركض إلى {r}!!',
        corroborate_dir_flee: 'نعم! رأيت {p} في {r} نحو {d}!!',
        corroborate_dir_go: 'نعم، رأيت {p} في {r} نحو {d}!',
        counter_witness: 'انتظر! {p} كان في {r}!',
        counter_dir: '{p} كان في الجهة المقابلة بـ {r}!',
        counter_visual: 'انتظر! {p} كان في {r} دون مهمة مرئية!',
        counter_vouch: 'لا، لدي دليل ضد {p}!',
        note_dir_flee: 'هل رآه أحد في {d}؟',
        note_dir_go: 'مفهوم، {p} ذهب نحو {d}.',
        note_flee_to: 'هل رأى أحد {p} في {r}؟',
        note_heading_to: 'مفهوم، {p} اتجه إلى {r}.',
        agree_suspect: 'نعم، أنا أيضاً أشك في {p}!',
        skip_suggest: 'لا دليل بعد، لنتخطى التصويت!',
        agree_skip: 'موافق، لنتخطى هذه الجولة!',
        disagree_skip: 'لا، {p} مريب جداً! لنصوت!'
      }
    }),

    ro: makePack('ro-RO', 'ro-RO', {
      rooms: {
        upper_engine: 'Motor sus', medbay: 'Infirmerie', cafeteria: 'Cantină', weapons: 'Arme',
        reactor: 'Reactor', security: 'Securitate', electrical: 'Electrică', admin: 'Admin',
        o2: 'Oxigen', navigation: 'Navigație', storage: 'Depozit', shields: 'Scuturi'
      },
      countries: {
        poland: 'Polonia', japan: 'Japonia', usa: 'SUA', uk: 'Britania', france: 'Franța',
        germany: 'Germania', italy: 'Italia', sweden: 'Suedia', spain: 'Spania',
        brazil_ball: 'Brazilia', swiss_ball: 'Elveția', korea_ball: 'Coreea',
        greece_ball: 'Grecia', turkey_ball: 'Turcia', argentina_ball: 'Argentina', portugal: 'Portugalia'
      },
      dirs: { up: 'nord (sus)', down: 'sud (jos)', left: 'vest (stânga)', right: 'est (dreapta)' },
      corridorFmt: 'hol lângă {r}',
      tpl: {
        caller_body: 'L-am găsit pe {p} în {loc}!',
        caller_emergency: 'Ascultați toți! Am apăsat butonul de urgență!',
        saw_kill: 'Urgență! L-am văzut pe {p} atacând în {r}!!',
        saw_vent: 'L-am văzut pe {p} intrând în vent în {r}!!',
        saw_flee: 'L-am văzut pe {p} fugind din {r}!',
        saw_flee_to: 'L-am întâlnit pe {p} fugind spre {r}!',
        saw_heading_to: 'L-am văzut pe {p} mergând spre {r}.',
        saw_at: 'L-am văzut pe {p} în {r}!',
        saw_visual: '{p} a făcut sarcină vizuală în {r}, sigur nevinovat! 〇',
        saw_dir_flee: 'L-am văzut pe {p} fugind spre {d}!',
        saw_dir_go: 'L-am văzut pe {p} mergând spre {d}.',
        contradiction: 'Stai! {p} zice {r}, dar {w} l-a văzut în {r2}!',
        vouch_visual: '{p} a făcut sarcină vizuală în {r}, e curat! 〇',
        vouch_partner: '{p} a fost cu mine în {r}! 〇',
        vouch_same_room: 'Da, și eu l-am văzut pe {p} în {r}!',
        vouch_route: 'Da, m-am întâlnit cu {p} în {r}, traseul se potrivește!',
        vouch_defend: 'Stați! {p} a fost cu mine în {r}!',
        vouch_thanks: 'Mulțumesc! Doar făceam sarcini!',
        alibi: 'Eram în {r} făcând sarcini!',
        alibi_move: 'Am mers din {r} în {r2}!',
        alibi_with: 'Eram cu {p} în {r}.',
        alibi_alone: 'Eram singur în {r}.',
        alibi_forget: 'Cred că eram în {r}…',
        alibi_saw_person: 'L-am văzut pe {p} acolo.',
        alibi_saw_none: 'N-am văzut pe nimeni în {r}.',
        alibi_route: 'Am trecut prin {r} spre {r2}!',
        claim_innocent: 'Sunt din echipaj! Eram în {r}!',
        claim_not_with: 'Nu! NU eram cu {p}!',
        deny: 'Greșit! Chiar eram în {r}!',
        deny_flee: 'Nu fugeam! Mă grăbeam la sarcină în {r}!',
        deny_vent: 'N-am intrat în vent! Eram în {r}!',
        deny_room: 'N-am fost în {r}! Am rămas în {r2}!',
        deny_pass_through: 'Doar am trecut prin {r} spre {r2}!',
        frame: '{p} se comporta suspect lângă {r}!',
        claim_suspect: 'Cred că {p} este suspect! ✕',
        claim_lying: '{p} se contrazice! Minte?',
        claim_saw_vent: 'L-am văzut pe {p} în vent sau atacând!!',
        claim_defend: 'Cred că {p} este nevinovat!',
        ask_where: '{p}, unde ai fost?',
        ask_with: '{p}, cu cine ai fost?',
        ask_saw: '{p}, ai văzut pe cineva?',
        ask_evidence: 'Stai, unde e dovada împotriva lui {p}?',
        ask_body_room: '{p} era în {r} lângă corp?!',
        corroborate_body: 'Și eu l-am văzut pe {p} în {r}! Suspect!',
        corroborate_safe: 'L-am văzut pe {p} în {r}, departe de loc.',
        corroborate_flee: 'Adevărat! {p} a fugit în {r}!!',
        corroborate_dir_flee: 'Da! L-am văzut pe {p} în {r} spre {d}!!',
        corroborate_dir_go: 'Da, l-am văzut pe {p} în {r} spre {d}!',
        counter_witness: 'Stai! {p} era atunci în {r}!',
        counter_dir: '{p} era pe partea opusă în {r}!',
        counter_visual: 'Stai! {p} era în {r}, fără sarcină vizuală!',
        counter_vouch: 'Nu, am dovezi împotriva lui {p}!',
        note_dir_flee: 'A văzut cineva pe {p} spre {d}?',
        note_dir_go: 'Înțeles, {p} a mers spre {d}.',
        note_flee_to: 'A văzut cineva pe {p} în {r}?',
        note_heading_to: 'Înțeles, {p} a mers în {r}.',
        agree_suspect: 'Da, și mie mi se pare suspect {p}!',
        skip_suggest: 'Fără dovezi încă, să trecem peste!',
        agree_skip: 'De acord, sărim runda asta!',
        disagree_skip: 'Nu, {p} e prea suspect! Hai să votăm!'
      }
    }),

    pa: makePack('pa-IN', 'hi-IN', {
      rooms: {
        upper_engine: 'ਉੱਪਰੀ ਇੰਜਣ', medbay: 'ਮੈਡੀਕਲ ਰੂਮ', cafeteria: 'ਕੈਫੇਟੇਰੀਆ', weapons: 'ਹਥਿਆਰ ਕਮਰਾ',
        reactor: 'ਰਿਐਕਟਰ', security: 'ਸੁਰੱਖਿਆ', electrical: 'ਬਿਜਲੀ ਕਮਰਾ', admin: 'ਪ੍ਰਸ਼ਾਸਨ',
        o2: 'ਆਕਸੀਜਨ', navigation: 'ਨੇਵੀਗੇਸ਼ਨ', storage: 'ਗੋਦਾਮ', shields: 'ਢਾਲਾਂ'
      },
      countries: {
        poland: 'ਪੋਲੈਂਡ', japan: 'ਜਾਪਾਨ', usa: 'ਅਮਰੀਕਾ', uk: 'ਬ੍ਰਿਟੇਨ', france: 'ਫਰਾਂਸ',
        germany: 'ਜਰਮਨੀ', italy: 'ਇਟਲੀ', sweden: 'ਸਵੀਡਨ', spain: 'ਸਪੇਨ',
        brazil_ball: 'ਬ੍ਰਾਜ਼ੀਲ', swiss_ball: 'ਸਵਿਟਜ਼ਰਲੈਂਡ', korea_ball: 'ਕੋਰੀਆ',
        greece_ball: 'ਗ੍ਰੀਸ', turkey_ball: 'ਤੁਰਕੀ', argentina_ball: 'ਅਰਜਨਟੀਨਾ', portugal: 'ਪੁਰਤਗਾਲ'
      },
      dirs: { up: 'ਉੱਤਰ (ਉੱਪਰ)', down: 'ਦੱਖਣ (ਹੇਠਾਂ)', left: 'ਪੱਛਮ (ਖੱਬੇ)', right: 'ਪੂਰਬ (ਸੱਜੇ)' },
      corridorFmt: '{r} ਦੇ ਨੇੜੇ ਗਲੀਆਰਾ',
      tpl: {
        caller_body: 'ਮੈਨੂੰ {p} {loc} ਵਿੱਚ ਮਿਲਿਆ!',
        caller_emergency: 'ਸਭ ਸੁਣੋ! ਮੈਂ ਐਮਰਜੈਂਸੀ ਬਟਨ ਦਬਾਇਆ!',
        saw_kill: 'ਐਮਰਜੈਂਸੀ! ਮੈਂ {p} ਨੂੰ {r} ਵਿੱਚ ਹਮਲਾ ਕਰਦੇ ਵੇਖਿਆ!!',
        saw_vent: 'ਮੈਂ {p} ਨੂੰ {r} ਵਿੱਚ ਵੈਂਟ ਜਾਂਦੇ ਵੇਖਿਆ!!',
        saw_flee: 'ਮੈਂ {p} ਨੂੰ {r} ਤੋਂ ਭੱਜਦੇ ਵੇਖਿਆ!',
        saw_flee_to: 'ਮੈਨੂੰ {p} {r} ਵੱਲ ਭੱਜਦਾ ਮਿਲਿਆ!',
        saw_heading_to: 'ਮੈਂ {p} ਨੂੰ {r} ਵੱਲ ਜਾਂਦੇ ਵੇਖਿਆ।',
        saw_at: 'ਮੈਂ {p} ਨੂੰ {r} ਵਿੱਚ ਵੇਖਿਆ!',
        saw_visual: '{p} ਨੇ {r} ਵਿੱਚ ਵਿਜ਼ੁਅਲ ਕੰਮ ਕੀਤਾ, ਸੁਰੱਖਿਅਤ ਹੈ! 〇',
        saw_dir_flee: 'ਮੈਂ {p} ਨੂੰ {d} ਵੱਲ ਭੱਜਦੇ ਵੇਖਿਆ!',
        saw_dir_go: 'ਮੈਂ {p} ਨੂੰ {d} ਵੱਲ ਜਾਂਦੇ ਵੇਖਿਆ।',
        contradiction: 'ਰੁਕੋ! {p} ਨੇ {r} ਕਿਹਾ, ਪਰ {w} ਨੇ {r2} ਵਿੱਚ ਵੇਖਿਆ!',
        vouch_visual: '{p} ਨੇ {r} ਵਿੱਚ ਵਿਜ਼ੁਅਲ ਕੰਮ ਕੀਤਾ, ਸਾਫ਼ ਹੈ! 〇',
        vouch_partner: '{p} ਮੇਰੇ ਨਾਲ {r} ਵਿੱਚ ਸੀ! 〇',
        vouch_same_room: 'ਹਾਂ, ਮੈਂ ਵੀ {p} ਨੂੰ {r} ਵਿੱਚ ਵੇਖਿਆ!',
        vouch_route: 'ਹਾਂ, ਮੈਂ {p} ਨੂੰ {r} ਵਿੱਚ ਮਿਲਿਆ, ਰਸਤਾ ਮੇਲ ਖਾਂਦਾ ਹੈ!',
        vouch_defend: 'ਰੁਕੋ! {p} ਮੇਰੇ ਨਾਲ {r} ਵਿੱਚ ਸੀ!',
        vouch_thanks: 'ਧੰਨਵਾਦ! ਮੈਂ ਸਿਰਫ਼ ਕੰਮ ਕਰ ਰਿਹਾ ਸੀ!',
        alibi: 'ਮੈਂ {r} ਵਿੱਚ ਕੰਮ ਕਰ ਰਿਹਾ ਸੀ!',
        alibi_move: 'ਮੈਂ {r} ਤੋਂ {r2} ਗਿਆ!',
        alibi_with: 'ਮੈਂ {p} ਨਾਲ {r} ਵਿੱਚ ਸੀ।',
        alibi_alone: 'ਮੈਂ {r} ਵਿੱਚ ਇਕੱਲਾ ਸੀ।',
        alibi_forget: 'ਮੈਨੂੰ ਲੱਗਦਾ ਹੈ ਮੈਂ {r} ਵਿੱਚ ਸੀ…',
        alibi_saw_person: 'ਮੈਂ ਉੱਥੇ {p} ਨੂੰ ਵੇਖਿਆ।',
        alibi_saw_none: 'ਮੈਂ {r} ਵਿੱਚ ਕਿਸੇ ਨੂੰ ਨਹੀਂ ਵੇਖਿਆ।',
        alibi_route: 'ਮੈਂ {r} ਰਾਹੀਂ {r2} ਗਿਆ!',
        claim_innocent: 'ਮੈਂ ਬੇਕਸੂਰ ਹਾਂ! ਮੈਂ {r} ਵਿੱਚ ਸੀ!',
        claim_not_with: 'ਨਹੀਂ! ਮੈਂ {p} ਨਾਲ ਨਹੀਂ ਸੀ!',
        deny: 'ਗਲਤ! ਮੈਂ ਸੱਚਮੁੱਚ {r} ਵਿੱਚ ਸੀ!',
        deny_flee: 'ਮੈਂ ਭੱਜ ਨਹੀਂ ਰਿਹਾ ਸੀ! {r} ਕੰਮ ਲਈ ਜਾ ਰਿਹਾ ਸੀ!',
        deny_vent: 'ਮੈਂ ਵੈਂਟ ਵਿੱਚ ਨਹੀਂ ਗਿਆ! ਮੈਂ {r} ਵਿੱਚ ਸੀ!',
        deny_room: 'ਮੈਂ {r} ਵਿੱਚ ਨਹੀਂ ਸੀ! ਮੈਂ {r2} ਵਿੱਚ ਸੀ!',
        deny_pass_through: 'ਮੈਂ ਸਿਰਫ਼ {r} ਰਾਹੀਂ {r2} ਗਿਆ!',
        frame: '{p} {r} ਦੇ ਨੇੜੇ ਸ਼ੱਕੀ ਘੁੰਮ ਰਿਹਾ ਸੀ!',
        claim_suspect: 'ਮੈਨੂੰ {p} ਸ਼ੱਕੀ ਲੱਗਦਾ ਹੈ! ✕',
        claim_lying: '{p} ਦੀ ਗੱਲ ਉਲਟ ਹੈ! ਕੀ ਝੂਠ ਬੋਲ ਰਿਹਾ ਹੈ?',
        claim_saw_vent: 'ਮੈਂ {p} ਨੂੰ ਵੈਂਟ ਵਿੱਚ ਜਾਂ ਹਮਲਾ ਕਰਦੇ ਵੇਖਿਆ!!',
        claim_defend: 'ਮੈਨੂੰ ਲੱਗਦਾ ਹੈ {p} ਬੇਕਸੂਰ ਹੈ!',
        ask_where: '{p}, ਤੂੰ ਕਿੱਥੇ ਸੀ?',
        ask_with: '{p}, ਤੂੰ ਕਿਸ ਦੇ ਨਾਲ ਸੀ?',
        ask_saw: '{p}, ਤੂੰ ਕਿਸੇ ਨੂੰ ਵੇਖਿਆ?',
        ask_evidence: 'ਰੁਕੋ, {p} ਦੇ ਖਿਲਾਫ਼ ਸਬੂਤ ਕੀ ਹੈ?',
        ask_body_room: 'ਕੀ {p} {r} ਵਿੱਚ ਲਾਸ਼ ਦੇ ਨੇੜੇ ਸੀ?!',
        corroborate_body: 'ਮੈਂ ਵੀ {p} ਨੂੰ {r} ਵਿੱਚ ਵੇਖਿਆ! ਸ਼ੱਕੀ ਹੈ!',
        corroborate_safe: 'ਮੈਂ {p} ਨੂੰ {r} ਵਿੱਚ ਵੇਖਿਆ, ਥਾਂ ਤੋਂ ਦੂਰ।',
        corroborate_flee: 'ਸੱਚ! {p} {r} ਵਿੱਚ ਭੱਜਿਆ!!',
        corroborate_dir_flee: 'ਹਾਂ! ਮੈਂ {p} ਨੂੰ {r} ਵਿੱਚ {d} ਵੱਲ ਵੇਖਿਆ!!',
        corroborate_dir_go: 'ਹਾਂ, ਮੈਂ {p} ਨੂੰ {r} ਵਿੱਚ {d} ਵੱਲ ਵੇਖਿਆ!',
        counter_witness: 'ਰੁਕੋ! {p} ਉਸ ਵੇਲੇ {r} ਵਿੱਚ ਸੀ!',
        counter_dir: '{p} ਉਲਟ ਪਾਸੇ {r} ਵਿੱਚ ਸੀ!',
        counter_visual: 'ਰੁਕੋ! {p} {r} ਵਿੱਚ ਸੀ, ਵਿਜ਼ੁਅਲ ਕੰਮ ਨਹੀਂ ਕੀਤਾ!',
        counter_vouch: 'ਨਹੀਂ, ਮੇਰੇ ਕੋਲ {p} ਦੇ ਖਿਲਾਫ਼ ਸਬੂਤ ਹੈ!',
        note_dir_flee: 'ਕੀ ਕਿਸੇ ਨੇ {d} ਵੱਲ {p} ਨੂੰ ਵੇਖਿਆ?',
        note_dir_go: 'ਠੀਕ ਹੈ, {p} {d} ਵੱਲ ਗਿਆ।',
        note_flee_to: 'ਕੀ ਕਿਸੇ ਨੇ {r} ਵਿੱਚ {p} ਨੂੰ ਵੇਖਿਆ?',
        note_heading_to: 'ਠੀਕ ਹੈ, {p} {r} ਵੱਲ ਗਿਆ।',
        agree_suspect: 'ਹਾਂ, ਮੈਨੂੰ ਵੀ {p} ਉੱਤੇ ਸ਼ੱਕ ਹੈ!',
        skip_suggest: 'ਹਾਲੇ ਸਬੂਤ ਨਹੀਂ, ਇਸ ਵਾਰ ਛੱਡ ਦਿਓ!',
        agree_skip: 'ਸਹਿਮਤ ਹਾਂ, ਇਹ ਰਾਊਂਡ ਛੱਡ ਦਿਓ!',
        disagree_skip: 'ਨਹੀਂ, {p} ਬਹੁਤ ਸ਼ੱਕੀ ਹੈ! ਵੋਟ ਪਾਈਏ!'
      }
    }),

    ur: makePack('ur-PK', 'ar-SA', {
      rtl: true,
      inherits: 'ar',
      corridorFmt: '{r} کے قریب راہداری',
      tpl: {
        caller_body: 'مجھے {p} {loc} میں ملا!',
        caller_emergency: 'سب سنیں! میں نے ایمرجنسی بٹن دبایا!',
        saw_vent: 'میں نے {p} کو {r} میں وینٹ میں جاتے دیکھا!!',
        alibi: 'میں {r} میں ٹاسک کر رہا تھا!',
        alibi_route: 'میں {r} سے ہو کر {r2} گیا!',
        claim_suspect: 'مجھے {p} مشکوک لگتا ہے! ✕',
        ask_where: '{p}، تم کہاں تھے؟',
        skip_suggest: 'ثبوت نہیں، ابھی اسکیپ کریں!'
      }
    }),

    tr: makePack('tr-TR', 'tr-TR', {
      rooms: {
        upper_engine: 'Üst Motor', medbay: 'Revir', cafeteria: 'Kafeterya', weapons: 'Silahlık',
        reactor: 'Reaktör', security: 'Güvenlik', electrical: 'Elektrik', admin: 'Yönetim',
        o2: 'O2', navigation: 'Navigasyon', storage: 'Depo', shields: 'Kalkanlar'
      },
      countries: {
        poland: 'Polonya', japan: 'Japonya', usa: 'ABD', uk: 'İngiltere', france: 'Fransa',
        germany: 'Almanya', italy: 'İtalya', sweden: 'İsveç', spain: 'İspanya',
        brazil_ball: 'Brezilya', swiss_ball: 'İsviçre', korea_ball: 'Kore',
        greece_ball: 'Yunanistan', turkey_ball: 'Türkiye', argentina_ball: 'Arjantin', portugal: 'Portekiz'
      },
      dirs: { up: 'kuzey (yukarı)', down: 'güney (aşağı)', left: 'batı (sol)', right: 'doğu (sağ)' },
      corridorFmt: '{r} yakınındaki koridor',
      tpl: {
        caller_body: '{p} kişisini {loc} içinde buldum!',
        caller_emergency: 'Herkes dinlesin! Acil butonuna bastım!',
        saw_kill: 'Acil! {r} odasında {p} saldırı yaptı!!',
        saw_vent: '{p} kişisini {r} menfezine girerken gördüm!!',
        saw_flee: '{p} kişisi {r} odasından hızla kaçtı!',
        saw_flee_to: '{p} ile {r} yönüne kaçarken karşılaştım!',
        saw_heading_to: '{p} kişisi {r} tarafına gidiyordu.',
        saw_at: '{p} kişisini {r} odasında gördüm!',
        saw_visual: '{p} {r} içinde görsel görev yaptı, masum! 〇',
        saw_dir_flee: '{p} {d} yönüne doğru kaçtı!',
        saw_dir_go: '{p} {d} yönüne gidiyordu.',
        contradiction: 'Durun! {p} {r} dedi ama {w} onu {r2} odasında gördü!',
        vouch_visual: '{p} {r} odasında görsel görev yaptı! 〇',
        vouch_partner: '{p} benimle {r} odasındaydı! 〇',
        vouch_same_room: 'Evet, ben de {p} kişisini {r} içinde gördüm!',
        vouch_route: 'Evet, {r} içinde {p} ile karşılaştım!',
        vouch_defend: 'Bekleyin! {p} benimle {r} odasındaydı!',
        vouch_thanks: 'Teşekkürler! Sadece görev yapıyordum!',
        alibi: '{r} odasında görev yapıyordum!',
        alibi_move: '{r} odasından {r2} odasına geçtim!',
        alibi_with: '{r} odasında {p} ile birlikteydim.',
        alibi_alone: '{r} odasında yalnızdım.',
        alibi_forget: 'Sanırım {r} odasındaydım…',
        alibi_saw_person: 'Orada {p} gördüm.',
        alibi_saw_none: '{r} odasında kimseyi görmedim.',
        alibi_route: '{r} üzerinden {r2} odasına gittim!',
        claim_innocent: 'Ben masumum! {r} odasındaydım!',
        claim_not_with: 'Hayır! {p} ile değildim!',
        deny: 'Yanlış! Gerçekten {r} odasındaydım!',
        deny_flee: 'Kaçmıyordum! {r} görevine gidiyordum!',
        deny_vent: 'Menfeze girmedim! {r} odasındaydım!',
        deny_room: '{r} odasına gitmedim! {r2} odasındaydım!',
        deny_pass_through: '{r} içinden geçip {r2} odasına gittim!',
        frame: '{p} {r} civarında çok şüpheli dolaşıyordu!',
        claim_suspect: '{p} bence çok şüpheli! ✕',
        claim_lying: '{p} çelişiyor! Yalan mı söylüyorsun?',
        claim_saw_vent: '{p} menfeze girdi ya da saldırdı!!',
        claim_defend: 'Bence {p} masum!',
        ask_where: '{p}, neredeydin?',
        ask_with: '{p}, kiminleydin?',
        ask_saw: '{p}, birini gördün mü?',
        ask_evidence: '{p} için henüz kanıt yok!',
        ask_body_room: '{p} olay yeri {r} odasındaymış?!',
        corroborate_body: 'Ben de {p} kişisini {r} içinde gördüm! Şüpheli!',
        corroborate_safe: '{p} kişisini {r} odasında gördüm, uzak!',
        corroborate_flee: 'Evet! {p} {r} içine koştu!!',
        corroborate_dir_flee: 'Evet! {d} yönündeki {r} odasında gördüm!!',
        corroborate_dir_go: 'Evet, {d} yönündeki {r} odasında gördüm!',
        counter_witness: 'Dur! {p} o sırada {r} odasındaydı!',
        counter_dir: 'Ama {p} ters taraftaki {r} odasındaydı!',
        counter_visual: 'Dur! {p} {r} odasındaydı, görsel görev yapmadı!',
        counter_vouch: 'Hayır, {p} için kanıtım var!',
        note_dir_flee: '{d} tarafında {p} gören var mı?',
        note_dir_go: 'Tamam, {p} {d} tarafına gitti.',
        note_flee_to: '{r} odasında {p} gören var mı?',
        note_heading_to: 'Tamam, {p} {r} tarafına gitti.',
        agree_suspect: 'Evet, ben de {p} kişisinden şüphelendim!',
        skip_suggest: 'Kanıt yok, pas geçelim!',
        agree_skip: 'Tamam, bu tur skip!',
        disagree_skip: 'Hayır, {p} çok şüpheli, oy verelim!'
      }
    }),

    ru: makePack('ru-RU', 'ru-RU', {
      rooms: {
        upper_engine: 'Верхний двигатель', medbay: 'Медотсек', cafeteria: 'Столовая', weapons: 'Оружейная',
        reactor: 'Реактор', security: 'Охрана', electrical: 'Электричество', admin: 'Управление',
        o2: 'Кислород', navigation: 'Навигация', storage: 'Склад', shields: 'Щиты'
      },
      countries: {
        poland: 'Польша', japan: 'Япония', usa: 'США', uk: 'Британия', france: 'Франция',
        germany: 'Германия', italy: 'Италия', sweden: 'Швеция', spain: 'Испания',
        brazil_ball: 'Бразилия', swiss_ball: 'Швейцария', korea_ball: 'Корея',
        greece_ball: 'Греция', turkey_ball: 'Турция', argentina_ball: 'Аргентина', portugal: 'Португалия'
      },
      dirs: { up: 'север (вверх)', down: 'юг (вниз)', left: 'запад (влево)', right: 'восток (вправо)' },
      corridorFmt: 'коридор у {r}',
      tpl: {
        caller_body: 'Я нашёл {p} в {loc}!',
        caller_emergency: 'Слушайте все! Я нажал кнопку!',
        saw_kill: 'Тревога! Я видел как {p} напал в {r}!!',
        saw_vent: 'Я видел как {p} прыгнул в люк в {r}!!',
        saw_flee: '{p} быстро убегал из {r}!',
        saw_flee_to: 'Я встретил {p}, он бежал к {r}!',
        saw_heading_to: 'Я видел, что {p} шёл к {r}.',
        saw_at: 'Я видел {p} в {r}!',
        saw_visual: '{p} сделал визуальное задание в {r}, чистый! 〇',
        saw_dir_flee: '{p} убегал на {d}!',
        saw_dir_go: '{p} шёл на {d}.',
        contradiction: 'Стоп! {p} говорит {r}, но {w} видел его в {r2}!',
        vouch_visual: '{p} делал визуальное задание в {r}! 〇',
        vouch_partner: '{p} был со мной в {r}! 〇',
        vouch_same_room: 'Да, я тоже видел {p} в {r}!',
        vouch_route: 'Да, я встретил {p} в {r}, маршрут совпадает!',
        vouch_defend: 'Подождите! {p} был со мной в {r}!',
        vouch_thanks: 'Спасибо! Я просто делал задания!',
        alibi: 'Я был в {r}, делал задания!',
        alibi_move: 'Я шёл из {r} в {r2}!',
        alibi_with: 'Я был с {p} в {r}.',
        alibi_alone: 'Я был один в {r}.',
        alibi_forget: 'Кажется, я был в {r}…',
        alibi_saw_person: 'Там видел {p}.',
        alibi_saw_none: 'В {r} никого не видел.',
        alibi_route: 'Я прошёл через {r} в {r2}!',
        claim_innocent: 'Я мирный! Был в {r}!',
        claim_not_with: 'Нет! Я НЕ был с {p}!',
        deny: 'Неправда! Я правда был в {r}!',
        deny_flee: 'Я не убегал! Шёл к заданию в {r}!',
        deny_vent: 'Я не лез в люк! Был в {r}!',
        deny_room: 'Меня не было в {r}! Был в {r2}!',
        deny_pass_through: 'Я просто прошёл через {r} в {r2}!',
        frame: '{p} подозрительно крутился у {r}!',
        claim_suspect: 'Я подозреваю {p}! ✕',
        claim_lying: '{p} противоречит сам себе!',
        claim_saw_vent: 'Я видел {p} в люке или при атаке!!',
        claim_defend: 'Я думаю {p} мирный!',
        ask_where: '{p}, где ты был?',
        ask_with: '{p}, с кем ты был?',
        ask_saw: '{p}, кого видел?',
        ask_evidence: 'Пока нет доказательств против {p}!',
        ask_body_room: '{p} был в {r} рядом с телом?!',
        corroborate_body: 'Я тоже видел {p} в {r}! Подозрительно!',
        corroborate_safe: 'Видел {p} в {r}, далеко от тела.',
        corroborate_flee: 'Да! {p} забежал в {r}!!',
        corroborate_dir_flee: 'Да! Видел {p} в {r} на {d}!!',
        corroborate_dir_go: 'Да, видел {p} в {r} на {d}!',
        counter_witness: 'Стоп! {p} тогда был в {r}!',
        counter_dir: '{p} был в обратной стороне, в {r}!',
        counter_visual: 'Стоп! {p} был в {r}, без визуального задания!',
        counter_vouch: 'Нет, у меня есть улики против {p}!',
        note_dir_flee: 'Кто-нибудь на {d} видел {p}?',
        note_dir_go: 'Ясно, {p} шёл на {d}.',
        note_flee_to: 'Кто-нибудь в {r} видел {p}?',
        note_heading_to: 'Ясно, {p} шёл в {r}.',
        agree_suspect: 'Да, {p} мне тоже подозрителен!',
        skip_suggest: 'Доказательств мало, пропустим!',
        agree_skip: 'Согласен, пока скип!',
        disagree_skip: 'Нет, {p} слишком подозрителен, голосуем!'
      }
    }),

    sc: makePack('it-IT', 'it-IT', {
      inherits: 'it',
      corridorFmt: 'passàgiu acanta a {r}',
      tpl: {
        caller_body: 'Apo agatadu a {p} in {loc}!',
        caller_emergency: 'Ascurtade! Apo incarcadu su butone!',
        alibi: 'Fia in {r} faghende sas tarefas!',
        alibi_route: 'So passadu dae {r} a {r2}!',
        claim_suspect: 'Mi paret suspetu {p}! ✕',
        skip_suggest: 'Sena proas, passemus!'
      }
    }),

    cs: makePack('cs-CZ', 'cs-CZ', {
      inherits: 'pl',
      rooms: {
        upper_engine: 'Horní motor', medbay: 'Ošetřovna', cafeteria: 'Jídelna', weapons: 'Zbrojnice',
        reactor: 'Reaktor', security: 'Ostraha', electrical: 'Elektrika', admin: 'Admin',
        o2: 'O2', navigation: 'Navigace', storage: 'Sklad', shields: 'Štíty'
      },
      corridorFmt: 'chodba u {r}',
      tpl: {
        caller_body: 'Našel jsem {p} v {loc}!',
        caller_emergency: 'Poslouchejte! Zmáčkl jsem tlačítko!',
        alibi: 'Byl jsem v {r} a dělal úkoly!',
        alibi_route: 'Šel jsem přes {r} do {r2}!',
        claim_suspect: 'Myslím, že {p} je podezřelý! ✕',
        ask_where: '{p}, kde jsi byl?',
        skip_suggest: 'Zatím bez důkazů, skip!'
      }
    }),

    sv: makePack('sv-SE', 'sv-SE', {
      rooms: {
        upper_engine: 'Övre motor', medbay: 'Sjukstuga', cafeteria: 'Matsal', weapons: 'Vapen',
        reactor: 'Reaktor', security: 'Säkerhet', electrical: 'Elrum', admin: 'Admin',
        o2: 'Syre', navigation: 'Navigering', storage: 'Lager', shields: 'Sköldar'
      },
      countries: {
        poland: 'Polen', japan: 'Japan', usa: 'USA', uk: 'Storbritannien', france: 'Frankrike',
        germany: 'Tyskland', italy: 'Italien', sweden: 'Sverige', spain: 'Spanien',
        brazil_ball: 'Brasilien', swiss_ball: 'Schweiz', korea_ball: 'Korea',
        greece_ball: 'Grekland', turkey_ball: 'Turkiet', argentina_ball: 'Argentina', portugal: 'Portugal'
      },
      dirs: { up: 'norr (upp)', down: 'söder (ner)', left: 'väster (vänster)', right: 'öster (höger)' },
      corridorFmt: 'korridor nära {r}',
      tpl: {
        caller_body: 'Jag hittade {p} i {loc}!',
        caller_emergency: 'Lyssna alla! Jag tryckte på nödknappen!',
        saw_kill: 'Nödläge! Jag såg {p} slå till i {r}!!',
        saw_vent: 'Jag såg {p} hoppa in i ventilen i {r}!!',
        saw_flee: 'Jag såg {p} springa från {r}!',
        saw_flee_to: 'Jag mötte {p} springande mot {r}!',
        saw_heading_to: 'Jag såg {p} gå mot {r}.',
        saw_at: 'Jag såg {p} i {r}!',
        saw_visual: '{p} gjorde visuell uppgift i {r}, säker! 〇',
        saw_dir_flee: 'Jag såg {p} fly åt {d}!',
        saw_dir_go: 'Jag såg {p} gå åt {d}.',
        contradiction: 'Vänta! {p} säger {r}, men {w} såg dem i {r2}!',
        vouch_visual: '{p} gjorde visuell uppgift i {r}, oskyldig! 〇',
        vouch_partner: '{p} var med mig i {r}! 〇',
        vouch_same_room: 'Ja, jag såg också {p} i {r}!',
        vouch_route: 'Ja, jag mötte {p} i {r}, rutten stämmer!',
        vouch_defend: 'Vänta! {p} var med mig i {r}!',
        vouch_thanks: 'Tack! Jag gjorde bara uppgifter!',
        alibi: 'Jag var i {r} och gjorde uppgifter!',
        alibi_move: 'Jag gick från {r} till {r2}!',
        alibi_with: 'Jag var med {p} i {r}.',
        alibi_alone: 'Jag var ensam i {r}.',
        alibi_forget: 'Jag tror jag var i {r}…',
        alibi_saw_person: 'Jag såg {p} där.',
        alibi_saw_none: 'Jag såg ingen i {r}.',
        alibi_route: 'Jag gick via {r} till {r2}!',
        claim_innocent: 'Jag är besättning! Jag var i {r}!',
        claim_not_with: 'Nej! Jag var INTE med {p}!',
        deny: 'Fel! Jag var faktiskt i {r}!',
        deny_flee: 'Jag flydde inte! Jag gick till en uppgift i {r}!',
        deny_vent: 'Jag använde inte ventilen! Jag var i {r}!',
        deny_room: 'Jag var inte i {r}! Jag stannade i {r2}!',
        deny_pass_through: 'Jag gick bara genom {r} mot {r2}!',
        frame: '{p} betedde sig misstänkt nära {r}!',
        claim_suspect: 'Jag misstänker {p}! ✕',
        claim_lying: '{p} säger emot sig själv! Ljuger du?',
        claim_saw_vent: 'Jag såg {p} i ventilen eller slå till!!',
        claim_defend: 'Jag tror {p} är oskyldig!',
        ask_where: '{p}, var var du?',
        ask_with: '{p}, vem var du med?',
        ask_saw: '{p}, såg du någon?',
        ask_evidence: 'Vänta, var är bevisen mot {p}?',
        ask_body_room: 'Var {p} i {r} nära kroppen?!',
        corroborate_body: 'Jag såg också {p} i {r}! Misstänkt!',
        corroborate_safe: 'Jag såg {p} i {r}, långt bort.',
        corroborate_flee: 'Sant! {p} sprang in i {r}!!',
        corroborate_dir_flee: 'Ja! Jag såg {p} i {r} åt {d}!!',
        corroborate_dir_go: 'Ja, jag såg {p} i {r} åt {d}!',
        counter_witness: 'Vänta! {p} var i {r} då!',
        counter_dir: '{p} var på motsatt sida i {r}!',
        counter_visual: 'Vänta! {p} var i {r}, ingen visuell uppgift!',
        counter_vouch: 'Nej, jag har bevis mot {p}!',
        note_dir_flee: 'Såg någon {p} åt {d}?',
        note_dir_go: 'Uppfattat, {p} gick åt {d}.',
        note_flee_to: 'Såg någon {p} i {r}?',
        note_heading_to: 'Uppfattat, {p} gick mot {r}.',
        agree_suspect: 'Ja, jag misstänker också {p}!',
        skip_suggest: 'Inga bevis än, vi hoppar över!',
        agree_skip: 'Håller med, vi hoppar över denna runda!',
        disagree_skip: 'Nej, {p} är för misstänkt! Vi röstar!'
      }
    }),

    da: makePack('da-DK', 'da-DK', {
      rooms: {
        upper_engine: 'Øvre motor', medbay: 'Sygeafdeling', cafeteria: 'Kantine', weapons: 'Våbenrum',
        reactor: 'Reaktor', security: 'Sikkerhed', electrical: 'Elrum', admin: 'Admin',
        o2: 'Ilt', navigation: 'Navigation', storage: 'Lager', shields: 'Skjolde'
      },
      countries: {
        poland: 'Polen', japan: 'Japan', usa: 'USA', uk: 'Storbritannien', france: 'Frankrig',
        germany: 'Tyskland', italy: 'Italien', sweden: 'Sverige', spain: 'Spanien',
        brazil_ball: 'Brasilien', swiss_ball: 'Schweiz', korea_ball: 'Korea',
        greece_ball: 'Grækenland', turkey_ball: 'Tyrkiet', argentina_ball: 'Argentina', portugal: 'Portugal'
      },
      dirs: { up: 'nord (op)', down: 'syd (ned)', left: 'vest (venstre)', right: 'øst (højre)' },
      corridorFmt: 'gang ved {r}',
      tpl: {
        caller_body: 'Jeg fandt {p} i {loc}!',
        caller_emergency: 'Hør her! Jeg trykkede på nødknappen!',
        saw_kill: 'Nødstilfælde! Jeg så {p} angribe i {r}!!',
        saw_vent: 'Jeg så {p} hoppe i ventilen i {r}!!',
        saw_flee: 'Jeg så {p} løbe væk fra {r}!',
        saw_flee_to: 'Jeg mødte {p} løbende mod {r}!',
        saw_heading_to: 'Jeg så {p} gå mod {r}.',
        saw_at: 'Jeg så {p} i {r}!',
        saw_visual: '{p} lavede en visuel opgave i {r}, sikker! 〇',
        saw_dir_flee: 'Jeg så {p} flygte mod {d}!',
        saw_dir_go: 'Jeg så {p} gå mod {d}.',
        contradiction: 'Vent lige! {p} siger {r}, men {w} så dem i {r2}!',
        vouch_visual: '{p} lavede en visuel opgave i {r}, uskyldig! 〇',
        vouch_partner: '{p} var sammen med mig i {r}! 〇',
        vouch_same_room: 'Ja, jeg så også {p} i {r}!',
        vouch_route: 'Ja, jeg mødte {p} i {r}, ruten passer!',
        vouch_defend: 'Vent! {p} var sammen med mig i {r}!',
        vouch_thanks: 'Tak! Jeg lavede bare opgaver!',
        alibi: 'Jeg var i {r} og lavede opgaver!',
        alibi_move: 'Jeg gik fra {r} til {r2}!',
        alibi_with: 'Jeg var sammen med {p} i {r}.',
        alibi_alone: 'Jeg var alene i {r}.',
        alibi_forget: 'Jeg tror, jeg var i {r}…',
        alibi_saw_person: 'Jeg så {p} der.',
        alibi_saw_none: 'Jeg så ingen i {r}.',
        alibi_route: 'Jeg gik gennem {r} til {r2}!',
        claim_innocent: 'Jeg er besætning! Jeg var i {r}!',
        claim_not_with: 'Nej! Jeg var IKKE sammen med {p}!',
        deny: 'Forkert! Jeg var faktisk i {r}!',
        deny_flee: 'Jeg flygtede ikke! Jeg skulle lave opgave i {r}!',
        deny_vent: 'Jeg brugte ikke ventilen! Jeg var i {r}!',
        deny_room: 'Jeg var ikke i {r}! Jeg blev i {r2}!',
        deny_pass_through: 'Jeg gik bare gennem {r} mod {r2}!',
        frame: '{p} opførte sig mistænkeligt nær {r}!',
        claim_suspect: 'Jeg synes, {p} er mistænkelig! ✕',
        claim_lying: '{p} modsiger sig selv! Lyver du?',
        claim_saw_vent: 'Jeg så {p} i ventilen eller angribe!!',
        claim_defend: 'Jeg tror, {p} er uskyldig!',
        ask_where: '{p}, hvor var du?',
        ask_with: '{p}, hvem var du sammen med?',
        ask_saw: '{p}, så du nogen?',
        ask_evidence: 'Vent, hvor er beviset mod {p}?',
        ask_body_room: 'Var {p} i {r} nær liget?!',
        corroborate_body: 'Jeg så også {p} i {r}! Mistænkeligt!',
        corroborate_safe: 'Jeg så {p} i {r}, langt væk.',
        corroborate_flee: 'Sandt! {p} løb ind i {r}!!',
        corroborate_dir_flee: 'Ja! Jeg så {p} i {r} mod {d}!!',
        corroborate_dir_go: 'Ja, jeg så {p} i {r} mod {d}!',
        counter_witness: 'Vent! {p} var i {r} dengang!',
        counter_dir: '{p} var på den modsatte side i {r}!',
        counter_visual: 'Vent! {p} var i {r}, uden visuel opgave!',
        counter_vouch: 'Nej, jeg har beviser mod {p}!',
        note_dir_flee: 'Så nogen {p} mod {d}?',
        note_dir_go: 'Forstået, {p} gik mod {d}.',
        note_flee_to: 'Så nogen {p} i {r}?',
        note_heading_to: 'Forstået, {p} gik til {r}.',
        agree_suspect: 'Ja, jeg mistænker også {p}!',
        skip_suggest: 'Ingen beviser endnu, lad os springe over!',
        agree_skip: 'Enig, lad os springe denne runde over!',
        disagree_skip: 'Nej, {p} er for mistænkelig! Lad os stemme!'
      }
    }),

    fi: makePack('fi-FI', 'fi-FI', {
      rooms: {
        upper_engine: 'Ylämoottori', medbay: 'Sairastupa', cafeteria: 'Ruokala', weapons: 'Asehuone',
        reactor: 'Reaktori', security: 'Valvonta', electrical: 'Sähkö', admin: 'Hallinto',
        o2: 'Happi', navigation: 'Navigaatio', storage: 'Varasto', shields: 'Kilvet'
      },
      countries: {
        poland: 'Puola', japan: 'Japani', usa: 'Yhdysvallat', uk: 'Britannia', france: 'Ranska',
        germany: 'Saksa', italy: 'Italia', sweden: 'Ruotsi', spain: 'Espanja',
        brazil_ball: 'Brasilia', swiss_ball: 'Sveitsi', korea_ball: 'Korea',
        greece_ball: 'Kreikka', turkey_ball: 'Turkki', argentina_ball: 'Argentiina', portugal: 'Portugali'
      },
      dirs: { up: 'pohjoinen (ylös)', down: 'etelä (alas)', left: 'länsi (vasen)', right: 'itä (oikea)' },
      corridorFmt: 'käytävä lähellä {r}',
      tpl: {
        caller_body: 'Löysin {p} paikasta {loc}!',
        caller_emergency: 'Kuunnelkaa! Painoin hätäpainiketta!',
        saw_kill: 'Hätätilanne! Näin {p} hyökkäävän paikassa {r}!!',
        saw_vent: 'Näin {p} menevän tuuletukseen paikassa {r}!!',
        saw_flee: 'Näin {p} pakenevan paikasta {r}!',
        saw_flee_to: 'Törmäsin {p}:hen juoksemassa kohti {r}!',
        saw_heading_to: 'Näin {p} menevän kohti {r}.',
        saw_at: 'Näin {p} paikassa {r}!',
        saw_visual: '{p} teki näkyvän tehtävän paikassa {r}, turvallinen! 〇',
        saw_dir_flee: 'Näin {p} pakenevan suuntaan {d}!',
        saw_dir_go: 'Näin {p} menevän suuntaan {d}.',
        contradiction: 'Hetkinen! {p} väitti {r}, mutta {w} näki hänet paikassa {r2}!',
        vouch_visual: '{p} teki näkyvän tehtävän paikassa {r}, puhdas! 〇',
        vouch_partner: '{p} oli kanssani paikassa {r}! 〇',
        vouch_same_room: 'Joo, näin minäkin {p} paikassa {r}!',
        vouch_route: 'Joo, kohtasin {p} paikassa {r}, reitti täsmää!',
        vouch_defend: 'Odota! {p} oli kanssani paikassa {r}!',
        vouch_thanks: 'Kiitos! Tein vain tehtäviä!',
        alibi: 'Olin paikassa {r} tekemässä tehtäviä!',
        alibi_move: 'Menin paikasta {r} paikkaan {r2}!',
        alibi_with: 'Olin {p}:n kanssa paikassa {r}.',
        alibi_alone: 'Olin yksin paikassa {r}.',
        alibi_forget: 'Taisin olla paikassa {r}…',
        alibi_saw_person: 'Näin siellä {p}:n.',
        alibi_saw_none: 'En nähnyt ketään paikassa {r}.',
        alibi_route: 'Menin {r} kautta paikkaan {r2}!',
        claim_innocent: 'Olen miehistöä! Olin paikassa {r}!',
        claim_not_with: 'En! EN ollut {p}:n kanssa!',
        deny: 'Väärin! Olin oikeasti paikassa {r}!',
        deny_flee: 'En paennut! Kiirehdin tehtävään paikkaan {r}!',
        deny_vent: 'En käyttänyt tuuletusta! Olin paikassa {r}!',
        deny_room: 'En ollut paikassa {r}! Pysyin paikassa {r2}!',
        deny_pass_through: 'Kuljin vain {r} kautta paikkaan {r2}!',
        frame: '{p} hiippaili epäilyttävästi lähellä {r}!',
        claim_suspect: 'Minusta {p} on epäilyttävä! ✕',
        claim_lying: '{p} puhuu ristiin! Valehteletko?',
        claim_saw_vent: 'Näin {p} tuuletuksessa tai hyökkäämässä!!',
        claim_defend: 'Minusta {p} on syytön!',
        ask_where: '{p}, missä olit?',
        ask_with: '{p}, kenen kanssa olit?',
        ask_saw: '{p}, näitkö ketään?',
        ask_evidence: 'Hetki, missä ovat todisteet {p}:tä vastaan?',
        ask_body_room: 'Oliko {p} paikassa {r} ruumiin lähellä?!',
        corroborate_body: 'Minäkin näin {p} paikassa {r}! Epäilyttävää!',
        corroborate_safe: 'Näin {p} paikassa {r}, kaukana paikasta.',
        corroborate_flee: 'Totta! {p} juoksi paikkaan {r}!!',
        corroborate_dir_flee: 'Kyllä! Näin {p} paikassa {r} suuntaan {d}!!',
        corroborate_dir_go: 'Kyllä, näin {p} paikassa {r} suuntaan {d}!',
        counter_witness: 'Hetki! {p} oli silloin paikassa {r}!',
        counter_dir: '{p} oli vastakkaisella puolella paikassa {r}!',
        counter_visual: 'Hetki! {p} oli paikassa {r}, ei näkyvää tehtävää!',
        counter_vouch: 'Ei, minulla on todisteita {p}:tä vastaan!',
        note_dir_flee: 'Näkikö kukaan {p}:tä suunnassa {d}?',
        note_dir_go: 'Selvä, {p} meni suuntaan {d}.',
        note_flee_to: 'Näkikö kukaan {p}:tä paikassa {r}?',
        note_heading_to: 'Selvä, {p} meni paikkaan {r}.',
        agree_suspect: 'Joo, minäkin epäilen {p}:tä!',
        skip_suggest: 'Ei todisteita vielä, ohitetaan!',
        agree_skip: 'Samaa mieltä, ohitetaan tämä kierros!',
        disagree_skip: 'Ei, {p} on liian epäilyttävä! Äänestetään!'
      }
    }),

    ca: makePack('ca-ES', 'es-ES', {
      inherits: 'es',
      corridorFmt: 'passadís prop de {r}',
      tpl: {
        caller_body: 'He trobat {p} a {loc}!',
        caller_emergency: 'Escolteu! He premut el botó!',
        alibi: 'Era a {r} fent tasques!',
        alibi_route: 'He passat per {r} cap a {r2}!',
        claim_suspect: 'Trobo {p} molt sospitós! ✕',
        ask_where: '{p}, on eres?',
        skip_suggest: 'Encara sense proves, passem!'
      }
    }),

    gl: makePack('gl-ES', 'es-ES', {
      inherits: 'es',
      corridorFmt: 'corredor preto de {r}',
      tpl: {
        caller_body: 'Atopei a {p} en {loc}!',
        caller_emergency: 'Escoitade! Preme o botón!',
        alibi: 'Estaba en {r} facendo tarefas!',
        alibi_route: 'Pasei por {r} ata {r2}!',
        claim_suspect: 'Penso que {p} é sospeitoso! ✕',
        ask_where: '{p}, onde estabas?',
        skip_suggest: 'Sen probas aínda, skip!'
      }
    }),

    eu: makePack('eu-ES', 'es-ES', {
      inherits: 'es',
      corridorFmt: '{r} ondoko pasilloa',
      tpl: {
        caller_body: '{p} aurkitu dut {loc} lekuan!',
        caller_emergency: 'Entzun denok! Botoia sakatu dut!',
        alibi: '{r} gelan nengoen lanak egiten!',
        alibi_route: '{r} igarota {r2} gelara joan naiz!',
        claim_suspect: '{p} susmagarria da! ✕',
        ask_where: '{p}, non zeunden?',
        skip_suggest: 'Frogarik gabe, saltatu!'
      }
    }),

    br_indig: makePack('pt-BR', 'pt-BR', {
      inherits: 'pt_br',
      corridorFmt: 'tapé {r} ypýpe',
      tpl: {
        caller_body: 'Ahecha {p} {loc} pe! (Tupi/Guarani)',
        caller_emergency: 'Pehendu! Amboty nútã!',
        alibi: 'Aiko {r} pe ajapo tembiapo!',
        claim_suspect: 'Aimoʼã {p} vai! ✕',
        skip_suggest: 'Ndorekói prueba, skip!'
      }
    }),

    sq: makePack('sq-AL', 'sq-AL', {
      rooms: {
        upper_engine: 'Motori i sipërm', medbay: 'Infermieria', cafeteria: 'Kafeteria', weapons: 'Armët',
        reactor: 'Reaktori', security: 'Siguria', electrical: 'Elektrika', admin: 'Admin',
        o2: 'Oksigjeni', navigation: 'Navigimi', storage: 'Depo', shields: 'Mburojat'
      },
      countries: {
        poland: 'Polonia', japan: 'Japonia', usa: 'SHBA', uk: 'Britania', france: 'Franca',
        germany: 'Gjermania', italy: 'Italia', sweden: 'Suedia', spain: 'Spanja',
        brazil_ball: 'Brazili', swiss_ball: 'Zvicra', korea_ball: 'Koreja',
        greece_ball: 'Greqia', turkey_ball: 'Turqia', argentina_ball: 'Argjentina', portugal: 'Portugalia'
      },
      dirs: { up: 'veri (lart)', down: 'jug (poshtë)', left: 'perëndim (majtas)', right: 'lindje (djathtas)' },
      corridorFmt: 'korridori pranë {r}',
      tpl: {
        caller_body: 'E gjeta {p} në {loc}!',
        caller_emergency: 'Dëgjoni! Shtypa butonin e urgjencës!',
        saw_kill: 'Urgjencë! Pashë {p} duke sulmuar në {r}!!',
        saw_vent: 'Pashë {p} duke hyrë në vent në {r}!!',
        saw_flee: 'Pashë {p} duke ikur nga {r}!',
        saw_flee_to: 'U përballa me {p} duke vrapuar drejt {r}!',
        saw_heading_to: 'Pashë {p} duke shkuar drejt {r}.',
        saw_at: 'Pashë {p} në {r}!',
        saw_visual: '{p} bëri detyrë pamore në {r}, i sigurt! 〇',
        saw_dir_flee: 'Pashë {p} duke ikur nga {d}!',
        saw_dir_go: 'Pashë {p} duke shkuar nga {d}.',
        contradiction: 'Prit! {p} thotë {r}, por {w} e pa në {r2}!',
        vouch_visual: '{p} bëri detyrë pamore në {r}, i pastër! 〇',
        vouch_partner: '{p} ishte me mua në {r}! 〇',
        vouch_same_room: 'Po, edhe unë e pashë {p} në {r}!',
        vouch_route: 'Po, e takova {p} në {r}, rruga përputhet!',
        vouch_defend: 'Prisni! {p} ishte me mua në {r}!',
        vouch_thanks: 'Faleminderit! Po bëja vetëm detyrat!',
        alibi: 'Isha në {r} duke bërë detyra!',
        alibi_move: 'Shkova nga {r} në {r2}!',
        alibi_with: 'Isha me {p} në {r}.',
        alibi_alone: 'Isha vetëm në {r}.',
        alibi_forget: 'Mendoj se isha në {r}…',
        alibi_saw_person: 'Pashë {p} atje.',
        alibi_saw_none: 'Nuk pashë askënd në {r}.',
        alibi_route: 'Kalova nga {r} te {r2}!',
        claim_innocent: 'Jam i pafajshëm! Isha në {r}!',
        claim_not_with: 'Jo! NUK isha me {p}!',
        deny: 'Gabim! Isha vërtet në {r}!',
        deny_flee: 'Nuk po ikja! Po nxitoja për detyrë në {r}!',
        deny_vent: 'Nuk hyra në vent! Isha në {r}!',
        deny_room: 'Nuk isha në {r}! Qëndrova në {r2}!',
        deny_pass_through: 'Vetëm kalova përmes {r} drejt {r2}!',
        frame: '{p} sillej në mënyrë të dyshimtë pranë {r}!',
        claim_suspect: 'Mendoj se {p} është i dyshimtë! ✕',
        claim_lying: '{p} po kundërshton veten! A po gënjen?',
        claim_saw_vent: 'Pashë {p} në vent ose duke sulmuar!!',
        claim_defend: 'Mendoj se {p} është i pafajshëm!',
        ask_where: '{p}, ku ishe?',
        ask_with: '{p}, me kë ishe?',
        ask_saw: '{p}, a pe ndonjërin?',
        ask_evidence: 'Prit, ku është prova kundër {p}?',
        ask_body_room: '{p} ishte në {r} pranë trupit?!',
        corroborate_body: 'Edhe unë e pashë {p} në {r}! E dyshimtë!',
        corroborate_safe: 'E pashë {p} në {r}, larg vendit.',
        corroborate_flee: 'Po! {p} vrapoi brenda {r}!!',
        corroborate_dir_flee: 'Po! E pashë {p} në {r} drejt {d}!!',
        corroborate_dir_go: 'Po, e pashë {p} në {r} drejt {d}!',
        counter_witness: 'Prit! {p} ishte atëherë në {r}!',
        counter_dir: '{p} ishte në anën tjetër në {r}!',
        counter_visual: 'Prit! {p} ishte në {r}, pa detyrë pamore!',
        counter_vouch: 'Jo, kam prova kundër {p}!',
        note_dir_flee: 'A e pa kush {p} nga {d}?',
        note_dir_go: 'Kuptova, {p} shkoi nga {d}.',
        note_flee_to: 'A e pa kush {p} në {r}?',
        note_heading_to: 'Kuptova, {p} shkoi në {r}.',
        agree_suspect: 'Po, edhe unë dyshoj tek {p}!',
        skip_suggest: 'Ende s’ka prova, le të kalojmë!',
        agree_skip: 'Dakord, ta kalojmë këtë raund!',
        disagree_skip: 'Jo, {p} është shumë i dyshimtë! Të votojmë!'
      }
    }),

    sh: makePack('hr-HR', 'hr-HR', {
      rooms: {
        upper_engine: 'Gornji motor', medbay: 'Ambulanta', cafeteria: 'Kantina', weapons: 'Oružarnica',
        reactor: 'Reaktor', security: 'Obezbeđenje', electrical: 'Elektrika', admin: 'Uprava',
        o2: 'Kiseonik', navigation: 'Navigacija', storage: 'Skladište', shields: 'Štitovi'
      },
      countries: {
        poland: 'Poljska', japan: 'Japan', usa: 'SAD', uk: 'Britanija', france: 'Francuska',
        germany: 'Nemačka', italy: 'Italija', sweden: 'Švedska', spain: 'Španija',
        brazil_ball: 'Brazil', swiss_ball: 'Švajcarska', korea_ball: 'Koreja',
        greece_ball: 'Grčka', turkey_ball: 'Turska', argentina_ball: 'Argentina', portugal: 'Portugal'
      },
      dirs: { up: 'sever (gore)', down: 'jug (dole)', left: 'zapad (levo)', right: 'istok (desno)' },
      corridorFmt: 'hodnik kod {r}',
      tpl: {
        caller_body: 'Našao sam {p} u {loc}!',
        caller_emergency: 'Slušajte! Pritisnuo sam dugme za uzbunu!',
        saw_kill: 'Uzbuna! Video sam {p} kako napada u {r}!!',
        saw_vent: 'Video sam {p} kako ulazi u vent u {r}!!',
        saw_flee: 'Video sam {p} kako beži iz {r}!',
        saw_flee_to: 'Sreo sam {p} kako trči prema {r}!',
        saw_heading_to: 'Video sam {p} kako ide prema {r}.',
        saw_at: 'Video sam {p} u {r}!',
        saw_visual: '{p} je uradio vizuelni zadatak u {r}, siguran je! 〇',
        saw_dir_flee: 'Video sam {p} kako beži na {d}!',
        saw_dir_go: 'Video sam {p} kako ide na {d}.',
        contradiction: 'Stani! {p} kaže {r}, ali {w} ga je video u {r2}!',
        vouch_visual: '{p} je radio vizuelni zadatak u {r}, čist je! 〇',
        vouch_partner: '{p} je bio sa mnom u {r}! 〇',
        vouch_same_room: 'Da, i ja sam video {p} u {r}!',
        vouch_route: 'Da, sreo sam {p} u {r}, ruta se poklapa!',
        vouch_defend: 'Čekajte! {p} je bio sa mnom u {r}!',
        vouch_thanks: 'Hvala! Samo sam radio zadatke!',
        alibi: 'Bio sam u {r} i radio zadatke!',
        alibi_move: 'Išao sam iz {r} u {r2}!',
        alibi_with: 'Bio sam sa {p} u {r}.',
        alibi_alone: 'Bio sam sam u {r}.',
        alibi_forget: 'Mislim da sam bio u {r}…',
        alibi_saw_person: 'Tamo sam video {p}.',
        alibi_saw_none: 'Nisam nikoga video u {r}.',
        alibi_route: 'Prošao sam kroz {r} do {r2}!',
        claim_innocent: 'Ja sam posada! Bio sam u {r}!',
        claim_not_with: 'Ne! NISAM bio sa {p}!',
        deny: 'Nije tačno! Stvarno sam bio u {r}!',
        deny_flee: 'Nisam bežao! Žurio sam na zadatak u {r}!',
        deny_vent: 'Nisam ulazio u vent! Bio sam u {r}!',
        deny_room: 'Nisam bio u {r}! Ostao sam u {r2}!',
        deny_pass_through: 'Samo sam prošao kroz {r} do {r2}!',
        frame: '{p} se sumnjivo vrzmao oko {r}!',
        claim_suspect: 'Mislim da je {p} sumnjiv! ✕',
        claim_lying: '{p} sam sebi protivreči! Laže li?',
        claim_saw_vent: 'Video sam {p} u ventu ili pri napadu!!',
        claim_defend: 'Mislim da je {p} nevin!',
        ask_where: '{p}, gde si bio?',
        ask_with: '{p}, s kim si bio?',
        ask_saw: '{p}, jesi li nekoga video?',
        ask_evidence: 'Čekaj, gde je dokaz protiv {p}?',
        ask_body_room: '{p} je bio u {r} blizu tela?!',
        corroborate_body: 'I ja sam video {p} u {r}! Sumnjivo!',
        corroborate_safe: 'Video sam {p} u {r}, daleko od tela.',
        corroborate_flee: 'Tačno! {p} je utrčao u {r}!!',
        corroborate_dir_flee: 'Da! Video sam {p} u {r} na {d}!!',
        corroborate_dir_go: 'Da, video sam {p} u {r} na {d}!',
        counter_witness: 'Stani! {p} je tada bio u {r}!',
        counter_dir: '{p} je bio na suprotnoj strani u {r}!',
        counter_visual: 'Stani! {p} je bio u {r}, bez vizuelnog zadatka!',
        counter_vouch: 'Ne, imam dokaze protiv {p}!',
        note_dir_flee: 'Je li neko na {d} video {p}?',
        note_dir_go: 'Jasno, {p} je otišao na {d}.',
        note_flee_to: 'Je li neko u {r} video {p}?',
        note_heading_to: 'Jasno, {p} je otišao u {r}.',
        agree_suspect: 'Da, i meni je {p} sumnjiv!',
        skip_suggest: 'Nema još dokaza, preskočimo!',
        agree_skip: 'Slažem se, preskočimo ovu rundu!',
        disagree_skip: 'Ne, {p} je previše sumnjiv! Glasajmo!'
      }
    }),

    rm: makePack('rm-CH', 'it-IT', {
      inherits: 'it',
      corridorFmt: 'corridor sper {r}',
      tpl: {
        caller_body: 'Jau hai chattà {p} en {loc}!',
        caller_emergency: 'Tadlai! Jau hai smatgà il buttun!',
        alibi: 'Jau era en {r} a far pensums!',
        alibi_route: 'Jau sun passà tras {r} en {r2}!',
        claim_suspect: 'Jau crai che {p} è suspectus! ✕',
        ask_where: '{p}, nua eras ti?',
        skip_suggest: 'Naginas provas, skip!'
      }
    }),

    th: makePack('th-TH', 'th-TH', {
      rooms: {
        upper_engine: 'ห้องเครื่องบน', medbay: 'ห้องพยาบาล', cafeteria: 'โรงอาหาร', weapons: 'ห้องอาวุธ',
        reactor: 'เตาปฏิกรณ์', security: 'ห้องกล้อง', electrical: 'ห้องไฟฟ้า', admin: 'ห้องแอดมิน',
        o2: 'ห้องออกซิเจน', navigation: 'ห้องนำร่อง', storage: 'ห้องเก็บของ', shields: 'ห้องเกราะ'
      },
      countries: {
        poland: 'โปแลนด์', japan: 'ญี่ปุ่น', usa: 'อเมริกา', uk: 'อังกฤษ', france: 'ฝรั่งเศส',
        germany: 'เยอรมนี', italy: 'อิตาลี', sweden: 'สวีเดน', spain: 'สเปน',
        brazil_ball: 'บราซิล', swiss_ball: 'สวิตเซอร์แลนด์', korea_ball: 'เกาหลี',
        greece_ball: 'กรีซ', turkey_ball: 'ตุรกี', argentina_ball: 'อาร์เจนตินา', portugal: 'โปรตุเกส'
      },
      dirs: { up: 'เหนือ(บน)', down: 'ใต้(ล่าง)', left: 'ตะวันตก(ซ้าย)', right: 'ตะวันออก(ขวา)' },
      corridorFmt: 'ทางเดินใกล้{r}',
      tpl: {
        caller_body: 'ฉันเจอ {p} ล้มอยู่ที่ {loc}!',
        caller_emergency: 'ทุกคนฟังนะ! ฉันกดปุ่มฉุกเฉิน!',
        saw_kill: 'ฉุกเฉิน! ฉันเห็น {p} โจมตีใน{r}!!',
        saw_vent: 'ฉันเห็น {p} มุดท่อใน{r}!!',
        saw_flee: 'ฉันเห็น {p} วิ่งหนีออกจาก{r}!',
        saw_flee_to: 'ฉันสวนกับ {p} วิ่งไปทาง{r}!',
        saw_heading_to: 'ฉันเห็น {p} เดินไปทาง{r}',
        saw_at: 'ฉันเห็น {p} อยู่ที่{r}!',
        saw_visual: '{p} ทำภารกิจยืนยันตัวที่{r} ปลอดภัยแน่นอน! 〇',
        saw_dir_flee: 'ฉันเห็น {p} วิ่งหนีไปทาง{d}!',
        saw_dir_go: 'ฉันเห็น {p} เดินไปทาง{d}',
        contradiction: 'เดี๋ยวก่อน! {p} บอกอยู่{r} แต่ {w} เห็นที่{r2}!',
        vouch_visual: '{p} ทำภารกิจยืนยันตัวที่{r} เป็นลูกเรือแน่! 〇',
        vouch_partner: '{p} อยู่กับฉันที่{r} ปลอดภัย! 〇',
        vouch_same_room: 'ใช่ ฉันก็เห็น {p} ที่{r} เหมือนกัน!',
        vouch_route: 'ใช่ ฉันสวนกับ {p} ที่{r} เส้นทางตรงกัน!',
        vouch_defend: 'เดี๋ยวก่อน! {p} อยู่กับฉันที่{r}!',
        vouch_thanks: 'ขอบคุณนะ! ฉันแค่ทำงานอยู่!',
        alibi: 'ฉันทำงานอยู่ที่{r}!',
        alibi_move: 'ฉันเดินจาก{r}ไป{r2}!',
        alibi_with: 'ฉันอยู่กับ {p} ที่{r}',
        alibi_alone: 'ฉันอยู่คนเดียวที่{r}',
        alibi_forget: 'ฉันคิดว่าฉันอยู่ที่{r}…',
        alibi_saw_person: 'ฉันเห็น {p} อยู่ตรงนั้น',
        alibi_saw_none: 'ไม่เห็นใครเลยที่{r}',
        alibi_route: 'ฉันเดินผ่าน{r}ไปที่{r2}!',
        claim_innocent: 'ฉันเป็นลูกเรือแน่นอน! ทำงานอยู่ที่{r}!',
        claim_not_with: 'ไม่จริง! ฉันไม่ได้อยู่กับ {p}!',
        deny: 'ไม่ใช่! ฉันอยู่ที่{r}จริงๆ!',
        deny_flee: 'ไม่ได้หนี! ฉันรีบไปทำงานที่{r}!',
        deny_vent: 'ฉันไม่ได้มุดท่อ! ฉันอยู่ที่{r}!',
        deny_room: 'ฉันไม่ได้ไป{r}! ฉันอยู่ที่{r2}!',
        deny_pass_through: 'ฉันแค่เดินผ่าน{r}ไป{r2}!',
        frame: '{p} เดินวนน่าสงสัยแถว{r}!',
        claim_suspect: 'ฉันสงสัย {p}! ✕',
        claim_lying: '{p} พูดขัดแย้งนะ! โกหกเหรอ?',
        claim_saw_vent: 'ฉันเห็น {p} มุดท่อหรือโจมตี!!',
        claim_defend: 'ฉันคิดว่า {p} บริสุทธิ์นะ!',
        ask_where: '{p} เมื่อกี้อยู่ไหน?',
        ask_with: '{p} อยู่กับใคร?',
        ask_saw: '{p} เห็นใครบ้างไหม?',
        ask_evidence: 'เดี๋ยว มีหลักฐานเอาผิด {p} หรือเปล่า?',
        ask_body_room: '{p} อยู่ที่{r}ใกล้จุดเกิดเหตุเหรอ?!',
        corroborate_body: 'ฉันก็เห็น {p} ที่{r}! น่าสงสัยมาก!',
        corroborate_safe: 'ฉันเห็น {p} ที่{r} ไกลจากจุดเกิดเหตุ',
        corroborate_flee: 'จริง! {p} วิ่งเข้าไปใน{r}!!',
        corroborate_dir_flee: 'ใช่! เห็น {p} ที่{r}ทาง{d}!!',
        corroborate_dir_go: 'ใช่ เห็น {p} ที่{r}ทาง{d}!',
        counter_witness: 'เดี๋ยว! ตอนนั้น {p} อยู่ที่{r}!',
        counter_dir: '{p} อยู่ฝั่งตรงข้ามที่{r}!',
        counter_visual: 'เดี๋ยว! {p} อยู่ที่{r} ไม่ได้ทำภารกิจยืนยันตัว!',
        counter_vouch: 'ไม่ ฉันมีหลักฐานสงสัย {p}!',
        note_dir_flee: 'มีใครทาง{d}เห็น {p} ไหม?',
        note_dir_go: 'รับทราบ {p} ไปทาง{d}',
        note_flee_to: 'มีใครที่{r}เห็น {p} วิ่งผ่านไหม?',
        note_heading_to: 'รับทราบ {p} ไปที่{r}',
        agree_suspect: 'ใช่ ฉันก็สงสัย {p} เหมือนกัน!',
        skip_suggest: 'ยังไม่มีหลักฐาน ข้ามก่อน!',
        agree_skip: 'ตกลง ข้ามรอบนี้!',
        disagree_skip: 'ไม่ {p} น่าสงสัยเกินไป โหวตเลย!'
      }
    }),

    el: makePack('el-GR', 'el-GR', {
      rooms: {
        upper_engine: 'Άνω Μηχανή', medbay: 'Ιατρείο', cafeteria: 'Καφετέρια', weapons: 'Όπλα',
        reactor: 'Αντιδραστήρας', security: 'Ασφάλεια', electrical: 'Ηλεκτρικά', admin: 'Διαχείριση',
        o2: 'Οξυγόνο', navigation: 'Πλοήγηση', storage: 'Αποθήκη', shields: 'Ασπίδες'
      },
      countries: {
        poland: 'Πολωνία', japan: 'Ιαπωνία', usa: 'ΗΠΑ', uk: 'Βρετανία', france: 'Γαλλία',
        germany: 'Γερμανία', italy: 'Ιταλία', sweden: 'Σουηδία', spain: 'Ισπανία',
        brazil_ball: 'Βραζιλία', swiss_ball: 'Ελβετία', korea_ball: 'Κορέα',
        greece_ball: 'Ελλάδα', turkey_ball: 'Τουρκία', argentina_ball: 'Αργεντινή', portugal: 'Πορτογαλία'
      },
      dirs: { up: 'βορρά (πάνω)', down: 'νότο (κάτω)', left: 'δύση (αριστερά)', right: 'ανατολή (δεξιά)' },
      corridorFmt: 'διάδρομος κοντά σε {r}',
      tpl: {
        caller_body: 'Βρήκα τον/την {p} στο {loc}!',
        caller_emergency: 'Ακούστε όλοι! Πάτησα το κουμπί έκτακτης ανάγκης!',
        saw_kill: 'Έκτακτη ανάγκη! Είδα {p} να επιτίθεται στο {r}!!',
        saw_vent: 'Είδα {p} να μπαίνει σε αεραγωγό στο {r}!!',
        saw_flee: 'Είδα {p} να τρέχει έξω από {r}!',
        saw_flee_to: 'Συνάντησα {p} να τρέχει προς {r}!',
        saw_heading_to: 'Είδα {p} να πηγαίνει προς {r}.',
        saw_at: 'Είδα {p} στο {r}!',
        saw_visual: 'Ο/Η {p} έκανε οπτική εργασία στο {r}, ασφαλής! 〇',
        saw_dir_flee: 'Είδα {p} να φεύγει τρέχοντας προς {d}!',
        saw_dir_go: 'Είδα {p} να πηγαίνει προς {d}.',
        contradiction: 'Περίμενε! {p} λέει {r}, αλλά {w} τον είδε στο {r2}!',
        vouch_visual: 'Ο/Η {p} έκανε οπτική εργασία στο {r}, αθώος! 〇',
        vouch_partner: 'Ο/Η {p} ήταν μαζί μου στο {r}! 〇',
        vouch_same_room: 'Ναι, είδα κι εγώ {p} στο {r}!',
        vouch_route: 'Ναι, συνάντησα {p} στο {r}, η διαδρομή ταιριάζει!',
        vouch_defend: 'Περιμένετε! Ο/Η {p} ήταν μαζί μου στο {r}!',
        vouch_thanks: 'Ευχαριστώ! Απλώς έκανα εργασίες!',
        alibi: 'Ήμουν στο {r} για εργασίες!',
        alibi_move: 'Πήγα από {r} στο {r2}!',
        alibi_with: 'Ήμουν με {p} στο {r}.',
        alibi_alone: 'Ήμουν μόνος στο {r}.',
        alibi_forget: 'Νομίζω ότι ήμουν στο {r}…',
        alibi_saw_person: 'Είδα εκεί τον/την {p}.',
        alibi_saw_none: 'Δεν είδα κανέναν στο {r}.',
        alibi_route: 'Πέρασα από {r} προς {r2}!',
        claim_innocent: 'Είμαι πλήρωμα! Ήμουν στο {r}!',
        claim_not_with: 'Όχι! ΔΕΝ ήμουν με {p}!',
        deny: 'Λάθος! Ήμουν όντως στο {r}!',
        deny_flee: 'Δεν έτρεχα να φύγω! Πήγαινα για εργασία στο {r}!',
        deny_vent: 'Δεν μπήκα σε αεραγωγό! Ήμουν στο {r}!',
        deny_room: 'Δεν ήμουν στο {r}! Έμεινα στο {r2}!',
        deny_pass_through: 'Απλώς πέρασα από {r} προς {r2}!',
        frame: 'Ο/Η {p} φερόταν ύποπτα κοντά στο {r}!',
        claim_suspect: 'Νομίζω πως {p} είναι ύποπτος! ✕',
        claim_lying: 'Ο/Η {p} αντιφάσκει! Λέει ψέματα;',
        claim_saw_vent: 'Είδα {p} σε αεραγωγό ή να επιτίθεται!!',
        claim_defend: 'Νομίζω ότι {p} είναι αθώος!',
        ask_where: '{p}, πού ήσουν;',
        ask_with: '{p}, με ποιον ήσουν;',
        ask_saw: '{p}, είδες κανέναν;',
        ask_evidence: 'Περίμενε, πού είναι η απόδειξη κατά του/της {p};',
        ask_body_room: 'Ο/Η {p} ήταν στο {r} κοντά στο σώμα;!',
        corroborate_body: 'Κι εγώ είδα {p} στο {r}! Πολύ ύποπτο!',
        corroborate_safe: 'Είδα {p} στο {r}, μακριά από το σημείο.',
        corroborate_flee: 'Ναι! Ο/Η {p} έτρεξε μέσα στο {r}!!',
        corroborate_dir_flee: 'Ναι! Είδα {p} στο {r} προς {d}!!',
        corroborate_dir_go: 'Ναι, είδα {p} στο {r} προς {d}!',
        counter_witness: 'Περίμενε! Ο/Η {p} ήταν τότε στο {r}!',
        counter_dir: 'Ο/Η {p} ήταν στην αντίθετη πλευρά στο {r}!',
        counter_visual: 'Περίμενε! Ο/Η {p} ήταν στο {r}, χωρίς οπτική εργασία!',
        counter_vouch: 'Όχι, έχω αποδείξεις κατά του/της {p}!',
        note_dir_flee: 'Είδε κανείς {p} προς {d};',
        note_dir_go: 'Κατανοητό, {p} πήγε προς {d}.',
        note_flee_to: 'Είδε κανείς {p} στο {r};',
        note_heading_to: 'Κατανοητό, {p} πήγε στο {r}.',
        agree_suspect: 'Ναι, κι εγώ υποπτεύομαι {p}!',
        skip_suggest: 'Χωρίς αποδείξεις, ας προσπεράσουμε!',
        agree_skip: 'Συμφωνώ, ας προσπεράσουμε αυτόν τον γύρο!',
        disagree_skip: 'Όχι, {p} είναι πολύ ύποπτος! Ας ψηφίσουμε!'
      }
    }),

    ku: makePack('ku-TR', 'tr-TR', {
      inherits: 'tr',
      corridorFmt: 'korîdora nêzîkî {r}',
      tpl: {
        caller_body: 'Min {p} li {loc} dît!',
        caller_emergency: 'Guh bidin! Min bişkok lêxist!',
        saw_vent: 'Min {p} di {r} de ket ventê dît!!',
        alibi: 'Ez li {r} bûm, min kar dikir!',
        alibi_route: 'Ez ji {r} derbas bûm çûm {r2}!',
        claim_suspect: 'Ez ji {p} şik dikim! ✕',
        ask_where: '{p}, tu li ku bûyî?',
        skip_suggest: 'Hê delîl tune, skip bikin!'
      }
    }),

    zza: makePack('tr-TR', 'tr-TR', {
      inherits: 'tr',
      corridorFmt: 'rayê nezdiyê {r}',
      tpl: {
        caller_body: 'Mi {p} {loc} de di!',
        caller_emergency: 'Goş bidê! Mi buton pêşna!',
        alibi: 'Ez {r} de bî, mi kar kerd!',
        claim_suspect: 'Ez {p} ra şik kena! ✕',
        skip_suggest: 'Delîl çin o, skip!'
      }
    }),

    balkan: makePack('hr-HR', 'hr-HR', {
      inherits: 'sh',
      tpl: {
        caller_body: 'Nađoh {p} u {loc}! (Balkanski)',
        alibi: 'Bio sam u {r} na zadatku!'
      }
    }),

    lzz: makePack('tr-TR', 'tr-TR', {
      inherits: 'tr',
      tpl: {
        caller_body: 'Ma {p} {loc}-şi bdziri!',
        caller_emergency: 'İskurit! Butoni gobçvi!',
        alibi: 'Ma {r}-şi vorti, dulya vikomti!',
        claim_suspect: '{p} şupheli ren! ✕',
        skip_suggest: 'Delili varon, skip!'
      }
    }),

    ady: makePack('ru-RU', 'ru-RU', {
      inherits: 'ru',
      corridorFmt: '{r} дэжь гъогу',
      tpl: {
        caller_body: 'Сэ {p} {loc}-м къыщызгъотыгъ!',
        caller_emergency: 'Шъукъедаӏу! Кнопкэм сытеуагъ!',
        alibi: 'Сэ {r}-м Iоф щысшӏагъ!',
        claim_suspect: '{p} щэнаут шӏошъ мэхъу! ✕',
        skip_suggest: 'Шъыпкъагъэ щыӏэп, skip!'
      }
    }),

    hy: makePack('hy-AM', 'ru-RU', {
      rooms: {
        upper_engine: 'Վերին շարժիչ', medbay: 'Բուժկետ', cafeteria: 'Ճաշարան', weapons: 'Զինանոց',
        reactor: 'Ռեակտոր', security: 'Անվտանգություն', electrical: 'Էլեկտրասենյակ', admin: 'Կառավարում',
        o2: 'Թթվածին', navigation: 'Նավիգացիա', storage: 'Պահեստ', shields: 'Վահաններ'
      },
      countries: {
        poland: 'Լեհաստան', japan: 'Ճապոնիա', usa: 'ԱՄՆ', uk: 'Բրիտանիա', france: 'Ֆրանսիա',
        germany: 'Գերմանիա', italy: 'Իտալիա', sweden: 'Շվեդիա', spain: 'Իսպանիա',
        brazil_ball: 'Բրազիլիա', swiss_ball: 'Շվեյցարիա', korea_ball: 'Կորեա',
        greece_ball: 'Հունաստան', turkey_ball: 'Թուրքիա', argentina_ball: 'Արգենտինա', portugal: 'Պորտուգալիա'
      },
      dirs: { up: 'հյուսիս (վերև)', down: 'հարավ (ներքև)', left: 'արևմուտք (ձախ)', right: 'արևելք (աջ)' },
      corridorFmt: 'միջանցք {r}-ի մոտ',
      tpl: {
        caller_body: 'Ես {p}-ին գտա {loc}-ում։',
        caller_emergency: 'Լսեք բոլորդ։ Ես սեղմեցի արտակարգ կոճակը։',
        saw_kill: 'Տագնապ։ Ես տեսա, որ {p}-ն հարձակվեց {r}-ում։',
        saw_vent: 'Տեսա՝ {p}-ն մտավ վենտ {r}-ում։',
        saw_flee: 'Տեսա՝ {p}-ն արագ փախչում էր {r}-ից։',
        saw_flee_to: 'Ես հանդիպեցի {p}-ին՝ {r} վազելիս։',
        saw_heading_to: 'Տեսա՝ {p}-ն գնում էր դեպի {r}։',
        saw_at: 'Ես տեսա {p}-ին {r}-ում։',
        saw_visual: '{p}-ն տեսանելի առաջադրանք արեց {r}-ում, անվտանգ է։ 〇',
        saw_dir_flee: 'Տեսա՝ {p}-ն փախչում էր {d} ուղղությամբ։',
        saw_dir_go: 'Տեսա՝ {p}-ն գնում էր {d} ուղղությամբ։',
        contradiction: 'Սպասեք։ {p}-ն ասաց {r}, բայց {w}-ը տեսավ նրան {r2}-ում։',
        vouch_visual: '{p}-ն տեսանելի առաջադրանք կատարեց {r}-ում, մաքուր է։ 〇',
        vouch_partner: '{p}-ն ինձ հետ էր {r}-ում, անվտանգ է։ 〇',
        vouch_same_room: 'Այո, ես էլ տեսա {p}-ին {r}-ում։',
        vouch_route: 'Այո, ես հանդիպեցի {p}-ին {r}-ում, ճանապարհը համընկնում է։',
        vouch_defend: 'Սպասեք։ {p}-ն ինձ հետ էր {r}-ում։',
        vouch_thanks: 'Շնորհակալություն։ Ես պարզապես առաջադրանք էի անում։',
        alibi: 'Ես {r}-ում էի՝ առաջադրանք էի անում։',
        alibi_move: 'Ես անցա {r}-ից դեպի {r2}։',
        alibi_with: 'Ես {p}-ի հետ էի {r}-ում։',
        alibi_alone: 'Ես մենակ էի {r}-ում։',
        alibi_forget: 'Կարծում եմ՝ {r}-ում էի…',
        alibi_saw_person: 'Այնտեղ տեսա {p}-ին։',
        alibi_saw_none: '{r}-ում ոչ մեկին չտեսա։',
        alibi_route: 'Անցա {r}-ով դեպի {r2}։',
        claim_innocent: 'Ես անմեղ եմ։ Ես {r}-ում էի։',
        claim_not_with: 'Ոչ։ Ես {p}-ի հետ չէի։',
        deny: 'Սխալ է։ Ես իրոք {r}-ում էի։',
        deny_flee: 'Ես չէի փախչում։ Գնում էի {r} առաջադրանքի համար։',
        deny_vent: 'Ես վենտ չեմ մտել։ Ես {r}-ում էի։',
        deny_room: 'Ես {r}-ում չեմ եղել։ Ես {r2}-ում էի։',
        deny_pass_through: 'Ես պարզապես անցա {r}-ով դեպի {r2}։',
        frame: '{p}-ն կասկածելի էր շրջում {r}-ի մոտ։',
        claim_suspect: 'Կասկածում եմ {p}-ին։ ✕',
        claim_lying: '{p}-ի խոսքերը հակասում են։ Ստո՞ւմ է։',
        claim_saw_vent: 'Ես տեսա {p}-ին վենտում կամ հարձակվելիս։',
        claim_defend: 'Կարծում եմ՝ {p}-ն անմեղ է։',
        ask_where: '{p}, որտե՞ղ էիր։',
        ask_with: '{p}, ու՞մ հետ էիր։',
        ask_saw: '{p}, մեկին տեսա՞ր։',
        ask_evidence: 'Սպասեք, ի՞նչ ապացույց կա {p}-ի դեմ։',
        ask_body_room: '{p}-ն {r}-ում է՞ր դիակի մոտ։',
        corroborate_body: 'Ես էլ տեսա {p}-ին {r}-ում։ Կասկածելի է։',
        corroborate_safe: 'Ես տեսա {p}-ին {r}-ում՝ դեպքից հեռու։',
        corroborate_flee: 'Այո։ {p}-ն վազեց դեպի {r}։',
        corroborate_dir_flee: 'Այո։ Տեսա {p}-ին {r}-ում՝ {d} կողմը։',
        corroborate_dir_go: 'Այո, տեսա {p}-ին {r}-ում՝ {d} կողմը։',
        counter_witness: 'Սպասեք։ {p}-ն այդ պահին {r}-ում էր։',
        counter_dir: 'Սպասեք։ {p}-ն հակառակ կողմում էր՝ {r}-ում։',
        counter_visual: 'Սպասեք։ {p}-ն {r}-ում էր՝ առանց տեսանելի առաջադրանքի։',
        counter_vouch: 'Ոչ, ես ապացույց ունեմ {p}-ի դեմ։',
        note_dir_flee: 'Որևէ մեկը {d} կողմում տեսա՞վ {p}-ին։',
        note_dir_go: 'Հասկացա, {p}-ն գնաց {d} կողմը։',
        note_flee_to: 'Որևէ մեկը {r}-ում տեսա՞վ {p}-ին։',
        note_heading_to: 'Հասկացա, {p}-ն գնաց դեպի {r}։',
        agree_suspect: 'Այո, ես էլ էի կասկածում {p}-ին։',
        skip_suggest: 'Ապացույց չկա, բաց թողնենք քվեարկությունը։',
        agree_skip: 'Համաձայն եմ, այս փուլը բաց թողնենք։',
        disagree_skip: 'Ոչ, {p}-ն չափազանց կասկածելի է, քվեարկենք։'
      }
    }),

    ar_indig: makePack('es-AR', 'es-ES', {
      inherits: 'es_ar',
      corridorFmt: 'ñan {r} ypyre',
      tpl: {
        caller_body: 'Ajuhu {p} {loc} pe! (Guaraní/Quechua)',
        caller_emergency: 'Pehendu! Amboty botón!',
        alibi: 'Aiko {r} pe ambaʼapo!',
        claim_suspect: '{p} oîvai! ✕',
        skip_suggest: 'Ndaipóri prueba, skip!'
      }
    }),

    yi: makePack('yi', 'de-DE', {
      rtl: true,
      inherits: 'de',
      corridorFmt: 'קאָרידאָר לעבן {r}',
      tpl: {
        caller_body: 'איך האָב געפֿונען {p} אין {loc}!',
        caller_emergency: 'הערט זיך צו! איך האָב געדריקט דעם קנעפּל!',
        saw_vent: 'איך האָב געזען {p} אַרייַן אין ווענט אין {r}!!',
        alibi: 'איך בין געווען אין {r} ביי אַרבעט!',
        alibi_route: 'איך בין דורך {r} קיין {r2}!',
        claim_suspect: '{p} זעט אויס פֿאַרדעכטיק! ✕',
        ask_where: '{p}, וווּ ביסטו געווען?',
        skip_suggest: 'נישטאָ קיין באַווייז, סקיפּ!'
      }
    })
  };

  function resolveField(langCode, field, subKey) {
    var code = langCode || 'en';
    var seen = {};
    while (code && !seen[code]) {
      seen[code] = true;
      var pk = LANG_PACKS[code];
      if (!pk) break;
      if (pk[field] && pk[field][subKey] !== undefined && pk[field][subKey] !== null) {
        return pk[field][subKey];
      }
      code = pk.inherits;
    }
    var en = LANG_PACKS.en;
    if (en && en[field] && en[field][subKey] !== undefined) return en[field][subKey];
    return null;
  }

  function resolveDirectProp(langCode, prop) {
    var code = langCode || 'en';
    var seen = {};
    while (code && !seen[code]) {
      seen[code] = true;
      var pk = LANG_PACKS[code];
      if (!pk) break;
      if (pk[prop] !== undefined && pk[prop] !== null) return pk[prop];
      code = pk.inherits;
    }
    return LANG_PACKS.en[prop] || null;
  }

  function getCountryTable(countryId) {
    return COUNTRY_LANGUAGE_TABLES[countryId] || [{ code: 'en', label: '英語', shortLabel: '英語', pct: 100 }];
  }

  function getLanguagePack(langCode) {
    var pk = LANG_PACKS[langCode] || LANG_PACKS.en;
    return pk;
  }

  function pickCountryLanguage(countryId, rng) {
    var tbl = getCountryTable(countryId);
    var r = (typeof rng === 'function') ? rng() : Math.random();
    if (r < 0) r = 0;
    if (r >= 1) r = 0.999999;
    var total = 0;
    var i;
    for (i = 0; i < tbl.length; i++) total += tbl[i].pct;
    var threshold = r * total;
    var acc = 0;
    var chosen = tbl[tbl.length - 1];
    for (i = 0; i < tbl.length; i++) {
      acc += tbl[i].pct;
      if (threshold < acc) {
        chosen = tbl[i];
        break;
      }
    }
    var pk = getLanguagePack(chosen.code);
    return {
      code: chosen.code,
      label: chosen.label,
      shortLabel: chosen.shortLabel || chosen.label,
      pct: chosen.pct,
      speechLang: pk.speechLang || 'en-US',
      fallbackSpeechLang: pk.fallbackSpeechLang || pk.speechLang || 'en-US',
      rtl: !!pk.rtl
    };
  }

  function getRoomName(langCode, roomId) {
    if (!roomId) return '';
    return resolveField(langCode, 'rooms', roomId) || BASE_ROOMS[roomId] || roomId;
  }

  function getCountryName(langCode, countryId) {
    if (!countryId) return '';
    return resolveField(langCode, 'countries', countryId) || BASE_COUNTRIES[countryId] || countryId;
  }

  function getDirectionName(langCode, dir) {
    if (!dir) return '';
    return resolveField(langCode, 'dirs', dir) || dir;
  }

  function lookupPlayerCountryId(state, pid) {
    if (!state || !pid) return null;
    if (state.playersById && state.playersById[pid]) return state.playersById[pid].countryId;
    if (state.players) {
      for (var i = 0; i < state.players.length; i++) {
        if (state.players[i].id === pid) return state.players[i].countryId;
      }
    }
    return null;
  }

  function formatUtterance(langCode, spec, state) {
    if (!spec || !spec.key) return '';
    var tmpl = resolveField(langCode, 'tpl', spec.key);
    if (!tmpl) return '';

    var pCountry = spec.countryId || lookupPlayerCountryId(state, spec.playerId || spec.targetId);
    var wCountry = spec.witnessCountryId || lookupPlayerCountryId(state, spec.witnessId);
    var pStr = pCountry ? getCountryName(langCode, pCountry) : '';
    var wStr = wCountry ? getCountryName(langCode, wCountry) : '';
    var rStr = spec.roomId ? getRoomName(langCode, spec.roomId) : '';
    var r2Str = spec.roomId2 ? getRoomName(langCode, spec.roomId2) : '';
    var dStr = spec.dir ? getDirectionName(langCode, spec.dir) : '';
    var locStr = rStr;

    if (spec.bodyInCorridor && spec.roomId) {
      var cFmt = resolveDirectProp(langCode, 'corridorFmt') || 'hallway near {r}';
      locStr = cFmt.replace(/\{r\}/g, rStr);
      if (spec.isBodySpot) rStr = locStr;
    }

    var isEn = (langCode === 'en' || langCode === 'en_gb');
    var locFallback = isEn ? 'here' : '';
    var roomFallback = isEn ? 'there' : '';
    var personFallback = isEn ? 'someone' : '';

    var out = tmpl
      .replace(/\{loc\}/g, locStr || rStr || locFallback)
      .replace(/\{r2\}/g, r2Str || rStr || roomFallback)
      .replace(/\{r\}/g, rStr || roomFallback)
      .replace(/\{p\}/g, pStr || personFallback)
      .replace(/\{w\}/g, wStr || personFallback)
      .replace(/\{d\}/g, dStr || '');

    // Ensure zero stray placeholders ever remain
    out = out.replace(/\{[a-z0-9_]+\}/gi, '').replace(/\s{2,}/g, ' ').trim();
    if (spec.sweating) out = '💦 ' + out;
    return out;
  }

  var api = {
    COUNTRY_LANGUAGE_TABLES: COUNTRY_LANGUAGE_TABLES,
    LANG_PACKS: LANG_PACKS,
    getCountryTable: getCountryTable,
    getLanguagePack: getLanguagePack,
    pickCountryLanguage: pickCountryLanguage,
    getRoomName: getRoomName,
    getCountryName: getCountryName,
    getDirectionName: getDirectionName,
    formatUtterance: formatUtterance
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.PBAmongLang = api;
})(typeof window !== 'undefined' ? window : globalThis);
