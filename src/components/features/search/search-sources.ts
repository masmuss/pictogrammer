import { createActionGroup } from "./search-actions";
import type { CommandGroup, SearchResources } from "./search-commands";
import {
	createRecentGroup,
	type RecentStorage,
	readRecents,
} from "./search-recents";
import { createDefaultGroups } from "./search-registry";

export function staticCommandGroups(
	resources: SearchResources,
): CommandGroup[] {
	return [...createDefaultGroups(resources), createActionGroup()];
}

export function actionCommandGroups(): CommandGroup[] {
	return [createActionGroup()];
}

export function defaultCommandGroups(
	resources: SearchResources,
	storage: RecentStorage,
): CommandGroup[] {
	const groups = staticCommandGroups(resources);
	const available = groups.flatMap((group) => group.items);
	const recent = createRecentGroup(readRecents(storage), available);

	return recent ? [recent, ...groups] : groups;
}
