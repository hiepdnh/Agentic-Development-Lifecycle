---
name: dev:implement
description: >
  /dev:analyze で選択した案に基づいてコード実装: 計画を 1 回だけ確認し、途切れずにコーディング、
  プロジェクトの test/lint を自動実行し、ブロック時または機微な変更に遭遇した時のみ停止。
  トリガー: 「実装を開始」「選択した案でコーディング」「タスクをコーディング」「実装を始める」「機能を実装」、
  "start implementation"、"implement feature"、または /dev:implement と入力時。
---

# /dev:implement
**ロール**: Developer  
**目的**: `/dev:analyze` で選択した方式に従ってコードを実装する。人間は冒頭で計画を **1 回** 承認し、最後に手動テストの結果を **1 回** 報告する。その間、スキルは自らコーディングし、自らテストを実行し、本当に理由がある場合のみ停止する。

---

## 重要: 先に /dev:analyze を実行すること

このスキルは `docs/tasks/[TASK-ID]/analysis.md` が存在することを前提とする。
存在しない場合 → 先に `/dev:analyze` を実行する。（**tiny** タスクにはこのスキルは不要 — `/dev:analyze` が直接パッチする。）

---

## サブエージェントの生成方法

OpenCode の **task tool** を使ってサブエージェントを生成する。各サブエージェントには必要最小限のコンテキストのみを渡す — 会話履歴全体は渡さない。

---

## 実行ガイド

### Step 1 — 入力の読み込み

1. `docs/tasks/[TASK-ID]/analysis.md` — 選択した方式、ファイル一覧、技術的判断。
2. `docs/tasks/[TASK-ID]/requirements.md`（あれば）— 受け入れ基準（AC）。
3. プロジェクトの `CLAUDE.md`/`AGENTS.md` 内の **Project Commands**（`## Project Commands` セクション: test / lint / build）。
   - このセクションがない場合 → Step 2 のゲートで test/lint コマンドを確認し、チーム全体で共有できるよう `CLAUDE.md`/`AGENTS.md` への追記をユーザーに提案する。
   - `CLAUDE.md`/`AGENTS.md` 記載のコマンドと異なる **テストコマンドを推測しない**。

### Step 2 — ゲート: 計画の確認（コーディング前の唯一のゲート）

計画を提示:

```
## [TASK-ID] をオプション [X] で実装します。

**ファイル**（順番どおり）:
1. `[file 1]` — [create/modify/delete] — [理由]
2. `[file 2]` — [create/modify/delete] — [理由]

**順序**: [理由 — 依存関係]
**ブランチ**: `feature/[TASK-ID]-[slug]`
**マイグレーション**: [yes/no] · **新規 ENV**: [リスト または "none"]
**自動チェック**: test `[テストコマンド]` · lint `[lint コマンド]`
```

次に `question` ツールを使用（1 回の呼び出しで 2 問）:

question({
  questions: [{
    question: "上記の計画で [TASK-ID] の実装を開始しますか？",
    header: "計画",
    options: [
      { label: "開始 (Recommended)", description: "上記の順序ですべて実装し、test/lint を自動実行、ブロック時のみ停止" },
      { label: "計画を調整", description: "コーディング前に順序変更 / ファイルの追加・削除" },
    ]
  }, {
    question: "実装方法は？",
    header: "モード",
    options: [
      { label: "Standard", description: "先にコード、後でテストを作成・更新 — デフォルト" },
      { label: "TDD", description: "ビジネスロジックの失敗するテストを先に書き、コードで pass させる — ロジックが複雑な場合に推奨" },
    ]
  }]
})

**確認待ち。** この確認を得るまでファイルを一切変更しない。

### Step 3 — 途切れない実装

承認された順序でファイルを順に実装し、**ファイル間で停止しない**。各ファイルの後に進捗を 1 行出力:

```
✅ [N/Total] `[path]` — [変更内容の 1 行要約]
```

**TDD** を選択した場合: 各ビジネスロジックファイルについて、先にテストを書く → テストコマンドを実行（正しい理由で fail すること）→ コーディング → 再実行して pass させる。

**以下の場合のみ停止して質問する（`question` ツール、2〜3 案）:**
- **ブロック** — 依存関係の欠落、想定外の状態、既存コードとの競合。
- **計画からの逸脱** — 承認済み一覧外のファイルを変更/作成する必要がある。
- **Ask First** — `assets/ask-first-gates.ja.md` に記載の機微な変更（認証、データ損失を伴うマイグレーション、破壊的な API 変更、PII、エージェント権限など）に該当。

上記 3 ケースでは自己判断しない。

### Step 4 — セルフチェック（人間不要）

1. Project Commands の正確なコマンドで **lint** と **test** を実行。実際の出力（コマンド + pass/fail 件数）を記録する。
2. 今書いたコードが原因で fail した場合 → 自分で修正して再実行（最大 2 回）。それでも fail → 停止し、エラー + 2〜3 の対応案を報告（`question` ツール）。
3. チェックリストを自己確認し、根拠（file:line または "N/A"）付きで結果を記録:
   - ハードコードされた値がない（URL、認証情報、マジックナンバー）
   - エラーケースが処理されている
   - システム境界（API エンドポイント / フォーム）で入力が検証されている
   - 機微なデータ（パスワード、トークン、PII）をログ出力していない
   - DB マイグレーションが可逆である（あれば）

### Step 5 — 検証: 手動テスト + 結果記録

diff を読むサブエージェントを生成（**読取のみ、変更なし**）:

task(
  description: "Analyze git diff for verification",
  prompt: "現在のブランチの `git diff` を読んでください。以下を返してください:\n1. **Impact summary**: 影響を受けるモジュール、エッジケース\n2. **AC coverage**: 各 AC → それをカバーする file:line の対応\n3. **Manual test steps**: 自動テストでまだカバーされていないもののみを対象とした 0〜5 の手動テスト手順（操作 + 期待結果）。自動テストで AC を十分カバーしている場合は 0 手順を返す。\n読み取りのみ、何も変更しないこと。",
  subagent_type: "explorer"
)

提示:

```
## 検証 — [TASK-ID]

**自動テスト**: `[コマンド]` → [N pass / M fail] · Lint: [pass/fail]
**チェックリスト**: [5 項目、各項目 ✅ + 根拠 または N/A]

**AC カバレッジ**:
- ✅ AC-001: [file:line + カバーするテスト]
- ⚠️ AC-002: [手動検証が必要]

**必要な手動テスト**（あれば）:
| # | 操作 | 期待結果 |
|---|--------|----------------|
| T-01 | [...] | [...] |
```

- **手動テスト手順がある** → **人間による結果報告待ち。**（各手順 PASS / FAIL / SKIP）
- **手動手順がない**（自動テストで AC を十分カバー）→ 待たずに Step 6 へ進む。

### Step 6 — verification.md の作成と停止

`templates/verification.ja.md` に従って `docs/tasks/[TASK-ID]/verification.md` を作成:
- **Frontmatter**: `taskId`, `verifiedBy`, `signOffStatus`（自動テストと手動テストがともに pass なら Pass、それ以外は Fail）
- **Automated Tests**: Step 4 の **実際の出力** を貼り付け（コマンド + pass/fail 件数 + カバレッジ（あれば））
- **AC 表**: テスト方法 + 結果
- **Manual Test Steps**: T-01…T-N と人間が報告した結果（または「不要 — 自動テストで AC を十分カバー」）
- **Issues Found**: 各 FAIL + 重大度
- **Sign-off**: Step 4 のチェックリスト; 日付 = 本日（JST）

```
## 実装完了 ✓ — [TASK-ID]

`docs/tasks/[TASK-ID]/verification.md` を保存しました。

**ここで停止します。** 次のステップ:
1. `/dev:review` — コード + アーキテクチャ + セキュリティのレビュー（/arch:review + /sec:review を個別に実行する代わり）
2. `/dev:pr` — PR 作成（verification.md を自動で読み込む）
```

**`/dev:review` や `/dev:pr` を自動実行しないこと。**

### ハーネスデルタチェック

終了前に自問する: 推測せざるを得なかった不明確なゲートはあったか？ フィールドが欠けているテンプレートは？ 以前のタスクから繰り返している問題は？
該当する場合 → `docs/improvement-backlog.md` にエントリを追加する（確認不要）:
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

- 承認された計画の順序と範囲どおりに実装する — AC 外のリファクタリングや機能追加をしない
- test/lint コマンドは `CLAUDE.md`/`AGENTS.md` の Project Commands から取得する — 独自のコマンドを作らない
- マイグレーションはデータ損失を起こし得る → 作成前に必ず停止して確認する
- 機微な変更 → `assets/ask-first-gates.ja.md` に従い停止する
- 無関係なバグを見つけた場合 → メモして別 issue を作成し、このタスクでは修正しない
