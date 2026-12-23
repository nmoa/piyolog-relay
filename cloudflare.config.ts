import { defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "piyolog-relay",
		compatibilityDate: "2026-12-17",
		entrypoint,
		// Minimal relay: no logs/traces/issues (the scaffold default can incur charges).
		observability: {
			enabled: false,
		},
		// Secrets PIYOLOG_FEED_URL and AUTH_TOKEN are set separately with
		// `cf workers secrets update`; they never live in this file.
	},
});
