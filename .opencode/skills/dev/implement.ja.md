---
name: dev:implement
description: >
  /dev:analyze で選択した案に基づいてコード実装。各ファイル後にゲート。
  トリガー: 「実装を開始」「選択した案でコーディング」「タスクをコーディング」「実装を始める」「機能を実装」、
  "start implementation"、"implement feature"、または /dev:implement と入力時。
---

# /dev:implement
**ロール**: Developer  
**目的**: /dev:analyze で方式を選択した後にコードを実装する。ファイル単位で実装し、各ファイル後にゲートを置く。

---

## 重要: 先に /dev:analyze を実行すること

このスキルは `docs/tasks\[TASK-ID]\analysis.md` が既に存在することを前提とする。
存在しない場合 → 先に `/dev:analyze` を実行する。

---

## サブエージェントの生成方法

OpenCode の **task tool** を使ってサブエージェントを生成する。各サブエージェントには必要最小限のコンテキストのみを渡す — 会話履歴全体は渡さない。

---

## 実行ガイド

### Step 1 — analysis 文書の読み込み

`docs/tasks\[TASK-ID]\analysis.md` を読む:
- 選択された方式
- 変更対象ファイルの一覧
- 確定済みの技術的判断

### Step 1b — ゲート: TDD レーン（オプトイン）

実装前に `question` ツールを使用:

question({
  questions: [{
    question: "実装モードを選択してください。",
    header: "Mode",
    options: [
      { label: "Standard", description: "先にコードを実装、テストは後（デフォルト）" },
      { label: "TDD", description: "先にテストを書き、コードは後（複雑な業務ロジックに推奨）" },
    ]
  }]
})

**TDD を選択した場合**:
1. 業務ロジックの各ファイルについて: 先に（失敗する）テストを書く
2. ゲート: テストケースが全 AC をカバーしていることを確認
3. テストが通るようにコードを実装
4. 各ファイル後に「Tests: N passing / M failing」を報告

### Step 2 — ゲート: 実装計画の確認

`question` ツールを使用:

question({
  questions: [{
    question: "計画したファイル順で実装を開始しますか？",
    header: "Start",
    options: [
      { label: "今すぐ開始", description: "最初のファイルを実装" },
      { label: "調整", description: "ファイル順序を変更" },
    ]
  }]
})

**確認待ち。**

### Step 3 — ファイルごとの実装

**各ファイル**について、順番に:

1. 現在のファイルを読む（変更の場合）
2. 変更を実装する
3. 短く報告する

**各ファイル後の報告テンプレート**:

```
## ファイル [N/Total]: `[path]` ✅

**変更内容**:
- [変更 1 の説明]
- [変更 2 の説明]

**テスト**: [インラインで記述 / 別途作成が必要 / 対象外]
```

`question` ツールを使用:

question({
  questions: [{
    question: "ファイル [N/Total] `[path]` が完了しました。続行しますか？",
    header: "Continue",
    options: [
      { label: "続行", description: "次のファイルへ進む" },
      { label: "停止", description: "このファイルの調整が必要" },
    ]
  }]
})

**次のファイルに進む前に確認待ち。**

コードが想定どおりでない場合（依存関係の欠如、予期しない状態、既存コードとの競合）— `question` ツールで質問し、自分で判断しないこと。

### Step 4 — ゲート: 実装後チェックリスト

全ファイル完了後:

```
## 実装完了 — [TASK-ID]

**変更ファイル**: [N ファイル]
**実行するマイグレーション**: [あり/なし — ありならコマンド]
**追加する ENV**: [一覧 または「なし」]

**Dev セルフチェック**（ユーザーにテストを渡す前に自己確認）:
- [ ] ハードコードされた値がない（URL、認証情報、マジックナンバー）
- [ ] エラーケースが処理されている
- [ ] システム境界（API エンドポイント / フォーム）で入力検証している
- [ ] 機微データをログ出力していない（パスワード、トークン、PII）
- [ ] DB マイグレーションがロールバック可能（該当する場合）
```

question({
  questions: [{
    question: "Dev セルフチェックは完了しましたか？",
    header: "Self-check",
    options: [
      { label: "確認済み", description: "全項目合格" },
      { label: "要修正", description: "一部項目が不合格" },
    ]
  }]
})

### Step 5 — 検証ゲート: 差分レビュー + セルフテスト

開発者が Step 4 を確認した後、差分を分析するサブエージェントを生成する:

task(
  description: "Analyze git diff for verification",
  prompt: "`git diff main..HEAD`（または現在のブランチの差分）を読んでください。以下を返してください:\n1. **Impact summary**: 何が変わったか、どのモジュールが影響を受けるか、潜在的なエッジケース\n2. **Self-test steps**: 実際の変更に基づく具体的なテスト手順 3〜7 個（汎用テンプレートではないこと）。各手順: 明確な操作、明確な期待結果。優先順位: 正常系 → エッジケース → 異常系。\n読み取りのみ、何も変更しないこと。",
  subagent_type: "explorer"
)

結果を提示する:

```
## 検証 — [TASK-ID]

### 差分の要約
**変更ファイル**: [一覧]
**影響**: [影響を受けるモジュール、リスク]
**コードでカバーされた AC**:
- ✅ AC-001: [file:line でカバー]
- ⚠️ AC-002: [手動確認が必要]

### セルフテスト手順
| # | 操作 | 期待結果 |
|---|------|----------|
| T-01 | [具体的なテスト手順] | [期待結果] |
| T-02 | [具体的なテスト手順] | [期待結果] |
| T-03 | [エッジケース] | [期待結果] |
| ... | | |

上記のテスト手順を実施し、結果を報告してください:
- 各テスト: PASS / FAIL / SKIP（FAIL の場合はメモを添えて）
```

**人間によるテスト結果報告待ち。**

テスト結果を受け取ったら、テンプレート `templates/verification.ja.md` を使って `docs/tasks/[TASK-ID]/verification.md` を作成する。

記入内容:
- **Frontmatter**: `taskId`、`verifiedBy`（ユーザー名）、`signOffStatus`（Pending → ユーザー報告後に Pass/Fail へ更新）
- **AC results table**: サブエージェントの出力から — 各 AC にテスト方法と結果
- **Automated Tests**: 実際のテスト出力を貼り付け（コマンド + pass/fail 件数 + カバレッジ %）
- **Manual Test Steps**: 上記セルフテスト表の T-01...T-N に実際の結果を記入
- **Issues Found**: FAIL 結果 → 重大度とともに記述
- **Sign-off**: Dev セルフレビューのチェックボックスにチェック。日付 = 本日（JST）

```
## 検証完了 ✓

`docs/tasks/[TASK-ID]/verification.md` を保存しました。

**ここで停止します。**

次のステップ（順番どおり）:
1. `/sec:review` — PR 作成前のセキュリティレビュー
2. `/dev:pr` — PR 作成（verification.md を自動で読み込む）
```

**sec:review や dev:pr を自動実行しないこと。**

### ハーネスデルタチェック

終了前に自問する:
- 不明確なゲートがあり、動作を推測せざるを得なかったか？
- 重要なフィールドが欠けているテンプレートはあるか？
- 以前のタスクから繰り返し発生している問題はあるか？

該当する場合 → 直ちに `docs/improvement-backlog.md` にエントリを追加する（人間に確認する必要はない）:
```
| IB-XXX | dev:implement / [TASK-ID] | [摩擦の説明] | [改善案] | open |
```

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物（単体テスト結果など）は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認

---

## ルール

- 一度に 1 ファイルずつ実装する — 先走らない
- タスク範囲外のコードをリファクタリングしない
- 定義された AC を超える機能を追加しない
- マイグレーションはデータを失う可能性がある → 作成前に**必ず確認を取る**
- 機微な変更を検出した場合 → 停止し、`assets/ask-first-gates.ja.md` を参照
- 無関係なバグを見つけた場合 → メモして別 issue を作成し、すぐには修正しない
