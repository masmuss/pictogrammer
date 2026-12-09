// Bun preload for the unit suite.
//
// Test files keep their `vitest` imports; this maps `vitest` to `bun:test`,
// compiles `.astro` files on the fly and stubs Astro's virtual modules.
// Loaded via `bun test --preload ./tests/setup/astro-preload.ts`.

import {
	afterAll,
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	jest,
	mock,
	test,
	vi,
} from "bun:test";
import { transform } from "@astrojs/compiler-rs";
import phIcons from "@iconify-json/ph/icons.json" with { type: "json" };
import { plugin } from "bun";

// Hoisted so it is compiled once, not on every module load.
const ASTRO_FILE = /\.astro$/u;

plugin({
	name: "astro-unit-preload",
	setup(build) {
		build.module("vitest", () => ({
			exports: {
				afterAll,
				afterEach,
				beforeAll,
				beforeEach,
				describe,
				expect,
				it,
				jest,
				mock,
				test,
				vi,
			},
			loader: "object",
		}));

		build.module("astro:content", () => ({
			exports: {
				getCollection: async () => [],
			},
			loader: "object",
		}));

		build.module("virtual:astro-icon", () => ({
			exports: {
				default: { ph: phIcons, local: { prefix: "local", icons: {} } },
				config: { include: {} },
			},
			loader: "object",
		}));

		build.onLoad({ filter: ASTRO_FILE }, async (args) => {
			const source = await Bun.file(args.path).text();
			const result = transform(source, {
				filename: args.path,
				// biome-ignore lint/style/useNamingConvention: option name defined by the compiler API
				internalURL: "astro/runtime/server/index.js",
				resolvePath: (specifier: string) => specifier,
			});
			return { contents: result.code, loader: "ts" };
		});
	},
});

// Reset module state after every file so order cannot leak results.
afterEach(() => {
	vi.restoreAllMocks();
	mock.restore();
});

afterAll(() => {
	vi.restoreAllMocks();
	mock.restore();
});
