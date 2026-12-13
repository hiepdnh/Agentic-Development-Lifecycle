---
name: qa-testplan
description: >
  仕様/ユーザーストーリーから機能全体の総合テスト計画（テスト戦略、テストレベル選定、ハッピー/エッジ/ネガティブのテストケース、終了基準）を作成。
  個別の単体テスト実行は /qa-ut、結合テスト・E2E 実行は /qa-it を使用。
  トリガー: 「テストプランを作成」「テスト計画を作成」「テストケースを書く」「テスト計画を準備」「create test plan」「機能の QA プラン」「テスト戦略」、または /qa-testplan と入力時。
---

# Skill: /qa-testplan
**ロール**: QA Engineer
**目的**: 仕様/ユーザーストーリーから、テストケースと戦略を含む包括的なテスト計画を作成する。

---

## 実行ガイド

### Step 1 — 入力の読み込み

`docs/tasks/[TASK-ID]/requirements.md` と関連する画面 / API ドキュメントを読む。

### Step 2 — ゲート: テストスコープ確認

```
## 次の機能のテスト計画を作成します: [機能名]

仕様を読み、以下を特定しました:
- 検証すべき受入基準 (AC): [N] 件
- テストすべきビジネスルール: [M] 件
- 関連画面: [一覧]
- 関連 API: [一覧]

テスト計画を書く前に確認させてください:

| # | 質問 | 選択肢 |
|---|------|--------|
| 1 | カバーするテストレベルは? | A: 単体 (Unit) / B: 結合 (Integration) / C: E2E / D: 性能 (Performance) / E: セキュリティ / F: すべて / G: その他: ___ |
| 2 | テスト環境は? | A: Dev / B: Staging / C: 本番相当 (Prod-like) / D: その他: ___ |
| 3 | 特別なテストデータは必要ですか? | A: 不要 / B: 必要 — データ種別: ___ / C: その他: ___ |
| 4 | 回帰スコープ — 再テストが必要な範囲は? | _(再テストする機能 / フローを列挙)_ |
```

**確認待ち。**

### Step 3 — テスト計画作成

テンプレート `templates/test-plan.ja.md` を使用して `docs/tasks/[TASK-ID]/test-plan.md` を作成する。

### Step 3.5 — HTML コンパニオン生成（インタラクティブチェックリスト）

テンプレート `templates/html-artifact.html` から `docs/tasks/[TASK-ID]/test-plan.html` を生成する:

- 各 TC に対して `<ul class="checklist" data-storage-key="testplan-[TASK-ID]">` を挿入
- 各 `<li>` は `<input type="checkbox" data-id="TC-XXX">` + ラベル = TC 名
- 種別ごとにグループ化: Happy / Edge / Negative を `<details><summary>` の折りたたみセクションで表示
- ヘッダーに `<input type="search" data-filter="...">` を配置し、キーワードで TC を絞り込み
- 優先度 High/Med/Low にピル `pill-ok|warn|err` を使用

QA はテスト実行時にチェックボックスをチェックし、状態は localStorage に保存される — Markdown にコピーする必要はない。
HTML ファイルはコミットしない（`.gitignore` 済み）。`test-plan.md` がリポジトリにコミットされる正本 (source of truth) である。

```
✓ `docs/tasks/[TASK-ID]/test-plan.html` を生成しました
  テスト実行時にブラウザで開き、チェックリストにチェックしてください（状態は localStorage に保存されます）。
```

### Step 4 — 最終ゲート

```
[N] 件のテストケースでテスト計画を作成しました。

| # | 質問 | 選択肢 |
|---|------|--------|
| 1 | 不足しているテストケースはありますか? | A: 不足なし / B: 不足あり — 内容: ___ / C: その他: ___ |
| 2 | まだカバーしていないドメイン固有のエッジケースはありますか? | A: なし / B: あり — エッジケース: ___ / C: その他: ___ |
| 3 | 終了基準は十分に厳格ですか? | A: 十分 / B: 基準を追加: ___ / C: その他: ___ |
| 4 | テスト計画からテストコードを自動生成しますか? | A: はい / B: いいえ — 手動で書く / C: その他: ___ |
```

**確認待ち。**

### Step 5 — （オプション）サブエージェント生成: test-gen

ユーザーが質問 4 で「はい」を選択した場合、承認済みテスト計画からテストコードを生成するため test-gen を生成する:

```
Agent(
  subagent_type: "test-gen",
  description: "Generate test code from approved test plan",
  prompt: "Write test code per agents/test-gen.md spec.\n\nNEW CODE:\n[Files đã implement — chỉ pass files mới/changed]\n\nAC LIST:\n[AC list từ test plan]\n\nTEST FRAMEWORK:\n[Jest/JUnit/pytest/...]\n\nEXISTING TEST EXAMPLES:\n[1-2 file test hiện có]",
  model: "sonnet"
)
```

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be-glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
