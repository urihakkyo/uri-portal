import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getFirestore, collection, getDocs } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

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

// localStorageに間違えた単語IDを保存するためのキー名
const STORAGE_KEY = "uri_portal_wrong_words";

let allWords = [];          // Firestoreから取得した全単語データ
let words = [];             // 今回の出題用データ（シャッフル済み）
let sessionWrongWords = []; // 今回のプレイで間違えた単語リスト
let currentIndex = 0;
let score = 0;
let isReviewMode = false;   // 復習モード中かどうか

// フィッシャー–イェーツのシャッフルアルゴリズム（配列を均等確率でランダム化）
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// localStorageから間違えた単語のID一覧（Set）を読み込む
function getWrongWordIds() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? new Set(JSON.parse(saved)) : new Set();
  } catch (e) {
    console.warn("復習履歴の読み込みエラー:", e);
    return new Set();
  }
}

// localStorageへ間違えた単語のID一覧を保存する
function saveWrongWordIds(idSet) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...idSet]));
  } catch (e) {
    console.warn("復習履歴の保存エラー:", e);
  }
}

// 1. Firestoreから全単語データを読み込む処理
async function loadWords() {
  try {
    const querySnapshot = await getDocs(collection(db, "word"));
    allWords = [];
    querySnapshot.forEach((doc) => {
      allWords.push({
        id: doc.id,
        ...doc.data()
      });
    });

    document.getElementById("loading-msg").textContent =
      "学習したい難易度を選んでください（全" + allWords.length + "問登録済み）";
    document.getElementById("level-buttons").style.display = "flex";

    // 保存されている苦手単語がある場合、スタート画面に復習ボタンを表示する
    const wrongIds = getWrongWordIds();
    const reviewTargets = allWords.filter((item) => wrongIds.has(item.id));
    if (reviewTargets.length > 0) {
      document.getElementById("review-section").style.display = "block";
      document.getElementById("review-btn").textContent =
        "🔥 苦手な単語を復習（" + reviewTargets.length + "問）";
    }
  } catch (error) {
    console.error("データ取得エラー:", error);
    document.getElementById("loading-msg").textContent = "データの読み込みに失敗しました";
  }
}

// 2A. 難易度ボタンが押されたときの開始処理（ランダム出題）
window.startQuiz = function(selectedLevel) {
  const filtered = selectedLevel === "すべて"
    ? allWords
    : allWords.filter((item) => item.level === selectedLevel);

  if (filtered.length === 0) {
    alert("「" + selectedLevel + "」の問題はまだ登録されていません。");
    return;
  }

  isReviewMode = false;
  sessionWrongWords = [];
  words = shuffleArray(filtered);

  beginSession();
};

// 2B. スタート画面の「苦手な単語を復習」ボタンから開始する処理
window.startReview = function() {
  const wrongIds = getWrongWordIds();
  const reviewTargets = allWords.filter((item) => wrongIds.has(item.id));

  if (reviewTargets.length === 0) {
    alert("現在復習が必要な単語はありません！");
    return;
  }

  isReviewMode = true;
  sessionWrongWords = [];
  words = shuffleArray(reviewTargets);

  beginSession();
};

// 2C. 結果画面の「今回間違えた問題だけを復習する」ボタンから開始する処理
window.retrySessionWrong = function() {
  if (sessionWrongWords.length === 0) return;

  isReviewMode = true;
  words = shuffleArray(sessionWrongWords);
  sessionWrongWords = [];

  beginSession();
};

// 出題画面へ切り替える共通処理
function beginSession() {
  document.getElementById("start-screen").style.display = "none";
  document.getElementById("finish-screen").style.display = "none";
  document.getElementById("quiz-area").style.display = "block";

  currentIndex = 0;
  score = 0;
  showQuestion();
}

// 3. 問題を画面に表示する処理
function showQuestion() {
  const current = words[currentIndex];
  const modeLabel = isReviewMode ? "【復習モード】 " : "";
  document.getElementById("progress").textContent =
    modeLabel + (currentIndex + 1) + " / " + words.length + "（" + (current.level || "未設定") + "）";
  document.getElementById("question-word").textContent = current.korean;
  document.getElementById("result-area").style.display = "none";

  const choicesDiv = document.getElementById("choices");
  choicesDiv.innerHTML = "";

  // 4つの選択肢の並び順もシャッフルして出題する
  const shuffledChoices = shuffleArray(current.choice);

  shuffledChoices.forEach((choice) => {
    const btn = document.createElement("button");
    btn.className = "choice-btn";
    btn.textContent = choice;
    btn.onclick = () => checkAnswer(choice, btn);
    choicesDiv.appendChild(btn);
  });
}

// 4. 答え合わせの処理（正誤記録・ボタンロック）
function checkAnswer(selected, clickedBtn) {
  const current = words[currentIndex];
  const judgeText = document.getElementById("judge-text");
  const wrongIds = getWrongWordIds();

  // 回答後は全選択肢ボタンを無効化し、正解と選択箇所を色分けする
  const allChoiceBtns = document.querySelectorAll("#choices .choice-btn");
  allChoiceBtns.forEach((btn) => {
    btn.disabled = true;
    if (btn.textContent === current.answer) {
      btn.style.background = "#dcfce7";
      btn.style.borderColor = "#16a34a";
      btn.style.color = "#15803d";
    }
  });

  if (selected === current.answer) {
    judgeText.textContent = "⭕ 正解！";
    judgeText.style.color = "#16a34a";
    score++;

    // 復習モードで正解した場合は、苦手リストから自動削除する
    if (isReviewMode && wrongIds.has(current.id)) {
      wrongIds.delete(current.id);
      saveWrongWordIds(wrongIds);
    }
  } else {
    judgeText.textContent = "❌ 不正解... 正解は「" + current.answer + "」";
    judgeText.style.color = "#dc2626";
    clickedBtn.style.background = "#fee2e2";
    clickedBtn.style.borderColor = "#dc2626";
    clickedBtn.style.color = "#b91c1c";

    // 間違えた単語をブラウザ（localStorage）と今回のミス一覧に記録する
    wrongIds.add(current.id);
    saveWrongWordIds(wrongIds);

    if (!sessionWrongWords.some((w) => w.id === current.id)) {
      sessionWrongWords.push(current);
    }
  }

  document.getElementById("result-area").style.display = "block";
}

// 5. 次の問題へ進む・結果画面を表示する処理
window.nextQuestion = function() {
  currentIndex++;
  if (currentIndex < words.length) {
    showQuestion();
  } else {
    document.getElementById("quiz-area").style.display = "none";
    document.getElementById("finish-screen").style.display = "block";

    document.getElementById("score-text").textContent =
      "スコア: " + score + " / " + words.length + " 問正解";

    const retryBtn = document.getElementById("retry-wrong-btn");
    const hintText = document.getElementById("review-hint");

    if (sessionWrongWords.length > 0) {
      retryBtn.style.display = "block";
      retryBtn.textContent = "🔥 今回間違えた " + sessionWrongWords.length + " 問だけを復習する";
      hintText.textContent = "間違えた単語はブラウザに自動保存されました。いつでも復習できます。";
    } else {
      retryBtn.style.display = "none";
      hintText.textContent = isReviewMode
        ? "🎉 復習問題をすべて克服しました！"
        : "🎉 全問正解です！素晴らしい！";
    }
  }
};

// ページを開いたら最初にデータベースから読み込み開始
loadWords();