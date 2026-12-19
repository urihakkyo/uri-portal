import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import {
    getFirestore,
    collection,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    query,
    where
} from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

// 既存の study.js / admin.js と同じ Firebase プロジェクト設定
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

// 既存4択アプリの word コレクションと混ざらないよう別名で管理
const WORDS_COLLECTION = "typing_words";
const RANKINGS_COLLECTION = "typing_rankings";

// GET /api/words の代わり
export async function fetchWords() {
    const snap = await getDocs(collection(db, WORDS_COLLECTION));
    const rows = [];
    snap.forEach(docSnap => {
        const d = docSnap.data();
        rows.push({
            id: docSnap.id,
            korean: d.korean || "",
            jamo: d.jamo || "",
            difficulty: d.difficulty || "基礎1-1",
            category: d.category || "",
            created_at_ms: Number(d.created_at_ms) || 0
        });
    });

    // 登録順（server.py の ORDER BY id 相当）に整列
    rows.sort((a, b) => {
        if (a.created_at_ms !== b.created_at_ms) return a.created_at_ms - b.created_at_ms;
        return a.id.localeCompare(b.id);
    });
    return rows;
}

// POST /api/words の代わり
export async function addWord({ korean, jamo, difficulty, category, created_at_ms }) {
    const ref = await addDoc(collection(db, WORDS_COLLECTION), {
        korean: String(korean || "").trim(),
        jamo: String(jamo || "").trim(),
        difficulty: String(difficulty || "基礎1-1").trim(),
        category: String(category || "").trim(),
        created_at_ms: Number(created_at_ms) || Date.now()
    });
    return { id: ref.id, message: "登録しました" };
}

// PUT /api/words/:id の代わり
export async function updateWord(id, { korean, jamo, difficulty, category }) {
    await updateDoc(doc(db, WORDS_COLLECTION, String(id)), {
        korean: String(korean || "").trim(),
        jamo: String(jamo || "").trim(),
        difficulty: String(difficulty || "基礎1-1").trim(),
        category: String(category || "").trim()
    });
    return { message: "更新しました" };
}

// DELETE /api/words/:id の代わり
export async function deleteWord(id) {
    await deleteDoc(doc(db, WORDS_COLLECTION, String(id)));
    return { message: "削除しました" };
}

// GET /api/ranking の代わり
export async function fetchRanking(difficulty = "") {
    const colRef = collection(db, RANKINGS_COLLECTION);
    const q = difficulty ? query(colRef, where("difficulty", "==", difficulty)) : colRef;
    const snap = await getDocs(q);

    const rows = [];
    snap.forEach(docSnap => {
        const d = docSnap.data();
        rows.push({
            id: docSnap.id,
            nickname: d.nickname || "名無し",
            difficulty: d.difficulty || "",
            score: Number(d.score) || 0,
            clear_time: Number(d.clear_time) || 0,
            created_at_ms: Number(d.created_at_ms) || 0
        });
    });

    // スコア降順 → タイム昇順 → 登録順（server.py と同じ並び替え）
    rows.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.clear_time !== b.clear_time) return a.clear_time - b.clear_time;
        return a.created_at_ms - b.created_at_ms;
    });
    return rows.slice(0, 5);
}

// POST /api/ranking の代わり
export async function addRanking({ nickname, difficulty, score, clear_time }) {
    const cleanName = (String(nickname || "").trim() || "名無し").slice(0, 20);
    const ref = await addDoc(collection(db, RANKINGS_COLLECTION), {
        nickname: cleanName,
        difficulty: String(difficulty || "").trim(),
        score: Number(score) || 0,
        clear_time: Number(clear_time) || 0,
        created_at_ms: Date.now()
    });
    return { id: ref.id, message: "登録しました" };
}