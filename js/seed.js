// 「サンプルを入れる」で読み込む記録。
// このリポジトリ（261124_G's Pro）で Claude と作ったものを例にしている。
// 保存先はリポジトリ直下からの相対パス。いらなければタグ #サンプル で探して削除してよい。
const SAMPLE_LOGS = [
    {
        id: "sample01", event: "claude", date: "2026-11-25", time: "", lecture: "03",
        title: "JavaScript 講義39本をノートにまとめた",
        body: "■ Claudeに頼んだこと\n・講義動画の自動字幕を取り込み、1本ずつ要約してノートにする\n\n■ できたもの\n・notes/ に要点・手順・コード例つきのノート39本と目次\n\n■ 自分で確かめたこと・直したこと\n・自動字幕の誤変換は要約側で直っているかを確認",
        link: "03_JavaScript/notes/README.md", tags: ["講義ノート", "サンプル"], star: true,
        createdAt: "2026-11-25T12:00:00.000Z", updatedAt: "2026-11-25T12:00:00.000Z"
    },
    {
        id: "sample02", event: "kadai", date: "2026-11-27", time: "", lecture: "00",
        title: "チーズアカデミーの課題（2026版）",
        body: "■ どんな作品か\n・HTML/CSS でチーズアカデミーのサイトを作る課題\n\n■ 工夫した点\n・v2 → v2b → v2c と版を分けて作り直した",
        link: "00_cheese-academy/261127_kadai0_cheese_2026/", tags: ["HTML", "CSS", "サンプル"], star: false,
        createdAt: "2026-11-27T12:00:00.000Z", updatedAt: "2026-11-27T12:00:00.000Z"
    },
    {
        id: "sample03", event: "lecture", date: "2026-11-28", time: "", lecture: "S",
        title: "AI時代のセキュリティ講座：予約アプリを点検",
        body: "■ 手を動かしたこと\n・サンプルの予約アプリの構成をメモにまとめて点検\n\n■ 次にやること\n・自分の課題アプリにも同じ点検をかける",
        link: "261128_AI時代のセキュリティ講座/sample-booking-app点検/", tags: ["セキュリティ", "サンプル"], star: false,
        createdAt: "2026-11-28T12:00:00.000Z", updatedAt: "2026-11-28T12:00:00.000Z"
    },
    {
        id: "sample04", event: "claude", date: "2026-11-29", time: "", lecture: "03",
        title: "メモ帳アプリの参考動画4本を把握して案を出した",
        body: "■ Claudeに頼んだこと\n・先輩の課題発表動画4本の字幕を取り込み、作品の型を整理\n\n■ できたもの\n・お気に入り型／途中セーブ型／記録・集計型／土台型 の4パターンと作品案5つ",
        link: "03_JavaScript/メモ帳アプリ_参考動画と案.md", tags: ["企画", "サンプル"], star: false,
        createdAt: "2026-11-29T12:00:00.000Z", updatedAt: "2026-11-29T12:00:00.000Z"
    },
    {
        id: "sample05", event: "insight", date: "2026-11-29", time: "", lecture: "03",
        title: "同じメモパッドを何も見ずに作れるまで練習する",
        body: "■ 気付いたこと\n・うろ覚えだと localStorage の使い方が身に付かない。1〜2回は何も見ずに作り直す\n\n■ きっかけ\n・講義26「メモパッドアプリをアップデートしてみよう」",
        link: "03_JavaScript/notes/26_【JavaScript】(課題)メモパッドアプリをアップデートしてみよう.md", tags: ["localStorage", "サンプル"], star: false,
        createdAt: "2026-11-29T12:30:00.000Z", updatedAt: "2026-11-29T12:30:00.000Z"
    },
    {
        id: "sample06", event: "kadai", date: "2026-12-01", time: "", lecture: "03",
        title: "じゃんけん v3.6（jQuery版・アップデート案1〜8）",
        body: "■ どんな作品か\n・磯野家じゃんけん。3勝で終了、掛け声、効果音、通算成績の保存\n\n■ 工夫した点\n・通算成績を JSON で localStorage に保存",
        link: "03_JavaScript/261201_kadai02_Janken_v3.6_jQuery版_1-8実装/", tags: ["jQuery", "localStorage", "サンプル"], star: true,
        createdAt: "2026-12-01T09:00:00.000Z", updatedAt: "2026-12-01T09:00:00.000Z"
    },
    {
        id: "sample07", event: "claude", date: "2026-12-01", time: "", lecture: "04",
        title: "じゃんけんを TypeScript に書き直した（v4）",
        body: "■ Claudeに頼んだこと\n・jQuery 版（v3.6）を TypeScript に移す\n\n■ できたもの\n・TypeScript 版（v4）。src/ に分けて npm でビルド",
        link: "03_JavaScript/261201_kadai02_Janken/", tags: ["TypeScript", "サンプル"], star: false,
        createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z"
    },
    {
        id: "sample08", event: "tips", date: "2026-12-01", time: "", lecture: "03",
        title: "あとから追加した要素のクリックは親要素で受ける",
        body: "■ やり方\n・$(\"#list\").on(\"click\", \".del-btn\", function(){ … })\n\n■ どこで使えるか\n・append で増える一覧の削除ボタン（2022年版で苦戦したところ）",
        link: "https://api.jquery.com/on/", tags: ["jQuery", "サンプル"], star: false,
        createdAt: "2026-12-01T11:00:00.000Z", updatedAt: "2026-12-01T11:00:00.000Z"
    }
];
