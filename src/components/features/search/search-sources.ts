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
	storage: RecentStorage,
): CommandGroup[] {
	return [...createDefaultGroups(resources), createActionGroup(storage)];
}

export function actionCommandGroups(storage: RecentStorage): CommandGroup[] {
	return [createActionGroup(storage)];
}

export function defaultCommandGroups(
	resources: SearchResources,
	storage: RecentStorage,
): CommandGroup[] {
	const groups = staticCommandGroups(resources, storage);
	const available = groups.flatMap((group) => group.items);
	const recent = createRecentGroup(readRecents(storage), available);

	return recent ? [recent, ...groups] : groups;
}
