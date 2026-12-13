---
name: docs-update
description: >
  タスク検証 + マージ後にベースライン文書（画面 + API）を更新。各タスクの最終ステップ。
  トリガー: 「文書を更新」「ベースラインを更新」「タスク完了後文書更新」「マージ後文書を同期」「画面文書を更新」「API 文書を更新」、または /docs-update と入力時。
---

# Skill: /docs-update
**ロール**: Developer / QA（検証後）
**目的**: タスク検証 + マージ後にベースライン文書（画面 + API）を更新する。これは全タスクの **最終** ステップ。

---

## 重要

ベースライン文書はチームの **信頼できる唯一の情報源（source of truth）**。誤った更新 = 技術的負債。
このスキルは常に人間のレビュー用に変更を提案し、自動で上書きすることはない。

---

## 実行ガイド

### Step 1 — サブエージェント生成: diff-reader

以下を読むサブエージェントを生成する:
- `git diff [base-branch]..HEAD -- docs/` — 文書はすでに変更されているか？
- `git diff [base-branch]..HEAD -- [src/]` — どのコードが変更されたか？
- `docs/tasks/[TASK-ID]/requirements.md` — 元の仕様

```
Agent(
  subagent_type: "diff-reader",
  description: "Map merged code changes to baseline docs that need updating",
  prompt: "Read git diff and spec, return docs impact per agents/diff-reader.md spec.\n\nGIT DIFF:\n[git diff base-branch..HEAD]\n\nSPEC PATH: docs/tasks/[TASK-ID]/requirements.md\n\nBASELINE DOCS TO CHECK: [list docs/screens/ and docs/api/ files related to this task]",
  model: "haiku"
)
```

サブエージェントの戻り値: 文書に反映すべき変更のリスト。

### Step 1b — サブエージェント生成: doc-updater

diff-reader の出力を受け取った後、doc-updater を生成して更新案を作成する:

```
Agent(
  subagent_type: "doc-updater",
  description: "Propose specific content changes for each baseline doc",
  prompt: "Create update proposals per agents/doc-updater.md spec.\n\nDIFF READER OUTPUT:\n[JSON từ diff-reader]\n\nCURRENT DOC CONTENT:\n[Nội dung hiện tại của từng file trong docs_update_needed]\n\nCHANGES SUMMARY:\n[changes_summary từ diff-reader]",
  model: "sonnet"
)
```

### Step 2 — ゲート: 更新スコープの確認

```
## タスク [TASK-ID] は検証済み・マージ済みです。

コード変更を分析し、更新が必要な文書を特定しました:

**更新対象の画面文書**:
- `docs/screens/[feature]/screen.md` — [理由: 新規項目 / フロー変更 / ...]

**更新対象の API 文書**:
- `docs/api/[domain]/[endpoint].md` — [理由: レスポンス形式変更 / 新規エンドポイント / ...]

**更新不要**:
- [影響を受けない文書ファイル]

漏れている文書はありますか？

```

次に `AskUserQuestion` を使用:

```
AskUserQuestion({
  questions: [{
    question: "漏れている文書はありますか？",
    header: "Docs",
    multiSelect: false,
    options: [
      { label: "いいえ、これで十分", description: "上記の一覧どおりに更新" },
      { label: "はい、漏れあり", description: "追加が必要な文書を記入します" }
    ]
  }]
})
```

**確認待ち。**

### Step 3 — 具体的な更新内容の提案

更新が必要な各ファイルについて、明確な差分を示す:

```
## 更新案: docs/screens/[feature]/screen.md

### 追加:
[新しい内容]

### 変更:
~~[旧内容]~~ → [新内容]

### 削除:
~~[正確でなくなったため削除する内容]~~
```

**テンプレート参照**:
- 画面文書は `templates/baseline-screen.ja.md` に従う — 変更されたセクションのみ更新
- API 文書は `templates/baseline-api.ja.md` に従う — 変更された項目/挙動のみ更新

### Step 4 — ゲート: 各ファイルのレビュー

```
提案した各ファイルの更新について:

| # | 質問 | 選択肢 |
|---|---------|---------|
| 1 | 新しい内容は正確ですか？ | A: 正確 / B: 誤り — 修正: ___ / C: その他: ___ |
| 2 | 他に更新が必要で、私が見落とした情報はありますか？ | A: なし / B: あり — 追加: ___ / C: その他: ___ |
| 3 | 記述は十分に明確ですか？ | A: 十分明確 / B: さらに明確化が必要 — 箇所: ___ / C: その他: ___ |

確認後、変更を適用します。
```

**確認待ち。**

### Step 5 — 適用後

文書ファイルを書き込む前に、現在の HEAD コミットを取得する（マージ後であること — 未マージの場合はフィーチャーブランチの HEAD）:

```bash
git log -1 --format="%h %s"   # short-sha + commit message
```

その結果を使って、更新した各文書のメタデータ項目を記入する:
- `**Last updated**: [YYYY-MM-DD HH:mm JST]` — スキル実行時のタイムスタンプ
- `**Updated by task**: [TASK-ID]`
- `**Commit**: \`[short-sha]\` — [commit message]`

`docs/tasks/[TASK-ID]/verification.md` を更新する（新規作成の場合は `templates/verification.ja.md` を使用）:

検証ファイルの **Docs Updated** セクションに追加:
- [x] `docs/screens/[feature]/screen.md` — [変更の要約]
- [x] `docs/api/[domain]/[endpoint].md` — [変更の要約]

全文書が正確であると確認できた場合、ステータスを "Pass" に更新する。

```
タスク [TASK-ID] は完全に完了しました:
✅ コードマージ済み
✅ ベースライン文書更新済み
✅ 検証記録保存済み

タスク文書一式: docs/tasks/[TASK-ID]/
```

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリース、`Last updated` には JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be-glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用（画面定義書 / API定義書は 基本設計書 に相当）
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認

---

## 文書更新の原則

- 文書は **現在の挙動** を記述する。履歴ではない
- 古い情報は削除する。コメントアウトしない
- 挙動が大きく変わった場合 → ADR の作成を検討（`/arch-adr`）
- コードと文書が矛盾する場合 → コードが source of truth。コードに合わせて文書を更新する
