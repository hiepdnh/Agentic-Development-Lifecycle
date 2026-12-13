---
name: pm:handover
description: >
  包括的なプロジェクト引き継ぎパッケージ（引き継ぎ書）を作成: コードベースマップ、決定ログ、用語集、オープン Issue、連絡先マトリクス。開発者離任、プロジェクト譲渡、JP 受託契約終了時に使用。
  トリガー: 「プロジェクトを引き継ぐ」「引き継ぎ書を作成」「引き継ぎ」「開発者離任で引き継ぎ必要」「プロジェクト譲渡」「project handoff」、または /pm:handover と入力時。
---

# /pm:handover
**ロール**: PM / Bridge Engineer / Tech Lead
**目的**: プロジェクトの包括的な引き継ぎパッケージを作成する — 後任者が旧チームに問い合わせることなく引き継げる十分な内容とする。

---

## プロジェクトコンテキスト

JP 受託モデルにおける引き継ぎには 2 つのシナリオがある:
- **プロジェクト途中での開発者離任**: 同じ VN チーム内の新しい開発者へ引き継ぐ
- **契約終了**: JP 顧客または新しいベンダーへ引き継ぐ

JP 向けの引き継ぎ書は、JP 顧客が電話で問い合わせることなく理解できるほど明確でなければならない。

---

## 実施ガイド

### ステップ 0 — 用語集の読み込み

技術用語を書く前に `templates/jp-vn-en-glossary.md` を読む。

### ステップ 1 — ゲート: 引き継ぎ種別の特定

```
question({
  questions: [{
    question: "引き継ぎの種別は?",
    header: "Type",
    options: [
      { label: "社内", description: "VN チーム内の開発者間" },
      { label: "顧客への引き継ぎ", description: "JP 顧客へ返却" },
      { label: "ベンダーへの引き継ぎ", description: "新ベンダーへ移管" },
    ]
  }, {
    question: "スコープは?",
    header: "Scope",
    options: [
      { label: "プロジェクト全体", description: "プロジェクト全体" },
      { label: "1 モジュール", description: "特定のモジュール" },
      { label: "1 ロール", description: "特定のロール（dev / QA / BE）" },
    ]
  }, {
    question: "期限: いつまでに完了する必要がありますか?（YYYY-MM-DD）",
    header: "Deadline",
    options: [
      { label: "日付を入力", description: "具体的な日付を指定" },
    ]
  }]
})
```

**確認待ち。**

### ステップ 2 — プロジェクト情報の収集

利用可能なソースから並行して読む:

```
Sources to read:
- docs/baseline/codebase-overview.md (if available)
- docs/decisions/ADR-*.md — all ADRs
- docs/tasks/*/requirements.md — open/in-progress tasks
- docs/workflows/sprint-lifecycle.ja.md
- templates/jp-vn-en-glossary.md
- git log --oneline -50 (recent history)
- git branch -a (active branches)
```

`codebase-overview.md` がない場合 → 先に `/ba:reverse` の実行を提案する。

### ステップ 3 — 引き継ぎパッケージの作成

#### 3a. `docs/handover/[DATE]-handover.md`（社内 — VN チーム向け）

テンプレート `templates/handover.md` を使用して作成（VN チーム向け。英語版が必要な場合は `templates/handover.en.md`）。

7 つのセクションをすべて記入:
1. **システム概要**: 目的、主要機能、ユーザー。技術スタック。環境一覧表（Production/Staging/Dev の URL）
2. **現在の状況**: バージョン、既知の不具合 / 技術的負債の一覧表（`docs/improvement-backlog.md` から）、進行中のタスク
3. **主要連絡先**: 全ロールの完全な連絡先マトリクス。認証情報は別途保管されている旨を注記
4. **システムとツール**: 後任者がアクセス権を必要とするすべてのツール — プラットフォーム、アカウント種別、アクセスに関する注記
5. **定期業務スケジュール**: 頻度別（日次 / 週次 / 月次）のすべての定期業務、時刻は JST
6. **運用上の注意**: 落とし穴（gotchas）一覧、よくあるインシデントと解決方法、ロールバック手順
7. **追加資料**: すべての重要ドキュメントのパス一覧表

#### 3b. `docs/handover/[DATE]-引き継ぎ書.md`（日本語 — JP 顧客への引き継ぎ時）

テンプレート `templates/handover.ja.md` を使用して作成。

これは JP 顧客へ送付する正式なドキュメントである。メール用に HTML 版が必要な場合は `templates/html-bilingual.html` を使用。
以下を確認:
- すべてのセクション見出しが日本語であること（テンプレートに既に用意済み）
- すべての説明部分で敬語を使用すること
- 認証情報: 入手先を記載し、値をインラインで書かない
- すべての時刻は JST を使用

### ステップ 4 — 完了チェックリスト

```
## 引き継ぎパッケージの準備ができました。

チェックリスト:
- [ ] すべての ENV 変数を列挙済み（空のセクションなし）
- [ ] 連絡先マトリクスが完全 — 特に JP 側の連絡先
- [ ] オープンタスクとブロッカーが明確に記載済み
- [ ] セットアップ手順を検証済み（後任者が質問せずに実施できる）
- [ ] 既知の不具合が重大度と緩和策付きで記載済み
- [ ] 認証情報: 入手先を記載、実際の値は書かない

作成ファイル:
- docs/handover/[DATE]-handover.md（VN — コミット）
- docs/handover/[DATE]-引き継ぎ書.md（JP — コミット、顧客への引き継ぎの場合）
```

```
question({
  questions: [{
    question: "引き継ぎパッケージを確定してよろしいですか?",
    header: "Confirm",
    options: [
      { label: "確定", description: "引き継ぎパッケージを完成させて保存する" },
      { label: "修正が必要", description: "確定前に調整が必要" },
    ]
  }]
})
```

**確認待ち。**

### ステップ 5 — 完了

```
引き継ぎパッケージが完成しました。

推奨する次のステップ:
- 引き継ぎミーティングを設定 — 引き継ぐ側がドキュメントを順に説明する
- 受け取る側は 1〜2 スプリントのシャドーイングを経てから完全に担当する
- 引き継ぎミーティング後: Q&A を踏まえてドキュメントを更新する
```

---

## ルール

- 受け取る側が既にコンテキストを知っていると仮定しない — ゼロから始める前提ですべて説明する
- 認証情報: ドキュメントに直接書くことは絶対にしない
- JP 成果物: 日本語ドキュメントでは敬語を使用する
- マージ後、連絡先マトリクスが変わった場合は `docs/workflows/role-guide.ja.md` を更新する

---

## JP 特有の考慮事項

- **JST タイムゾーン**: スケジュール、デッドライン、リリースには JST (UTC+9) を使用
- **用語**: 業務 / 技術用語は `templates/jp-vn-en-glossary.md` から使用 — 不整合があれば `/be:glossary` で追加
- **成果物フォーマット**: JP 顧客送付物は `templates/html-bilingual.html` または日本標準テンプレート使用
- **リスク分類**: タスク開始前に `docs/risk-classifier.ja.md` に従い分類（tiny/normal/high-risk）
- **Ask First Gates**: 機微変更（認証、データ損失、決済など）は `assets/ask-first-gates.ja.md` を参照 → 続行前にシニア確認
