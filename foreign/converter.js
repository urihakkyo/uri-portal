(() => {
  const R = window.FOREIGN_RULES;

  // ハングル音節を組み立てる
  function composeSyllable(cho, jung, jong = '') {
    const ci = R.CHO.indexOf(cho);
    const ji = R.JUNG.indexOf(jung);
    const ti = R.JONG.indexOf(jong);
    if (ci < 0 || ji < 0 || ti < 0) return '';
    return String.fromCharCode(0xAC00 + ci * 588 + ji * 28 + ti);
  }

  function formatSeq(seq) {
    return seq.map((s) => composeSyllable(s.cho, s.jung, s.jong || '')).join('');
  }

  // 辞書からコピペされた発音記号を正規化
  function normalizeInput(raw) {
    const warnings = [];
    let s = raw.trim();

    // 米音などのヒント検出（正規化前）
    if (s.includes('oʊ')) {
      warnings.push('アメリカ英語の記号 /oʊ/ が含まれています。イギリス英語（BrE）では /əʊ/ を使います。');
    }
    if (s.includes('hw')) {
      warnings.push('アメリカ英語用の hw は現在対象外（MVP）です。必要に応じて h + w ではなく w 側を確認してください。');
    }
    if (/\(r\)/.test(s)) {
      warnings.push('BrE連結用の (r) は単語単独変換のため自動で省略しました。');
      s = s.replace(/\(r\)/g, '');
    }

    // 括弧・強勢・音節区切りを除去
    s = s.replace(/[/[\]ˈˌ.·‧]/g, '');

    // 異体字・表記ゆれの統一
    let normalized = '';
    for (const ch of s) {
      normalized += R.CHAR_MAP[ch] ?? ch;
    }

    // 長音記号 ː は表記に影響しないため削除（BrE規定表に長音差なし）
    normalized = normalized.replace(/ː/g, '');
    return { normalized: normalized.trim(), warnings };
  }

  // 単語1つを最長一致でトークン分解
  function tokenize(word) {
    const tokens = [];
    let i = 0;
    while (i < word.length) {
      const two = word.slice(i, i + 2);
      if (R.MULTI_CONS.includes(two)) {
        tokens.push({ type: 'cons', value: two });
        i += 2;
        continue;
      }
      if (R.MULTI_VOWELS.includes(two)) {
        tokens.push({ type: 'vowel', value: two });
        i += 2;
        continue;
      }
      const one = word[i];
      if (R.SINGLE_VOWELS.includes(one)) {
        tokens.push({ type: 'vowel', value: one });
        i += 1;
        continue;
      }
      if (R.SINGLE_CONS.includes(one)) {
        tokens.push({ type: 'cons', value: one });
        i += 1;
        continue;
      }
      tokens.push({ type: 'unknown', value: one });
      i += 1;
    }
    return tokens;
  }

  // 1単語を変換（結果文字列・内訳・警告を返す）
  function convertWord(word) {
    const tokens = tokenize(word);
    const syllables = [];
    const breakdown = [];
    const warnings = [];

    const isVowel = (t) => t && t.type === 'vowel';
    const isCons = (t) => t && t.type === 'cons';
    const lastCanTakeJong = () => syllables.length > 0 && syllables[syllables.length - 1].jong === '';
    const attachJong = (j) => {
      syllables[syllables.length - 1].jong = j;
    };
    const pushSeq = (seq) => {
      seq.forEach((item) => syllables.push({ cho: item.cho, jung: item.jung, jong: item.jong || '' }));
    };

    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      const prev = tokens[i - 1] || null;
      const next = tokens[i + 1] || null;
      const next2 = tokens[i + 2] || null;

      if (t.type === 'unknown') {
        warnings.push(`未対応の記号「${t.value}」がありました。`);
        breakdown.push({ ipa: t.value, out: '?', note: '未対応の記号' });
        continue;
      }

      // 単独母音
      if (t.type === 'vowel') {
        const jungs = R.VOWEL_JUNG[t.value];
        const seq = jungs.map((j) => ({ cho: 'ㅇ', jung: j }));
        pushSeq(seq);
        breakdown.push({ ipa: t.value, out: formatSeq(seq), note: '母音' });
        continue;
      }

      const c = t.value;

      // j（語頭・母音後で単独に来た場合）
      if (c === 'j') {
        if (isVowel(next)) {
          const seq = R.getJSeq('ㅇ', next.value, false);
          pushSeq(seq);
          breakdown.push({ ipa: c + next.value, out: formatSeq(seq), note: 'j＋母音（語頭・母音後）' });
          i += 1;
        } else {
          warnings.push('後ろに母音がない j を省略しました。');
        }
        continue;
      }

      // w（単独）
      if (c === 'w') {
        if (isVowel(next)) {
          const seq = R.getWSeq('ㅇ', next.value);
          pushSeq(seq);
          breakdown.push({ ipa: c + next.value, out: formatSeq(seq), note: 'w＋母音' });
          i += 1;
        } else {
          const seq = [{ cho: 'ㅇ', jung: 'ㅜ' }];
          pushSeq(seq);
          breakdown.push({ ipa: 'w', out: '우', note: '母音なしの w（補完）' });
        }
        continue;
      }

      // f
      if (c === 'f') {
        if (isVowel(next)) {
          const seq = R.getFSeq(next.value);
          pushSeq(seq);
          breakdown.push({ ipa: c + next.value, out: formatSeq(seq), note: next.value === 'ɒ' ? 'fɒ（画像規定: 휘）' : 'f＋母音' });
          i += 1;
        } else if (next && (next.value === 'l' || next.value === 'r')) {
          pushSeq([{ cho: 'ㅎ', jung: 'ㅡ' }]);
          breakdown.push({ ipa: 'f', out: '흐', note: `f（${next.value} の前）` });
        } else {
          pushSeq([{ cho: 'ㅍ', jung: 'ㅡ' }]);
          breakdown.push({ ipa: 'f', out: '프', note: 'f（子音前・語末）' });
        }
        continue;
      }

      // dʒ
      if (c === 'dʒ') {
        if (isVowel(next)) {
          const seq = R.getDzhSeq(next.value);
          pushSeq(seq);
          breakdown.push({ ipa: c + next.value, out: formatSeq(seq), note: 'dʒ＋母音' });
          i += 1;
        } else if (next && next.value === 'j' && isVowel(next2)) {
          pushSeq([{ cho: 'ㅈ', jung: 'ㅟ' }]);
          breakdown.push({ ipa: 'dʒj', out: '쥐', note: 'dʒ＋j（母音は次音節）' });
          i += 1; // j を消費し、next2 の母音は次ループへ
        } else {
          pushSeq([{ cho: 'ㅈ', jung: 'ㅟ' }]);
          breakdown.push({ ipa: 'dʒ', out: '쥐', note: 'dʒ（その他の場合）' });
        }
        continue;
      }

      // tʃ
      if (c === 'tʃ') {
        if (isVowel(next)) {
          const seq = R.getTshSeq(next.value);
          pushSeq(seq);
          breakdown.push({ ipa: c + next.value, out: formatSeq(seq), note: 'tʃ＋母音' });
          i += 1;
        } else if (next && next.value === 'j' && isVowel(next2)) {
          pushSeq([{ cho: 'ㅊ', jung: 'ㅟ' }]);
          breakdown.push({ ipa: 'tʃj', out: '취', note: 'tʃ＋j（母音は次音節）' });
          i += 1;
        } else {
          pushSeq([{ cho: 'ㅊ', jung: 'ㅟ' }]);
          breakdown.push({ ipa: 'tʃ', out: '취', note: 'tʃ（その他の場合）' });
        }
        continue;
      }

      // ʃ
      if (c === 'ʃ') {
        if (next && next.value === 'j' && isVowel(next2)) {
          const seq = R.getShJSeq(next2.value);
          pushSeq(seq);
          breakdown.push({ ipa: 'ʃj' + next2.value, out: formatSeq(seq), note: 'ʃj＋母音（二重母音化）' });
          i += 2;
        } else if (isVowel(next)) {
          const seq = R.getShSeq(next.value);
          pushSeq(seq);
          breakdown.push({ ipa: c + next.value, out: formatSeq(seq), note: 'ʃ＋母音' });
          i += 1;
        } else if (next) {
          pushSeq([{ cho: 'ㅅ', jung: 'ㅠ' }]);
          breakdown.push({ ipa: 'ʃ', out: '슈', note: 'ʃ（子音・半母音前）' });
        } else {
          pushSeq([{ cho: 'ㅅ', jung: 'ㅟ' }]);
          breakdown.push({ ipa: 'ʃ', out: '쉬', note: 'ʃ（語末）' });
        }
        continue;
      }

      // ʒ
      if (c === 'ʒ') {
        if (isVowel(next)) {
          const seq = R.getZhSeq(next.value);
          if (seq) {
            pushSeq(seq);
            breakdown.push({ ipa: c + next.value, out: formatSeq(seq), note: 'ʒ＋母音' });
            i += 1;
          } else {
            pushSeq([{ cho: 'ㅈ', jung: 'ㅟ' }]);
            warnings.push(`ʒ${next.value} は規定表に個別記載がないため「쥐」＋母音で処理しました。`);
            breakdown.push({ ipa: 'ʒ', out: '쥐', note: 'ʒ（表未記載 → その他扱い）' });
          }
        } else {
          pushSeq([{ cho: 'ㅈ', jung: 'ㅟ' }]);
          breakdown.push({ ipa: 'ʒ', out: '쥐', note: 'ʒ（その他の場合）' });
        }
        continue;
      }

      // ŋ（常に終声 -ㅇ）
      if (c === 'ŋ') {
        if (lastCanTakeJong()) {
          attachJong('ㅇ');
          breakdown.push({ ipa: 'ŋ', out: '-ㅇ', note: '終声パッチム' });
        } else {
          pushSeq([{ cho: 'ㅇ', jung: 'ㅡ', jong: 'ㅇ' }]);
          breakdown.push({ ipa: 'ŋ', out: '응', note: '補完（直前に終声あり）' });
        }
        continue;
      }

      // l
      if (c === 'l') {
        const beforeVowelOrJ = isVowel(next) || (next && next.value === 'j' && isVowel(next2));
        if (beforeVowelOrJ) {
          const isWordInitial = !prev;
          const afterNasal = prev && R.NASALS.has(prev.value);
          let doubled = false;
          if (!isWordInitial && !afterNasal && lastCanTakeJong()) {
            attachJong('ㄹ');
            doubled = true;
          }
          if (next.value === 'j' && isVowel(next2)) {
            const seq = R.getJSeq('ㄹ', next2.value, true);
            pushSeq(seq);
            breakdown.push({
              ipa: 'lj' + next2.value,
              out: (doubled ? '-ㄹ' : '') + formatSeq(seq),
              note: doubled ? 'l（-ㄹㄹ-）＋j＋母音' : 'l＋j＋母音',
            });
            i += 2;
          } else {
            const jungs = R.VOWEL_JUNG[next.value];
            const seq = [{ cho: 'ㄹ', jung: jungs[0] }, ...jungs.slice(1).map((j) => ({ cho: 'ㅇ', jung: j }))];
            pushSeq(seq);
            breakdown.push({
              ipa: 'l' + next.value,
              out: (doubled ? '-ㄹ' : '') + formatSeq(seq),
              note: doubled ? 'l（母音間・非鼻音子音後 → -ㄹㄹ-）' : 'l（語頭・m/n/ŋ後 → ㄹ-）',
            });
            i += 1;
          }
        } else if (next && (next.value === 'm' || next.value === 'n') && i + 1 === tokens.length - 1) {
          if (lastCanTakeJong()) attachJong('ㄹ');
          pushSeq([{ cho: 'ㄹ', jung: 'ㅡ' }]);
          breakdown.push({ ipa: 'l', out: '-ㄹ르', note: 'l（語末 m/n の前）' });
        } else if (lastCanTakeJong()) {
          attachJong('ㄹ');
          breakdown.push({ ipa: 'l', out: '-ㄹ', note: 'l（終声パッチム）' });
        } else {
          pushSeq([{ cho: 'ㄹ', jung: 'ㅡ' }]);
          breakdown.push({ ipa: 'l', out: '르', note: 'l（補完）' });
        }
        continue;
      }

      // m
      if (c === 'm') {
        if (next && next.value === 'j' && isVowel(next2)) {
          const seq = R.getJSeq('ㅁ', next2.value, true);
          pushSeq(seq);
          breakdown.push({ ipa: 'mj' + next2.value, out: formatSeq(seq), note: 'm＋j＋母音' });
          i += 2;
        } else if (isVowel(next)) {
          const jungs = R.VOWEL_JUNG[next.value];
          const seq = [{ cho: 'ㅁ', jung: jungs[0] }, ...jungs.slice(1).map((j) => ({ cho: 'ㅇ', jung: j }))];
          pushSeq(seq);
          breakdown.push({ ipa: 'm' + next.value, out: formatSeq(seq), note: 'm＋母音' });
          i += 1;
        } else if (lastCanTakeJong()) {
          attachJong('ㅁ');
          breakdown.push({ ipa: 'm', out: '-ㅁ', note: 'm（終声パッチム）' });
        } else {
          pushSeq([{ cho: 'ㅁ', jung: 'ㅡ' }]);
          breakdown.push({ ipa: 'm', out: '므', note: 'm（補完）' });
        }
        continue;
      }

      // n
      if (c === 'n') {
        if (next && next.value === 'j' && isVowel(next2)) {
          const seq = R.getJSeq('ㄴ', next2.value, true);
          pushSeq(seq);
          breakdown.push({ ipa: 'nj' + next2.value, out: formatSeq(seq), note: 'n＋j＋母音' });
          i += 2;
        } else if (isVowel(next)) {
          const jungs = R.VOWEL_JUNG[next.value];
          const seq = [{ cho: 'ㄴ', jung: jungs[0] }, ...jungs.slice(1).map((j) => ({ cho: 'ㅇ', jung: j }))];
          pushSeq(seq);
          breakdown.push({ ipa: 'n' + next.value, out: formatSeq(seq), note: 'n＋母音' });
          i += 1;
        } else if (next && next.value === 'l' && i + 1 === tokens.length - 1) {
          pushSeq([{ cho: 'ㄴ', jung: 'ㅡ' }]);
          breakdown.push({ ipa: 'n', out: '느', note: 'n（語末 l の前）' });
        } else if (lastCanTakeJong()) {
          attachJong('ㄴ');
          breakdown.push({ ipa: 'n', out: '-ㄴ', note: 'n（終声パッチム）' });
        } else {
          pushSeq([{ cho: 'ㄴ', jung: 'ㅡ' }]);
          breakdown.push({ ipa: 'n', out: '느', note: 'n（補完）' });
        }
        continue;
      }

      // k / g + w + 母音
      if ((c === 'k' || c === 'g') && next && next.value === 'w' && isVowel(next2)) {
        const cho = c === 'k' ? 'ㅋ' : 'ㄱ';
        const seq = R.getWSeq(cho, next2.value);
        pushSeq(seq);
        breakdown.push({ ipa: c + 'w' + next2.value, out: formatSeq(seq), note: `${c}＋w＋母音` });
        i += 2;
        continue;
      }

      // k / p：母音と無声音の間は終声 -ㄱ / -ㅂ
      if ((c === 'k' || c === 'p') && isVowel(prev) && next && R.VOICELESS.has(next.value) && lastCanTakeJong()) {
        const jong = c === 'k' ? 'ㄱ' : 'ㅂ';
        attachJong(jong);
        breakdown.push({ ipa: c, out: `-${jong}`, note: `${c}（母音と無声音 ${next.value} の間）` });
        continue;
      }

      // その他基本子音
      const info = R.CONS_BASIC[c];
      if (!info) continue;

      if (info.cho && next && next.value === 'j' && isVowel(next2)) {
        const seq = R.getJSeq(info.cho, next2.value, true);
        pushSeq(seq);
        breakdown.push({ ipa: c + 'j' + next2.value, out: formatSeq(seq), note: `${c}＋j＋母音` });
        i += 2;
      } else if (info.cho && isVowel(next)) {
        const jungs = R.VOWEL_JUNG[next.value];
        const seq = [{ cho: info.cho, jung: jungs[0] }, ...jungs.slice(1).map((j) => ({ cho: 'ㅇ', jung: j }))];
        pushSeq(seq);
        breakdown.push({ ipa: c + next.value, out: formatSeq(seq), note: `${c}＋母音` });
        i += 1;
      } else if (c === 'r') {
        warnings.push('イギリス英語（BrE）では母音前以外の r は原則発音しないため省略しました。');
        breakdown.push({ ipa: 'r', out: '（省略）', note: 'BrE非母音前の r' });
      } else if (c === 'h') {
        warnings.push('後ろに母音がない h を省略しました。');
      } else if (info.def) {
        const seq = [{ cho: info.def[0], jung: info.def[1] }];
        pushSeq(seq);
        const note = c === 'dz' && isVowel(next)
          ? 'dz（表は子音前・語末「즈」のみ規定）'
          : `${c}（子音前・語末）`;
        breakdown.push({ ipa: c, out: formatSeq(seq), note });
      }
    }

    const result = syllables.map((s) => composeSyllable(s.cho, s.jung, s.jong)).join('');
    return { result, breakdown, warnings };
  }

  function convertAll(raw) {
    const { normalized, warnings: normWarnings } = normalizeInput(raw);
    if (!normalized) {
      return { normalized: '', result: '', words: [], warnings: normWarnings };
    }
    const rawWords = normalized.split(/\s+/).filter(Boolean);
    const words = rawWords.map((w) => ({ input: w, ...convertWord(w) }));
    const allWarnings = [...normWarnings];
    words.forEach((w) => w.warnings.forEach((msg) => {
      if (!allWarnings.includes(msg)) allWarnings.push(msg);
    }));
    return {
      normalized,
      result: words.map((w) => w.result).join(' '),
      words,
      warnings: allWarnings,
    };
  }

  // ===== UI 接続 =====
  const inputEl = document.getElementById('ipa-input');
  const normalizedEl = document.getElementById('normalized-text');
  const resultEl = document.getElementById('result-text');
  const warningsEl = document.getElementById('warnings-area');
  const breakdownEl = document.getElementById('breakdown-area');
  const copyBtn = document.getElementById('copy-btn');
  const clearBtn = document.getElementById('clear-btn');
  const paletteEl = document.getElementById('ipa-palette');
  const samplesEl = document.getElementById('samples-area');

  function render() {
    const data = convertAll(inputEl.value);
    normalizedEl.textContent = data.normalized ? `正規化後：/${data.normalized}/` : '';
    resultEl.textContent = data.result || '—';
    copyBtn.disabled = !data.result;

    // 警告表示
    if (data.warnings.length > 0) {
      warningsEl.style.display = 'block';
      warningsEl.innerHTML = data.warnings.map((w) => `<div>※ ${escapeHtml(w)}</div>`).join('');
    } else {
      warningsEl.style.display = 'none';
      warningsEl.innerHTML = '';
    }

    // 変換内訳表示
    if (data.words.length === 0) {
      breakdownEl.innerHTML = '<p style="color:#64748b;font-size:14px;margin:0;">発音記号を入力すると、ここに規則の内訳が表示されます。</p>';
      return;
    }

    breakdownEl.innerHTML = data.words.map((w) => {
      const chips = w.breakdown.map((b) => `
        <div class="bd-chip">
          <div class="bd-ipa">${escapeHtml(b.ipa)}</div>
          <div class="bd-arrow">↓</div>
          <div class="bd-out">${escapeHtml(b.out)}</div>
          <div class="bd-note">${escapeHtml(b.note)}</div>
        </div>
      `).join('');
      return `
        <div class="bd-word">
          ${data.words.length > 1 ? `<div class="bd-word-title">/${escapeHtml(w.input)}/ → ${escapeHtml(w.result)}</div>` : ''}
          <div class="bd-grid">${chips}</div>
        </div>
      `;
    }).join('');
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function insertAtCursor(text) {
    const start = inputEl.selectionStart ?? inputEl.value.length;
    const end = inputEl.selectionEnd ?? inputEl.value.length;
    inputEl.value = inputEl.value.slice(0, start) + text + inputEl.value.slice(end);
    inputEl.focus();
    const pos = start + text.length;
    inputEl.setSelectionRange(pos, pos);
    render();
  }

  // IPA パレット生成
  Object.entries(R.IPA_PALETTE).forEach(([label, symbols]) => {
    const group = document.createElement('div');
    group.className = 'palette-group';
    const title = document.createElement('div');
    title.className = 'palette-label';
    title.textContent = label;
    const row = document.createElement('div');
    row.className = 'palette-row';
    symbols.forEach((sym) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ipa-btn';
      btn.textContent = sym;
      btn.addEventListener('click', () => insertAtCursor(sym));
      row.appendChild(btn);
    });
    group.appendChild(title);
    group.appendChild(row);
    paletteEl.appendChild(group);
  });

  // 動作確認用サンプルボタン生成
  R.SAMPLES.forEach((sample) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sample-btn';
    btn.textContent = `${sample.label} (${sample.ref})`;
    btn.addEventListener('click', () => {
      inputEl.value = sample.ipa;
      render();
    });
    samplesEl.appendChild(btn);
  });

  inputEl.addEventListener('input', render);

  clearBtn.addEventListener('click', () => {
    inputEl.value = '';
    render();
    inputEl.focus();
  });

  copyBtn.addEventListener('click', async () => {
    const text = resultEl.textContent;
    if (!text || text === '—') return;
    try {
      await navigator.clipboard.writeText(text);
      const old = copyBtn.textContent;
      copyBtn.textContent = 'コピーしました！';
      setTimeout(() => { copyBtn.textContent = old; }, 1400);
    } catch {
      alert('コピーできませんでした。結果を選択して手動でコピーしてください。');
    }
  });

  render();
})();