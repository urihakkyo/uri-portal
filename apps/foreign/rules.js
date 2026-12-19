// 외국말 적기법（英語・イギリス英語 BrE 基準）変換ルール
// 参照：얼 -우리 말 배움터- (https://ol-korean-language.com/norms/foreign-en)

window.FOREIGN_RULES = {
  // ★ fɒ の母音設定（拡大画像では 휘 / 휜드 = 'ㅟ'。훠 に変える場合は 'ㅝ'）
  F_OPEN_O_JUNG: 'ㅟ',

  // ハングル字母テーブル
  CHO: ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'],
  JUNG: ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ'],
  JONG: ['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'],

  // 単独母音 → 中声配列（eə, əʊ は1トークンとして保持しつつ2音節で展開）
  VOWEL_JUNG: {
    a: ['ㅏ'],
    ɑ: ['ㅏ'],
    ʌ: ['ㅏ'],
    æ: ['ㅐ'],
    eə: ['ㅔ', 'ㅓ'],
    ə: ['ㅓ'],
    ɜ: ['ㅓ'],
    e: ['ㅔ'],
    ɪ: ['ㅣ'],
    i: ['ㅣ'],
    ɒ: ['ㅗ'],
    ɔ: ['ㅗ'],
    əʊ: ['ㅓ', 'ㅜ'],
    ʊ: ['ㅜ'],
    u: ['ㅜ'],
  },

  // 最長一致トークン候補（長い記号から先に一致させる）
  MULTI_CONS: ['tʃ', 'dʒ', 'ts', 'dz'],
  MULTI_VOWELS: ['eə', 'əʊ'],
  SINGLE_VOWELS: ['a', 'ɑ', 'ʌ', 'æ', 'ə', 'ɜ', 'e', 'ɪ', 'i', 'ɒ', 'ɔ', 'ʊ', 'u'],
  SINGLE_CONS: ['b', 'd', 'ð', 'f', 'g', 'h', 'j', 'k', 'l', 'm', 'n', 'ŋ', 'p', 'r', 's', 'θ', 'ʃ', 't', 'v', 'w', 'z', 'ʒ'],

  // 無声音（k → -ㄱ, p → -ㅂ 判定用）
  VOICELESS: new Set(['p', 't', 'k', 'f', 'θ', 's', 'ʃ', 'tʃ']),

  // 鼻音（l の -ㄹㄹ- 判定で除外する子音）
  NASALS: new Set(['m', 'n', 'ŋ']),

  // 異体字・表記ゆれの統一
  CHAR_MAP: {
    'ɡ': 'g',
    'ɢ': 'g',
    'ʤ': 'dʒ',
    'ʥ': 'dʒ',
    'ʧ': 'tʃ',
    'ʨ': 'tʃ',
    'ʣ': 'dz',
    'ɛ': 'e',
    'ɚ': 'ə',
    'ɝ': 'ɜ',
    'ɹ': 'r',
    ':': 'ː',
  },

  // 通常子音の「母音前の初声」と「子音前・語末のデフォルト音節」
  CONS_BASIC: {
    b: { cho: 'ㅂ', def: ['ㅂ', 'ㅡ'] },
    d: { cho: 'ㄷ', def: ['ㄷ', 'ㅡ'] },
    ð: { cho: 'ㄷ', def: ['ㄷ', 'ㅡ'] },
    g: { cho: 'ㄱ', def: ['ㄱ', 'ㅡ'] },
    h: { cho: 'ㅎ', def: null },
    k: { cho: 'ㅋ', def: ['ㅋ', 'ㅡ'] },
    m: { cho: 'ㅁ', def: null },
    n: { cho: 'ㄴ', def: null },
    p: { cho: 'ㅍ', def: ['ㅍ', 'ㅡ'] },
    r: { cho: 'ㄹ', def: null },
    s: { cho: 'ㅆ', def: ['ㅅ', 'ㅡ'] },
    θ: { cho: 'ㅆ', def: ['ㅅ', 'ㅡ'] },
    t: { cho: 'ㅌ', def: ['ㅌ', 'ㅡ'] },
    ts: { cho: 'ㅉ', def: ['ㅊ', 'ㅡ'] },
    dz: { cho: null, def: ['ㅈ', 'ㅡ'] }, // 表では子音前・語末の「즈」のみ規定
    v: { cho: 'ㅂ', def: ['ㅂ', 'ㅡ'] },
    z: { cho: 'ㅈ', def: ['ㅈ', 'ㅡ'] },
  },

  // j + 母音
  getJSeq(cho, vowel, afterConsonant) {
    switch (vowel) {
      case 'a': case 'ɑ': case 'ʌ': return [{ cho, jung: 'ㅑ' }];
      case 'ɪ': case 'i':           return [{ cho, jung: 'ㅣ' }];
      case 'ɒ': case 'ɔ':           return [{ cho, jung: 'ㅛ' }];
      case 'ʊ': case 'u':           return [{ cho, jung: 'ㅠ' }];
      case 'əʊ':                    return [{ cho, jung: 'ㅕ' }, { cho: 'ㅇ', jung: 'ㅜ' }];
      case 'æ':                     return [{ cho, jung: 'ㅒ' }];
      case 'e':                     return [{ cho, jung: 'ㅖ' }];
      case 'eə':
        return afterConsonant
          ? [{ cho, jung: 'ㅔ' }, { cho: 'ㅇ', jung: 'ㅓ' }]
          : [{ cho, jung: 'ㅖ' }, { cho: 'ㅇ', jung: 'ㅓ' }];
      case 'ə': case 'ɜ':
        return afterConsonant
          ? [{ cho, jung: 'ㅣ' }, { cho: 'ㅇ', jung: 'ㅓ' }]
          : [{ cho, jung: 'ㅕ' }];
      default: return [{ cho, jung: 'ㅣ' }];
    }
  },

  // w + 母音（k/g の後ろからも同じ規則で合成）
  getWSeq(cho, vowel) {
    switch (vowel) {
      case 'a': case 'ɑ': case 'ʌ': return [{ cho, jung: 'ㅘ' }];
      case 'æ':                     return [{ cho, jung: 'ㅙ' }];
      case 'ə': case 'ɜ': case 'ɔ': case 'ɒ': return [{ cho, jung: 'ㅝ' }];
      case 'e':                     return [{ cho, jung: 'ㅞ' }];
      case 'eə':                    return [{ cho, jung: 'ㅞ' }, { cho: 'ㅇ', jung: 'ㅓ' }];
      case 'ɪ': case 'i':           return [{ cho, jung: 'ㅟ' }];
      case 'əʊ':                    return [{ cho, jung: 'ㅝ' }, { cho: 'ㅇ', jung: 'ㅜ' }];
      case 'ʊ': case 'u':           return [{ cho, jung: 'ㅜ' }];
      default: return [{ cho, jung: 'ㅜ' }];
    }
  },

  // f + 母音
  getFSeq(vowel) {
    switch (vowel) {
      case 'a': case 'ɑ': case 'ʌ': return [{ cho: 'ㅎ', jung: 'ㅘ' }];
      case 'ɪ': case 'i':           return [{ cho: 'ㅎ', jung: 'ㅟ' }];
      case 'æ':                     return [{ cho: 'ㅎ', jung: 'ㅙ' }];
      case 'ə': case 'ɜ': case 'ɔ': return [{ cho: 'ㅎ', jung: 'ㅝ' }];
      case 'e':                     return [{ cho: 'ㅎ', jung: 'ㅞ' }];
      case 'eə':                    return [{ cho: 'ㅎ', jung: 'ㅞ' }, { cho: 'ㅇ', jung: 'ㅓ' }];
      case 'ɒ':                     return [{ cho: 'ㅎ', jung: this.F_OPEN_O_JUNG }];
      case 'əʊ':                    return [{ cho: 'ㅎ', jung: 'ㅝ' }, { cho: 'ㅇ', jung: 'ㅜ' }];
      case 'ʊ': case 'u':           return [{ cho: 'ㅎ', jung: 'ㅜ' }];
      default: return [{ cho: 'ㅍ', jung: 'ㅡ' }];
    }
  },

  // dʒ + 母音（dʒæ → 좨）
  getDzhSeq(vowel) {
    switch (vowel) {
      case 'a': case 'ɑ': case 'ʌ': return [{ cho: 'ㅈ', jung: 'ㅑ' }];
      case 'æ':                     return [{ cho: 'ㅈ', jung: 'ㅙ' }];
      case 'ə': case 'ɜ':           return [{ cho: 'ㅈ', jung: 'ㅕ' }];
      case 'e':                     return [{ cho: 'ㅈ', jung: 'ㅞ' }];
      case 'eə':                    return [{ cho: 'ㅈ', jung: 'ㅞ' }, { cho: 'ㅇ', jung: 'ㅓ' }];
      case 'ɪ': case 'i':           return [{ cho: 'ㅈ', jung: 'ㅟ' }];
      case 'ɒ': case 'ɔ':           return [{ cho: 'ㅈ', jung: 'ㅛ' }];
      case 'əʊ':                    return [{ cho: 'ㅈ', jung: 'ㅕ' }, { cho: 'ㅇ', jung: 'ㅜ' }];
      case 'ʊ': case 'u':           return [{ cho: 'ㅈ', jung: 'ㅠ' }];
      default: return [{ cho: 'ㅈ', jung: 'ㅟ' }];
    }
  },

  // tʃ + 母音（tʃæ → 쵀）
  getTshSeq(vowel) {
    switch (vowel) {
      case 'a': case 'ɑ': case 'ʌ': return [{ cho: 'ㅊ', jung: 'ㅑ' }];
      case 'æ':                     return [{ cho: 'ㅊ', jung: 'ㅙ' }];
      case 'ə': case 'ɜ':           return [{ cho: 'ㅊ', jung: 'ㅕ' }];
      case 'e':                     return [{ cho: 'ㅊ', jung: 'ㅞ' }];
      case 'eə':                    return [{ cho: 'ㅊ', jung: 'ㅞ' }, { cho: 'ㅇ', jung: 'ㅓ' }];
      case 'ɪ': case 'i':           return [{ cho: 'ㅊ', jung: 'ㅟ' }];
      case 'ɒ': case 'ɔ':           return [{ cho: 'ㅊ', jung: 'ㅛ' }];
      case 'əʊ':                    return [{ cho: 'ㅊ', jung: 'ㅕ' }, { cho: 'ㅇ', jung: 'ㅜ' }];
      case 'ʊ': case 'u':           return [{ cho: 'ㅊ', jung: 'ㅠ' }];
      default: return [{ cho: 'ㅊ', jung: 'ㅟ' }];
    }
  },

  // ʃ + 母音
  getShSeq(vowel) {
    switch (vowel) {
      case 'a': case 'ɑ': case 'ʌ': return [{ cho: 'ㅅ', jung: 'ㅑ' }];
      case 'æ':                     return [{ cho: 'ㅅ', jung: 'ㅒ' }];
      case 'ə': case 'ɜ':           return [{ cho: 'ㅅ', jung: 'ㅕ' }];
      case 'e':                     return [{ cho: 'ㅅ', jung: 'ㅖ' }];
      case 'eə':                    return [{ cho: 'ㅅ', jung: 'ㅞ' }, { cho: 'ㅇ', jung: 'ㅓ' }];
      case 'ɪ': case 'i':           return [{ cho: 'ㅅ', jung: 'ㅟ' }];
      case 'əʊ':                    return [{ cho: 'ㅅ', jung: 'ㅕ' }, { cho: 'ㅇ', jung: 'ㅜ' }];
      case 'ɒ': case 'ɔ':           return [{ cho: 'ㅅ', jung: 'ㅛ' }];
      case 'ʊ': case 'u':           return [{ cho: 'ㅅ', jung: 'ㅠ' }];
      default: return [{ cho: 'ㅅ', jung: 'ㅟ' }];
    }
  },

  // ʃj + 母音（Oceanography → 어우셔노그러피 等）
  getShJSeq(vowel) {
    switch (vowel) {
      case 'a': case 'ɑ': case 'ʌ':           return [{ cho: 'ㅅ', jung: 'ㅑ' }];
      case 'æ':                               return [{ cho: 'ㅅ', jung: 'ㅒ' }];
      case 'ɒ': case 'ɔ': case 'ə': case 'ɜ': return [{ cho: 'ㅅ', jung: 'ㅕ' }];
      case 'e':                               return [{ cho: 'ㅅ', jung: 'ㅞ' }];
      case 'eə':                              return [{ cho: 'ㅅ', jung: 'ㅞ' }, { cho: 'ㅇ', jung: 'ㅓ' }];
      case 'ɪ': case 'i':                     return [{ cho: 'ㅅ', jung: 'ㅟ' }];
      case 'əʊ':                              return [{ cho: 'ㅅ', jung: 'ㅕ' }, { cho: 'ㅇ', jung: 'ㅜ' }];
      case 'ʊ': case 'u':                     return [{ cho: 'ㅅ', jung: 'ㅠ' }];
      default: return [{ cho: 'ㅅ', jung: 'ㅕ' }];
    }
  },

  // ʒ + 母音（表記載分のみ結合。残りは null → 그밖의 경우「쥐」）
  getZhSeq(vowel) {
    switch (vowel) {
      case 'a': case 'ɑ': case 'ʌ': return [{ cho: 'ㅈ', jung: 'ㅘ' }];
      case 'ə': case 'ɜ':           return [{ cho: 'ㅈ', jung: 'ㅝ' }];
      case 'ʊ': case 'u':           return [{ cho: 'ㅈ', jung: 'ㅠ' }];
      default: return null;
    }
  },

  // 画面に並べる IPA ボタン（BrE基準・hw除外）
  IPA_PALETTE: {
    '短・弱母音': ['ɪ', 'e', 'æ', 'ʌ', 'ɒ', 'ʊ', 'ə', 'i', 'u'],
    '長母音・二重母音': ['iː', 'ɑː', 'ɔː', 'uː', 'ɜː', 'eɪ', 'aɪ', 'ɔɪ', 'əʊ', 'aʊ', 'ɪə', 'eə', 'ʊə'],
    '子音': ['p', 'b', 't', 'd', 'k', 'ɡ', 'f', 'v', 'θ', 'ð', 's', 'z', 'ʃ', 'ʒ', 'h', 'tʃ', 'dʒ', 'ts', 'dz', 'm', 'n', 'ŋ', 'l', 'r', 'j', 'w'],
  },

  // 動作確認用の例語ボタン（원본 대조표掲載語）
  SAMPLES: [
    { label: 'Florida', ipa: '/flɒrɪdə/', ref: '흘로리더' },
    { label: 'Columbia', ipa: '/kəlʌmbɪə/', ref: '컬람비어' },
    { label: 'Cleveland', ipa: '/kliːvlənd/', ref: '클리블런드' },
    { label: 'Jackson', ipa: '/dʒæksn/', ref: '좩슨' },
    { label: 'Chatham', ipa: '/tʃætəm/', ref: '쵀텀' },
    { label: 'Choctaw', ipa: '/tʃɒktɔː/', ref: '쵹토' },
    { label: 'Whelm', ipa: '/welm/', ref: '웰름' },
    { label: 'National', ipa: '/næʃənl/', ref: '내셔늘' },
    { label: 'Shrewsbury', ipa: '/ʃruːzbəri/', ref: '슈루즈버리' },
    { label: 'English', ipa: '/ɪŋɡlɪʃ/', ref: '잉글리쉬' },
    { label: 'Usual', ipa: '/juːʒʊəl/', ref: '유쥬얼' },
    { label: 'Superior', ipa: '/sjuːpɪərɪə/', ref: '쓔피어리어' },
  ],
};