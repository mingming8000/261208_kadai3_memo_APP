// ============================================================
// G's × Claude ログ（第3回課題：メモ帳アプリ）
// 講義で習ったことの使いどころ
//   - localStorage.setItem / getItem / removeItem … save() load() 下書き
//   - JSON.stringify / JSON.parse ………………………… 記録の配列をまるごと保存
//   - 配列と繰り返し（for / forEach / filter）……… 一覧・集計・カレンダー
//   - オブジェクト …………………………………………… 1件の記録 = 1つのオブジェクト
//   - 関数 …………………………………………………… render() などに役割ごとに分割
//   - jQuery（on / val / append / fadeIn）……………… 画面の操作
// ============================================================

const STORAGE_KEY = "gsClaudeLog_v1";   // 記録の配列
const DRAFT_KEY = "gsClaudeLog_draft";  // 書きかけの下書き

// ---- イベントの種類（配列＋オブジェクト） ----
const EVENTS = [
    { key: "lecture", label: "講義",       icon: "🎓" },
    { key: "kadai",   label: "課題",       icon: "📝" },
    { key: "claude",  label: "Claudeで作った", icon: "✨" },
    { key: "insight", label: "気付き",     icon: "💡" },
    { key: "tips",    label: "Tips",       icon: "🔧" },
    { key: "ref",     label: "参考情報",   icon: "🔗" },
    { key: "mentor",  label: "メンタリング", icon: "🗣️" }
];

// ---- 講義の一覧（PROコース） ----
const LECTURES = [
    { key: "",   label: "（講義なし）" },
    { key: "00", label: "00 チーズアカデミー（HTML/CSS）" },
    { key: "01", label: "01 AIと作る時代のエンジニア" },
    { key: "02", label: "02 Git" },
    { key: "03", label: "03 JavaScript" },
    { key: "04", label: "04 TypeScript" },
    { key: "05", label: "05 Next.js" },
    { key: "06", label: "06 PHP" },
    { key: "07", label: "07 データベース設計" },
    { key: "08", label: "08 Laravel" },
    { key: "S",  label: "特別 AI時代のセキュリティ講座" },
    { key: "X",  label: "その他" }
];

// ---- イベントごとの書き出しテンプレート ----
const TEMPLATES = {
    lecture: "■ 学んだこと\n・\n\n■ 手を動かしたこと\n・\n\n■ 次にやること\n・",
    kadai:   "■ どんな作品か\n・\n\n■ 工夫した点\n・\n\n■ 難しかった点・次にやりたいこと\n・",
    claude:  "■ Claudeに頼んだこと\n・\n\n■ できたもの\n・\n\n■ 自分で確かめたこと・直したこと\n・",
    insight: "■ 気付いたこと\n・\n\n■ きっかけ\n・",
    tips:    "■ やり方\n・\n\n■ どこで使えるか\n・",
    ref:     "■ 何の情報か\n・\n\n■ 役に立つところ\n・",
    mentor:  "■ 相談したこと\n・\n\n■ もらったアドバイス\n・\n\n■ 次の一歩\n・"
};

const WEEK = ["日", "月", "火", "水", "木", "金", "土"];

// ---- 状態 ----
let logs = [];             // 全記録（配列）
let editingId = null;      // 編集中の記録のid（新規ならnull）
let currentEvent = "claude";
let filters = { text: "", event: "all", lecture: "all", star: false, date: null };
let draftTimer = null;

// ============================================================
// 小さな道具（関数）
// ============================================================

// 画面に出す文字を安全にする（<script> などを無効化）
function escapeHtml(str) {
    return String(str == null ? "" : str)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// Date → "2026-12-01"（日本時間のまま）
function toDateStr(d) {
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
}

function todayStr() {
    return toDateStr(new Date());
}

// "2026-12-01" → "12/1（火）"
function prettyDate(str) {
    const p = str.split("-");
    const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    return (d.getMonth() + 1) + "/" + d.getDate() + "（" + WEEK[d.getDay()] + "）";
}

function nowTime() {
    const d = new Date();
    return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
}

function findEvent(key) {
    for (let i = 0; i < EVENTS.length; i++) {
        if (EVENTS[i].key === key) return EVENTS[i];
    }
    return EVENTS[0];
}

function findLecture(key) {
    for (let i = 0; i < LECTURES.length; i++) {
        if (LECTURES[i].key === key) return LECTURES[i];
    }
    return LECTURES[0];
}

function toast(msg) {
    $("#toast").text(msg).addClass("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { $("#toast").removeClass("show"); }, 2200);
}

function copyText(text, msg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { toast(msg); }, function () { fallbackCopy(text, msg); });
    } else {
        fallbackCopy(text, msg);
    }
}

function fallbackCopy(text, msg) {
    const $t = $("<textarea>").val(text).css({ position: "fixed", top: "-1000px" }).appendTo("body");
    $t[0].select();
    try { document.execCommand("copy"); toast(msg); } catch (e) { toast("コピーできませんでした"); }
    $t.remove();
}

// ============================================================
// localStorage への保存と読み込み（JSON）
// ============================================================

function load() {
    try {
        const json = localStorage.getItem(STORAGE_KEY);
        logs = json ? JSON.parse(json) : [];
        if (!Array.isArray(logs)) logs = [];
    } catch (e) {
        logs = [];
    }
}

function save() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
        return true;
    } catch (e) {
        toast("保存できませんでした（容量オーバーかプライベートモード）");
        return false;
    }
}

// ============================================================
// 入力フォーム
// ============================================================

function buildFormParts() {
    // イベントのチップ（繰り返しで生成）
    let chips = "";
    EVENTS.forEach(function (ev) {
        chips += '<li data-event="' + ev.key + '" class="chip ev-' + ev.key + '">' + ev.icon + " " + ev.label + "</li>";
    });
    $("#event-chips").html(chips);

    let filterChips = '<li data-event="all" class="chip">すべて</li>' + chips;
    $("#filter-chips").html(filterChips);

    // 講義のセレクトボックス
    let opts = "";
    let filterOpts = '<option value="all">講義：すべて</option>';
    LECTURES.forEach(function (lec) {
        opts += '<option value="' + lec.key + '">' + escapeHtml(lec.label) + "</option>";
        filterOpts += '<option value="' + lec.key + '">' + escapeHtml(lec.label) + "</option>";
    });
    $("#lecture").html(opts);
    $("#filter-lecture").html(filterOpts);
}

function setEvent(key) {
    currentEvent = key;
    $("#event-chips .chip").removeClass("active");
    $('#event-chips .chip[data-event="' + key + '"]').addClass("active");
}

function readForm() {
    const tags = $("#tags").val().split(/[,、，]/).map(function (t) { return t.trim(); })
        .filter(function (t) { return t !== ""; });
    return {
        event: currentEvent,
        date: $("#date").val() || todayStr(),
        lecture: $("#lecture").val(),
        title: $("#title").val().trim(),
        body: $("#text_area").val(),
        link: $("#link").val().trim(),
        tags: tags,
        star: $("#star").prop("checked")
    };
}

function fillForm(item) {
    setEvent(item.event);
    $("#date").val(item.date);
    $("#lecture").val(item.lecture);
    $("#title").val(item.title);
    $("#text_area").val(item.body);
    $("#link").val(item.link);
    $("#tags").val((item.tags || []).join(", "));
    $("#star").prop("checked", !!item.star);
}

function resetForm() {
    editingId = null;
    fillForm({ event: currentEvent, date: todayStr(), lecture: $("#lecture").val() || "", title: "", body: "", link: "", tags: [], star: false });
    $("#form-title").text("記録する");
    $("#save").html("保存<small>Ctrl+Enter</small>");
    $(".form-card").removeClass("editing");
    localStorage.removeItem(DRAFT_KEY);
    $("#draft-status").text("");
}

// 書きかけを数秒ごとに自動保存（参考動画④の型）
function scheduleDraft() {
    if (editingId) return;      // 編集中は下書きを作らない
    clearTimeout(draftTimer);
    draftTimer = setTimeout(function () {
        const f = readForm();
        if (f.title === "" && f.body === "") return;
        try {
            localStorage.setItem(DRAFT_KEY, JSON.stringify(f));
            $("#draft-status").text("下書き保存 " + nowTime());
        } catch (e) { /* 下書きは保存できなくても続ける */ }
    }, 1500);
}

function restoreDraft() {
    try {
        const json = localStorage.getItem(DRAFT_KEY);
        if (!json) return;
        fillForm(JSON.parse(json));
        $("#draft-status").text("下書きを復元しました");
    } catch (e) { /* 壊れた下書きは無視 */ }
}

// 1. 保存（新規 or 更新）
function onSave() {
    const f = readForm();
    if (f.title === "" && f.body.trim() === "") {
        toast("タイトルか内容を入れてください");
        $("#title").focus();
        return;
    }
    if (f.title === "") {
        f.title = f.body.trim().split("\n")[0].replace(/^■\s*/, "").slice(0, 40);
    }
    const stamp = new Date().toISOString();

    if (editingId) {
        for (let i = 0; i < logs.length; i++) {
            if (logs[i].id === editingId) {
                logs[i] = $.extend({}, logs[i], f, { updatedAt: stamp });
            }
        }
        toast("更新しました");
    } else {
        f.id = "log" + Date.now() + Math.random().toString(36).slice(2, 6);
        f.time = f.date === todayStr() ? nowTime() : "";
        f.createdAt = stamp;
        f.updatedAt = stamp;
        logs.push(f);
        toast("保存しました");
    }
    if (save()) {
        resetForm();
        render();
    }
}

function startEdit(id) {
    for (let i = 0; i < logs.length; i++) {
        if (logs[i].id === id) {
            editingId = id;
            fillForm(logs[i]);
            $("#form-title").text("編集中");
            $("#save").html("更新<small>Ctrl+Enter</small>");
            $(".form-card").addClass("editing");
            $("html, body").animate({ scrollTop: $(".form-card").offset().top - 16 }, 250);
            $("#title").focus();
            return;
        }
    }
}

// ============================================================
// 絞り込みと一覧表示
// ============================================================

function filteredLogs() {
    const q = filters.text.toLowerCase();
    return logs.filter(function (item) {
        if (filters.event !== "all" && item.event !== filters.event) return false;
        if (filters.lecture !== "all" && item.lecture !== filters.lecture) return false;
        if (filters.star && !item.star) return false;
        if (filters.date && item.date !== filters.date) return false;
        if (q) {
            const hay = (item.title + " " + item.body + " " + (item.tags || []).join(" ") + " " + item.link).toLowerCase();
            if (hay.indexOf(q) === -1) return false;
        }
        return true;
    });
}

// 新しい日付が上、同じ日の中は新しい順
function sortLogs(arr) {
    return arr.slice().sort(function (a, b) {
        if (a.date !== b.date) return a.date < b.date ? 1 : -1;
        return (a.createdAt || "") < (b.createdAt || "") ? 1 : -1;
    });
}

function linkHtml(link) {
    if (!link) return "";
    if (/^https?:\/\//i.test(link)) {
        return '<a class="item-link" href="' + escapeHtml(link) + '" target="_blank" rel="noopener noreferrer">↗ ' + escapeHtml(link) + "</a>";
    }
    return '<button type="button" class="item-path" data-copy="' + escapeHtml(link) + '" title="押すとコピー">📁 ' + escapeHtml(link) + "</button>";
}

function itemHtml(item) {
    const ev = findEvent(item.event);
    const lec = item.lecture ? '<span class="badge lec">' + escapeHtml(findLecture(item.lecture).label) + "</span>" : "";
    let tags = "";
    (item.tags || []).forEach(function (t) {
        tags += '<button type="button" class="tag" data-tag="' + escapeHtml(t) + '">#' + escapeHtml(t) + "</button>";
    });
    const long = (item.body || "").split("\n").length > 6 || (item.body || "").length > 280;

    return '' +
        '<article class="item ev-' + ev.key + (item.star ? " starred" : "") + '" data-id="' + item.id + '">' +
        '  <label class="item-check"><input type="checkbox" class="select" value="' + item.id + '"></label>' +
        '  <div class="item-main">' +
        '    <div class="item-meta">' +
        '      <span class="badge ev">' + ev.icon + " " + ev.label + "</span>" + lec +
        (item.time ? '<span class="time">' + item.time + "</span>" : "") +
        "    </div>" +
        '    <h3 class="item-title">' + escapeHtml(item.title) + "</h3>" +
        (item.body ? '<div class="item-body' + (long ? " clamp" : "") + '">' + escapeHtml(item.body) + "</div>" : "") +
        (long ? '<button type="button" class="link-btn more">続きを読む</button>' : "") +
        '    <div class="item-foot">' + linkHtml(item.link) + tags + "</div>" +
        "  </div>" +
        '  <div class="item-actions">' +
        '    <button type="button" class="icon-btn star-btn" title="★">' + (item.star ? "★" : "☆") + "</button>" +
        '    <button type="button" class="icon-btn edit-btn" title="編集">✎</button>' +
        '    <button type="button" class="icon-btn del-btn" title="削除">🗑</button>' +
        "  </div>" +
        "</article>";
}

function render() {
    const list = sortLogs(filteredLogs());
    let html = "";
    let currentDate = "";

    // 日付が変わるたびに見出しを入れる（繰り返し＋条件分岐）
    for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (item.date !== currentDate) {
            if (currentDate !== "") html += "</div></section>";
            currentDate = item.date;
            let count = 0;
            list.forEach(function (x) { if (x.date === currentDate) count++; });
            const isToday = currentDate === todayStr();
            html += '<section class="day"><h2 class="day-head">' +
                '<span class="day-date">' + prettyDate(currentDate) + "</span>" +
                (isToday ? '<span class="today-pill">今日</span>' : "") +
                '<span class="day-count">' + count + "件</span></h2><div class=\"day-items\">";
        }
        html += itemHtml(item);
    }
    if (currentDate !== "") html += "</div></section>";

    if (list.length === 0) {
        html = logs.length === 0
            ? '<div class="empty"><p>まだ記録がありません。</p><p>左のフォームから今日の1件目を書くか、「サンプルを入れる」で使い方を見てみましょう。</p></div>'
            : '<div class="empty"><p>条件に合う記録がありません。</p></div>';
    }
    $("#list").html(html);
    $("#result-count").text(logs.length ? list.length + " / " + logs.length + " 件を表示" : "");

    renderStats();
    renderHeatmap();
    renderFilterState();
}

function renderFilterState() {
    $("#filter-chips .chip").removeClass("active");
    $('#filter-chips .chip[data-event="' + filters.event + '"]').addClass("active");
    if (filters.date) {
        $("#date-filter").html(prettyDate(filters.date) + " だけ表示中 <button type=\"button\" id=\"clear-date\">×</button>").show();
    } else {
        $("#date-filter").hide();
    }
}

// ============================================================
// 集計：今日・連続日数・合計
// ============================================================

function countByDate() {
    const map = {};
    logs.forEach(function (item) {
        map[item.date] = (map[item.date] || 0) + 1;
    });
    return map;
}

function renderStats() {
    const map = countByDate();
    const d = new Date();
    // 今日まだ書いていなければ、昨日から数える（連続が途切れて見えないように）
    if (!map[toDateStr(d)]) d.setDate(d.getDate() - 1);
    let streak = 0;
    while (map[toDateStr(d)]) {
        streak++;
        d.setDate(d.getDate() - 1);
    }
    $("#stat-today").text(map[todayStr()] || 0);
    $("#stat-streak").text(streak);
    $("#stat-total").text(logs.length);
}

// 今週・今月の件数と、いちばん多いイベント
function renderSummary() {
    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    const weekKey = toDateStr(weekStart);
    const monthKey = todayStr().slice(0, 7);
    let week = 0, month = 0;
    const byEvent = {};
    logs.forEach(function (item) {
        if (item.date >= weekKey && item.date <= todayStr()) week++;
        if (item.date.slice(0, 7) === monthKey) {
            month++;
            byEvent[item.event] = (byEvent[item.event] || 0) + 1;
        }
    });
    let topKey = null;
    for (const k in byEvent) {
        if (topKey === null || byEvent[k] > byEvent[topKey]) topKey = k;
    }
    const top = topKey ? findEvent(topKey).icon + " " + findEvent(topKey).label : "—";
    $("#summary").html(
        "<li><small>今週</small><b>" + week + "</b>件</li>" +
        "<li><small>今月</small><b>" + month + "</b>件</li>" +
        "<li><small>今月いちばん多い</small><b class=\"top\">" + top + "</b></li>"
    );
}

// 20週間のカレンダー（GitHubの草のような表示）
const HEAT_WEEKS = 20;
function renderHeatmap() {
    renderSummary();
    const map = countByDate();
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - today.getDay() - 7 * (HEAT_WEEKS - 1));   // 19週前の日曜日

    let html = '<div class="heat-weeks">';
    for (let w = 0; w < HEAT_WEEKS; w++) {
        html += '<div class="heat-col">';
        for (let dow = 0; dow < 7; dow++) {
            const d = new Date(start);
            d.setDate(start.getDate() + w * 7 + dow);
            const key = toDateStr(d);
            const n = map[key] || 0;
            const level = n === 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : n <= 5 ? 3 : 4;
            const future = d > today;
            html += '<button type="button" class="heat-cell lv' + level + (future ? " future" : "") +
                (key === filters.date ? " picked" : "") + (key === todayStr() ? " is-today" : "") +
                '" data-date="' + key + '" title="' + prettyDate(key) + " " + n + '件"' + (future ? " disabled" : "") + "></button>";
        }
        html += "</div>";
    }
    html += "</div>";
    html += '<div class="heat-legend">少ない <i class="heat-cell lv0"></i><i class="heat-cell lv1"></i><i class="heat-cell lv2"></i><i class="heat-cell lv3"></i><i class="heat-cell lv4"></i> 多い</div>';
    $("#heatmap").html(html);
}

// ============================================================
// 書き出し（Markdown / JSON）
// ============================================================

function toMarkdown(arr, heading) {
    const list = sortLogs(arr);
    let md = heading ? "# " + heading + "\n" : "";
    let currentDate = "";
    list.forEach(function (item) {
        if (item.date !== currentDate) {
            currentDate = item.date;
            md += "\n## " + prettyDate(currentDate) + "\n";
        }
        const ev = findEvent(item.event);
        const lec = item.lecture ? "［" + findLecture(item.lecture).label + "］" : "";
        md += "\n### " + ev.icon + " " + item.title + " " + lec + (item.star ? " ★" : "") + "\n";
        if (item.body) md += item.body.trim() + "\n";
        if (item.link) md += "- 保存先：" + item.link + "\n";
        if (item.tags && item.tags.length) md += "- タグ：" + item.tags.map(function (t) { return "#" + t; }).join(" ") + "\n";
    });
    return md.trim() + "\n";
}

function exportJson() {
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "gs-claude-log_" + todayStr() + ".json";
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 0);
    toast("JSON を書き出しました");
}

// 取り込み：同じidは上書き、新しいidは追加
function mergeLogs(incoming) {
    let added = 0;
    incoming.forEach(function (item) {
        if (!item || !item.id || !item.date) return;
        let found = false;
        for (let i = 0; i < logs.length; i++) {
            if (logs[i].id === item.id) { logs[i] = item; found = true; }
        }
        if (!found) { logs.push(item); added++; }
    });
    return added;
}

function importJson(file) {
    const reader = new FileReader();
    reader.onload = function () {
        try {
            const data = JSON.parse(reader.result);
            if (!Array.isArray(data)) throw new Error("not array");
            const added = mergeLogs(data);
            save();
            render();
            toast(added + " 件を追加しました");
        } catch (e) {
            toast("読み込めませんでした（このアプリの JSON ではないようです）");
        }
    };
    reader.readAsText(file);
}

// ============================================================
// イベントの登録
// ============================================================

$(function () {
    load();
    buildFormParts();
    setEvent(currentEvent);
    $("#date").val(todayStr());
    restoreDraft();
    render();

    // 開いたときの演出（講義の fadeIn）
    $("main").fadeIn(600);

    // --- フォーム ---
    $("#event-chips").on("click", ".chip", function () {
        setEvent($(this).data("event"));
        scheduleDraft();
    });

    $("#use-template").on("click", function () {
        const t = TEMPLATES[currentEvent];
        const cur = $("#text_area").val();
        if (cur.trim() !== "" && !confirm("いま書いている内容の下にテンプレートを足しますか？")) return;
        $("#text_area").val(cur.trim() === "" ? t : cur + "\n\n" + t).focus();
        scheduleDraft();
    });

    $("#save").on("click", onSave);

    $("#clear").on("click", function () {
        if (editingId) {
            resetForm();
            toast("編集をやめました");
            return;
        }
        if ($("#title").val() || $("#text_area").val()) {
            if (!confirm("入力中の内容を消しますか？")) return;
        }
        resetForm();
    });

    $(".form-card").on("input change", "input, textarea, select", scheduleDraft);

    $(document).on("keydown", function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            onSave();
        }
        if (e.key === "Escape" && editingId) resetForm();
    });

    // --- 一覧の操作（あとから append した要素なので document/親要素 で受ける） ---
    $("#list").on("click", ".del-btn", function () {
        const id = $(this).closest(".item").data("id");
        if (!confirm("この記録を削除しますか？")) return;
        logs = logs.filter(function (x) { return x.id !== id; });
        save();
        if (editingId === id) resetForm();
        render();
        toast("削除しました");
    });

    $("#list").on("click", ".edit-btn", function () {
        startEdit($(this).closest(".item").data("id"));
    });

    $("#list").on("click", ".star-btn", function () {
        const id = $(this).closest(".item").data("id");
        logs.forEach(function (x) { if (x.id === id) x.star = !x.star; });
        save();
        render();
    });

    $("#list").on("click", ".more", function () {
        const $body = $(this).siblings(".item-body");
        $body.toggleClass("clamp");
        $(this).text($body.hasClass("clamp") ? "続きを読む" : "たたむ");
    });

    $("#list").on("click", ".tag", function () {
        filters.text = $(this).data("tag");
        $("#search").val(filters.text);
        render();
    });

    $("#list").on("click", ".item-path", function () {
        copyText($(this).data("copy"), "保存先をコピーしました");
    });

    $("#list").on("change", ".select", function () {
        $(this).closest(".item").toggleClass("selected", this.checked);
    });

    // --- 絞り込み ---
    $("#search").on("input", function () {
        filters.text = $(this).val().trim();
        render();
    });

    $("#filter-chips").on("click", ".chip", function () {
        filters.event = $(this).data("event");
        render();
    });

    $("#filter-lecture").on("change", function () {
        filters.lecture = $(this).val();
        render();
    });

    $("#filter-star").on("change", function () {
        filters.star = this.checked;
        render();
    });

    $("#heatmap").on("click", ".heat-cell[data-date]", function () {
        const d = $(this).data("date");
        filters.date = filters.date === d ? null : d;
        render();
    });

    $(document).on("click", "#clear-date", function () {
        filters.date = null;
        render();
    });

    // --- 削除（選択・全部） ---
    $("#delete-selected").on("click", function () {
        const ids = [];
        $("#list .select:checked").each(function () { ids.push($(this).val()); });
        if (ids.length === 0) { toast("削除する記録にチェックを入れてください"); return; }
        if (!confirm(ids.length + " 件を削除しますか？")) return;
        logs = logs.filter(function (x) { return ids.indexOf(x.id) === -1; });
        save();
        render();
        toast(ids.length + " 件を削除しました");
    });

    $("#delete-all").on("click", function () {
        if (logs.length === 0) return;
        if (!confirm("全 " + logs.length + " 件を削除します。元に戻せません。先に「バックアップ（JSON）」を取りましたか？")) return;
        logs = [];
        localStorage.removeItem(STORAGE_KEY);
        render();
        toast("全部削除しました");
    });

    // --- 書き出し・取り込み ---
    $("#copy-today").on("click", function () {
        const t = todayStr();
        const today = logs.filter(function (x) { return x.date === t; });
        if (today.length === 0) { toast("今日の記録はまだありません"); return; }
        copyText(toMarkdown(today, prettyDate(t) + " のふりかえり"), "今日のまとめをコピーしました");
    });

    $("#copy-md").on("click", function () {
        const list = filteredLogs();
        if (list.length === 0) { toast("表示中の記録がありません"); return; }
        copyText(toMarkdown(list, "G's × Claude ログ"), list.length + " 件を Markdown でコピーしました");
    });

    $("#export-json").on("click", exportJson);

    $("#import-json").on("change", function () {
        if (this.files && this.files[0]) importJson(this.files[0]);
        this.value = "";
    });

    $("#load-sample").on("click", function () {
        const added = mergeLogs(JSON.parse(JSON.stringify(SAMPLE_LOGS)));
        save();
        render();
        toast(added ? "サンプルを " + added + " 件入れました（タグ #サンプル）" : "サンプルはもう入っています");
    });
});
