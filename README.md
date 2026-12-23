# piyolog-relay（cf プロジェクト）

ぴよログ データフィード中継 Worker。`GET /records` のみ。
認証は Cloudflare Access（Service Token）で、未認証リクエストは
Worker 実行前に 403 で遮断される。
Muse のカスタムコネクタでは URL パス内のシークレット置換が効かないため、
フィード URL 全体を Worker シークレットに持たせて中継する。

- デプロイ先: https://piyolog-relay.nmoa.workers.dev （2026-12-23 デプロイ済み）
- Access アプリ `piyolog-relay`（Worker 単位、プレビュー含む）、
  ポリシー `muse-service-token`、Service Token `piyolog-relay-muse`
  （有効期限 2027-12-23）。
- Muse 側は Client-Id をヘルパーに直書きし、Client-Secret だけを
  カスタムコネクタ `custom.piyolog-relay`（custom_header）で保持する。
- 雛形デフォルトの observability（logs/traces/issues、課金可能性あり）は無効化済み。

## シークレット（コードには含めない）
- `PIYOLOG_FEED_URL`: ぴよログのデータフィードURL全体。
  Cloudflare ダッシュボード（Workers → piyolog-relay → Settings →
  Variables and Secrets）で本人が設定する。

## 運用
- デプロイ: このディレクトリで `cf deploy`
- Service Token を無効化・ローテーションすれば Muse からのアクセスだけ止まる。
- 無料プランのフィードは90日で期限切れ。その際は `PIYOLOG_FEED_URL` の更新が1回必要。
