// PiyoLog data-feed relay for Muse.
// Authentication is Cloudflare Access (Service Token) in front of this Worker;
// unauthenticated requests are rejected before the Worker runs.
// Secret (set in the Cloudflare dashboard, never in code):
//   PIYOLOG_FEED_URL - the full data-feed URL (the URL itself is the credential)
// Only GET /records exists. Errors never echo the feed URL or upstream detail.
import { env } from "cloudflare:workers";

interface RelayEnv {
	PIYOLOG_FEED_URL?: string;
}

export default {
	async fetch(request: Request): Promise<Response> {
		const secrets = env as RelayEnv;
		const url = new URL(request.url);
		if (request.method !== "GET" || url.pathname !== "/records") {
			return new Response("not found", { status: 404 });
		}
		if (!secrets.PIYOLOG_FEED_URL) {
			return new Response("not configured", { status: 500 });
		}
		let upstream: Response;
		try {
			upstream = await fetch(secrets.PIYOLOG_FEED_URL, {
				headers: { Accept: "application/json" },
			});
		} catch {
			return new Response("upstream unavailable", { status: 502 });
		}
		if (!upstream.ok) {
			// PiyoLog returns 404 feed_unavailable for expired/revoked feeds.
			return new Response("feed unavailable", { status: 502 });
		}
		const body = await upstream.text();
		return new Response(body, {
			status: 200,
			headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
		});
	},
} satisfies ExportedHandler;
