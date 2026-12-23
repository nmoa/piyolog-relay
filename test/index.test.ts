import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";

it("rejects unknown paths", async () => {
	const response = await exports.default.fetch("https://example.com/");
	expect(response.status).toBe(404);
});

it("rejects /records without a Bearer token", async () => {
	const response = await exports.default.fetch("https://example.com/records");
	expect(response.status).toBe(401);
});
