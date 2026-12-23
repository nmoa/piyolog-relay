# piyolog-relay（cf プロジェクト）

ぴよログ データフィード中継 Worker。`GET /records` のみ、Bearer 認証必須。
Muse のカスタムコネクタでは URL パス内のシークレット置換が効かないため、
フィード URL 全体を Worker シークレットに持たせて中継する。

- デプロイ先: https://piyolog-relay.nmoa.workers.dev （2026-12-23 デプロイ済み）
- `cf build` 成功、テスト2件（未知パス404／トークンなし401）通過。
- 雛形デフォルトの observability（logs/traces/issues、課金可能性あり）は無効化済み。

## シークレット（コードには含めない）
- `PIYOLOG_FEED_URL`: ぴよログのデータフィードURL全体。
  Cloudflare ダッシュボード（Workers → piyolog-relay → Settings →
  Variables and Secrets）で本人が設定する。
- `AUTH_TOKEN`: 長いランダム文字列。Muse が生成して
  `cf workers secrets update` で設定済み（2026-12-23）。
  Muse 側コネクタにも同じ値を Bearer として登録する。

## 運用
- デプロイ: このディレクトリで `cf deploy`
- トークンを変えれば Muse からのアクセスだけ止まる。
- 無料プランのフィードは90日で期限切れ。その際は `PIYOLOG_FEED_URL` の更新が1回必要。
