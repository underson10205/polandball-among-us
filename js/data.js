(function (root) {
  'use strict';

  var COUNTRIES = [
    {
      id: 'poland',
      name: 'ポーランド',
      kana: 'ポーランド',
      color: '#dc143c',
      emoji: '🇵🇱',
      tagline: '宇宙へ飛びたい主人公！',
      flavorLines: ['ポーランドは うちゅうに いけるんだ！', 'おそうじなら まかせて！']
    },
    {
      id: 'japan',
      name: '日本',
      kana: 'にほん',
      color: '#bc002d',
      emoji: '🇯🇵',
      tagline: 'まじめで礼儀正しいクルー',
      flavorLines: ['きっちり じゅんばんに 確認しよう。', 'ルールは まもるのが 一番だね。']
    },
    {
      id: 'usa',
      name: 'アメリカ',
      kana: 'アメリカ',
      color: '#3c3b6e',
      emoji: '🇺🇸',
      tagline: '勢いよく推理するリーダー肌',
      flavorLines: ['ヘイ！ みんな オレの 話をきけ！', 'フリーダムに 調査しようぜ！']
    },
    {
      id: 'uk',
      name: 'イギリス',
      kana: 'イギリス',
      color: '#012169',
      emoji: '🇬🇧',
      tagline: '紅茶片手の紳士探偵',
      flavorLines: ['おや、ちょっとした 矛盾ですな。', 'ティータイムの じゃまは しないでくれ。']
    },
    {
      id: 'france',
      name: 'フランス',
      kana: 'フランス',
      color: '#002395',
      emoji: '🇫🇷',
      tagline: 'おしゃれで鋭い観察眼',
      flavorLines: ['トレ・ビアン！ いい視点だね。', 'あわてず きれいに 推理しよう。']
    },
    {
      id: 'germany',
      name: 'ドイツ',
      kana: 'ドイツ',
      color: '#dd0000',
      emoji: '🇩🇪',
      tagline: '時間とアリバイに超きびしい',
      flavorLines: ['作業は けいかくどおり すすんでいる！', 'じこくの ズレは ゆるさないぞ。']
    },
    {
      id: 'italy',
      name: 'イタリア',
      kana: 'イタリア',
      color: '#009246',
      emoji: '🇮🇹',
      tagline: '陽気でジェスチャーたっぷり',
      flavorLines: ['マンマミーア！ びっくりしたよ！', 'カフェテリアの ピザが きになるな〜']
    },
    {
      id: 'sweden',
      name: 'スウェーデン',
      kana: 'スウェーデン',
      color: '#006aa7',
      emoji: '🇸🇪',
      tagline: 'DIYと配線修理の達人',
      flavorLines: ['くみたて作業なら ぼくの 得意分野！', 'シンプルに 整理して みよう。']
    },
    {
      id: 'spain',
      name: 'スペイン',
      kana: 'スペイン',
      color: '#aa151b',
      emoji: '🇪🇸',
      tagline: '情熱的に仲間を信じるタイプ',
      flavorLines: ['アミーゴ！ きっと だいじょうぶさ！', 'おちついて みんなで 考えよう！']
    },
    {
      id: 'brazil_ball',
      name: 'ブラジル',
      kana: 'ブラジル',
      color: '#009c3b',
      emoji: '🇧🇷',
      tagline: 'おしゃべり好きなムードメーカー',
      flavorLines: ['フフフ、おもしろくなって きたね！', 'みんな ニコニコ してたかな？']
    },
    {
      id: 'swiss_ball',
      name: 'スイス',
      kana: 'スイス',
      color: '#dc2626',
      emoji: '🇨🇭',
      tagline: '中立で冷静なチェック役',
      flavorLines: ['ぼくは ちゅうりつに 事実だけ 見るよ。', 'お医者さん役も まかせてね。']
    },
    {
      id: 'korea_ball',
      name: '韓国',
      kana: 'かんこく',
      color: '#0047a0',
      emoji: '🇰🇷',
      tagline: 'スピーディにタスクをこなす',
      flavorLines: ['パリパリ！ はやく タスク おわらせよう！', '監視カメラも みておくといいよ。']
    },
    {
      id: 'greece_ball',
      name: 'ギリシャ',
      kana: 'ギリシャ',
      color: '#0d5eaf',
      emoji: '🇬🇷',
      tagline: 'ロジック好きの哲学者タイプ',
      flavorLines: ['なぜ そう言えるのか 考えよう。', 'しょうこを ならべて みようか。']
    },
    {
      id: 'turkey_ball',
      name: 'トルコ',
      kana: 'トルコ',
      color: '#e30a17',
      emoji: '🇹🇷',
      tagline: '度胸があって頼れる仲間',
      flavorLines: ['おどろかないぞ、しっかり 見てるからな！', 'お茶でも のんで ひと休みしたいね。']
    },
    {
      id: 'argentina_ball',
      name: 'アルゼンチン',
      kana: 'アルゼンチン',
      color: '#75aadb',
      emoji: '🇦🇷',
      tagline: 'フットワーク軽い偵察役',
      flavorLines: ['あっちも こっちも 走りまわってたよ！', 'パスみたいに 情報を つなごう！']
    },
    {
      id: 'portugal',
      name: 'ポルトガル',
      kana: 'ポルトガル',
      color: '#006600',
      emoji: '🇵🇹',
      tagline: '大航海時代からのナビ担当',
      flavorLines: ['ナビゲーションの 星が きれいだよ。', '航路の チェックは バッチリさ！']
    },
    {
      id: 'china_ball',
      name: '中国',
      kana: 'ちゅうごく',
      color: '#de2910',
      emoji: '🇨🇳',
      tagline: '大国の貫禄でじっくり見守る',
      flavorLines: ['あせらず じっくり 見きわめよう。', 'ちゃんと 全部 見ていたよ！']
    },
    {
      id: 'russia',
      name: 'ロシア',
      kana: 'ロシア',
      color: '#0039a6',
      emoji: '🇷🇺',
      tagline: 'どっしり構えた頼れる大黒柱',
      flavorLines: ['さむさなんて へっちゃらだ！', 'どっしり かまえて 見張ってたぞ。']
    },
    {
      id: 'north_korea',
      name: '北朝鮮',
      kana: 'きたちょうせん',
      color: '#ed1c27',
      emoji: '🇰🇵',
      tagline: 'ミステリアスで鋭い観察派',
      flavorLines: ['うごきは ぜんぶ チェックしてるぞ。', 'かんたんには だまされないからな！']
    },
    {
      id: 'mexico_ball',
      name: 'メキシコ',
      kana: 'メキシコ',
      color: '#006847',
      emoji: '🇲🇽',
      tagline: '陽気で情熱的なムードメーカー',
      flavorLines: ['アミーゴ！みんなで 真相を 見つけよう！', 'にぎやかに 情報を もちよろうぜ！']
    },
    {
      id: 'canada_ball',
      name: 'カナダ',
      kana: 'カナダ',
      color: '#d80621',
      emoji: '🇨🇦',
      tagline: '礼儀正しくてみんなに優しい調整役',
      flavorLines: ['ごめんね、ちょっと 確認させてくれる？', 'メープルの ように 落ち着いて 考えよう！']
    },
    {
      id: 'egypt_ball',
      name: 'エジプト',
      kana: 'エジプト',
      color: '#ce1126',
      emoji: '🇪🇬',
      tagline: '古代の知恵で謎を解く考古学派',
      flavorLines: ['ピラミッドの ように しっかり 推理しよう！', '歴史の 目は ごまかせないよ！']
    },
    {
      id: 'saudi_ball',
      name: 'サウジアラビア',
      kana: 'サウジアラビア',
      color: '#006c35',
      emoji: '🇸🇦',
      tagline: '堂々として落ち着きのある大富豪',
      flavorLines: ['あわてず じっくり 真実を たしかめよう。', 'ちゃんと 目を 光らせていたよ！']
    },
    {
      id: 'iran_ball',
      name: 'イラン',
      kana: 'イラン',
      color: '#239f40',
      emoji: '🇮🇷',
      tagline: '鋭い観察眼を持つ戦略家',
      flavorLines: ['細かい ところまで しっかり 見ていたぞ。', '話の つじつまを よく 確認しよう！']
    },
    {
      id: 'mongolia_ball',
      name: 'モンゴル',
      kana: 'モンゴル',
      color: '#da2032',
      emoji: '🇲🇳',
      tagline: '広大な草原の記憶力を持つ遊牧探偵',
      flavorLines: ['大草原の ように 遠くまで 見通しているぞ！', '馬のように 素早く 真相を 追いかけよう！']
    },
    {
      id: 'palau_ball',
      name: 'パラオ',
      kana: 'パラオ',
      color: '#4aadd6',
      emoji: '🇵🇼',
      tagline: '青い海のように澄んだ目を持つ南国探偵',
      flavorLines: ['きれいな海のように 真実も すきとおってるよ！', '満月みたいに 怪しい動きを 照らし出そう！']
    },
    {
      id: 'uae_ball',
      name: 'アラブ首長国連邦',
      kana: 'アラブしゅちょうこくれんぽう',
      color: '#00732f',
      emoji: '🇦🇪',
      tagline: '未来都市の最新設備で推理する観察派',
      flavorLines: ['超高層ビルの上みたいに 全体が 見渡せてるぞ！', '最新データで 怪しい動きを 突き止めよう！']
    },
    {
      id: 'singapore_ball',
      name: 'シンガポール',
      kana: 'シンガポール',
      color: '#ef3340',
      emoji: '🇸🇬',
      tagline: 'ルール厳守で論理的な頭脳派トライアングル',
      flavorLines: ['ルールどおりに 証拠を しっかり 整理しよう！', 'マーライオンみたいに キリッと 見抜くよ！']
    },
    {
      id: 'philippines_ball',
      name: 'フィリピン',
      kana: 'フィリピン',
      color: '#0038a8',
      emoji: '🇵🇭',
      tagline: '太陽のように明るく鋭い南国の人気者',
      flavorLines: ['太陽みたいに 明るく 真相を てらすよ！', 'みんなで 話せば すぐに わかるはずさ！']
    },
    {
      id: 'finland_ball',
      name: 'フィンランド',
      kana: 'フィンランド',
      color: '#003580',
      emoji: '🇫🇮',
      tagline: '寡黙で冷静な北欧の観察派',
      flavorLines: ['……静かに ずっと 見ていた。', 'サウナより 冷静に 考えよう。']
    },
    {
      id: 'taiwan_ball',
      name: '台湾',
      kana: 'たいわん',
      color: '#fe0000',
      emoji: '🇹🇼',
      tagline: '夜市のように元気で機転のきく分析派',
      flavorLines: ['タピオカ飲みながら じっくり 推理しよう！', '細かいところまで しっかり 見てるよ！']
    },
    {
      id: 'norway_ball',
      name: 'ノルウェー',
      kana: 'ノルウェー',
      color: '#ba0c2f',
      emoji: '🇳🇴',
      tagline: 'フィヨルドのように穏やかで芯の強い北欧派',
      flavorLines: ['オーロラの下でも ちゃんと 証拠は 見逃さないよ！', '落ち着いて みんなの アリバイを 比べよう。']
    },
    {
      id: 'iceland_ball',
      name: 'アイスランド',
      kana: 'アイスランド',
      color: '#02529c',
      emoji: '🇮🇸',
      tagline: '氷と炎のようにクールで鋭い直感派',
      flavorLines: ['火山みたいに アツい 推理を 見せてあげるよ！', '静かな ときほど 怪しい 動きが わかるんだ。']
    },
    {
      id: 'netherlands_ball',
      name: 'オランダ',
      kana: 'オランダ',
      color: '#ae1c28',
      emoji: '🇳🇱',
      tagline: '風車のように手際よく動く実務派',
      flavorLines: ['チューリップ畑みたいに カラフルに 整理しよう！', 'ムダなく スパッと 真相に たどり着くよ！']
    },
    {
      id: 'belgium_ball',
      name: 'ベルギー',
      kana: 'ベルギー',
      color: '#facc15',
      emoji: '🇧🇪',
      tagline: 'ワッフルのように優しいまとめ役',
      flavorLines: ['みんなで 仲良く 話を 聞いてから 決めよう！', 'チョコみたいに 甘い ウソは 見抜いちゃうよ！']
    }
  ];

  var COUNTRY_MAP = {};
  for (var i = 0; i < COUNTRIES.length; i++) {
    COUNTRY_MAP[COUNTRIES[i].id] = COUNTRIES[i];
  }

  var PERSONALITIES = {
    detective: {
      id: 'detective',
      name: '名探偵タイプ',
      kana: 'めいたんてい',
      contradictionChance: 0.92,
      speakPriority: 1.3,
      voteThreshold: 2.6
    },
    cautious: {
      id: 'cautious',
      name: '慎重タイプ',
      kana: 'しんちょう',
      contradictionChance: 0.72,
      speakPriority: 0.9,
      voteThreshold: 3.5
    },
    forgetful: {
      id: 'forgetful',
      name: 'うっかりタイプ',
      kana: 'うっかり',
      contradictionChance: 0.55,
      speakPriority: 0.85,
      voteThreshold: 2.8
    },
    talkative: {
      id: 'talkative',
      name: 'おしゃべりタイプ',
      kana: 'おしゃべり',
      contradictionChance: 0.75,
      speakPriority: 1.4,
      voteThreshold: 2.2
    }
  };

  var PERSONALITY_IDS = ['detective', 'cautious', 'forgetful', 'talkative'];

  var DEFAULT_SETTINGS = {
    cpuCount: 9,
    totalPlayers: 10,
    impostorCount: 2,
    difficulty: 'normal', // 'easy' | 'normal' | 'hard'
    gracePeriodSec: 12,
    killCooldownSec: 19,
    meetingDiscussSec: 120,
    meetingVoteSec: 20,
    tasksPerCrew: 7,
    easyJapanese: false,
    languageMode: 'ja', // 'ja' | 'country'
    humanRoleMode: 'random', // 'random' | 'crew_only'
    confirmEjects: false,
    moveSpeed: 215
  };

  var TASKS = [
    { id: 'wiring', name: 'はいせん つなぎ', kana: 'はいせん つなぎ', roomPool: ['electrical', 'admin', 'navigation', 'storage'], visual: false, icon: '🔌' },
    { id: 'medscan', name: 'いむしつ スキャン', kana: 'からだ スキャン', roomPool: ['medbay'], visual: true, icon: '🩺' },
    { id: 'asteroids', name: 'いんせき うちおとし', kana: 'いんせき うち', roomPool: ['weapons'], visual: true, icon: '☄️' },
    { id: 'card_swipe', name: 'カード とうし', kana: 'カード ピッ', roomPool: ['admin'], visual: false, icon: '💳' },
    { id: 'trash', name: 'ゴミすて レバー', kana: 'ゴミすて', roomPool: ['cafeteria', 'o2', 'storage'], visual: false, icon: '🗑️' },
    { id: 'fuel', name: 'ねんりょう ほきゅう', kana: 'ねんりょう いれ', roomPool: ['upper_engine', 'shields'], visual: false, icon: '⛽' },
    { id: 'numbers', name: '1〜10 じゅんばん押し', kana: 'すうじ じゅんばん', roomPool: ['reactor', 'security'], visual: false, icon: '🔢' },
    { id: 'leaves', name: 'はっぱ おそうじ', kana: 'はっぱ そうじ', roomPool: ['o2'], visual: false, icon: '🍃' }
  ];

  var TASK_MAP = {};
  for (var t = 0; t < TASKS.length; t++) {
    TASK_MAP[TASKS[t].id] = TASKS[t];
  }

  var SABOTAGES = {
    lights: {
      id: 'lights',
      name: 'ていでん（くらい！）',
      kana: 'ていでん',
      roomId: 'electrical',
      urgent: false,
      timerSec: 0,
      icon: '💡'
    },
    reactor: {
      id: 'reactor',
      name: 'リアクター異常！',
      kana: 'リアクター ぴんち！',
      roomId: 'reactor',
      urgent: true,
      timerSec: 50,
      icon: '☢️'
    },
    o2: {
      id: 'o2',
      name: 'さんそ へってる！',
      kana: 'さんそ ぴんち！',
      roomId: 'o2',
      urgent: true,
      timerSec: 50,
      icon: '🫧'
    },
    doors: {
      id: 'doors',
      name: 'ドア へいさ',
      kana: 'ドア しめ',
      roomId: null,
      urgent: false,
      timerSec: 10,
      icon: '🚪'
    }
  };

  function getCountry(id) {
    return COUNTRY_MAP[id] || COUNTRIES[0];
  }

  function getCountryName(id, easyMode) {
    var c = getCountry(id);
    return easyMode ? c.kana : c.name;
  }

  function txt(easyMode, normalStr, easyStr) {
    return easyMode ? (easyStr || normalStr) : normalStr;
  }

  function cloneSettings(src) {
    var out = {};
    var k;
    for (k in DEFAULT_SETTINGS) {
      if (Object.prototype.hasOwnProperty.call(DEFAULT_SETTINGS, k)) {
        out[k] = DEFAULT_SETTINGS[k];
      }
    }
    if (src) {
      for (k in src) {
        if (Object.prototype.hasOwnProperty.call(src, k) && src[k] !== undefined) {
          out[k] = src[k];
        }
      }
    }
    return out;
  }

  var api = {
    COUNTRIES: COUNTRIES,
    COUNTRY_MAP: COUNTRY_MAP,
    PERSONALITIES: PERSONALITIES,
    PERSONALITY_IDS: PERSONALITY_IDS,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    TASKS: TASKS,
    TASK_MAP: TASK_MAP,
    SABOTAGES: SABOTAGES,
    getCountry: getCountry,
    getCountryName: getCountryName,
    txt: txt,
    cloneSettings: cloneSettings
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.PBAmongData = api;
})(typeof window !== 'undefined' ? window : globalThis);
