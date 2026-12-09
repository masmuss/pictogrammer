// Test files import from `vitest`; at runtime tests/setup/astro-preload.ts maps
// it to `bun:test`. This keeps typechecking close to what actually runs.
declare module "vitest" {
	export * from "bun:test";
}
