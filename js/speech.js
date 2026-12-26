// Character-distinct Multilingual Web Speech API Synthesizer (No external app required, iOS/iPad Safari & ES2019 safe)
// Includes script-aware voice matching, Arabic/non-Latin phonetic transliteration fallback, Katakana fallback, and runtime error retry.
(function (root) {
  'use strict';

  var VOICE_PROFILES = {
    poland: { pitch: 1.32, rate: 1.56, voiceSlot: 0 },
    japan: { pitch: 1.12, rate: 1.50, voiceSlot: 1 },
    usa: { pitch: 0.78, rate: 1.62, voiceSlot: 2 },
    uk: { pitch: 0.88, rate: 1.40, voiceSlot: 3 },
    france: { pitch: 1.24, rate: 1.46, voiceSlot: 4 },
    germany: { pitch: 0.72, rate: 1.54, voiceSlot: 5 },
    italy: { pitch: 1.20, rate: 1.68, voiceSlot: 6 },
    sweden: { pitch: 1.02, rate: 1.45, voiceSlot: 7 },
    spain: { pitch: 1.16, rate: 1.64, voiceSlot: 0 },
    brazil_ball: { pitch: 1.38, rate: 1.66, voiceSlot: 1 },
    swiss_ball: { pitch: 0.96, rate: 1.42, voiceSlot: 2 },
    korea_ball: { pitch: 1.28, rate: 1.70, voiceSlot: 3 },
    greece_ball: { pitch: 0.82, rate: 1.38, voiceSlot: 4 },
    turkey_ball: { pitch: 0.68, rate: 1.52, voiceSlot: 5 },
    argentina_ball: { pitch: 1.08, rate: 1.62, voiceSlot: 6 },
    portugal: { pitch: 1.44, rate: 1.54, voiceSlot: 7 },
    china_ball: { pitch: 0.92, rate: 1.48, voiceSlot: 0 },
    russia: { pitch: 0.64, rate: 1.38, voiceSlot: 1 },
    north_korea: { pitch: 0.84, rate: 1.60, voiceSlot: 2 },
    mexico_ball: { pitch: 1.18, rate: 1.66, voiceSlot: 3 },
    canada_ball: { pitch: 0.98, rate: 1.44, voiceSlot: 4 },
    egypt_ball: { pitch: 0.90, rate: 1.50, voiceSlot: 5 },
    saudi_ball: { pitch: 0.76, rate: 1.42, voiceSlot: 6 },
    iran_ball: { pitch: 1.06, rate: 1.56, voiceSlot: 7 },
    mongolia_ball: { pitch: 0.74, rate: 1.48, voiceSlot: 0 },
    palau_ball: { pitch: 1.26, rate: 1.54, voiceSlot: 1 },
    uae_ball: { pitch: 0.86, rate: 1.46, voiceSlot: 2 },
    singapore_ball: { pitch: 1.30, rate: 1.58, voiceSlot: 3 },
    philippines_ball: { pitch: 1.22, rate: 1.60, voiceSlot: 4 },
    finland_ball: { pitch: 0.70, rate: 1.40, voiceSlot: 5 },
    taiwan_ball: { pitch: 1.24, rate: 1.56, voiceSlot: 6 },
    norway_ball: { pitch: 0.84, rate: 1.44, voiceSlot: 7 },
    iceland_ball: { pitch: 0.94, rate: 1.48, voiceSlot: 0 },
    netherlands_ball: { pitch: 1.04, rate: 1.58, voiceSlot: 1 },
    belgium_ball: { pitch: 1.14, rate: 1.50, voiceSlot: 2 }
  };

  var VOICE_NAME_HINTS = {
    ar: /arabic|العربية|majed|maged|tarik|laila|hamed|zariyah|naayf|salma|shakir/i,
    fa: /persian|farsi|فارسی/i,
    ur: /urdu|اردو/i,
    ps: /pashto|پښتو|latifa|gul\s*nawaz/i,
    ml: /malayalam|മലയാളം|sobhana|midhun/i,
    ta: /tamil|தமிழ்|pallavi|valluvar|vani/i,
    ms: /malay|melayu|yasmin|osman/i,
    uk: /ukrain|україн|ostap|polina/i,
    et: /eston|eesti|anu|kert/i,
    fil: /filipino|tagalog|blessica|angelo/i,
    mn: /mongol|монгол/i,
    kk: /kazakh|қазақ/i,
    nb: /norweg|bokm[aå]l|norsk|pernille|finn|nora|iselin/i,
    nn: /nynorsk|norweg|norsk/i,
    is: /iceland|íslensk|gudrun|gunnar|dora|karl/i,
    lt: /lithuan|lietuvi|ona|leonas/i,
    nl: /dutch|nederland|colette|fenna|maarten|xander|claire|ellen/i
  };

  var SCRIPT_COMPAT = {
    arabic: ['ar', 'fa', 'ur', 'ps'],
    hebrew: ['he', 'iw', 'yi'],
    devanagari: ['hi', 'ne', 'mr'],
    bengali: ['bn'],
    gurmukhi: ['pa'],
    malayalam: ['ml'],
    tamil: ['ta'],
    cyrillic: ['ru', 'uk', 'bg', 'sr', 'be', 'kk', 'tt', 'ba', 'ce', 'cv', 'av', 'kbd', 'mn', 'xal', 'bua', 'tyv'],
    greek: ['el'],
    armenian: ['hy'],
    thai: ['th'],
    hangul: ['ko'],
    han: ['zh', 'yue', 'nan', 'hak', 'ja'],
    ja: ['ja']
  };

  var PERSO_ARABIC_NORM_RE = /[پچژگکیہٹڈڑںےھټڅځډړږښګڼېۍۀ\u200C]/;
  var PERSO_ARABIC_NORM_MAP = {
    'پ': 'ب',
    'چ': 'ج',
    'ژ': 'ز',
    'گ': 'ك',
    'ک': 'ك',
    'ی': 'ي',
    'ہ': 'ه',
    'ے': 'ي',
    'ٹ': 'ت',
    'ڈ': 'د',
    'ڑ': 'ر',
    'ں': 'ن',
    'ھ': 'ه',
    'ټ': 'ت',
    'څ': 'س',
    'ځ': 'ز',
    'ډ': 'د',
    'ړ': 'ر',
    'ږ': 'ز',
    'ښ': 'ش',
    'ګ': 'ك',
    'ڼ': 'ن',
    'ې': 'ي',
    'ۍ': 'ي',
    'ۀ': 'ه',
    '\u200C': ' '
  };

  // Dedicated phonetic map covering Arabic (ar), Egyptian Arabic (ar_eg), plus common Persian/Urdu tokens
  var ARABIC_PHONETIC_MAP = {
    // Rooms
    'المحرك': 'al-muharrik',
    'العلوي': 'al-ulwi',
    'العيادة': 'al-iyada',
    'الكافتيريا': 'al-kafitiriya',
    'الأسلحة': 'al-asliha',
    'المفاعل': 'al-mufaail',
    'الأمن': 'al-amn',
    'الكهرباء': 'al-kahraba',
    'الإدارة': 'al-idara',
    'الأكسجين': 'al-oksijeen',
    'الملاحة': 'al-milaha',
    'المخزن': 'al-makhzan',
    'الدروع': 'ad-duroo',
    // Countries
    'بولندا': 'bolanda',
    'اليابان': 'al-yaban',
    'أمريكا': 'amreeka',
    'بريطانيا': 'britaniya',
    'فرنسا': 'faransa',
    'ألمانيا': 'almaniya',
    'إيطاليا': 'eetaliya',
    'السويد': 'as-suweed',
    'إسبانيا': 'isbaniya',
    'البرازيل': 'al-barazeel',
    'سويسرا': 'suweesra',
    'كوريا': 'kooriya',
    'اليونان': 'al-yoonan',
    'تركيا': 'turkiya',
    'الأرجنتين': 'al-arjanteen',
    'البرتغال': 'al-burtughal',
    'الصين': 'as-seen',
    'روسيا': 'roosiya',
    'الشمالية': 'ash-shamaliyya',
    'المكسيك': 'al-mikseek',
    'كندا': 'kanada',
    'مصر': 'masr',
    'السعودية': 'as-suudiyya',
    'إيران': 'eeran',
    // Directions & corridor
    'الشمال': 'ash-shamal',
    'فوق': 'fawq',
    'الجنوب': 'al-janoob',
    'تحت': 'taht',
    'الغرب': 'al-gharb',
    'يسار': 'yasar',
    'الشرق': 'ash-sharq',
    'يمين': 'yameen',
    'الممر': 'al-mamarr',
    'قرب': 'qurb',
    // Core Arabic (ar) utterance tokens
    'وجدت': 'wajadtu',
    'ملقى': 'mulqan',
    'في': 'fee',
    'اسمعوا': 'ismaoo',
    'جميعاً': 'jameean',
    'جميعا': 'jameean',
    'ضغطت': 'daghattu',
    'زر': 'zirr',
    'الطوارئ': 'at-tawari',
    'طارئ': 'tari',
    'رأيت': 'ra-aytu',
    'يهاجم': 'yuhajim',
    'يدخل': 'yadkhul',
    'الفتحة': 'al-fatha',
    'يهرب': 'yahrub',
    'من': 'min',
    'مررت': 'marartu',
    'بـ': 'bi',
    'وهو': 'wa huwa',
    'يركض': 'yarkud',
    'نحو': 'nahwa',
    'يتجه': 'yattajih',
    'أنهى': 'anha',
    'مهمة': 'muhimma',
    'مرئية': 'mar-iyya',
    'بريء': 'baree',
    'لحظة': 'lahza',
    'قال': 'qala',
    'لكن': 'lakin',
    'رآه': 'ra-ahu',
    'قام': 'qama',
    'بمهمة': 'bi-muhimma',
    'آمن': 'aamin',
    'كان': 'kana',
    'معي': 'ma-ee',
    'نعم': 'naam',
    'أيضاً': 'aydan',
    'ايضا': 'aydan',
    'قابلت': 'qabaltu',
    'انتظروا': 'intaziroo',
    'شكراً': 'shukran',
    'شكرا': 'shukran',
    'كنت': 'kuntu',
    'أنجز': 'unjiz',
    'مهامي': 'mahami',
    'فقط': 'faqat',
    'المهام': 'al-maham',
    'انتقلت': 'intaqaltu',
    'إلى': 'ila',
    'مع': 'maa',
    'وحدي': 'wahdi',
    'أعتقد': 'ataqid',
    'أنني': 'annani',
    'هناك': 'hunaka',
    'لم': 'lam',
    'أر': 'ara',
    'أحداً': 'ahadan',
    'احدا': 'ahadan',
    'عبر': 'abra',
    'أنا': 'ana',
    'كلا': 'kalla',
    'أكن': 'akun',
    'غير': 'ghayr',
    'صحيح': 'saheeh',
    'حقاً': 'haqqan',
    'حقا': 'haqqan',
    'أهرب': 'ahrub',
    'أركض': 'arkud',
    'لمهمة': 'li-muhimma',
    'أستخدم': 'astakhdim',
    'أبداً': 'abadan',
    'ابدا': 'abadan',
    'أذهب': 'adh-hab',
    'بقيت': 'baqeetu',
    'سريعاً': 'sarian',
    'سريعا': 'sarian',
    'يتصرف': 'yatasarraf',
    'بريبية': 'bi-reeba',
    'أشك': 'ashukku',
    'كلام': 'kalam',
    'متناقض': 'mutanaqid',
    'هل': 'hal',
    'تكذب': 'takdhib',
    'أو': 'aw',
    'أن': 'anna',
    'أين': 'ayna',
    'يوجد': 'yoojad',
    'دليل': 'daleel',
    'كافٍ': 'kafin',
    'كاف': 'kafin',
    'ضد': 'didd',
    'الضحية': 'ad-dahiyya',
    'مريب': 'mureeb',
    'بعيداً': 'baeedan',
    'بعيدا': 'baeedan',
    'عن': 'an',
    'الموقع': 'al-mawqi',
    'انتظر': 'intazir',
    'الجهة': 'al-jiha',
    'المقابلة': 'al-muqabila',
    'دون': 'doon',
    'لا': 'laa',
    'لدي': 'ladayya',
    'أحد': 'ahad',
    'مفهوم': 'mafhoom',
    'ذهب': 'dhahaba',
    'رأى': 'ra-a',
    'اتجه': 'ittajaha',
    'بعد': 'baad',
    'لنتخطى': 'li-natakhatta',
    'التصويت': 'at-tasweet',
    'موافق': 'muwafiq',
    'هذه': 'hadhihi',
    'الجولة': 'al-jawla',
    'جداً': 'jiddan',
    'جدا': 'jiddan',
    'لنصوت': 'li-nusawwit',
    // Egyptian Arabic (ar_eg) tokens
    'يا': 'ya',
    'جماعة': 'gamaa',
    'لقيت': 'laeet',
    'شباب': 'shabab',
    'دوست': 'dost',
    'على': 'ala',
    'زرار': 'zurar',
    'بخلص': 'bakhallas',
    'شغلي': 'shoghli',
    'بصراحة': 'bisaraha',
    'شكله': 'shaklo',
    'أوي': 'awi',
    'فين': 'feen',
    'مفيش': 'mafeesh',
    'لسه': 'lissa',
    'يلا': 'yalla',
    'نعدّي': 'naaddi',
    'نعدي': 'naaddi',
    'الدور': 'ad-dor',
    // High-frequency Persian (fa/glk/mzn) & Urdu (ur) tokens
    'در': 'dar',
    'را': 'ra',
    'دیدم': 'deedam',
    'بودم': 'boodam',
    'بله': 'bale',
    'نه': 'na',
    'مشکوک': 'mashkook',
    'صبر': 'sabr',
    'کنید': 'koneed',
    'همه': 'hame',
    'گوش': 'goosh',
    'به': 'be',
    'سمت': 'samt',
    'دریچه': 'dareeche',
    'فرار': 'farar',
    'کجا': 'koja',
    'بودی': 'boodi',
    'من': 'man',
    'با': 'ba',
    'میں': 'main',
    'تھا': 'tha',
    'مجھے': 'mujhe',
    'ہاں': 'haan',
    'نہیں': 'naheen',
    'رکو': 'ruko',
    'کہاں': 'kahan',
    'ملا': 'mila'
  };

  var ARABIC_LETTERS = {
    'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'aa', 'ٱ': 'a', 'ء': '', 'ؤ': 'o', 'ئ': 'i',
    'ب': 'b', 'پ': 'p', 'ت': 't', 'ث': 'th', 'ج': 'j', 'چ': 'ch', 'ح': 'h', 'خ': 'kh',
    'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'ژ': 'zh', 'س': 's', 'ش': 'sh', 'ص': 's',
    'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k',
    'ک': 'k', 'گ': 'g', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ں': 'n', 'ه': 'h', 'ہ': 'h',
    'ھ': 'h', 'ة': 'a', 'و': 'oo', 'ي': 'ee', 'ی': 'ee', 'ى': 'a', 'ے': 'e',
    'ٹ': 't', 'ڈ': 'd', 'ڑ': 'r',
    'ټ': 't', 'څ': 'ts', 'ځ': 'dz', 'ډ': 'd', 'ړ': 'r', 'ږ': 'zh',
    'ښ': 'sh', 'ګ': 'g', 'ڼ': 'n', 'ې': 'e', 'ۍ': 'ay', 'ۀ': 'e'
  };

  var HEBREW_LETTERS = {
    'א': 'a', 'ב': 'b', 'ג': 'g', 'ד': 'd', 'ה': 'h', 'ו': 'u', 'ז': 'z', 'ח': 'kh',
    'ט': 't', 'י': 'i', 'כ': 'kh', 'ך': 'kh', 'ל': 'l', 'מ': 'm', 'ם': 'm', 'נ': 'n',
    'ן': 'n', 'ס': 's', 'ע': 'e', 'פ': 'f', 'ף': 'f', 'צ': 'ts', 'ץ': 'ts', 'ק': 'k',
    'ר': 'r', 'ש': 'sh', 'ת': 't', 'װ': 'v', 'ױ': 'oy', 'ײ': 'ey'
  };

  var DEVANAGARI_VOWELS = {
    'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo', 'ऋ': 'ri',
    'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऑ': 'o'
  };
  var DEVANAGARI_MATRAS = {
    'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri',
    'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o'
  };
  var DEVANAGARI_CONS = {
    'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng',
    'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny',
    'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
    'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
    'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
    'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
    'क़': 'q', 'ख़': 'kh', 'ग़': 'gh', 'ज़': 'z', 'ड़': 'r', 'ढ़': 'rh', 'फ़': 'f',
    'ळ': 'l'
  };

  var BENGALI_VOWELS = {
    'অ': 'o', 'আ': 'aa', 'ই': 'i', 'ঈ': 'ee', 'উ': 'u', 'ঊ': 'oo', 'ঋ': 'ri',
    'এ': 'e', 'ঐ': 'oi', 'ও': 'o', 'ঔ': 'ou'
  };
  var BENGALI_MATRAS = {
    'া': 'aa', 'ি': 'i', 'ী': 'ee', 'ু': 'u', 'ূ': 'oo', 'ৃ': 'ri',
    'ে': 'e', 'ৈ': 'oi', 'ো': 'o', 'ৌ': 'ou'
  };
  var BENGALI_CONS = {
    'ক': 'k', 'খ': 'kh', 'গ': 'g', 'ঘ': 'gh', 'ঙ': 'ng',
    'চ': 'ch', 'ছ': 'chh', 'জ': 'j', 'ঝ': 'jh', 'ঞ': 'n',
    'ট': 't', 'ঠ': 'th', 'ড': 'd', 'ঢ': 'dh', 'ণ': 'n',
    'ত': 't', 'থ': 'th', 'দ': 'd', 'ধ': 'dh', 'ন': 'n',
    'প': 'p', 'ফ': 'ph', 'ব': 'b', 'ভ': 'bh', 'ম': 'm',
    'য': 'y', 'র': 'r', 'ল': 'l', 'শ': 'sh', 'ষ': 'sh', 'স': 's', 'হ': 'h',
    'ড়': 'r', 'ঢ়': 'rh', 'য়': 'y', 'ৎ': 't', 'ড়': 'r', 'ঢ়': 'rh', 'য়': 'y'
  };

  var GURMUKHI_VOWELS = {
    'ਅ': 'a', 'ਆ': 'aa', 'ਇ': 'i', 'ਈ': 'ee', 'ਉ': 'u', 'ਊ': 'oo',
    'ਏ': 'e', 'ਐ': 'ai', 'ਓ': 'o', 'ਔ': 'au'
  };
  var GURMUKHI_MATRAS = {
    'ਾ': 'aa', 'ਿ': 'i', 'ੀ': 'ee', 'ੁ': 'u', 'ੂ': 'oo',
    'ੇ': 'e', 'ੈ': 'ai', 'ੋ': 'o', 'ੌ': 'au'
  };
  var GURMUKHI_CONS = {
    'ਕ': 'k', 'ਖ': 'kh', 'ਗ': 'g', 'ਘ': 'gh', 'ਙ': 'ng',
    'ਚ': 'ch', 'ਛ': 'chh', 'ਜ': 'j', 'ਝ': 'jh', 'ਞ': 'ny',
    'ਟ': 't', 'ਠ': 'th', 'ਡ': 'd', 'ਢ': 'dh', 'ਣ': 'n',
    'ਤ': 't', 'ਥ': 'th', 'ਦ': 'd', 'ਧ': 'dh', 'ਨ': 'n',
    'ਪ': 'p', 'ਫ': 'ph', 'ਬ': 'b', 'ਭ': 'bh', 'ਮ': 'm',
    'ਯ': 'y', 'ਰ': 'r', 'ਲ': 'l', 'ਵ': 'v', 'ਸ਼': 'sh', 'ਸ': 's', 'ਹ': 'h',
    'ਖ਼': 'kh', 'ਗ਼': 'gh', 'ਜ਼': 'z', 'ਫ਼': 'f', 'ਲ਼': 'l', 'ੜ': 'r'
  };

  var MALAYALAM_VOWELS = {
    'അ': 'a', 'ആ': 'aa', 'ഇ': 'i', 'ഈ': 'ee', 'ഉ': 'u', 'ഊ': 'oo', 'ഋ': 'ri',
    'എ': 'e', 'ഏ': 'ee', 'ഐ': 'ai', 'ഒ': 'o', 'ഓ': 'oo', 'ഔ': 'au'
  };
  var MALAYALAM_MATRAS = {
    'ാ': 'aa', 'ി': 'i', 'ീ': 'ee', 'ു': 'u', 'ൂ': 'oo', 'ൃ': 'ri', 'ൄ': 'ri',
    'െ': 'e', 'േ': 'ee', 'ൈ': 'ai', 'ൊ': 'o', 'ോ': 'oo', 'ൌ': 'au', 'ൗ': 'au'
  };
  var MALAYALAM_CONS = {
    'ക': 'k', 'ഖ': 'kh', 'ഗ': 'g', 'ഘ': 'gh', 'ങ': 'ng',
    'ച': 'ch', 'ഛ': 'chh', 'ജ': 'j', 'ഝ': 'jh', 'ഞ': 'ny',
    'ട': 't', 'ഠ': 'th', 'ഡ': 'd', 'ഢ': 'dh', 'ണ': 'n',
    'ത': 't', 'ഥ': 'th', 'ദ': 'd', 'ധ': 'dh', 'ന': 'n', 'ഩ': 'n',
    'പ': 'p', 'ഫ': 'ph', 'ബ': 'b', 'ഭ': 'bh', 'മ': 'm',
    'യ': 'y', 'ര': 'r', 'റ': 'r', 'ല': 'l', 'ള': 'l', 'ഴ': 'zh', 'വ': 'v',
    'ശ': 'sh', 'ഷ': 'sh', 'സ': 's', 'ഹ': 'h'
  };

  var TAMIL_VOWELS = {
    'அ': 'a', 'ஆ': 'aa', 'இ': 'i', 'ஈ': 'ee', 'உ': 'u', 'ஊ': 'oo',
    'எ': 'e', 'ஏ': 'ee', 'ஐ': 'ai', 'ஒ': 'o', 'ஓ': 'oo', 'ஔ': 'au'
  };
  var TAMIL_MATRAS = {
    'ா': 'aa', 'ி': 'i', 'ீ': 'ee', 'ு': 'u', 'ூ': 'oo',
    'ெ': 'e', 'ே': 'ee', 'ை': 'ai', 'ொ': 'o', 'ோ': 'oo', 'ௌ': 'au', 'ௗ': 'au'
  };
  var TAMIL_CONS = {
    'க': 'k', 'ங': 'ng', 'ச': 'ch', 'ஞ': 'ny', 'ட': 't', 'ண': 'n',
    'த': 't', 'ந': 'n', 'ன': 'n', 'ப': 'p', 'ம': 'm', 'ய': 'y',
    'ர': 'r', 'ற': 'r', 'ல': 'l', 'ள': 'l', 'ழ': 'zh', 'வ': 'v',
    'ஜ': 'j', 'ஷ': 'sh', 'ஸ': 's', 'ஹ': 'h'
  };

  var CYRILLIC_MAP = {
    'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo',
    'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm',
    'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
    'ф': 'f', 'х': 'kh', 'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch',
    'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
    'ә': 'a', 'ө': 'o', 'ү': 'u', 'ӳ': 'u', 'җ': 'j', 'ң': 'ng', 'һ': 'h',
    'ғ': 'gh', 'ҙ': 'dh', 'ҡ': 'q', 'ҫ': 's', 'ă': 'a', 'ĕ': 'e', 'ç': 's',
    'ӏ': '', 'і': 'i', 'ї': 'yi', 'є': 'ye', 'ў': 'u', 'қ': 'q',
    'ҷ': 'j', 'ҳ': 'h', 'ұ': 'u', 'ґ': 'g', 'ä': 'a', 'ÿ': 'u',
    'А': 'A', 'Б': 'B', 'В': 'V', 'Г': 'G', 'Д': 'D', 'Е': 'E', 'Ё': 'Yo',
    'Ж': 'Zh', 'З': 'Z', 'И': 'I', 'Й': 'Y', 'К': 'K', 'Л': 'L', 'М': 'M',
    'Н': 'N', 'О': 'O', 'П': 'P', 'Р': 'R', 'С': 'S', 'Т': 'T', 'У': 'U',
    'Ф': 'F', 'Х': 'Kh', 'Ц': 'Ts', 'Ч': 'Ch', 'Ш': 'Sh', 'Щ': 'Shch',
    'Ъ': '', 'Ы': 'Y', 'Ь': '', 'Э': 'E', 'Ю': 'Yu', 'Я': 'Ya',
    'Ә': 'A', 'Ө': 'O', 'Ү': 'U', 'Ӳ': 'U', 'Җ': 'J', 'Ң': 'Ng', 'Һ': 'H',
    'Ғ': 'Gh', 'Ҙ': 'Dh', 'Ҡ': 'Q', 'Ҫ': 'S', 'Ӑ': 'A', 'Ӗ': 'E', 'Ç': 'S',
    'Ӏ': '', 'І': 'I', 'Ї': 'Yi', 'Є': 'Ye', 'Ў': 'U', 'Қ': 'Q', 'Ұ': 'U', 'Ґ': 'G'
  };

  var GREEK_MAP = {
    'α': 'a', 'ά': 'a', 'β': 'v', 'γ': 'g', 'δ': 'd', 'ε': 'e', 'έ': 'e',
    'ζ': 'z', 'η': 'i', 'ή': 'i', 'θ': 'th', 'ι': 'i', 'ί': 'i', 'ϊ': 'i', 'ΐ': 'i',
    'κ': 'k', 'λ': 'l', 'μ': 'm', 'ν': 'n', 'ξ': 'x', 'ο': 'o', 'ό': 'o',
    'π': 'p', 'ρ': 'r', 'σ': 's', 'ς': 's', 'τ': 't', 'υ': 'i', 'ύ': 'i', 'ϋ': 'i', 'ΰ': 'i',
    'φ': 'f', 'χ': 'kh', 'ψ': 'ps', 'ω': 'o', 'ώ': 'o'
  };

  var ARMENIAN_MAP = {
    'ա': 'a', 'բ': 'b', 'գ': 'g', 'դ': 'd', 'ե': 'e', 'զ': 'z', 'է': 'e', 'ը': 'e',
    'թ': 't', 'ժ': 'zh', 'ի': 'i', 'լ': 'l', 'խ': 'kh', 'ծ': 'ts', 'կ': 'k', 'հ': 'h',
    'ձ': 'dz', 'ղ': 'gh', 'ճ': 'ch', 'մ': 'm', 'յ': 'y', 'ն': 'n', 'շ': 'sh', 'ո': 'o',
    'չ': 'ch', 'պ': 'p', 'ջ': 'j', 'ռ': 'r', 'ս': 's', 'վ': 'v', 'տ': 't', 'ր': 'r',
    'ց': 'ts', 'ւ': 'u', 'փ': 'p', 'ք': 'k', 'օ': 'o', 'ֆ': 'f', 'և': 'ev'
  };

  var THAI_CONS = {
    'ก': 'k', 'ข': 'kh', 'ฃ': 'kh', 'ค': 'kh', 'ฅ': 'kh', 'ฆ': 'kh', 'ง': 'ng',
    'จ': 'ch', 'ฉ': 'ch', 'ช': 'ch', 'ซ': 's', 'ฌ': 'ch', 'ญ': 'y',
    'ฎ': 'd', 'ฏ': 't', 'ฐ': 'th', 'ฑ': 'th', 'ฒ': 'th', 'ณ': 'n',
    'ด': 'd', 'ต': 't', 'ถ': 'th', 'ท': 'th', 'ธ': 'th', 'น': 'n',
    'บ': 'b', 'ป': 'p', 'ผ': 'ph', 'ฝ': 'f', 'พ': 'ph', 'ฟ': 'f', 'ภ': 'ph', 'ม': 'm',
    'ย': 'y', 'ร': 'r', 'ล': 'l', 'ว': 'w', 'ศ': 's', 'ษ': 's', 'ส': 's', 'ห': 'h',
    'ฬ': 'l', 'อ': 'o', 'ฮ': 'h'
  };
  var THAI_VOWELS = {
    'ะ': 'a', 'ั': 'a', 'า': 'aa', 'ำ': 'am', 'ิ': 'i', 'ี': 'ee', 'ึ': 'ue', 'ื': 'ue',
    'ุ': 'u', 'ู': 'oo', 'เ': 'e', 'แ': 'ae', 'โ': 'o', 'ใ': 'ai', 'ไ': 'ai', 'ฤ': 'ri'
  };

  var HANGUL_INIT = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
  var HANGUL_MED = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  var HANGUL_FIN = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];

  var KATA_MAP = {
    'sh': { a: 'シャ', i: 'シ', u: 'シュ', e: 'シェ', o: 'ショ', _: 'シュ' },
    'ch': { a: 'チャ', i: 'チ', u: 'チュ', e: 'チェ', o: 'チョ', _: 'チ' },
    'th': { a: 'サ', i: 'シ', u: 'ス', e: 'セ', o: 'ソ', _: 'ス' },
    'kh': { a: 'ハ', i: 'ヒ', u: 'フ', e: 'ヘ', o: 'ホ', _: 'フ' },
    'gh': { a: 'ガ', i: 'ギ', u: 'グ', e: 'ゲ', o: 'ゴ', _: 'グ' },
    'zh': { a: 'ジャ', i: 'ジ', u: 'ジュ', e: 'ジェ', o: 'ジョ', _: 'ジュ' },
    'ts': { a: 'ツァ', i: 'ツィ', u: 'ツ', e: 'ツェ', o: 'ツォ', _: 'ツ' },
    'dh': { a: 'ザ', i: 'ジ', u: 'ズ', e: 'ゼ', o: 'ゾ', _: 'ズ' },
    'ph': { a: 'ファ', i: 'フィ', u: 'フ', e: 'フェ', o: 'フォ', _: 'フ' },
    'ng': { a: 'ンガ', i: 'ンギ', u: 'ング', e: 'ンゲ', o: 'ンゴ', _: 'ング' },
    'k': { a: 'カ', i: 'キ', u: 'ク', e: 'ケ', o: 'コ', _: 'ク' },
    'q': { a: 'カ', i: 'キ', u: 'ク', e: 'ケ', o: 'コ', _: 'ク' },
    'c': { a: 'カ', i: 'シ', u: 'ク', e: 'セ', o: 'コ', _: 'ク' },
    'g': { a: 'ガ', i: 'ギ', u: 'グ', e: 'ゲ', o: 'ゴ', _: 'グ' },
    's': { a: 'サ', i: 'シ', u: 'ス', e: 'セ', o: 'ソ', _: 'ス' },
    'z': { a: 'ザ', i: 'ジ', u: 'ズ', e: 'ゼ', o: 'ゾ', _: 'ズ' },
    't': { a: 'タ', i: 'ティ', u: 'トゥ', e: 'テ', o: 'ト', _: 'ト' },
    'd': { a: 'ダ', i: 'ディ', u: 'ドゥ', e: 'デ', o: 'ド', _: 'ド' },
    'n': { a: 'ナ', i: 'ニ', u: 'ヌ', e: 'ネ', o: 'ノ', _: 'ン' },
    'h': { a: 'ハ', i: 'ヒ', u: 'フ', e: 'ヘ', o: 'ホ', _: 'フ' },
    'b': { a: 'バ', i: 'ビ', u: 'ブ', e: 'ベ', o: 'ボ', _: 'ブ' },
    'p': { a: 'パ', i: 'ピ', u: 'プ', e: 'ペ', o: 'ポ', _: 'プ' },
    'm': { a: 'マ', i: 'ミ', u: 'ム', e: 'メ', o: 'モ', _: 'ム' },
    'y': { a: 'ヤ', i: 'イ', u: 'ユ', e: 'イェ', o: 'ヨ', _: 'イ' },
    'r': { a: 'ラ', i: 'リ', u: 'ル', e: 'レ', o: 'ロ', _: 'ル' },
    'l': { a: 'ラ', i: 'リ', u: 'ル', e: 'レ', o: 'ロ', _: 'ル' },
    'w': { a: 'ワ', i: 'ウィ', u: 'ウ', e: 'ウェ', o: 'ウォ', _: 'ウ' },
    'f': { a: 'ファ', i: 'フィ', u: 'フ', e: 'フェ', o: 'フォ', _: 'フ' },
    'v': { a: 'ヴァ', i: 'ヴィ', u: 'ヴ', e: 'ヴェ', o: 'ヴォ', _: 'ヴ' },
    'j': { a: 'ジャ', i: 'ジ', u: 'ジュ', e: 'ジェ', o: 'ジョ', _: 'ジュ' },
    'x': { a: 'クサ', i: 'クシ', u: 'クス', e: 'クセ', o: 'クソ', _: 'クス' }
  };

  var enabled = true;
  var unlocked = false;
  var jaVoices = [];
  var allVoices = [];
  var allVoiceCount = 0;
  var failedVoiceKeys = {};
  var speechQueue = [];
  var queuedIds = {};
  var activeUtterance = null;
  var isCurrentlySpeaking = false;
  var startCheckTimer = null;
  var safetyTimer = null;
  var nextGapTimer = null;

  function hasSynth() {
    return typeof window !== 'undefined' &&
      typeof window.speechSynthesis !== 'undefined' &&
      typeof window.SpeechSynthesisUtterance !== 'undefined';
  }

  function voiceKey(v) {
    if (!v) return '';
    return String(v.voiceURI || '') + '|' + String(v.name || '') + '|' + String(v.lang || '');
  }

  function clearTimers() {
    if (startCheckTimer) {
      clearTimeout(startCheckTimer);
      startCheckTimer = null;
    }
    if (safetyTimer) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    if (nextGapTimer) {
      clearTimeout(nextGapTimer);
      nextGapTimer = null;
    }
  }

  function refreshVoices() {
    if (!hasSynth()) return;
    try {
      var all = window.speechSynthesis.getVoices() || [];
      allVoices = all;
      allVoiceCount = all.length;
      var list = [];
      for (var i = 0; i < all.length; i++) {
        var lang = String(all[i].lang || '').toLowerCase();
        if (lang.indexOf('ja') === 0) {
          list.push(all[i]);
        }
      }
      jaVoices = list;
    } catch (e) {}
  }

  if (hasSynth()) {
    refreshVoices();
    try {
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = refreshVoices;
      }
    } catch (e) {}
  }

  function getProfile(countryId) {
    return VOICE_PROFILES[countryId] || { pitch: 1.0, rate: 1.52, voiceSlot: 0 };
  }

  function detectPrimaryScript(text) {
    var s = String(text || '');
    if (/[\u3040-\u30FF]/.test(s)) return 'ja';
    var counts = {
      arabic: 0,
      hebrew: 0,
      devanagari: 0,
      bengali: 0,
      gurmukhi: 0,
      malayalam: 0,
      tamil: 0,
      cyrillic: 0,
      greek: 0,
      armenian: 0,
      thai: 0,
      hangul: 0,
      han: 0
    };
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0x0600 && c <= 0x06FF) counts.arabic++;
      else if (c >= 0x0590 && c <= 0x05FF) counts.hebrew++;
      else if (c >= 0x0900 && c <= 0x097F) counts.devanagari++;
      else if (c >= 0x0980 && c <= 0x09FF) counts.bengali++;
      else if (c >= 0x0A00 && c <= 0x0A7F) counts.gurmukhi++;
      else if (c >= 0x0D00 && c <= 0x0D7F) counts.malayalam++;
      else if (c >= 0x0B80 && c <= 0x0BFF) counts.tamil++;
      else if (c >= 0x0400 && c <= 0x04FF) counts.cyrillic++;
      else if (c >= 0x0370 && c <= 0x03FF) counts.greek++;
      else if (c >= 0x0530 && c <= 0x058F) counts.armenian++;
      else if (c >= 0x0E00 && c <= 0x0E7F) counts.thai++;
      else if (c >= 0xAC00 && c <= 0xD7AF) counts.hangul++;
      else if (c >= 0x4E00 && c <= 0x9FFF) counts.han++;
    }
    var best = 'latin';
    var bestN = 0;
    for (var key in counts) {
      if (Object.prototype.hasOwnProperty.call(counts, key) && counts[key] > bestN) {
        best = key;
        bestN = counts[key];
      }
    }
    return best;
  }

  function isVoiceCompatibleWithScript(voiceLang, script) {
    var vl = String(voiceLang || '').toLowerCase().replace(/_/g, '-');
    if (!vl) return false;
    if (script === 'latin') return true;
    var prefix = vl.split('-')[0];
    var allowed = SCRIPT_COMPAT[script];
    if (!allowed) return true;
    return allowed.indexOf(prefix) !== -1;
  }

  function findMatchingVoices(tag, voiceList) {
    if (!tag) return [];
    var pool = voiceList || allVoices || [];
    var norm = String(tag).toLowerCase().replace(/_/g, '-');
    var exact = [];
    var i, v, vl;
    for (i = 0; i < pool.length; i++) {
      v = pool[i];
      if (!v || failedVoiceKeys[voiceKey(v)]) continue;
      vl = String(v.lang || '').toLowerCase().replace(/_/g, '-');
      if (vl === norm) exact.push(v);
    }
    if (exact.length > 0) return exact;
    var prefix = norm.split('-')[0];
    if (!prefix) return [];
    var byPrefix = [];
    for (i = 0; i < pool.length; i++) {
      v = pool[i];
      if (!v || failedVoiceKeys[voiceKey(v)]) continue;
      vl = String(v.lang || '').toLowerCase().replace(/_/g, '-');
      if (vl === prefix || vl.indexOf(prefix + '-') === 0) byPrefix.push(v);
    }
    if (byPrefix.length > 0) return byPrefix;
    var hintRe = VOICE_NAME_HINTS[prefix];
    if (hintRe) {
      var byName = [];
      for (i = 0; i < pool.length; i++) {
        v = pool[i];
        if (!v || failedVoiceKeys[voiceKey(v)]) continue;
        if (hintRe.test(String(v.name || ''))) byName.push(v);
      }
      if (byName.length > 0) return byName;
    }
    return [];
  }

  function normalizeForArabicVoice(text) {
    var s = String(text || '');
    if (!PERSO_ARABIC_NORM_RE.test(s)) return s;
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      out += Object.prototype.hasOwnProperty.call(PERSO_ARABIC_NORM_MAP, ch) ? PERSO_ARABIC_NORM_MAP[ch] : ch;
    }
    return out;
  }

  function transliterateArabicWord(word) {
    if (!word) return '';
    if (Object.prototype.hasOwnProperty.call(ARABIC_PHONETIC_MAP, word)) {
      return ARABIC_PHONETIC_MAP[word];
    }
    var cleaned = word.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
    if (!cleaned) return '';
    if (Object.prototype.hasOwnProperty.call(ARABIC_PHONETIC_MAP, cleaned)) {
      return ARABIC_PHONETIC_MAP[cleaned];
    }
    var prefix = '';
    if (cleaned.length > 2 && cleaned.slice(0, 2) === 'ال') {
      prefix = 'al-';
      cleaned = cleaned.slice(2);
    }
    var parts = [];
    for (var i = 0; i < cleaned.length; i++) {
      var ch = cleaned.charAt(i);
      var mapped;
      if (i === 0 && ch === 'و') mapped = 'w';
      else if (i === 0 && (ch === 'ي' || ch === 'ی')) mapped = 'y';
      else mapped = Object.prototype.hasOwnProperty.call(ARABIC_LETTERS, ch) ? ARABIC_LETTERS[ch] : ch;
      if (mapped) parts.push(mapped);
    }
    var out = '';
    for (var j = 0; j < parts.length; j++) {
      out += parts[j];
      if (j < parts.length - 1) {
        var curIsCons = /^[bcdfghjklmnpqrstvwxz]+$/i.test(parts[j]);
        var nextIsCons = /^[bcdfghjklmnpqrstvwxz]+$/i.test(parts[j + 1]);
        if (curIsCons && nextIsCons && parts[j] !== parts[j + 1]) {
          out += 'a';
        }
      }
    }
    return prefix + out;
  }

  function transliterateIndic(text, vowels, matras, cons, virama, nasalMap) {
    var out = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      var next = i + 1 < text.length ? text.charAt(i + 1) : '';
      // Check two-char nukta combinations
      var pair = ch + next;
      if (next === '\u093C' || next === '\u09BC' || next === '\u0A3C') {
        if (Object.prototype.hasOwnProperty.call(cons, pair)) {
          var nn = i + 2 < text.length ? text.charAt(i + 2) : '';
          out += cons[pair];
          if (nn === virama) {
            i += 2;
          } else if (Object.prototype.hasOwnProperty.call(matras, nn)) {
            out += matras[nn];
            i += 2;
          } else {
            out += 'a';
            i += 1;
          }
          continue;
        }
        i += 1;
        next = i + 1 < text.length ? text.charAt(i + 1) : '';
      }
      if (Object.prototype.hasOwnProperty.call(cons, ch)) {
        out += cons[ch];
        if (next === virama) {
          i += 1;
        } else if (Object.prototype.hasOwnProperty.call(matras, next)) {
          out += matras[next];
          i += 1;
        } else {
          out += 'a';
        }
      } else if (Object.prototype.hasOwnProperty.call(vowels, ch)) {
        out += vowels[ch];
      } else if (Object.prototype.hasOwnProperty.call(matras, ch)) {
        out += matras[ch];
      } else if (Object.prototype.hasOwnProperty.call(nasalMap, ch)) {
        out += nasalMap[ch];
      } else if (ch === virama || ch === '\u0A71' || ch === '\u093C' || ch === '\u09BC' || ch === '\u0A3C' || ch === '\u200C' || ch === '\u200D') {
        // skip combining marks
      } else {
        out += ch;
      }
    }
    return out;
  }

  function transliterateHebrew(text) {
    var s = text.replace(/[\u0591-\u05C7]/g, '');
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      out += Object.prototype.hasOwnProperty.call(HEBREW_LETTERS, ch) ? HEBREW_LETTERS[ch] : ch;
    }
    return out;
  }

  function transliterateCyrillic(text) {
    var out = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      out += Object.prototype.hasOwnProperty.call(CYRILLIC_MAP, ch) ? CYRILLIC_MAP[ch] : ch;
    }
    return out;
  }

  function transliterateGreek(text) {
    var s = text.toLowerCase()
      .replace(/ου/g, 'u')
      .replace(/αι/g, 'e')
      .replace(/ει/g, 'i')
      .replace(/οι/g, 'i')
      .replace(/μπ/g, 'b')
      .replace(/ντ/g, 'd')
      .replace(/γκ/g, 'g')
      .replace(/γγ/g, 'g');
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      out += Object.prototype.hasOwnProperty.call(GREEK_MAP, ch) ? GREEK_MAP[ch] : ch;
    }
    return out;
  }

  function transliterateArmenian(text) {
    var s = text.toLowerCase();
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      out += Object.prototype.hasOwnProperty.call(ARMENIAN_MAP, ch) ? ARMENIAN_MAP[ch] : ch;
    }
    return out;
  }

  function transliterateThai(text) {
    var s = text.replace(/[\u0E47-\u0E4E]/g, '');
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (Object.prototype.hasOwnProperty.call(THAI_CONS, ch)) {
        var next = i + 1 < s.length ? s.charAt(i + 1) : '';
        out += THAI_CONS[ch];
        if (!Object.prototype.hasOwnProperty.call(THAI_VOWELS, next) && next !== ' ' && next !== '') {
          out += 'a';
        }
      } else if (Object.prototype.hasOwnProperty.call(THAI_VOWELS, ch)) {
        out += THAI_VOWELS[ch];
      } else {
        out += ch;
      }
    }
    return out;
  }

  function transliterateHangul(text) {
    var out = '';
    for (var i = 0; i < text.length; i++) {
      var code = text.charCodeAt(i);
      if (code >= 0xAC00 && code <= 0xD7A3) {
        var idx = code - 0xAC00;
        var init = Math.floor(idx / 588);
        var med = Math.floor((idx % 588) / 28);
        var fin = idx % 28;
        out += HANGUL_INIT[init] + HANGUL_MED[med] + HANGUL_FIN[fin];
      } else {
        out += text.charAt(i);
      }
    }
    return out;
  }

  function transliterateToPhoneticLatin(text, script) {
    var s = String(text || '');
    var sc = script || detectPrimaryScript(s);
    s = s
      .replace(/؟/g, '?')
      .replace(/،/g, ',')
      .replace(/؛/g, ';')
      .replace(/[।॥]/g, '.')
      .replace(/[՜՞։]/g, '?')
      .replace(/[…]+/g, '...');

    var out = s;
    if (sc === 'arabic') {
      out = s.replace(/[\u0600-\u06FF]+/g, function (tok) {
        return transliterateArabicWord(tok);
      });
    } else if (sc === 'hebrew') {
      out = transliterateHebrew(s);
    } else if (sc === 'devanagari') {
      out = transliterateIndic(s, DEVANAGARI_VOWELS, DEVANAGARI_MATRAS, DEVANAGARI_CONS, '\u094D', { 'ं': 'n', 'ँ': 'n', 'ः': 'h' });
    } else if (sc === 'bengali') {
      out = transliterateIndic(s, BENGALI_VOWELS, BENGALI_MATRAS, BENGALI_CONS, '\u09CD', { 'ং': 'ng', 'ঁ': 'n', 'ঃ': 'h' });
    } else if (sc === 'gurmukhi') {
      out = transliterateIndic(s, GURMUKHI_VOWELS, GURMUKHI_MATRAS, GURMUKHI_CONS, '\u0A4D', { 'ਂ': 'n', 'ੰ': 'n', 'ਃ': 'h' });
    } else if (sc === 'malayalam') {
      out = transliterateIndic(s, MALAYALAM_VOWELS, MALAYALAM_MATRAS, MALAYALAM_CONS, '\u0D4D', { 'ം': 'm', 'ഃ': 'h', 'ൺ': 'n', 'ൻ': 'n', 'ർ': 'r', 'ൽ': 'l', 'ൾ': 'l', 'ൿ': 'k' });
    } else if (sc === 'tamil') {
      out = transliterateIndic(s, TAMIL_VOWELS, TAMIL_MATRAS, TAMIL_CONS, '\u0BCD', { 'ஃ': 'h', 'ஂ': 'm' });
    } else if (sc === 'cyrillic') {
      out = transliterateCyrillic(s);
    } else if (sc === 'greek') {
      out = transliterateGreek(s);
    } else if (sc === 'armenian') {
      out = transliterateArmenian(s);
    } else if (sc === 'thai') {
      out = transliterateThai(s);
    } else if (sc === 'hangul') {
      out = transliterateHangul(s);
    }

    // Fallback pass for any stray mixed non-Latin letters (e.g., Arabic/Cyrillic mixed in Latin text)
    out = out.replace(/[\u0600-\u06FF]+/g, transliterateArabicWord);
    out = transliterateHebrew(out);
    out = transliterateIndic(out, DEVANAGARI_VOWELS, DEVANAGARI_MATRAS, DEVANAGARI_CONS, '\u094D', { 'ं': 'n', 'ँ': 'n', 'ः': 'h' });
    out = transliterateIndic(out, BENGALI_VOWELS, BENGALI_MATRAS, BENGALI_CONS, '\u09CD', { 'ং': 'ng', 'ঁ': 'n', 'ঃ': 'h' });
    out = transliterateIndic(out, GURMUKHI_VOWELS, GURMUKHI_MATRAS, GURMUKHI_CONS, '\u0A4D', { 'ਂ': 'n', 'ੰ': 'n', 'ਃ': 'h' });
    out = transliterateIndic(out, MALAYALAM_VOWELS, MALAYALAM_MATRAS, MALAYALAM_CONS, '\u0D4D', { 'ം': 'm', 'ഃ': 'h', 'ൺ': 'n', 'ൻ': 'n', 'ർ': 'r', 'ൽ': 'l', 'ൾ': 'l', 'ൿ': 'k' });
    out = transliterateIndic(out, TAMIL_VOWELS, TAMIL_MATRAS, TAMIL_CONS, '\u0BCD', { 'ஃ': 'h', 'ஂ': 'm' });
    out = transliterateCyrillic(out);
    out = transliterateGreek(out);
    out = transliterateArmenian(out);
    out = transliterateThai(out);
    out = transliterateHangul(out);

    // Strip any remaining non-Latin/combining glyphs so en-US voices always get pure speakable text
    out = out
      .replace(/[\u0300-\u036F\u0370-\u06FF\u0900-\u0E7F\uAC00-\uD7AF]/g, '')
      .replace(/[^\x20-\x7E\u00C0-\u024F]/g, ' ')
      .replace(/\s*([,.;!?])\s*/g, '$1 ')
      .replace(/\s{2,}/g, ' ')
      .trim();

    return out || 'message';
  }

  function latinToKatakana(str) {
    var s = String(str || '').toLowerCase()
      .replace(/aa/g, 'aー')
      .replace(/ee/g, 'iー')
      .replace(/oo/g, 'uー')
      .replace(/ii/g, 'iー')
      .replace(/uu/g, 'uー')
      .replace(/[^a-z0-9ー ,.!?-]/g, ' ');

    var out = '';
    var i = 0;
    while (i < s.length) {
      var ch = s.charAt(i);
      if (ch === ' ' || ch === ',' || ch === '.' || ch === '!' || ch === '?') {
        out += ch === ',' ? '、' : (ch === '.' ? '。' : ch);
        i++;
        continue;
      }
      if (ch === '-') {
        i++;
        continue;
      }
      if (ch === 'ー') {
        out += 'ー';
        i++;
        continue;
      }
      var di = s.slice(i, i + 2);
      if (Object.prototype.hasOwnProperty.call(KATA_MAP, di)) {
        var v2 = s.charAt(i + 2);
        if (v2 === 'a' || v2 === 'i' || v2 === 'u' || v2 === 'e' || v2 === 'o') {
          out += KATA_MAP[di][v2];
          i += 3;
        } else {
          out += KATA_MAP[di]._;
          i += 2;
        }
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(KATA_MAP, ch)) {
        var v1 = s.charAt(i + 1);
        if (v1 === 'a' || v1 === 'i' || v1 === 'u' || v1 === 'e' || v1 === 'o') {
          out += KATA_MAP[ch][v1];
          i += 2;
        } else {
          out += KATA_MAP[ch]._;
          i += 1;
        }
        continue;
      }
      if (ch === 'a') out += 'ア';
      else if (ch === 'i') out += 'イ';
      else if (ch === 'u') out += 'ウ';
      else if (ch === 'e') out += 'エ';
      else if (ch === 'o') out += 'オ';
      else out += ch;
      i++;
    }
    return out.replace(/\s{2,}/g, ' ').trim();
  }

  function pickVoiceFromPool(matches, slot) {
    if (!matches || matches.length === 0) return null;
    return matches[(slot || 0) % matches.length];
  }

  function pickVoiceForLang(speechLang, fallbackSpeechLang, voiceSlot, voiceList) {
    var slot = voiceSlot || 0;
    var pool = voiceList || allVoices || [];
    var primary = String(speechLang || 'ja-JP').toLowerCase().replace(/_/g, '-');
    var matches = findMatchingVoices(primary, pool);
    if (matches.length === 0 && fallbackSpeechLang) {
      matches = findMatchingVoices(fallbackSpeechLang, pool);
    }
    if (matches.length === 0 && primary.indexOf('ja') !== 0) {
      matches = findMatchingVoices('en', pool);
    }
    if (matches.length === 0) {
      matches = findMatchingVoices('ja', pool);
    }
    return pickVoiceFromPool(matches, slot);
  }

  function prepareSpeechPlan(text, speechLang, fallbackSpeechLang, voiceSlot, opts) {
    var rawText = String(text || '');
    var voices = (opts && opts.voices) ? opts.voices : allVoices;
    var slot = voiceSlot || 0;
    var script = detectPrimaryScript(rawText);
    var forcePhonetic = !!(opts && opts.forcePhonetic);
    var primaryLang = String(speechLang || 'ja-JP').toLowerCase().replace(/_/g, '-');

    if (!forcePhonetic) {
      var nativeMatches = findMatchingVoices(primaryLang, voices).filter(function (v) {
        return isVoiceCompatibleWithScript(v.lang, script);
      });
      if (nativeMatches.length === 0 && fallbackSpeechLang) {
        nativeMatches = findMatchingVoices(fallbackSpeechLang, voices).filter(function (v) {
          return isVoiceCompatibleWithScript(v.lang, script);
        });
      }
      if (nativeMatches.length > 0) {
        var nativeVoice = pickVoiceFromPool(nativeMatches, slot);
        var outText = rawText;
        var nvLang = String(nativeVoice.lang || '').toLowerCase();
        if (script === 'arabic' && nvLang.indexOf('ar') === 0 && PERSO_ARABIC_NORM_RE.test(outText)) {
          outText = normalizeForArabicVoice(outText);
        }
        return {
          text: outText,
          voice: nativeVoice,
          lang: nativeVoice.lang || speechLang || 'ja-JP',
          usedNativeVoice: true,
          usedPhoneticFallback: false,
          script: script
        };
      }
      if (!voices || voices.length === 0) {
        return {
          text: rawText,
          voice: null,
          lang: speechLang || 'ja-JP',
          usedNativeVoice: false,
          usedPhoneticFallback: false,
          script: script
        };
      }
    }

    var jaMatches = findMatchingVoices('ja', voices);
    var enMatches = findMatchingVoices('en', voices);

    if (script === 'ja') {
      var jv = pickVoiceFromPool(jaMatches, slot);
      return {
        text: rawText,
        voice: jv,
        lang: (jv && jv.lang) ? jv.lang : 'ja-JP',
        usedNativeVoice: !!jv,
        usedPhoneticFallback: false,
        script: script
      };
    }

    if (script === 'han' && !forcePhonetic && jaMatches.length > 0) {
      var jvHan = pickVoiceFromPool(jaMatches, slot);
      return {
        text: rawText,
        voice: jvHan,
        lang: jvHan.lang || 'ja-JP',
        usedNativeVoice: false,
        usedPhoneticFallback: false,
        script: script
      };
    }

    if (script === 'latin') {
      var evLat = pickVoiceFromPool(enMatches, slot);
      if (evLat) {
        return {
          text: rawText,
          voice: evLat,
          lang: evLat.lang || 'en-US',
          usedNativeVoice: false,
          usedPhoneticFallback: false,
          script: script
        };
      }
      if (jaMatches.length > 0) {
        var jvLat = pickVoiceFromPool(jaMatches, slot);
        return {
          text: latinToKatakana(rawText),
          voice: jvLat,
          lang: jvLat.lang || 'ja-JP',
          usedNativeVoice: false,
          usedPhoneticFallback: true,
          script: script
        };
      }
      return {
        text: rawText,
        voice: null,
        lang: 'en-US',
        usedNativeVoice: false,
        usedPhoneticFallback: false,
        script: script
      };
    }

    // All non-Latin scripts without a compatible native voice -> phonetic Latin (en) or Katakana (ja)
    var phonetic = transliterateToPhoneticLatin(rawText, script);
    var enVoice = pickVoiceFromPool(enMatches, slot);
    if (enVoice) {
      return {
        text: phonetic,
        voice: enVoice,
        lang: enVoice.lang || 'en-US',
        usedNativeVoice: false,
        usedPhoneticFallback: true,
        script: script
      };
    }
    if (jaMatches.length > 0) {
      var jaVoice = pickVoiceFromPool(jaMatches, slot);
      return {
        text: latinToKatakana(phonetic),
        voice: jaVoice,
        lang: jaVoice.lang || 'ja-JP',
        usedNativeVoice: false,
        usedPhoneticFallback: true,
        script: script
      };
    }
    return {
      text: phonetic,
      voice: null,
      lang: 'en-US',
      usedNativeVoice: false,
      usedPhoneticFallback: true,
      script: script
    };
  }

  function cleanText(text, isForeign) {
    var s = String(text || '');
    if (!isForeign) {
      s = s.replace(/[（(][ぁ-んー・、]+[）)]/g, '');
      s = s.replace(/→/g, ' から ');
    } else {
      s = s.replace(/→/g, ' ');
    }
    s = s.replace(/[⚡💦📢〇✕△？❓👥📍🚨🕳️⏭️💫👻✨⭐🎤🗣️💬🌐]/g, '');
    s = s.replace(/\s+/g, ' ').trim();
    return s;
  }

  function unlock() {
    if (unlocked || !hasSynth()) return;
    unlocked = true;
    refreshVoices();
    try {
      var u = new window.SpeechSynthesisUtterance(' ');
      u.lang = 'ja-JP';
      u.volume = 0;
      u.rate = 1.5;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function stop() {
    clearTimers();
    speechQueue = [];
    queuedIds = {};
    activeUtterance = null;
    isCurrentlySpeaking = false;
    if (!hasSynth()) return;
    try {
      window.speechSynthesis.cancel();
    } catch (e) {}
  }

  function playNext() {
    if (!enabled || !hasSynth() || speechQueue.length === 0) {
      clearTimers();
      activeUtterance = null;
      isCurrentlySpeaking = false;
      return;
    }

    clearTimers();
    var item = speechQueue.shift();
    isCurrentlySpeaking = true;

    try {
      var plan = prepareSpeechPlan(
        item.fullText,
        item.speechLang || 'ja-JP',
        item.fallbackSpeechLang,
        item.prof.voiceSlot,
        { forcePhonetic: !!item.retriedPhonetic }
      );
      var utt = new window.SpeechSynthesisUtterance(plan.text);
      utt.lang = plan.lang;
      utt.pitch = item.prof.pitch;
      utt.rate = item.rate;
      if (plan.voice) {
        utt.voice = plan.voice;
      }
      activeUtterance = utt;

      var settled = false;
      var didStart = false;

      var finishCurrent = function () {
        if (settled) return;
        settled = true;
        clearTimers();
        activeUtterance = null;
        if (enabled && speechQueue.length > 0) {
          nextGapTimer = setTimeout(function () {
            nextGapTimer = null;
            playNext();
          }, 280);
        } else {
          isCurrentlySpeaking = false;
        }
      };

      var retryOrFinish = function () {
        if (settled) return;
        var canRetry = !item.retriedPhonetic && (
          plan.usedNativeVoice ||
          (allVoiceCount === 0 && plan.script !== 'ja' && plan.script !== 'latin')
        );
        if (canRetry) {
          settled = true;
          clearTimers();
          activeUtterance = null;
          if (plan.voice) {
            failedVoiceKeys[voiceKey(plan.voice)] = true;
          }
          item.retriedPhonetic = true;
          speechQueue.unshift(item);
          try { window.speechSynthesis.cancel(); } catch (e) {}
          playNext();
          return;
        }
        finishCurrent();
      };

      utt.onstart = function () {
        didStart = true;
        if (startCheckTimer) {
          clearTimeout(startCheckTimer);
          startCheckTimer = null;
        }
      };
      utt.onend = finishCurrent;
      utt.onerror = retryOrFinish;

      window.speechSynthesis.speak(utt);

      var startWaitMs = allVoiceCount > 0 ? 1200 : 350;
      startCheckTimer = setTimeout(function () {
        startCheckTimer = null;
        if (settled || didStart) return;
        var busy = false;
        try {
          busy = !!(window.speechSynthesis.speaking || window.speechSynthesis.pending);
        } catch (e) {}
        if (!busy) {
          retryOrFinish();
        }
      }, startWaitMs);

      var maxMs = Math.round(Math.max(6000, Math.min(18000, (plan.text.length * 240) / Math.max(0.8, item.rate) + 4000)));
      safetyTimer = setTimeout(function () {
        safetyTimer = null;
        if (settled) return;
        try { window.speechSynthesis.cancel(); } catch (e) {}
        finishCurrent();
      }, maxMs);
    } catch (e) {
      activeUtterance = null;
      if (enabled && speechQueue.length > 0) {
        nextGapTimer = setTimeout(function () {
          nextGapTimer = null;
          playNext();
        }, 280);
      } else {
        isCurrentlySpeaking = false;
      }
    }
  }

  function speakMessage(msg, countryId, speakerName, opts) {
    if (!enabled || !hasSynth() || !msg || !msg.text) return;
    refreshVoices();

    var speechLang = msg.speechLang || 'ja-JP';
    var fallbackSpeechLang = msg.fallbackSpeechLang || 'ja-JP';
    var isForeign = String(speechLang).toLowerCase().indexOf('ja') !== 0;

    var body = cleanText(msg.text, isForeign);
    if (!body) return;

    if (opts && opts.interrupt) {
      stop();
    }

    if (msg.id) {
      if (queuedIds[msg.id]) return;
      queuedIds[msg.id] = true;
    }

    var isSystem = msg.senderId === 'system';
    var fullText = (isSystem || isForeign) ? body : ((speakerName ? (speakerName + '。') : '') + body);
    var prof = isSystem ? { pitch: 1.0, rate: 1.50, voiceSlot: 0 } : getProfile(countryId);
    var rate = isForeign ? Math.min(1.22, Math.max(0.95, Math.round(prof.rate * 0.78 * 100) / 100)) : prof.rate;

    speechQueue.push({
      id: msg.id || null,
      fullText: fullText,
      prof: prof,
      rate: rate,
      speechLang: isSystem ? 'ja-JP' : speechLang,
      fallbackSpeechLang: isSystem ? 'ja-JP' : fallbackSpeechLang,
      retriedPhonetic: false
    });

    if (!isCurrentlySpeaking && !nextGapTimer) {
      playNext();
    }
  }

  function isSpeaking() {
    return !!(enabled && hasSynth() && (isCurrentlySpeaking || speechQueue.length > 0 || nextGapTimer));
  }

  function getQueueLength() {
    return speechQueue.length;
  }

  function setEnabled(flag) {
    enabled = !!flag;
    if (!enabled) stop();
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  function isEnabled() {
    return enabled;
  }

  function resetFailedVoices() {
    failedVoiceKeys = {};
  }

  var api = {
    VOICE_PROFILES: VOICE_PROFILES,
    getProfile: getProfile,
    detectPrimaryScript: detectPrimaryScript,
    isVoiceCompatibleWithScript: isVoiceCompatibleWithScript,
    normalizeForArabicVoice: normalizeForArabicVoice,
    transliterateToPhoneticLatin: transliterateToPhoneticLatin,
    latinToKatakana: latinToKatakana,
    pickVoiceForLang: pickVoiceForLang,
    prepareSpeechPlan: prepareSpeechPlan,
    cleanText: cleanText,
    unlock: unlock,
    stop: stop,
    speakMessage: speakMessage,
    isSpeaking: isSpeaking,
    getQueueLength: getQueueLength,
    setEnabled: setEnabled,
    toggle: toggle,
    isEnabled: isEnabled,
    resetFailedVoices: resetFailedVoices
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.PBAmongSpeech = api;
})(typeof window !== 'undefined' ? window : globalThis);
