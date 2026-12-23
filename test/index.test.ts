import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";

// Authentication is Cloudflare Access in front of the Worker, so the Worker
// itself only checks the path and whether the feed URL secret is configured.
it("rejects unknown paths", async () => {
	const response = await exports.default.fetch("https://example.com/");
	expect(response.status).toBe(404);
});

it("returns 500 on /records when the feed URL is not configured", async () => {
	const response = await exports.default.fetch("https://example.com/records");
	expect(response.status).toBe(500);
});
