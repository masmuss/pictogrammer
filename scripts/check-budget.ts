// Enforces per-job time budgets. The CI job writes its start time to
// .ci/job-start at the beginning; this script fails the job if it overran.
//
//   bun scripts/check-budget.ts <job-name>

import process from "node:process";

const BUDGETS_PATH = ".ci/budgets.json";
const START_PATH = ".ci/job-start";

const job = process.argv[2];
if (!job) {
	console.error("Usage: bun scripts/check-budget.ts <job-name>");
	process.exit(1);
}

const budgets = (await Bun.file(BUDGETS_PATH).json()) as Record<string, number>;
const budget = budgets[job];
if (budget === undefined) {
	console.error(`No budget configured for "${job}" in ${BUDGETS_PATH}`);
	process.exit(1);
}

const startFile = Bun.file(START_PATH);
if (!(await startFile.exists())) {
	console.error(`Missing ${START_PATH}; write it at the start of the job.`);
	process.exit(1);
}

const start = Number((await startFile.text()).trim());
const elapsed = Date.now() / 1000 - start;

if (elapsed > budget) {
	console.error(`${job}: ${elapsed.toFixed(1)}s exceeds its ${budget}s budget`);
	process.exit(1);
}

console.log(`${job}: ${elapsed.toFixed(1)}s within the ${budget}s budget`);
