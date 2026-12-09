import os from "node:os";
import process from "node:process";
import { defineConfig, devices } from "@playwright/test";

const isCi = !!process.env.CI;

// Each shard gets its own machine, so match workers to that machine's cores.
// Locally Playwright's default (half the cores) is fine.
const workers = isCi ? os.availableParallelism() : undefined;

// The sharder (scripts/shard.ts) hands each shard a file list so shards are
// balanced by recorded file times, not by test count.
const shardFiles = process.env.SHARD_FILES?.split(" ").filter(Boolean);

export default defineConfig({
	testDir: "./tests/e2e",
	testMatch: shardFiles,
	passWithNoTests: true,
	fullyParallel: true,
	forbidOnly: isCi,
	// No retries, ever. A test that needs a retry has a bug.
	retries: 0,
	workers,
	reporter: isCi
		? [["github"], ["json", { outputFile: ".ci/playwright-report.json" }]]
		: [["html", { open: "never" }]],
	use: {
		baseURL: "http://localhost:4322",
		trace: "retain-on-failure",
		contextOptions: {
			reducedMotion: "reduce",
		},
	},
	/* Configure visual regression tests */
	expect: {
		toHaveScreenshot: {
			maxDiffPixelRatio: 0.05, // pixel difference tolerance
			threshold: 0.2, // color tolerance
		},
	},
	projects: [
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"] },
		},
	],
	webServer: {
		command: "bun run build && bun run preview -- --port 4322 --ignore-lock",
		url: "http://localhost:4322",
		reuseExistingServer: !isCi,
		timeout: 60 * 1000,
	},
});
