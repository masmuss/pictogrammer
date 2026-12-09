// Records per-file E2E durations from Playwright JSON reports.
// Runs on every full run on main; the sharder reads the result.
//
//   bun scripts/record-timings.ts .ci/reports/*/playwright-report.json

import process from "node:process";

interface PlaywrightResult {
	duration: number;
}
interface PlaywrightTest {
	results: PlaywrightResult[];
}
interface PlaywrightSpec {
	tests: PlaywrightTest[];
}
interface PlaywrightSuite {
	file?: string;
	specs?: PlaywrightSpec[];
	suites?: PlaywrightSuite[];
}

interface PlaywrightReport {
	suites: PlaywrightSuite[];
}

const TIMINGS_PATH = ".ci/test-timings.json";
const reportPaths = process.argv.slice(2);
if (reportPaths.length === 0) {
	console.error("Usage: bun scripts/record-timings.ts <report.json...>");
	process.exit(1);
}

const timings: Record<string, number> = {};

function walk(suites: PlaywrightSuite[], parentFile?: string) {
	for (const suite of suites) {
		const suiteFile = suite.file ?? parentFile;
		for (const spec of suite.specs ?? []) {
			for (const test of spec.tests) {
				for (const result of test.results) {
					if (suiteFile) {
						timings[suiteFile] =
							(timings[suiteFile] ?? 0) + result.duration / 1000;
					}
				}
			}
		}
		if (suite.suites) walk(suite.suites, suiteFile);
	}
}

for (const reportPath of reportPaths) {
	const report = (await Bun.file(reportPath).json()) as PlaywrightReport;
	walk(report.suites);
}

const sorted = Object.fromEntries(
	Object.entries(timings).sort(([a], [b]) => a.localeCompare(b)),
);
await Bun.write(TIMINGS_PATH, `${JSON.stringify(sorted, null, "\t")}\n`);
console.log(
	`Recorded ${Object.keys(sorted).length} file timings in ${TIMINGS_PATH}`,
);
