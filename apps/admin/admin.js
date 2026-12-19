import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  doc,
  deleteDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBRVYFUK_aENlbf69V_uUukSVhIZ836I0o",
  authDomain: "uri-portal-7fcc5.firebaseapp.com",
  projectId: "uri-portal-7fcc5",
  storageBucket: "uri-portal-7fcc5.firebasestorage.app",
  messagingSenderId: "811324235345",
  appId: "1:811324235345:web:5ac361f7ca92d65f7b2270",
  measurementId: "G-0RBLBH9G9E"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const uploadBtn = document.getElementById("upload-btn");
const statusMsg = document.getElementById("status-msg");
const filterLevelSelect = document.getElementById("filter-level");
const wordCountEl = document.getElementById("word-count");
const wordListEl = document.getElementById("word-list");

// 取得した全単語を保持する配列と、現在編集中の単語ID
let allWords = [];
let editingWordId = null;

// 難易度ごとの並び順とバッジの色設定
const LEVEL_ORDER = { "初級": 1, "中級": 2, "上級": 3 };
const LEVEL_COLORS = {
  "初級": { bg: "#dbeafe", text: "#1d4ed8" },
  "中級": { bg: "#dcfce7", text: "#15803d" },
  "上級": { bg: "#fee2e2", text: "#b91c1c" }
};

// 初級→中級→上級の順、同じ難易度の中は単語順に並び替える共通処理
function sortWords() {
  allWords.sort((a, b) => {
    const orderA = LEVEL_ORDER[a.level] || 99;
    const orderB = LEVEL_ORDER[b.level] || 99;
    if (orderA !== orderB) return orderA - orderB;
    return (a.korean || "").localeCompare(b.korean || "", "ko");
  });
}

// 入力欄の共通スタイル
function styleInput(el) {
  el.style.width = "100%";
  el.style.boxSizing = "border-box";
  el.style.padding = "8px 10px";
  el.style.border = "1px solid #cbd5e1";
  el.style.borderRadius = "8px";
  el.style.fontSize = "14px";
  el.style.background = "#ffffff";
}

// ラベル付き入力項目を作る共通部品
function createLabeledField(labelText, inputEl) {
  const wrapper = document.createElement("div");
  const label = document.createElement("label");
  label.textContent = labelText;
  label.style.display = "block";
  label.style.fontSize = "12px";
  label.style.fontWeight = "bold";
  label.style.color = "#475569";
  label.style.marginBottom = "4px";
  styleInput(inputEl);
  wrapper.appendChild(label);
  wrapper.appendChild(inputEl);
  return wrapper;
}

// 1. Firestoreから全単語を読み込んで一覧を更新する処理
async function loadWordList() {
  wordCountEl.textContent = "データベースから読み込み中...";
  wordListEl.innerHTML = "";

  try {
    const snapshot = await getDocs(collection(db, "word"));
    allWords = [];

    snapshot.forEach((docSnap) => {
      allWords.push({
        id: docSnap.id,
        ...docSnap.data()
      });
    });

    editingWordId = null;
    sortWords();
    renderWordList();
  } catch (error) {
    console.error("単語一覧の読み込みエラー:", error);
    wordCountEl.style.color = "#dc2626";
    wordCountEl.textContent = "❌ 一覧の読み込みに失敗しました: " + error.message;
  }
}

// 2. 指定した単語をFirestoreから削除する処理
async function deleteWord(word, buttonEl) {
  const confirmed = confirm(
    `「${word.korean || ""}（${word.answer || ""}）」を削除しますか？\n※この操作は取り消せません。`
  );
  if (!confirmed) return;

  buttonEl.disabled = true;
  buttonEl.textContent = "削除中...";

  try {
    await deleteDoc(doc(db, "word", word.id));
    allWords = allWords.filter((item) => item.id !== word.id);
    if (editingWordId === word.id) {
      editingWordId = null;
    }
    renderWordList();
  } catch (error) {
    console.error("単語削除エラー:", error);
    alert("削除に失敗しました: " + error.message);
    buttonEl.disabled = false;
    buttonEl.textContent = "削除";
  }
}

// 3. 編集内容をFirestoreに上書き保存する処理
async function saveWordEdit(word, fields, saveBtn, cancelBtn) {
  const level = fields.levelSelect.value;
  const korean = fields.koreanInput.value.trim();
  const answer = fields.answerInput.value.trim();
  const choices = fields.choiceInputs.map((input) => input.value.trim());

  if (!korean || !answer) {
    alert("単語（korean）と正解（answer）を入力してください。");
    return;
  }

  if (choices.some((c) => c === "")) {
    alert("選択肢1〜4をすべて入力してください。");
    return;
  }

  // 他のレコードと単語が重複していないか確認
  const duplicate = allWords.find(
    (item) => item.id !== word.id && (item.korean || "").trim() === korean
  );
  if (duplicate) {
    const proceed = confirm(
      `同じ単語「${korean}」がすでに登録されています。\nこのまま保存しますか？`
    );
    if (!proceed) return;
  }

  // 正解が4択の中に含まれているか確認（正誤判定ミスを防止）
  if (!choices.includes(answer)) {
    const proceed = confirm(
      `正解「${answer}」が選択肢1〜4の中に含まれていません。\nこのまま保存しますか？`
    );
    if (!proceed) return;
  }

  saveBtn.disabled = true;
  cancelBtn.disabled = true;
  saveBtn.textContent = "保存中...";

  const updatedData = {
    korean,
    answer,
    choice: choices,
    level
  };

  try {
    await updateDoc(doc(db, "word", word.id), updatedData);

    allWords = allWords.map((item) =>
      item.id === word.id ? { ...item, ...updatedData } : item
    );
    sortWords();
    editingWordId = null;
    renderWordList();
  } catch (error) {
    console.error("単語更新エラー:", error);
    alert("保存に失敗しました: " + error.message);
    saveBtn.disabled = false;
    cancelBtn.disabled = false;
    saveBtn.textContent = "保存";
  }
}

// 4. 編集モードのカード画面を作る処理
function renderEditForm(word) {
  const item = document.createElement("div");
  item.style.border = "1.5px solid #60a5fa";
  item.style.borderRadius = "10px";
  item.style.padding = "14px";
  item.style.background = "#eff6ff";
  item.style.display = "flex";
  item.style.flexDirection = "column";
  item.style.gap = "10px";

  const title = document.createElement("div");
  title.textContent = "✏️ 単語を編集中";
  title.style.fontWeight = "bold";
  title.style.fontSize = "14px";
  title.style.color = "#1d4ed8";

  // 難易度セレクト
  const levelSelect = document.createElement("select");
  const levelOptions = ["初級", "中級", "上級"];
  if (word.level && !levelOptions.includes(word.level)) {
    levelOptions.push(word.level);
  }
  levelOptions.forEach((lvl) => {
    const opt = document.createElement("option");
    opt.value = lvl;
    opt.textContent = lvl;
    levelSelect.appendChild(opt);
  });
  levelSelect.value = word.level || "初級";

  // 単語・正解の入力欄
  const koreanInput = document.createElement("input");
  koreanInput.type = "text";
  koreanInput.value = word.korean || "";

  const answerInput = document.createElement("input");
  answerInput.type = "text";
  answerInput.value = word.answer || "";

  const topGrid = document.createElement("div");
  topGrid.style.display = "grid";
  topGrid.style.gridTemplateColumns = "repeat(auto-fit, minmax(140px, 1fr))";
  topGrid.style.gap = "8px";
  topGrid.appendChild(createLabeledField("難易度", levelSelect));
  topGrid.appendChild(createLabeledField("単語（ハングル）", koreanInput));
  topGrid.appendChild(createLabeledField("正解（日本語）", answerInput));

  // 選択肢1〜4の入力欄
  const choicesGrid = document.createElement("div");
  choicesGrid.style.display = "grid";
  choicesGrid.style.gridTemplateColumns = "repeat(auto-fit, minmax(140px, 1fr))";
  choicesGrid.style.gap = "8px";

  const existingChoices = Array.isArray(word.choice) ? word.choice : [];
  const choiceInputs = [];
  for (let i = 0; i < 4; i++) {
    const input = document.createElement("input");
    input.type = "text";
    input.value = existingChoices[i] || "";
    choiceInputs.push(input);
    choicesGrid.appendChild(createLabeledField(`選択肢${i + 1}`, input));
  }

  // 保存・キャンセルボタン
  const btnRow = document.createElement("div");
  btnRow.style.display = "flex";
  btnRow.style.justifyContent = "flex-end";
  btnRow.style.gap = "8px";
  btnRow.style.marginTop = "4px";

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.textContent = "キャンセル";
  cancelBtn.style.padding = "6px 14px";
  cancelBtn.style.fontSize = "13px";
  cancelBtn.style.fontWeight = "bold";
  cancelBtn.style.color = "#475569";
  cancelBtn.style.background = "#ffffff";
  cancelBtn.style.border = "1px solid #cbd5e1";
  cancelBtn.style.borderRadius = "6px";
  cancelBtn.style.cursor = "pointer";
  cancelBtn.addEventListener("click", () => {
    editingWordId = null;
    renderWordList();
  });

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.textContent = "保存";
  saveBtn.style.padding = "6px 16px";
  saveBtn.style.fontSize = "13px";
  saveBtn.style.fontWeight = "bold";
  saveBtn.style.color = "#ffffff";
  saveBtn.style.background = "#2563eb";
  saveBtn.style.border = "none";
  saveBtn.style.borderRadius = "6px";
  saveBtn.style.cursor = "pointer";
  saveBtn.addEventListener("click", () =>
    saveWordEdit(
      word,
      { levelSelect, koreanInput, answerInput, choiceInputs },
      saveBtn,
      cancelBtn
    )
  );

  btnRow.appendChild(cancelBtn);
  btnRow.appendChild(saveBtn);

  item.appendChild(title);
  item.appendChild(topGrid);
  item.appendChild(choicesGrid);
  item.appendChild(btnRow);

  return item;
}

// 5. 画面に単語一覧を描画する処理
function renderWordList() {
  const selectedFilter = filterLevelSelect.value;
  const filtered = selectedFilter === "すべて"
    ? allWords
    : allWords.filter((item) => item.level === selectedFilter);

  wordCountEl.style.color = "#64748b";
  wordCountEl.textContent = `全 ${allWords.length} 問登録済み（表示中: ${filtered.length} 問）`;
  wordListEl.innerHTML = "";

  if (filtered.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.style.color = "#64748b";
    emptyMsg.style.textAlign = "center";
    emptyMsg.textContent = "該当する単語が登録されていません。";
    wordListEl.appendChild(emptyMsg);
    return;
  }

  filtered.forEach((word) => {
    // 編集中の単語だけ入力フォームに切り替えて表示する
    if (editingWordId === word.id) {
      wordListEl.appendChild(renderEditForm(word));
      return;
    }

    // 1単語ごとの枠
    const item = document.createElement("div");
    item.style.border = "1px solid #e2e8f0";
    item.style.borderRadius = "10px";
    item.style.padding = "12px 14px";
    item.style.background = "#f8fafc";

    // 上段全体：左に単語情報、右に操作ボタン
    const headerRow = document.createElement("div");
    headerRow.style.display = "flex";
    headerRow.style.justifyContent = "space-between";
    headerRow.style.alignItems = "flex-start";
    headerRow.style.gap = "10px";

    // 左側：難易度バッジ + 単語 + 正解
    const topRow = document.createElement("div");
    topRow.style.display = "flex";
    topRow.style.alignItems = "center";
    topRow.style.flexWrap = "wrap";
    topRow.style.gap = "8px";

    const badge = document.createElement("span");
    const levelText = word.level || "未設定";
    const color = LEVEL_COLORS[levelText] || { bg: "#e2e8f0", text: "#475569" };
    badge.textContent = levelText;
    badge.style.background = color.bg;
    badge.style.color = color.text;
    badge.style.fontSize = "12px";
    badge.style.fontWeight = "bold";
    badge.style.padding = "2px 8px";
    badge.style.borderRadius = "999px";

    const wordText = document.createElement("span");
    wordText.textContent = word.korean || "";
    wordText.style.fontWeight = "bold";
    wordText.style.fontSize = "16px";

    const answerText = document.createElement("span");
    answerText.textContent = `→ ${word.answer || ""}`;
    answerText.style.color = "#334155";
    answerText.style.fontSize = "15px";

    topRow.appendChild(badge);
    topRow.appendChild(wordText);
    topRow.appendChild(answerText);

    // 右側：編集・削除ボタン
    const actionArea = document.createElement("div");
    actionArea.style.display = "flex";
    actionArea.style.gap = "6px";
    actionArea.style.flexShrink = "0";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "編集";
    editBtn.style.padding = "4px 10px";
    editBtn.style.fontSize = "12px";
    editBtn.style.fontWeight = "bold";
    editBtn.style.color = "#1d4ed8";
    editBtn.style.background = "#dbeafe";
    editBtn.style.border = "1px solid #93c5fd";
    editBtn.style.borderRadius = "6px";
    editBtn.style.cursor = "pointer";
    editBtn.addEventListener("click", () => {
      editingWordId = word.id;
      renderWordList();
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.textContent = "削除";
    deleteBtn.style.padding = "4px 10px";
    deleteBtn.style.fontSize = "12px";
    deleteBtn.style.fontWeight = "bold";
    deleteBtn.style.color = "#b91c1c";
    deleteBtn.style.background = "#fee2e2";
    deleteBtn.style.border = "1px solid #fca5a5";
    deleteBtn.style.borderRadius = "6px";
    deleteBtn.style.cursor = "pointer";
    deleteBtn.addEventListener("click", () => deleteWord(word, deleteBtn));

    actionArea.appendChild(editBtn);
    actionArea.appendChild(deleteBtn);
    headerRow.appendChild(topRow);
    headerRow.appendChild(actionArea);

    // 下段：選択肢の表示
    const choicesText = document.createElement("div");
    const choices = Array.isArray(word.choice) ? word.choice.join(" / ") : "";
    choicesText.textContent = `選択肢: ${choices}`;
    choicesText.style.color = "#64748b";
    choicesText.style.fontSize = "13px";
    choicesText.style.marginTop = "6px";

    item.appendChild(headerRow);
    item.appendChild(choicesText);
    wordListEl.appendChild(item);
  });
}

// 難易度フィルターを変更したら編集状態を閉じて一覧を描き直す
filterLevelSelect.addEventListener("change", () => {
  editingWordId = null;
  renderWordList();
});

// 6. 既存：CSV一括登録の処理
uploadBtn.addEventListener("click", async () => {
  const fileInput = document.getElementById("csv-file");
  const selectedLevel = document.getElementById("level-select").value;
  const file = fileInput.files[0];

  if (!file) {
    statusMsg.style.color = "#dc2626";
    statusMsg.textContent = "⚠️ CSVファイルを選択してください。";
    return;
  }

  uploadBtn.disabled = true;
  statusMsg.style.color = "#2563eb";
  statusMsg.textContent = "既存データを確認して登録中...";

  try {
    const snapshot = await getDocs(collection(db, "word"));
    const existingWords = new Set();
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.korean) {
        existingWords.add(data.korean.trim());
      }
    });

    const rawText = await file.text();
    const cleanText = rawText.replace(/^\uFEFF/, "");
    const lines = cleanText.split(/\r?\n/).filter((line) => line.trim() !== "");

    if (lines.length === 0) {
      throw new Error("CSVファイルの中身が空です。");
    }

    const firstCols = lines[0].split(",").map((c) => c.trim().toLowerCase());
    const startIndex = (firstCols[0] === "korean" && firstCols[1] === "answer") ? 1 : 0;

    let successCount = 0;
    let skipCount = 0;

    for (let i = startIndex; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim());

      if (cols.length >= 6 && cols[0] && cols[1]) {
        if (existingWords.has(cols[0])) {
          skipCount++;
          continue;
        }

        const wordData = {
          korean: cols[0],
          answer: cols[1],
          choice: [cols[2], cols[3], cols[4], cols[5]],
          level: selectedLevel
        };

        await addDoc(collection(db, "word"), wordData);
        existingWords.add(cols[0]);
        successCount++;
      }
    }

    statusMsg.style.color = "#16a34a";
    statusMsg.textContent = `✅ 「${selectedLevel}」として ${successCount} 問を新規登録しました（重複スキップ: ${skipCount} 問）`;
    fileInput.value = "";

    await loadWordList();
  } catch (error) {
    console.error("一括登録エラー:", error);
    statusMsg.style.color = "#dc2626";
    statusMsg.textContent = "❌ 登録中にエラーが発生しました: " + error.message;
  } finally {
    uploadBtn.disabled = false;
  }
});

// ページを開いたときに一覧を読み込む
loadWordList();