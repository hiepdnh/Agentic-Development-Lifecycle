---
name: qa-regression
description: >
  リリース前の回帰テスト（リグレッションテスト）チェックリスト作成、ブラスト半径（影響範囲）分析、Go/No-go 判定。
  トリガー: 「回帰テスト」「リグレッションテスト」「リリース前テスト」「回帰なしを検証」「スプリントサインオフ」「本番デプロイ前 QA」、または /qa-regression と入力時。
---

# Skill: /qa-regression
**ロール**: QA Engineer
**目的**: リリース前に回帰テストチェックリストを作成する。既存機能が新しい変更の影響を受けていないことを検証する。

---

## 使用タイミング

- 各リリース前 / スプリント終了時
- 共通コード（認証、ミドルウェア、DB マイグレーション）に影響する PR をマージした後
- PM が本番デプロイ前のサインオフを要求したとき

---

## 実行ガイド

### Step 1 — 変更スコープの収集

サブエージェント（**Agent ツール** を使用）を生成し、以下を読ませる:
- `git log [base]..HEAD --name-only` — 変更されたファイル
- `docs/tasks/[TASK-IDs]/requirements.md` — リリースに含まれる全タスク

サブエージェントの返却内容: ファイル一覧 + ブラスト半径分析。

### Step 2 — ゲート: 回帰スコープ確認

```
## リリース [バージョン/スプリント] の回帰スコープ:

**リリース対象タスク**: [TASK-ID 一覧]
**変更ファイル数**: [N files]

**ブラスト半径分析**:

| 領域 | リスク | 理由 |
|------|--------|------|
| [認証フロー] | High | auth.service.js が変更された |
| [決済] | Low | 関連する変更なし |
| [ダッシュボード] | Medium | 共通コンポーネントが更新された |

**推奨テスト優先度**:
- 🔴 Must Test（必須）: [領域一覧]
- 🟡 Should Test（推奨）: [領域一覧]
- 🟢 Smoke only（スモークのみ）: [領域一覧 — 時間が足りなければスキップ可]

```

次に `AskUserQuestion` を使用:

```
AskUserQuestion({
  questions: [{
    question: "上記のリグレッションスコープで問題ありませんか？",
    header: "Scope",
    multiSelect: false,
    options: [
      { label: "スコープ確定 (Recommended)", description: "上記の Must/Should/Smoke に従ってチェックリストを作成" },
      { label: "スコープ調整", description: "領域一覧を修正します" }
    ]
  }]
})
```

**確認待ち。**

### Step 3 — 回帰チェックリスト作成（HTML が主フォーマット）

回帰チェックリストは**一回限りの意思決定用成果物**（実行 → チェック → Go/No-go）であり、主フォーマットは HTML。Markdown のコミットは不要。テンプレート `templates/html-artifact.html` から `docs/tasks/regression-[sprint-or-version].html` を生成する:

- 🔴 Must Test / 🟡 Should Test / 🟢 Smoke の 3 つの折りたたみ `<details>` セクション
- 各セクションは `<table data-sortable>` で、列: ID | Test Case | Steps | Expected | Result | Bug?
- Result 列は `<select>`（Pass/Fail/Blocked）で、`data-state` を更新し状態に応じて行の背景色を変える
- ヘッダーに自動更新される Go/No-Go バッジ: Must Test が 1 件でも Fail なら赤に変わる
- ツールバーに「結果をエクスポート」ボタン — テーブルを Markdown にコピーしスプリントレポートに貼り付け

HTML ファイルはコミットしない（無視対象の `docs/tasks/**/*.html` 配下）。JP 顧客がエビデンス（証跡）を要求する場合は、**ブラウザから PDF にエクスポート**（Cmd+P → PDF として保存）して添付する。

コンテンツ構造（スキルが HTML に挿入する）:

```markdown
# 回帰テスト: [スプリント/バージョン]

**QA**: [氏名]  
**日付**: [日付]  
**リリーススコープ**: [TASK-IDs]  
**環境**: Staging  
**ステータス**: 実施中 / Pass / Fail

---

## 🔴 Must Test（高リスク）

### [領域 1 — 例: 認証フロー]

| ID | Test Case | Steps | Expected | Result | Bug? |
|----|-----------|-------|----------|--------|------|
| RT-001 | 有効なメール/パスワードでログイン | 1. 正しい認証情報で POST /auth/login | 200 + JWT トークン | | |
| RT-002 | 誤ったパスワードでログイン | 1. 誤ったパスワードで POST /auth/login | 401 + エラーメッセージ | | |
| RT-003 | [新たにマージされた機能] | [...] | [...] | | |

### [領域 2 — 該当する場合]

| ID | Test Case | Steps | Expected | Result | Bug? |
|----|-----------|-------|----------|--------|------|
| RT-XXX | | | | | |

---

## 🟡 Should Test（中リスク）

| ID | Test Case | Steps | Expected | Result | Bug? |
|----|-----------|-------|----------|--------|------|
| RT-XXX | | | | | |

---

## 🟢 Smoke Test（低リスク）

| ID | Test Case | Result |
|----|-----------|--------|
| RT-XXX | コアフロー X が引き続き動作する | |

---

## 発見したバグ

| Bug ID | 重要度 | Test Case | 説明 | ステータス |
|--------|--------|-----------|------|-----------|
| | | | | |

---

## サインオフ

- [ ] 🔴 Must Test がすべて合格
- [ ] 未解決の Critical/High バグがない
- [ ] 残りの Medium/Low バグについて PM が許容リスクとして確認済み
- [ ] QA リードのサインオフ: __________________  日付: __________
```

### Step 4 — ゲート: サインオフ確認

```
[N] 件のテストケースで回帰チェックリストを作成しました。

Go/No-go 条件:
- ✅ Go: Must Test がすべて合格し、Critical/High バグがない
- ⛔ No-go: Must Test が 1 件でも失敗、または Critical バグがある

実行後 → テーブルの結果を更新し、PM に結果を送付してください。
バグが見つかった場合 → 直ちに GitHub issue を作成し、優先度を設定してください。
```

**確認待ち。**

---

## ルール

- 回帰スコープは High リスク領域をすべてカバーすること — スキップしない
- 新しいバグを発見したら → 直ちに issue を作成し優先度を設定する。「後で直るだろう」と仮定しない
- 未解決の Critical または High バグがある状態で本番にデプロイしない
- 回帰テスト結果は監査証跡として `docs/tasks/` に保存すること

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be-glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用。エビデンスは HTML から PDF エクスポートして添付
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
