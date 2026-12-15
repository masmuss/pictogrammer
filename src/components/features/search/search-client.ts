import { SearchController } from "./search-controller";
import { readSearchResources } from "./search-registry";
import { SearchSession } from "./search-session";

let instance: SearchSession | null = null;

export function initSearch(
	dialogRoot: HTMLElement,
	trigger: HTMLElement | null = null,
) {
	instance?.cleanup();

	const controller = new SearchController(
		dialogRoot,
		readSearchResources(document),
		localStorage,
	);

	instance = new SearchSession(dialogRoot, trigger, controller);
	instance.init();
}
