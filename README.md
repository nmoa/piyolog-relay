# piyolog-relay

ぴよログの育児記録を Muse などの外部クライアントから取得するための中継 API です。Cloudflare Workers 上で動作します。

ぴよログのデータフィードは、URL 自体が認証情報になっています。Muse のカスタムコネクタでは URL のパスにシークレットを埋め込めないため、フィード URL 全体を Worker のシークレットとして管理し、認証済みのクライアントにだけ記録を返します。

## 仕組み

```text
Muse → Cloudflare Access → Worker → ぴよログのデータフィード
```

- Cloudflare Access のサービストークン（Service Token）でクライアントを認証します。認証されていないリクエストは Worker に到達する前に拒否されます。
- Worker は、設定されたフィード URL からデータを取得し、レスポンス本文を JSON として返します。
- レスポンスには `Cache-Control: no-store` を設定します。エラーレスポンスにもフィード URL や取得先のエラー詳細を含めません。

**Worker 自体には認証処理がないため、デプロイ先を Cloudflare Access で保護する必要があります。** Access の設定はこのリポジトリに含まれていません。

## API

利用できるエンドポイントは `GET /records` のみです。

| ステータスコード | 内容 |
| --- | --- |
| 200 | ぴよログのデータフィードの取得に成功 |
| 403 | Cloudflare Access によるアクセス拒否 |
| 404 | 未対応のパスまたは HTTP メソッド |
| 500 | フィード URL が未設定 |
| 502 | データフィードの取得に失敗（期限切れなど） |

リクエスト例（認証情報は環境変数に設定し、URL はデプロイ先に合わせて変更してください）：

```sh
curl \
  -H "CF-Access-Client-Id: ${CF_ACCESS_CLIENT_ID}" \
  -H "CF-Access-Client-Secret: ${CF_ACCESS_CLIENT_SECRET}" \
  https://piyolog-relay.nmoa.workers.dev/records
```

## セットアップ・開発

Node.js（`package.json` の `engines` を参照）と Cloudflare のアカウントが必要です。

```sh
npm ci
npm run dev      # ローカル開発
npm run check    # 型・Lint・フォーマットのチェック
npm test         # テスト
npm run deploy   # デプロイ（cf deploy）
```

デプロイ後は、次の順序で設定します。

1. Cloudflare Access で Worker を保護します。プレビュー URL も対象に含め、Service Token によるアクセスのみを許可します。
2. Cloudflare ダッシュボードの Workers → 対象の Worker → Settings → Variables and Secrets で、以下のシークレットを登録します。
3. クライアントに Service Token の Client ID と Client Secret を設定し、`GET /records` を呼び出します。

| シークレット | 内容 |
| --- | --- |
| `PIYOLOG_FEED_URL` | ぴよログのデータフィード URL 全体 |

フィード URL や Client Secret はソースコードに含めないでください。

## 現在の運用構成

- デプロイ先: `https://piyolog-relay.nmoa.workers.dev`（2026年12月23日デプロイ）
- Cloudflare Access
  - アプリケーション: `piyolog-relay`（プレビューも保護対象）
  - ポリシー: `muse-service-token`
  - Service Token: `piyolog-relay-muse`（有効期限: 2027年12月23日）
- Muse: Client ID はヘルパーに記載し、Client Secret はカスタムコネクタ `custom.piyolog-relay`（`custom_header`）で管理します。
- Cloudflare の Observability（ログ・トレースなど）は、不要なログ・トレースに対する課金を避けるため無効にしています。

## メンテナンス

- ぴよログの無料プランではデータフィードの有効期限が90日なので、期限切れになったら新しいフィード URL を発行し、`PIYOLOG_FEED_URL` を更新します。クライアント側の URL を変更する必要はありません。
- Muse からのアクセスを停止したい場合は、対応する Service Token を無効化します。トークンを更新した場合は、Muse 側の認証情報も更新します。
