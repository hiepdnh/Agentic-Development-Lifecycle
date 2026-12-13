---
name: ops:incident
description: >
  インシデントトリアージガイド、3 方向並列調査、なぜなぜ分析（5 Whys）付き RCA テンプレート。
  トリガー: 「インシデント発生」「本番システム障害」「インシデントをトリアージ」「RCA を書く」「根本原因分析」「オンコールインシデント」、または /ops:incident と入力時。
---

# /ops:incident
**ロール**: DevOps / オンコールエンジニア
**目的**: インシデントのトリアージ、RCA テンプレートの作成、教訓（lessons learned）の記録。JP 顧客向けは 障害報告書 形式。

---

## 実行ガイド

### Step 1 — クイックトリアージ（質問で止まらず、即座に実行）

インシデント発生時、以下の順でトリアージする:

question({
  questions: [{
    question: "インシデントトリアージ — インシデント情報を確認してください:",
    header: "Triage",
    options: [
      { label: "P1 — 停止", description: "システムが全面停止し、多数のユーザーに影響" },
      { label: "P2 — 劣化", description: "システム性能が劣化し、一部ユーザーに影響" },
      { label: "P3 — 軽微", description: "軽微な問題で、ユーザー影響なし" },
    ]
  }]
})

### Step 2 — 調査支援

症状に基づき、**3 つの並列調査方向** を提案する:

```
## インシデント [INC-XXX] — P[N]

**影響**: [説明]
**発生時刻**: [時刻（JST）]

### 優先調査方向（3 つ）:

**方向 A**: [仮説 1] — 確認: [具体的なコマンド/ダッシュボード]
**方向 B**: [仮説 2] — 確認: [...]
**方向 C**: [仮説 3] — 確認: [...]

[理由] のため、方向 A から着手することを推奨します。
どの方向を誰が確認しますか？
```

**担当割り当ての回答待ち。**

### Step 3 — RCA テンプレートの作成

インシデント解決後、テンプレート `templates/incident-report.ja.md` を使用して `docs/reports/INC-[XXX]-RCA.md` を作成する。

記入項目:
- **Frontmatter**: incidentId、severity（P1-P4）、startTime/endTime/durationMinutes、incidentCommander
- **概要（Summary）**: 2-3 文 — 何が、いつ起き、ユーザーにどう影響したか
- **影響（Impact）**: 影響ユーザー数、影響機能、SLA への影響、JP 顧客へ通知済みか
- **タイムライン（Timeline）**: インシデントの実際のタイムスタンプ（JST）。検知 → 受領（ack） → 根本原因特定 → 修正 → 解決 を含める
- **根本原因（Root Cause）**: トリガーイベント + なぜなぜ分析（5 Whys） + 寄与要因
- **良かった点 / 改善が必要な点**: ブレームレス — 個人ではなくシステムに焦点を当てる
- **アクションアイテム（Action Items）**: 最低限 AI-001（再発防止）、AI-002（検知の改善）、AI-003（ランブック更新）
- **関連資料（Supporting Documents）**: ログ、ダッシュボード、関連 PR へのリンク

### Step 4 — RCA 最終ゲート

question({
  questions: [{
    question: "RCA ドラフトが完成しました。根本原因とアクションアイテムを確認しますか？",
    header: "RCA Review",
    options: [
      { label: "OK", description: "根本原因は正しく、アクションアイテムは実現可能" },
      { label: "根本原因を修正", description: "さらに深い層の分析が必要" },
      { label: "AI を修正", description: "アクションアイテムの期限または担当者の調整が必要" },
    ]
  }]
})

**確認待ち。**

---

## JP 特有の考慮事項

- **JST タイムゾーン**: タイムライン、発生/解決時刻、スケジュール、デッドラインには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物（障害報告書）は `templates/html-bilingual.html` または日本標準テンプレート使用。送付前に `/be:bridge` でレビュー
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認

---

## 出力

RCA 文書 + 障害報告書（JP 顧客送付）

**テンプレート**: `templates/incident-report.ja.md`
