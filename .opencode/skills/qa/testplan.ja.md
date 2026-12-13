---
name: qa:testplan
description: >
  仕様/ユーザーストーリーから機能全体の総合テスト計画（テスト戦略、テストレベル選定、ハッピー/エッジ/ネガティブのテストケース、終了基準）を作成。
  個別の単体テスト実行は /qa:ut、結合テスト・E2E 実行は /qa:it を使用。
  トリガー: 「テストプランを作成」「テスト計画を作成」「テストケースを書く」「テスト計画を準備」「create test plan」「機能の QA プラン」「テスト戦略」、または /qa:testplan と入力時。
---

# /qa:testplan
**ロール**: QA Engineer
**目的**: 仕様/ユーザーストーリーから、テストケースと戦略を含む包括的なテスト計画を作成する。

---

## 実行ガイド

### Step 1 — 入力の読み込み

`docs/tasks/[TASK-ID]/requirements.md` と関連する画面 / API ドキュメントを読む。

### Step 2 — ゲート: テストスコープ確認

question({
  questions: [{
    question: "この機能のテストスコープを確定しますか?",
    header: "Test Scope",
    options: [
      { label: "確定", description: "分析したスコープに従ってテスト計画を作成" },
    ]
  }]
})

**確認待ち。**

### Step 3 — テスト計画作成

テンプレート `templates/test-plan.ja.md` を使用して `docs/tasks/[TASK-ID]/test-plan.md` を作成する。以下を記入:
- **QA** + **日付** + **バージョン**
- スコープ: 対象範囲 (AC-001, AC-002...) と対象外
- テスト戦略: レベル（単体/結合/E2E/性能）、アプローチ、ツール
- テストケース: TC-001 Happy Path、TC-002 Edge Case、TC-003 Negative Case（各ケースに前提条件、手順、期待結果、優先度）
- テストデータ: データ一覧 + 作成方法
- 回帰チェックリスト: 回帰確認が必要な機能
- 終了基準: テスト完了の条件

### Step 3.5 — HTML コンパニオン生成（インタラクティブチェックリスト）

テンプレート `templates/html-artifact.html` から `docs/tasks/[TASK-ID]/test-plan.html` を生成する:

- 各 TC に対して `<ul class="checklist" data-storage-key="testplan-[TASK-ID]">` を挿入
- 各 `<li>` は `<input type="checkbox" data-id="TC-XXX">` + ラベル = TC 名
- 種別ごとにグループ化: Happy / Edge / Negative を `<details><summary>` の折りたたみで表示
- ヘッダーに `<input type="search" data-filter="...">` を配置し、キーワードで TC を絞り込み
- 優先度 High/Med/Low にピル `pill-ok|warn|err` を使用

QA はテスト実行時にチェックボックスをチェックし、状態は localStorage に保存される — Markdown にコピーする必要はない。
HTML ファイルはコミットしない（`.gitignore` 済み）。`test-plan.md` がリポジトリにコミットされる正本 (source of truth) である。

```
✓ `docs/tasks/[TASK-ID]/test-plan.html` を生成しました
  テスト実行時にブラウザで開き、チェックリストにチェックしてください（状態は localStorage に保存されます）。
```

### Step 4 — 最終ゲート

question({
  questions: [{
    question: "テスト計画の準備ができました。不足しているテストケースや調整が必要な点はありますか?",
    header: "Final Review",
    options: [
      { label: "完了", description: "テスト計画は完成しており、追加は不要" },
      { label: "TC 不足", description: "テストケースの追加が必要: 具体的に記述" },
      { label: "終了基準を修正", description: "終了条件の追加が必要" },
    ]
  }]
})

**確認待ち。**

### Step 5 — （オプション）サブエージェント生成: test-gen

ユーザーがコード生成を選択した場合、承認済みテスト計画からテストコードを生成するため test-gen を生成する:

```
task(
  description: "Generate test code from approved test plan",
  prompt: "Write test code per agents/test-gen.md spec.\n\nNEW CODE:\n[Files that were implemented — only pass new/changed files]\n\nAC LIST:\n[AC list from test plan]\n\nTEST FRAMEWORK:\n[Jest/JUnit/pytest/...]\n\nEXISTING TEST EXAMPLES:\n[1-2 existing test files]",
  subagent_type: "oracle"
)
```

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
