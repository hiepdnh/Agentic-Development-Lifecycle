---
name: qa:it
description: >
  仕様と UT 結果から結合テスト（IT: Integration）・E2E（エンドツーエンド）テスト計画を作成し、人手による E2E 実行と結果記録をサポート。
  /qa:ut（単体テスト）合格後にのみ実行。機能全体の総合テスト計画は /qa:testplan。失敗時は dev:debug へのバグフィードバックループあり。
  トリガー: 「ITプラン作成」「結合テスト」「統合テスト」「E2Eテストケース」「インテグレーションテスト」「エンドツーエンドテスト」「機能の IT プラン」、または /qa:it と入力時。
---

# /qa:it
**ロール**: QA Engineer
**目的**: エンドツーエンドのビジネスフローをカバーする結合テスト (IT) / E2E テスト計画を作成する。UT 合格後にのみ実行。失敗時 → dev フェーズへの明示的なバグフィードバックループ。

---

## 実行ガイド

### Step 0 — UT 前提条件の確認

`docs/tasks/[TASK-ID]/ut-results.md` を読む。存在しない、または verdict ≠ PASS の場合 → 停止し、先に `/qa:ut` の実行を求める。

### Step 1 — 入力の読み込み

`requirements.md`、`analysis.md`、`test-plan-ut.md`、および関連する画面 / API ドキュメントを読む。

### Step 2 — ゲート: IT スコープ確認

question({
  questions: [{
    question: "結合テストのスコープを確定しますか?",
    header: "IT Scope",
    options: [
      { label: "Staging 環境", description: "Staging で実行 — 外部 API はモックを使用" },
      { label: "本番相当", description: "本番相当 (prod-like) 環境で実行 — 実サービスを使用" },
      { label: "Dev 環境", description: "Dev で実行 — データが限られる可能性あり" }
    ]
  }]
})

**確認待ち。**

### Step 3 — IT 計画作成

テンプレート `templates/test-plan.ja.md` を参考に、`TC-IT-001` 形式の TC を含む `docs/tasks/[TASK-ID]/test-plan-it.md` を作成する:

各 TC: Flow | Preconditions（前提条件） | Steps（番号付き手順） | Expected | Postconditions（事後条件） | Type

以下を漏れなくカバー: 正常フロー（エンドツーエンド）、コンポーネント間の結合、エラーからの復旧、データ整合性。

### Step 4 — 最終ゲート

question({
  questions: [{
    question: "IT 計画は完成していますか?",
    header: "Validate",
    options: [
      { label: "完了", description: "実行に進む" },
      { label: "フロー不足", description: "追加するフローを記述" },
      { label: "前提条件が困難", description: "データ / 環境準備の支援が必要" }
    ]
  }]
})

**確認待ち。**

### Step 5 — ゲート: IT 実行結果

**⚠️ HUMAN ONLY — AI は E2E テストを実行しない。**

question({
  questions: [{
    question: "E2E の実行結果は?",
    header: "IT Result",
    options: [
      { label: "全 PASS", description: "it-results.md を記録 → /dev:pr の準備完了" },
      { label: "TC 失敗あり", description: "失敗した TC + ステップ + 実際の振る舞いを記述 → bug-handoff.md を作成" },
      { label: "環境エラー", description: "セットアップエラー、テスト失敗としてカウントしない" }
    ]
  }]
})

**人間による結果報告待ち。**

**PASS の場合** → `docs/tasks/[TASK-ID]/it-results.md`（verdict: PASS、ut_prerequisite: PASS、timestamp_jst 付き）を作成 → `/dev:pr` を案内。

**FAIL の場合** → 失敗した TC + 疑わしいファイルを `docs/tasks/[TASK-ID]/bug-handoff.md` に追記 → `/dev:debug` を案内。

---

## JP 特有の考慮事項

- **成果物**: `test-plan-it.md` は JP 顧客向けの 結合テスト仕様書、`it-results.md` は 結合テスト結果 として使用可能
- **JST タイムスタンプ**: 結果記録、スケジュール、デッドラインには JST (UTC+9) を使用
- **HUMAN ONLY**: E2E テスト実行は必ず人手で行う — AI は実行しない
- **ut_prerequisite**: `it-results.md` に UT 合格へのリンクを明記（JP 顧客への説明責任）
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
