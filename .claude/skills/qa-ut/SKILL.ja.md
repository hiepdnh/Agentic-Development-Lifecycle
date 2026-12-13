---
name: qa-ut
description: >
  仕様/要件から単体テスト（UT、関数・コンポーネント単位の testcase-functional）計画を作成し、人手実行と結果記録をサポート。
  結合テスト・E2E（/qa-it）や機能全体の総合テスト計画（/qa-testplan）とは完全に分離。失敗時は dev-debug へのバグフィードバックループあり。
  トリガー: 「単体テスト作成」「ユニットテスト作成」「UTプラン」「単体テスト仕様書」「機能テストケース」「関数ごとにテスト」「機能の単体テスト」、または /qa-ut と入力時。
---

# Skill: /qa-ut
**ロール**: QA Engineer
**目的**: 関数/コンポーネントごとの単体テスト (UT) 計画を作成し、実行と結果記録をサポートする。失敗時 → dev フェーズへの明示的なバグフィードバックループ。

---

## 実行ガイド

### Step 1 — 入力の読み込み

以下の順で読む:
1. `docs/tasks/[TASK-ID]/requirements.md` — AC 一覧、ビジネスルール
2. `docs/tasks/[TASK-ID]/analysis.md` — 実装済みファイル、選択した方式
3. 関連する画面 / API ドキュメント（analysis.md で参照されている場合）
4. `CLAUDE.md` の Project Commands（`## Project Commands` セクション）— 記載された test/lint コマンドをそのまま使用し、推測しない。未記載 → ユーザーに 1 回だけ確認し、`CLAUDE.md` への追記を提案。

### Step 2 — ゲート: UT スコープ確認

`AskUserQuestion` ツールを使用:

- **コンポーネント/関数**: テスト対象のユニットは? （不明な場合 → AI が analysis.md から推定）
- **テストフレームワーク**: Jest / JUnit / pytest / Vitest / その他?
- **カバレッジ目標**: 要件がある場合はラインカバレッジ %
- **モック戦略**: 純粋なユニット（依存をすべてモック）か、軽量な結合（外部依存のみモック）か?

**確認待ち。**

### Step 3 — UT 計画作成

テンプレート `templates/test-plan.ja.md` を使用して、以下の TC を含む `docs/tasks/[TASK-ID]/test-plan-ut.md` を作成する:

各 TC には以下を含めること:
- **TC-UT-XXX**: `TC-UT-001` 形式の ID
- **Unit**: テスト対象の関数/メソッド/コンポーネント
- **Input**: 具体的な入力データ
- **Expected**: 期待される出力/振る舞い
- **Assertion**: 具体的なアサーション（例: `expect(result).toBe(42)`）
- **Type**: Happy / Edge / Negative / Error

以下を漏れなくカバーする:
- 正常系 Happy path（有効な入力、正しい出力）
- 境界値 Edge cases（境界値、空、null、ゼロ）
- 異常系 Negative cases（無効な入力、型の不一致）
- エラー系 Error cases（例外の送出、エラーメッセージ）

### Step 3.5 — HTML チェックリスト生成

以下を備えた `docs/tasks/[TASK-ID]/test-plan-ut.html` を生成する:
- TC ごとのチェックボックス、状態は localStorage に保存（key: `ut-[TASK-ID]`）
- `<details><summary>` を使い Unit（関数/コンポーネント）ごとにグループ化
- Type（Happy / Edge / Negative / Error）で絞り込み
- 優先度ピル: High=🔴、Med=🟡、Low=🟢

HTML ファイルはコミットしない。`test-plan-ut.md` が正本 (source of truth) である。

```
✓ `docs/tasks/[TASK-ID]/test-plan-ut.html` を生成しました
  テスト実行中にブラウザで開き、各 TC にチェックしてください。
```

### Step 4 — ゲート: テスト計画の検証

`AskUserQuestion` ツールを使用:

- 不足している、または冗長な TC はどれか?
- まだカバーしていないドメイン固有のエッジケースはあるか?
- 計画から AI がテストコードを生成すべきか? （はい → test-gen エージェントを生成）

**確認待ち。**

### Step 5 — （オプション）test-gen の生成

ユーザーがテストコードの自動生成を希望する場合:

```
Agent(
  subagent_type: "test-gen",
  description: "Generate UT code from approved test plan",
  prompt: "Write unit test code per agents/test-gen.md spec.\n\nIMPLEMENTED FILES:\n[files from analysis.md]\n\nTC LIST:\n[TC-UT-xxx list from test-plan-ut.md]\n\nTEST FRAMEWORK:\n[confirmed framework from Gate]\n\nEXISTING TEST EXAMPLES:\n[1-2 existing test files from codebase]",
  model: "sonnet"
)
```

### Step 6 — ゲート: UT 実行結果

**結果を確定するのは人間。** Project Commands にテストコマンドがある場合、AI が先にそのコマンドを実行し、pass/fail 件数と失敗 TC（実際の出力）を事前記入する。人間は確認・補足のみ行う。手動 TC は引き続き人間が実行する。

人間が結果を確認するため、`AskUserQuestion` ツールを使用:

- TC 総数: pass / fail / blocked / skipped は?
- 失敗した TC は? （ID + 短いエラーメッセージ）
- セットアップ / 環境エラーはあったか? （これらはテスト失敗としてカウントしない）

**人間による結果報告待ち。**

**全 TC が合格した場合:**

```
✅ UT PASSED — [N] 件の TC が合格、[N] 件スキップ

結果の記録先: docs/tasks/[TASK-ID]/ut-results.md
次のステップ: /qa-it で結合テスト / E2E テストを実行。
```

`docs/tasks/[TASK-ID]/ut-results.md` を作成:
```markdown
# UT Results: [TASK-ID]
- verdict: PASS
- timestamp_jst: [JST]
- total: [N] | pass: [N] | fail: 0 | skipped: [N]
```

**失敗した TC がある場合:**

`docs/tasks/[TASK-ID]/bug-handoff.md` を作成:

```markdown
# Bug Handoff: [TASK-ID] — UT Round [N]

## 失敗したテストケース
| TC ID | Unit | エラー概要 |
|-------|------|-----------|
| TC-UT-003 | userService.validate() | TypeError: Cannot read property 'id' of null |

## 疑わしいファイル（analysis.md より）
- [失敗したユニットに関連する file:line]

## 次のステップ
- 根本原因分析のため /dev-debug [TASK-ID] を実行
- または単純な修正であれば /dev-implement
- 修正後、/qa-ut を再実行
```

```
❌ UT FAILED — [N] 件の TC が失敗

バグハンドオフを作成しました: docs/tasks/[TASK-ID]/bug-handoff.md
次のステップ: /dev-debug [TASK-ID] で根本原因を特定。
```

---

## JP 特有の考慮事項

- **成果物**: `test-plan-ut.md` は JP 顧客向けの 単体テスト仕様書、`ut-results.md` は 単体テスト結果 として使用可能
- **JST タイムスタンプ**: 結果記録（`timestamp_jst`）、スケジュール、デッドラインには JST (UTC+9) を使用
- **HUMAN ONLY**: テスト実行は必ず人手で行う — AI は実行しない
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be-glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
