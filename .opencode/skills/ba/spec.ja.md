---
name: ba:spec
description: >
  生要件を構造化されたビジネス仕様書に変換。
  トリガー: 「仕様を書く」「仕様を作成」「要件を分析」「業務仕様」「requirements doc を作成」「write spec」「business spec」、または /ba:spec と入力時。
---

# /ba:spec
**ロール**: Business Analyst  
**目的**: 生要件（メール、議事録、Jira チケットなど）を構造化された業務仕様書に変換し、開発の単一の真実源を確立する。

---

## 実施手順

### ステップ 1 — 入力の読み取りと分析

ユーザーから入力（メール、議事録、口頭説明、Jira チケットなど）を受け取り、分析して以下を特定する:
- 主要ステークホルダー
- 課題定義 (Problem statement)
- スコープ
- 関連するアクター
- 既知の制約

### ステップ 2 — ゲート: 初期理解の提示 + 確認質問

以下の形式で提示する:

```
## 要件を次のように理解しました:

**解決すべき課題**: [...]
**主要ステークホルダー**: [...]
**暫定スコープ**: [...]
**アクター**: [...]
```

<!-- Gate: Clarify before drafting spec -->
question({
  questions: [{
    question: "仕様のドラフト作成前に確認させてください: 不明確な業務ルールはどれですか?",
    header: "Business rule",
    options: [
      { label: "明確", description: "業務ルールは十分。仕様のドラフト作成に進む" },
      { label: "説明が必要", description: "業務ルールを詳しく説明します" },
      { label: "その他", description: "独自の質問を入力" }
    ]
  }, {
    question: "注意すべきエッジケースや例外はありますか?",
    header: "Edge case",
    options: [
      { label: "なし", description: "特別なエッジケースはない" },
      { label: "あり", description: "エッジケースを説明します" }
    ]
  }, {
    question: "他システムとの連携はありますか?",
    header: "Integration",
    options: [
      { label: "あり", description: "連携あり — システムを説明する" },
      { label: "なし", description: "連携なし" }
    ]
  }]
})

**人間の回答待ち — 回答を受け取るまで先に進まない。**

### ステップ 3 — 仕様書のドラフト作成

回答を受け取った後、テンプレート `templates/task-doc-requirements.ja.md` を使って `docs/tasks/[TASK-ID]/requirements.md` を作成する。

**Frontmatter**: `sessionId`（形式 `TASK-ID-YYYYMMDD-HHMM`）、`createdAt`、`updatedAt`、`roundCount: 1` を記入する。

すべて記入する:
- セクション 1-3: 背景、目的、スコープ
- セクション 4-5: アクター + 業務ルール（BR はトレーサビリティのため ID を必ず付与）
- セクション 6-7: 正常系フロー (happy path) + 代替フロー
- セクション 8: 受け入れ基準 (AC) — 各 AC はテスト可能であること（必要に応じて Given/When/Then）
- セクション 9: パフォーマンス / セキュリティ要件があれば非機能要件 (NFR)
- セクション 10: User Stories — 骨組みのみ記入（ID + 名称 + 優先度）。詳細な AC は `/ba:user-story` で展開する
- セクション 11: 残っている未解決の質問（確信がなければ回答しない）
- セクション 12: Harness Delta — 「No friction」とマークするか、具体的なエントリを記録する
- セクション 13: Q&A History — ステップ 2 の全質問 / 回答を「Round 1」エントリとして追加し、各回答がどのセクション / BR / AC に影響するかを `Impact` フィールドに明記する

### ステップ 4 — 最終ゲート: レビューと確認

<!-- Final Gate: Review spec -->
question({
  questions: [{
    question: "見落としている業務ルールはありますか?",
    header: "BR missing",
    options: [
      { label: "なし、十分", description: "業務ルールは網羅されている" },
      { label: "あり — 追加", description: "不足している業務ルールを説明します" }
    ]
  }, {
    question: "AC は QA がテストできるほど具体的ですか?",
    header: "AC quality",
    options: [
      { label: "十分", description: "受け入れ基準は十分に詳細" },
      { label: "さらに詳細が必要", description: "詳細化が必要な AC を指摘します" }
    ]
  }, {
    question: "Dev に渡す前に解決すべき未解決の質問はありますか?",
    header: "Open Q",
    options: [
      { label: "なし", description: "未解決の質問はない" },
      { label: "あり", description: "解決が必要な質問を記載します" }
    ]
  }]
})

**確認待ち。**

問題なければファイルを保存します。その後 `/ba:user-story` でこの仕様から User Stories を作成できます。

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認

---

## 重要な注意事項

- 確認ゲートを経ずに仕様を自動生成することは **絶対にしない**。
- ドラフト内の **不確かな点** は必ず `[?]` で明示する。
- 入力が曖昧すぎる場合は、推測せずに詳細を追加で質問する。

### 再開 + Q&A History（追記のみ）

既存の `requirements.md` を開き直して追加の確認を行う場合:

1. **frontmatter を読む** — 現在の `sessionId` と `roundCount` を確認し、何ラウンド実施済みかを把握する。
2. 新しい質問をする前に **セクション 13（Q&A History）を読む** — 過去の Q&A は **確定事実 (ground truth)** として扱い、回答済みの内容を再度質問しない。
3. **新しい確認ラウンドの後に毎回**:
   - セクション 13 の末尾に `### Round N — [timestamp JST]` ブロックを追記する（以前のラウンドは上書きしない）
   - frontmatter の `updatedAt` を更新し、`roundCount` を加算する
   - 新しい回答に基づき、仕様の関連セクション（BR / AC / スコープ）を更新する
4. **目的**: BE / JP 顧客が `Q&A History` を確認することで、最終結果だけでなく仕様が **なぜ** そう書かれたのか（「なぜこの設計?」）を理解できるようにする。
