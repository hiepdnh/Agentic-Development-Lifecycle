---
name: be-bridge
description: >
  ブリッジエンジニアの日本語要件翻訳、JP-VN バイリンガル文書作成、
  日本基準成果物（設計書、単体テスト仕様書、成果物）準備をサポート。
  トリガー: 「JP 要件を翻訳」「設計書を作成」「JP 顧客向け文書」
  「ブリッジエンジニア」「JP requirement」「translate JP spec」、または /be-bridge と入力時。
---

# Skill: /be-bridge
**ロール**: Bridge Engineer（JP ↔ VN 橋渡し）
**目的**: ブリッジエンジニアの日本語要件翻訳、バイリンガル文書作成、日本基準成果物準備をサポート。

---

## コンテキスト

ブリッジエンジニアは日本の顧客と VN 開発チームの橋渡し:
- **入力**: JP からの要件（日本語または英語） — メール、議事録、原本仕様書
- **出力**: VN 開発者向け仕様（ベトナム語）+ JP 顧客向け成果物（日本語）
- **基準**: 日本 SI 基準文書 — 設計書、単体テスト仕様書、成果物

---

## 実施手順

### ステップ 0 — 用語集ロード（必須）

用語を分析/翻訳する前、`templates/jp-vn-en-glossary.md` を読み JP↔VN↔EN 標準用語集をロード。

スキル全体（ステップ 1→4）で技術/業務用語に遭遇した場合:
- 用語集の対応語を優先使用
- 用語集に **ない** 場合 → `[GLOSSARY?]` マーク、ステップ 4 で追加提案

### ステップ 1 — ゲート: 作業種別の特定

```
## JP 顧客からの要件を受領。

作成必要な文書:
- [ ] 基本設計書 — 高レベル仕様、開発前に JP 確認
- [ ] 詳細設計書 — VN 開発者向け詳細仕様
- [ ] 単体テスト仕様書 — JP 標準フォーマットのテストケース
- [ ] 変更依頼 — 変更要求 + 影響分析 → **`/be-changerequest` を代用** して完全な承認証跡確保
- [ ] 障害報告書 — バグ/インシデント報告

入力言語: JP / EN / VN
出力必要: バイリンガル JP+VN / JP のみ / VN のみ

続行確認?
```

**確認待ち。**

### ステップ 2 — 要件の分析と明確化

要件を読み identify:

```
## JP 要件の分析

**Tóm tắt** (VI): [...]
**要約** (JP): [...]

**JP 顧客に確認が必要な不明点**:

| # | Câu hỏi (VI) | 質問 (JP) |
|---|--------------|-----------|
| 1 | [...] | [...] |
| 2 | [...] | [...] |

**自分で解釈した前提**（文書化前に確認必要）:
- [...]

```

次に `AskUserQuestion` を使用:

```
AskUserQuestion({
  questions: [{
    question: "文書作成前に JP 顧客へ確認質問を送付しますか？",
    header: "JP確認",
    multiSelect: false,
    options: [
      { label: "先に JP へ質問送付 (Recommended)", description: "スコープに影響する不明点が残る場合に最も安全 — JP の回答を待ってから文書を作成" },
      { label: "前提のまま続行", description: "より速い。前提は文書に明記し、後で JP に確認してもらう" }
    ]
  }]
})
```

**確認待ち。**

### ステップ 3 — 成果物作成

#### 3a. VN 開発者向け仕様

`docs/tasks/[TASK-ID]/requirements.md` を標準テンプレート（`templates/task-doc-requirements.ja.md` 参照）に従って作成。
言語: ベトナム語。

#### 3b. JP 顧客向け 設計書

`docs/tasks/[TASK-ID]/design-jp.md` 作成:

```markdown
# 詳細設計書: [機能名]

**プロジェクト**: [Project name]
**作成日**: [YYYY-MM-DD]
**バージョン**: 1.0
**作成者**: [Bridge Engineer name]
**ステータス**: Draft / レビュー中 / 確定

---

## 1. 概要

[機能の概要、背景と目的を記述。]

## 2. 対象画面

| 画面名 | URL/Route | 説明 |
|--------|-----------|------|
| | | |

## 3. 画面仕様

### 3.1 [画面名]

**項目定義**:

| 項目名 | 型 | 必須 | バリデーション | 備考 |
|--------|-----|------|----------------|------|
| | | | | |

**画面遷移**:
[遷移フローを記述]

## 4. API仕様

| エンドポイント | メソッド | リクエスト | レスポンス | 認証 |
|----------------|----------|-----------|-----------|------|
| | | | | |

## 5. エラー処理

| エラーコード | 発生条件 | メッセージ | 対応方法 |
|--------------|----------|-----------|---------|
| | | | |

## 6. 非機能要件

- **パフォーマンス**: [要件があれば]
- **セキュリティ**: [要件があれば]
- **互換性**: [要件があれば]

## 7. 変更履歴

| バージョン | 日付 | 変更内容 | 担当者 |
|------------|------|---------|--------|
| 1.0 | [Date] | 初版作成 | [Name] |
```

#### 3c. 単体テスト仕様書（必要に応じて）

`docs/tasks/[TASK-ID]/ut-spec-jp.md` 作成:

```markdown
# 単体テスト仕様書: [機能名]

**作成日**: [YYYY-MM-DD]
**対象**: [TASK-ID] [機能名]

## テストケース一覧

| No. | テスト項目 | 入力値 | 期待結果 | 担当者 | 結果 | 備考 |
|-----|-----------|--------|---------|--------|------|------|
| 1 | | | | | | |
| 2 | | | | | | |

## 結果凡例

- ○ : テスト合格
- × : テスト不合格 → バグ報告書作成
- — : 対象外
```

#### 3d. バイリンガル HTML 成果物（JP 顧客向け）

`templates/html-bilingual.html` から `docs/tasks/[TASK-ID]/deliverable.html` 生成 — 日本顧客への転送時のメインフォーマット:

- ヘッダ: title JP/VN、TASK-ID、JST タイムスタンプ、ラベル「成果物」
- 各コンテンツ項目に対し `<div class="row">` 2 カラム（JP 左、VN 右）作成
- 用語集にある JP 技術用語 → `<span class="glossary" data-tooltip="JP=VN">` でラップ、ホバーで翻訳表示
- 各行にコピーボタン（`data-copy-parent`）
- `@media print`: A4 印刷美麗、2 カラム維持、コピーボタン非表示 — Cmd+P → PDF 保存で正式版作成可

HTML はコミットしない（`.gitignore` に `docs/tasks/**/*.html` 設定済）。正式版送付時 → PDF エクスポート後メール/Issue 添付。

```
✓ 生成完了:
  - docs/tasks/[TASK-ID]/requirements.md   (VN 開発者向け、commit)
  - docs/tasks/[TASK-ID]/design-jp.md       (JP 顧客にメール送付、commit)
  - docs/tasks/[TASK-ID]/deliverable.html   (送付前の社内レビュー用、commit しない)
```

### ステップ 4 — 最終ゲート

```
## 文書作成完了。

バイリンガルチェックリスト:
- [ ] JP ↔ VN 用語が全文書で一致
- [ ] 全用語が `templates/jp-vn-en-glossary.md` と match — `[GLOSSARY?]` 未解決なし
- [ ] 新規用語（用語集にないもの）は追加候補としてリスト化
- [ ] VN 仕様のビジネスロジック = JP 設計書（過不足なし）
- [ ] 未解決質問は resolve または [要確認] マーク
- [ ] JP 文書フォーマットが標準通り（表、項目順）

ファイル:
- JP 送付: `docs/tasks/[TASK-ID]/design-jp.md`
- VN 開発者向け: `docs/tasks/[TASK-ID]/requirements.md`

確定で確認?
```

---

## 標準 JP ↔ VN ↔ EN 用語集

> フルリスト（70+ 用語）: `templates/jp-vn-en-glossary.md`

頻出用語:

| JP | VN | EN |
|----|----|----|
| 基本設計 | Thiết kế cơ bản | Basic Design |
| 詳細設計 | Thiết kế chi tiết | Detail Design |
| 単体テスト仕様書 | Tài liệu đặc tả unit test | Unit Test Specification |
| 不具合 | Lỗi/Defect | Defect |
| 要確認 | Cần confirm | To be confirmed |
| 対象外 | Không áp dụng | N/A |
| 成果物 | Deliverable | Deliverable |
| 担当者 | Người phụ trách | Assignee |
| 納期 | Deadline | Delivery Date |
| 工数 | Nhân công | Man-hours |

---

## ルール

- JP 要件が不明な時、自己解釈せず即座に質問
- JP 技術用語（ログイン、トークン...）→ 原語維持または用語集の標準語使用
- VN 仕様は VN 開発者が JP 原本を読まずに作業可能なレベル
- JP 文書は JP 顧客が VN 仕様を読まずに確認可能なレベル
