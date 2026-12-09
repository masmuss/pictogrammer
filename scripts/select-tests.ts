// Picks E2E spec files a diff can reach. Selection only narrows PR feedback:
// main and the merge queue always run the full suite.
//
//   bun scripts/select-tests.ts            # changed files from git
//   bun scripts/select-tests.ts src/pages/tools.astro tests/e2e/tools.spec.ts ...
//
// Anything that is not a single page file selects every spec. The list of
// such inputs is RUN_EVERYTHING below and is documented in docs/ci.md.

import process from "node:process";
import { Glob } from "bun";

// Inputs that can change any rendered page: run everything.
const RUN_EVERYTHING = [
	/^package\.json$/u,
	/^bun\.lock$/u,
	/^bunfig\.toml$/u,
	/^tsconfig\.json$/u,
	/^astro\.config\.ts$/u,
	/^playwright\.config\.ts$/u,
	/^content\//u,
	/^src\/content\.config\.ts$/u,
	/^src\/lib\//u,
	/^src\/config\//u,
	/^src\/layouts\//u,
	/^src\/components\//u,
	/^src\/integrations\//u,
	/^src\/plugins\//u,
	/^src\/assets\/styles\//u,
	/^src\/worker\.ts$/u,
	/^tests\//u,
	/^\.github\//u,
	/^scripts\//u,
];

const args = process.argv.slice(2);
const changed =
	args.length > 0
		? args
		: (await Bun.$`git diff --name-only origin/main...HEAD`.text())
				.split("\n")
				.filter(Boolean);

const specs = [...new Glob("tests/e2e/*.spec.ts").scanSync()].sort();
const specSources = new Map<string, string>();
for (const spec of specs) {
	specSources.set(spec, await Bun.file(spec).text());
}

// Playwright's testMatch is relative to testDir; print bare names.
const names = specs.map((spec) => spec.replace(/^tests\/e2e\//u, ""));

if (changed.length === 0) {
	console.log(names.join(" "));
	process.exit(0);
}

if (changed.some((file) => RUN_EVERYTHING.some((re) => re.test(file)))) {
	console.log(names.join(" "));
	process.exit(0);
}

// A page file maps to its route; a spec is selected when it references that
// route (or a route nested under it) in its source.
const routes = new Set<string>();
for (const file of changed) {
	const match = file.match(/^src\/pages\/(.*)\.(astro|ts)$/u);
	if (!match) {
		// Unknown kind of change: be conservative.
		console.log(names.join(" "));
		process.exit(0);
	}
	const route = `/${match[1]}`.replace(/\/index$/u, "") || "/";
	routes.add(route);
}

const selected = specs.filter((spec) => {
	const source = specSources.get(spec) ?? "";
	for (const route of routes) {
		if (route === "/") return true;
		if (source.includes(route)) return true;
	}
	return false;
});

// A selected-nothing diff is suspicious; fall back to the full suite.
console.log(
	(selected.length > 0 ? selected : specs)
		.map((spec) => spec.replace(/^tests\/e2e\//u, ""))
		.join(" "),
);
