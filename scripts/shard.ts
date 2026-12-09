// Assigns E2E spec files to shards, balanced by the file times main recorded
// on its last full run (.ci/test-timings.json).
//
//   SHARDS=2 bun scripts/shard.ts 1   -> "tests/e2e/a11y.spec.ts tests/e2e/seo.spec.ts"
//
// The CI job exports the result as SHARD_FILES, which playwright.config.ts
// turns into testMatch. scripts/shard.ts --verify proves every spec file was
// assigned to exactly one shard.

import process from "node:process";

const TIMINGS_PATH = ".ci/test-timings.json";
const shardCount = Number(process.env.SHARDS ?? 1);
const arg = process.argv[2];

const timings = (await Bun.file(TIMINGS_PATH).json()) as Record<string, number>;
const files = Object.keys(timings).sort();

function assign(): string[][] {
	const shards: string[][] = Array.from({ length: shardCount }, () => []);
	const loads = Array.from({ length: shardCount }, () => 0);

	// Longest first, then greedily to the least loaded shard.
	for (const file of [...files].sort((a, b) => timings[b] - timings[a])) {
		let target = 0;
		for (let i = 1; i < shardCount; i++) {
			if (loads[i] < loads[target]) target = i;
		}
		shards[target].push(file);
		loads[target] += timings[file];
	}

	return shards;
}

const shards = assign();

if (arg === "--verify") {
	const assigned = shards.flat();
	const missing = files.filter((f) => !assigned.includes(f));
	const duplicated = assigned.filter((f, i) => assigned.indexOf(f) !== i);
	if (missing.length || duplicated.length) {
		console.error({ missing, duplicated });
		process.exit(1);
	}
	if (assigned.length !== files.length) {
		console.error(
			`Expected ${files.length} files, assigned ${assigned.length}`,
		);
		process.exit(1);
	}
	console.log(`All ${files.length} spec files assigned exactly once.`);
	for (const [i, shard] of shards.entries()) {
		const load = shard.reduce((sum, f) => sum + timings[f], 0);
		console.log(
			`shard ${i + 1}: ${load.toFixed(1)}s across ${shard.length} files`,
		);
	}
	process.exit(0);
}

const index = Number(arg);
if (!Number.isInteger(index) || index < 1 || index > shardCount) {
	console.error(
		`Usage: SHARDS=${shardCount} bun scripts/shard.ts <1..${shardCount}>`,
	);
	process.exit(1);
}

console.log(shards[index - 1].join(" "));
