---
name: dev:debug
description: >
  体系的デバッグ — 修正前に根本原因を発見。Reproduce → Localize → Reduce → Fix → Guard。
  トリガー: 「バグをデバッグ」「バグの原因を探す」「なぜエラー」「バグを修正」「エラー調査」「原因不明のバグ」、
  "debug lỗi"、"fix bug"、"investigate error"、または /dev:debug と入力時。
---

# /dev:debug
**ロール**: Developer  
**目的**: 体系的デバッグ — 修正前に根本原因を特定する。「バグが消えるまで当てずっぽうに直す」ことを避ける。

---

## 基本原則

最小再現（minimal reproduction）を得る前に、**絶対に**コードに触れない。  
誤った根本原因を修正する = さらにバグを生む。

## 5 ステッププロセス

### Step 1 — 再現（Reproduce）

`question` ツールで情報を収集:

question({
  questions: [{
    question: "バグの内容: 何が起きて、期待される動作は何でしたか？",
    header: "Describe",
    options: [
      { label: "説明します", description: "説明 + 再現手順を提供" },
    ]
  }, {
    question: "このバグは新しく発生したものですか、以前から存在しますか？",
    header: "Timing",
    options: [
      { label: "新規", description: "最近の変更後に発生" },
      { label: "以前から存在", description: "長期間存在しているバグ" },
      { label: "不明", description: "まだ判断できない" },
    ]
  }, {
    question: "エラーメッセージ / スタックトレースはありますか？",
    header: "Error info",
    options: [
      { label: "あり", description: "スタックトレースを貼り付けます" },
      { label: "なし", description: "エラーメッセージはない" },
    ]
  }]
})

**確認待ち。**

**Ask First Gate**: 本番環境で実ユーザーに影響が出ているバグの場合 → デバッグ前に直ちにチームへ通知する。`assets/ask-first-gates.ja.md` を参照。

### Step 2 — 局所化（Localize）

関連コードを読むためにサブエージェントを生成（read-only）:

task(
  description: "Find code related to reported bug",
  prompt: "[動作の説明] を処理するコードを探してください。file:line と、エントリーポイントから失敗し得る箇所までのフローを返してください。何も変更しないこと。",
  subagent_type: "explorer"
)

結果を提示:

```
## バグの原因となり得るコード箇所を特定しました:

1. [file:line] — [疑わしい理由]
2. [file:line] — [疑わしい理由]

仮説:
- H1: [原因に関する仮説 1]
- H2: [仮説 2]

[理由] のため、まず H1 から確認します。
```

`question` ツールを使用:

question({
  questions: [{
    question: "ご自身のコンテキストから追加の仮説はありますか？",
    header: "Hypothesis",
    options: [
      { label: "なし", description: "現在の仮説で進める" },
      { label: "あり", description: "仮説を追加する" },
    ]
  }]
})

**確認待ち。**

### Step 3 — 縮小（Reduce）

最小再現を作成する — バグを引き起こせる最小のコード。

```
## 最小再現:

[コードスニペットまたは最小手順]

このコードでバグは再現しますか？
（再現しない場合 → 問題はここではなく、別の部分との相互作用にある）
```

**最小再現なしで先に進まないこと。**

### Step 4 — 修正（Fix）

根本原因を確定した後にのみ、`question` ツールを使用:

question({
  questions: [{
    question: "根本原因を特定しました。修正方針を選択してください。",
    header: "Fix",
    options: [
      { label: "ピンポイント修正", description: "発生源のみを修正、副作用最小" },
      { label: "広範な修正", description: "パターン全体を修正、関係ファイルが多い" },
    ]
  }]
})

**確認待ち。**

**Ask First Gate**: 修正に機微な変更（`assets/ask-first-gates.ja.md`）が含まれる場合 → 適用前にシニアのレビューが必要。

### Step 5 — 防御（Guard）

修正適用後、`question` ツールを使用:

question({
  questions: [{
    question: "修正を適用しました。回帰防止のために追加テストは必要ですか？",
    header: "Guard",
    options: [
      { label: "不要", description: "修正で十分" },
      { label: "テスト追加", description: "回帰テストを追加する" },
    ]
  }]
})

**確認待ち。**

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物（障害報告書など）は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認

---

## レッドフラグ（見つけたら停止）

- 理由を理解しないまま、複数の箇所を同時に直そうとしている
- バグが「消えた」が、なぜ消えたのか分からない
- 修正したが、元の失敗ケースをもう再現できない
- スタックトレースがライブラリのコードを指している — 通常はライブラリのバグではなく使い方の誤り
