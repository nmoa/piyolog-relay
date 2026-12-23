// PiyoLog data-feed relay for Muse.
// Secrets (set with `cf workers secrets update`, never in code):
//   PIYOLOG_FEED_URL - the full data-feed URL (the URL itself is the credential)
//   AUTH_TOKEN       - a long random string; Muse sends it as a Bearer token
// Only GET /records exists. Errors never echo the feed URL or upstream detail.
import { env } from "cloudflare:workers";

interface RelayEnv {
	PIYOLOG_FEED_URL?: string;
	AUTH_TOKEN?: string;
}

function timingSafeEqual(a: string, b: string): boolean {
	const enc = new TextEncoder();
	const ba = enc.encode(a);
	const bb = enc.encode(b);
	if (ba.length !== bb.length) return false;
	let diff = 0;
	for (let i = 0; i < ba.length; i++) diff |= ba[i] ^ bb[i];
	return diff === 0;
}

export default {
	async fetch(request: Request): Promise<Response> {
		const secrets = env as RelayEnv;
		const url = new URL(request.url);
		if (request.method !== "GET" || url.pathname !== "/records") {
			return new Response("not found", { status: 404 });
		}
		const auth = request.headers.get("Authorization") || "";
		const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
		if (!secrets.AUTH_TOKEN || !timingSafeEqual(token, secrets.AUTH_TOKEN)) {
			return new Response("unauthorized", { status: 401 });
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
