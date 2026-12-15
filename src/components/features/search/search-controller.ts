import { MIN_QUERY_LENGTH, SEARCH_DEBOUNCE_MS } from "@/lib/search/constants";
import {
	loadPagefind,
	type PagefindModule,
	searchPagefind,
} from "@/lib/search/pagefind";
import type {
	CommandGroup,
	CommandItem,
	SearchResources,
} from "./search-commands";
import { pagefindResultsToGroup } from "./search-content";
import {
	matchCommandGroups,
	parseSearchQuery,
	prioritizeRecent,
} from "./search-matcher";
import { type RecentStorage, readRecents, saveRecent } from "./search-recents";
import { SearchRenderer } from "./search-render";
import {
	actionCommandGroups,
	defaultCommandGroups,
	staticCommandGroups,
} from "./search-sources";
import {
	createInitialState,
	getActiveItem,
	resetState,
	type SearchState,
	setGroups,
} from "./search-state";
import { buildSearchView } from "./search-view-model";

export type ActivationResult = "handled" | "close";

function optionIndex(target: EventTarget | null): number | null {
	const element = (target as HTMLElement | null)?.closest?.(
		"[data-search-result]",
	);
	const raw = element?.getAttribute("data-option-index");
	if (raw == null) return null;

	const index = Number(raw);
	return Number.isInteger(index) ? index : null;
}

export class SearchController {
	private state: SearchState = createInitialState();
	private searchRequestId = 0;
	private debounceTimer: ReturnType<typeof setTimeout> | null = null;
	private pagefindPromise: Promise<PagefindModule> | null = null;
	private filteredStaticGroups: CommandGroup[] = [];
	private contentGroup: CommandGroup | null = null;
	private readonly renderer: SearchRenderer;

	constructor(
		dialogRoot: HTMLElement,
		private readonly resources: SearchResources,
		private readonly storage: RecentStorage,
	) {
		this.renderer = new SearchRenderer(dialogRoot);
	}

	get inputEl(): HTMLInputElement | null {
		return this.renderer.inputEl;
	}

	get listEl(): HTMLDivElement | null {
		return this.renderer.listEl;
	}

	get escBtnEl(): HTMLButtonElement | null {
		return this.renderer.escBtnEl;
	}

	open(): void {
		void this.loadPagefind();
		this.showDefaultGroups();
		this.renderer.focusInput();
	}

	close(): void {
		if (this.inputEl) this.inputEl.value = "";
		this.clearCommandState();
		resetState(this.state);
		this.clearDebounce();
		this.render();
	}

	setQuery(query: string): void {
		this.state.query = query;
		this.handleSearch();
	}

	selectOption(index: number): void {
		if (!Number.isInteger(index)) return;
		if (index < 0 || index >= this.state.flatItems.length) return;
		if (index === this.state.activeIndex) return;

		this.state.activeIndex = index;
		this.renderer.updateSelection(index);
	}

	moveSelection(direction: number): void {
		const total = this.state.flatItems.length;
		if (total === 0) return;

		const currentIndex = this.state.activeIndex;
		const nextIndex =
			currentIndex < 0
				? direction > 0
					? 0
					: total - 1
				: (currentIndex + direction + total) % total;

		this.state.activeIndex = nextIndex;
		this.renderer.updateSelection(nextIndex);
	}

	activateSelection(): ActivationResult {
		const item = getActiveItem(this.state);
		if (!item) return "handled";

		if (item.href) {
			saveRecent(this.storage, item);
			window.location.href = item.href;
			return "close";
		}

		void this.runAction(item);
		return "handled";
	}

	handleOptionMouseover(event: Event): void {
		const index = optionIndex(event.target);
		if (index !== null) this.selectOption(index);
	}

	handleOptionClick(event: MouseEvent): void {
		const index = optionIndex(event.target);
		if (index === null) return;

		const item = this.state.flatItems[index];
		if (!item) return;

		this.selectOption(index);

		if (item.href) {
			saveRecent(this.storage, item);
			return;
		}

		event.preventDefault();
		void this.runAction(item);
	}

	private loadPagefind(): Promise<PagefindModule> {
		if (!this.pagefindPromise) {
			this.pagefindPromise = loadPagefind();
		}
		return this.pagefindPromise;
	}

	private clearCommandState(): void {
		this.filteredStaticGroups = [];
		this.contentGroup = null;
	}

	private clearDebounce(): void {
		if (this.debounceTimer) clearTimeout(this.debounceTimer);
	}

	private render(): void {
		this.renderer.render(buildSearchView(this.state));
	}

	private applyGroups(): void {
		const groups = this.contentGroup
			? [...this.filteredStaticGroups, this.contentGroup]
			: this.filteredStaticGroups;

		setGroups(this.state, groups);
		this.render();
	}

	private showDefaultGroups(): void {
		this.clearCommandState();
		setGroups(this.state, defaultCommandGroups(this.resources, this.storage));
		this.render();
	}

	private handleSearch(): void {
		const parsed = parseSearchQuery(this.state.query);
		const requestId = ++this.searchRequestId;

		if (parsed.mode === "all" && parsed.needle.length === 0) {
			this.clearDebounce();
			this.state.isSearching = false;
			this.showDefaultGroups();
			return;
		}

		const baseGroups =
			parsed.mode === "actions"
				? actionCommandGroups(this.storage)
				: staticCommandGroups(this.resources, this.storage);
		const recentIds = new Set(
			readRecents(this.storage).map((entry) => entry.id),
		);
		this.filteredStaticGroups = parsed.needle
			? matchCommandGroups(baseGroups, parsed.needle, {
					boostIds: recentIds,
				})
			: baseGroups;

		const shouldSearchContent =
			parsed.mode === "all" && parsed.needle.length >= MIN_QUERY_LENGTH;

		if (!shouldSearchContent) {
			this.clearDebounce();
			this.state.isSearching = false;
			this.contentGroup = null;
			this.applyGroups();
			return;
		}

		this.clearDebounce();
		this.state.isSearching = true;
		this.contentGroup = null;
		this.applyGroups();

		this.debounceTimer = setTimeout(() => {
			void this.executeSearch(parsed.needle, requestId);
		}, SEARCH_DEBOUNCE_MS);
	}

	private isCurrentRequest(requestId: number): boolean {
		return requestId === this.searchRequestId;
	}

	private async executeSearch(needle: string, requestId: number) {
		try {
			const pagefind = await this.loadPagefind();
			if (!this.isCurrentRequest(requestId)) return;

			const raw = await searchPagefind(pagefind, needle);
			if (!this.isCurrentRequest(requestId)) return;

			const recentHrefs = new Set(
				readRecents(this.storage).map((entry) => entry.href),
			);
			const group = pagefindResultsToGroup(raw);
			this.contentGroup = {
				...group,
				items: prioritizeRecent(group.items, recentHrefs),
			};
		} catch (error) {
			if (this.isCurrentRequest(requestId)) {
				console.error("Search failed", error);
			}
		} finally {
			this.finishSearch(requestId);
		}
	}

	private finishSearch(requestId: number): void {
		if (!this.isCurrentRequest(requestId)) return;

		this.state.isSearching = false;
		this.applyGroups();
	}

	private async runAction(item: CommandItem): Promise<void> {
		const recentsBefore = readRecents(this.storage).length;

		try {
			const message = await item.run?.();
			if (typeof message === "string") {
				this.renderer.showFeedback(message);
			}
		} catch (error) {
			console.error("Command failed", error);
			this.renderer.showFeedback("Action failed");
		}

		if (readRecents(this.storage).length !== recentsBefore) {
			this.handleSearch();
		}
	}
}
