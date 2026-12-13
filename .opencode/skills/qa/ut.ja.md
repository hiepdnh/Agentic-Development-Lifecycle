---
name: qa:ut
description: >
  仕様/要件から単体テスト（UT、関数・コンポーネント単位の testcase-functional）計画を作成し、人手実行と結果記録をサポート。
  結合テスト・E2E（/qa:it）や機能全体の総合テスト計画（/qa:testplan）とは完全に分離。失敗時は dev:debug へのバグフィードバックループあり。
  トリガー: 「単体テスト作成」「ユニットテスト作成」「UTプラン」「単体テスト仕様書」「機能テストケース」「関数ごとにテスト」「機能の単体テスト」、または /qa:ut と入力時。
---

# /qa:ut
**ロール**: QA Engineer
**目的**: 関数/コンポーネントごとの単体テスト (UT) 計画を作成し、実行と結果記録をサポートする。失敗時 → dev フェーズへの明示的なバグフィードバックループ。

---

## 実行ガイド

### Step 1 — 入力の読み込み

`docs/tasks/[TASK-ID]/requirements.md`、`docs/tasks/[TASK-ID]/analysis.md`、および関連する画面 / API ドキュメントを読む。

### Step 2 — ゲート: UT スコープ確認

question({
  questions: [{
    question: "単体テストのスコープを確定しますか?",
    header: "UT Scope",
    options: [
      { label: "全依存をモック", description: "純粋な単体テスト — すべての依存をモック" },
      { label: "軽量な結合", description: "外部サービスのみモック、DB は実物を使用" },
      { label: "その他", description: "具体的なスコープを記述" }
    ]
  }]
})

**確認待ち。**

### Step 3 — UT 計画作成

テンプレート `templates/test-plan.ja.md` を参考に、`TC-UT-001` 形式の TC を含む `docs/tasks/[TASK-ID]/test-plan-ut.md` を作成する:

各 TC: Unit | Input | Expected | Assertion | Type (Happy/Edge/Negative/Error)

以下を漏れなくカバー: 正常系 (happy path)、境界値 (boundary/null/zero)、異常系 (無効な入力)、エラー系 (例外)。

### Step 4 — 最終ゲート

question({
  questions: [{
    question: "UT 計画は完成していますか?",
    header: "Validate",
    options: [
      { label: "完了", description: "続行 — 追加は不要" },
      { label: "TC 不足", description: "追加する TC を記述" },
      { label: "コード生成", description: "AI が計画からテストコードを生成" }
    ]
  }]
})

**確認待ち。**

### Step 5 — （オプション）test-gen の生成

ユーザーが「コード生成」を選択した場合:

task({
  description: "Generate UT code from approved test plan",
  subagent_type: "oracle",
  prompt: "Write unit test code per agents/test-gen.md spec.\n\nIMPLEMENTED FILES:\n[files from analysis.md]\n\nTC LIST:\n[TC-UT-xxx list]\n\nTEST FRAMEWORK:\n[framework]\n\nEXISTING TEST EXAMPLES:\n[1-2 existing test files]"
})

### Step 6 — ゲート: UT 実行結果

**⚠️ HUMAN ONLY — AI はテストを実行しない。**

question({
  questions: [{
    question: "UT スイートの実行結果は?",
    header: "UT Result",
    options: [
      { label: "全 PASS", description: "ut-results.md を記録し /qa:it へ進む" },
      { label: "TC 失敗あり", description: "失敗した TC + エラーを記述 → bug-handoff.md を作成" },
      { label: "環境エラー", description: "セットアップエラー、テスト失敗としてカウントしない" }
    ]
  }]
})

**人間による結果報告待ち。**

**PASS の場合** → `docs/tasks/[TASK-ID]/ut-results.md`（verdict: PASS、timestamp_jst 付き）を作成 → `/qa:it` を案内。

**FAIL の場合** → 失敗した TC ID + 疑わしいファイルを記載した `docs/tasks/[TASK-ID]/bug-handoff.md` を作成 → `/dev:debug` を案内。

---

## JP 特有の考慮事項

- **成果物**: `test-plan-ut.md` は JP 顧客向けの 単体テスト仕様書、`ut-results.md` は 単体テスト結果 として使用可能
- **JST タイムスタンプ**: 結果記録、スケジュール、デッドラインには JST (UTC+9) を使用
- **HUMAN ONLY**: テスト実行は必ず人手で行う — AI は実行しない
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
