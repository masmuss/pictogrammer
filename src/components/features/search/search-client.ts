import { MIN_QUERY_LENGTH, SEARCH_DEBOUNCE_MS } from "@/lib/search/constants";
import {
	loadPagefind,
	type PagefindModule,
	searchPagefind,
} from "@/lib/search/pagefind";
import { createActionGroup } from "./search-actions";
import type { CommandGroup, CommandItem } from "./search-commands";
import { pagefindResultsToGroup } from "./search-content";
import { matchCommandGroups, parseSearchQuery } from "./search-matcher";
import { createRecentGroup, readRecents, saveRecent } from "./search-recents";
import {
	createDefaultGroups,
	readSearchResources,
	type SearchResources,
} from "./search-registry";
import { SearchRenderer } from "./search-render";
import {
	createInitialState,
	getActiveItem,
	resetState,
	type SearchState,
	setGroups,
} from "./search-state";

class SearchController {
	private state: SearchState = createInitialState();
	private isOpen = false;
	private searchRequestId = 0;
	private debounceTimer: ReturnType<typeof setTimeout> | null = null;
	private initPromise: Promise<PagefindModule> | null = null;
	private readonly renderer: SearchRenderer;
	private readonly resources: SearchResources;
	private filteredStaticGroups: CommandGroup[] = [];
	private contentGroup: CommandGroup | null = null;

	constructor(
		private readonly dialogRoot: HTMLElement,
		private readonly trigger: HTMLElement | null,
	) {
		this.renderer = new SearchRenderer(dialogRoot);
		this.resources = readSearchResources(document);
	}

	public init() {
		this.dialogRoot.addEventListener("dialog:change", this.onDialogChange);
		this.trigger?.addEventListener("click", this.onTriggerClick);
		document.addEventListener("keydown", this.onKeydown);
		this.renderer.escBtnEl?.addEventListener("click", this.onCloseButtonClick);
		this.renderer.inputEl?.addEventListener("input", this.onInput);
		this.renderer.listEl?.addEventListener("mouseover", this.onListMouseover);
		this.renderer.listEl?.addEventListener("click", this.onListClick);
		window.__openSearch = () => this.openSearch();
		window.__closeSearch = () => this.closeSearch();
	}

	public cleanup() {
		this.dialogRoot.removeEventListener("dialog:change", this.onDialogChange);
		this.trigger?.removeEventListener("click", this.onTriggerClick);
		document.removeEventListener("keydown", this.onKeydown);
		this.renderer.escBtnEl?.removeEventListener(
			"click",
			this.onCloseButtonClick,
		);
		this.renderer.inputEl?.removeEventListener("input", this.onInput);
		this.renderer.listEl?.removeEventListener(
			"mouseover",
			this.onListMouseover,
		);
		this.renderer.listEl?.removeEventListener("click", this.onListClick);
		if (this.debounceTimer) clearTimeout(this.debounceTimer);
		delete window.__openSearch;
		delete window.__closeSearch;
	}

	private onDialogChange = (e: Event) => {
		const detail = (e as CustomEvent<{ open?: boolean }>).detail;
		this.isOpen = detail?.open ?? false;
		if (this.isOpen) {
			this.showDefaultGroups();
			this.renderer.focusInput();
		} else {
			if (this.renderer.inputEl) this.renderer.inputEl.value = "";
			this.clearCommandState();
			resetState(this.state);
			this.render();
		}
	};

	private onCloseButtonClick = () => {
		this.emit("close");
	};

	private onTriggerClick = () => {
		this.openSearch();
	};

	private onInput = (e: Event) => {
		this.state.query = (e.target as HTMLInputElement).value;
		this.handleSearch();
	};

	private onListMouseover = (e: Event) => {
		const item = (e.target as HTMLElement).closest("[data-search-result]");
		if (!item) return;

		const index = Number(item.getAttribute("data-option-index"));
		if (Number.isInteger(index) && index !== this.state.activeIndex) {
			this.state.activeIndex = index;
			this.renderer.updateSelection(index);
		}
	};

	private onListClick = (e: MouseEvent) => {
		const element = (e.target as HTMLElement).closest("[data-search-result]");
		const id = element?.getAttribute("data-command-id");
		const item = this.state.flatItems.find((entry) => entry.id === id);
		if (!item) return;

		if (item.href) {
			saveRecent(localStorage, item);
			return;
		}

		e.preventDefault();
		const index = Number(element?.getAttribute("data-option-index"));
		if (Number.isInteger(index)) {
			this.state.activeIndex = index;
			this.renderer.updateSelection(index);
		}
		void this.runAction(item);
	};

	private onKeydown = (e: KeyboardEvent) => {
		this.handleGlobalToggle(e);

		if (!this.isOpen || this.state.flatItems.length === 0) return;

		this.handleNavigation(e);
	};

	private isToggleKeyPress(e: KeyboardEvent): boolean {
		return (e.metaKey || e.ctrlKey) && e.key === "k";
	}

	private handleGlobalToggle(e: KeyboardEvent) {
		if (!this.isToggleKeyPress(e)) return;

		e.preventDefault();
		if (this.isOpen) {
			this.emit("close");
		} else {
			this.openSearch();
		}
	}

	private emit(action: "open" | "close") {
		this.dialogRoot.dispatchEvent(
			new CustomEvent("dialog:set", {
				detail: { open: action === "open" },
			}),
		);
	}

	private loadPagefind(): Promise<PagefindModule> {
		if (!this.initPromise) {
			this.initPromise = loadPagefind();
		}
		return this.initPromise;
	}

	private openSearch() {
		void this.loadPagefind();
		this.emit("open");
	}

	private closeSearch() {
		this.clearCommandState();
		resetState(this.state);
		this.clearDebounce();
		this.render();
		this.emit("close");
	}

	private clearCommandState() {
		this.filteredStaticGroups = [];
		this.contentGroup = null;
	}

	private clearDebounce() {
		if (this.debounceTimer) clearTimeout(this.debounceTimer);
	}

	private render() {
		this.renderer.render(this.state);
	}

	private staticGroups(): CommandGroup[] {
		return [...createDefaultGroups(this.resources), createActionGroup()];
	}

	private applyGroups() {
		const groups = this.contentGroup
			? [...this.filteredStaticGroups, this.contentGroup]
			: this.filteredStaticGroups;

		setGroups(this.state, groups);
		this.render();
	}

	private showDefaultGroups() {
		this.clearCommandState();

		const groups = this.staticGroups();
		const available = groups.flatMap((group) => group.items);
		const recent = createRecentGroup(readRecents(localStorage), available);

		setGroups(this.state, recent ? [recent, ...groups] : groups);
		this.render();
	}

	private handleSearch() {
		const parsed = parseSearchQuery(this.state.query);
		const requestId = ++this.searchRequestId;

		if (parsed.mode === "all" && parsed.needle.length === 0) {
			this.clearDebounce();
			this.state.isSearching = false;
			this.showDefaultGroups();
			return;
		}

		const baseGroups =
			parsed.mode === "actions" ? [createActionGroup()] : this.staticGroups();
		this.filteredStaticGroups = parsed.needle
			? matchCommandGroups(baseGroups, parsed.needle)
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

	private async executeSearch(trimmed: string, requestId: number) {
		try {
			const pagefind = await this.loadPagefind();
			if (!this.isCurrentRequest(requestId)) return;

			const raw = await searchPagefind(pagefind, trimmed);
			if (!this.isCurrentRequest(requestId)) return;

			this.applyResults(raw);
		} catch (e) {
			if (this.isCurrentRequest(requestId)) {
				console.error("Search failed", e);
			}
		} finally {
			this.finishSearch(requestId);
		}
	}

	private applyResults(raw: Awaited<ReturnType<typeof searchPagefind>>) {
		this.contentGroup = pagefindResultsToGroup(raw);
	}

	private finishSearch(requestId: number) {
		if (!this.isCurrentRequest(requestId)) return;

		this.state.isSearching = false;
		this.applyGroups();
	}

	private handleNavigation(e: KeyboardEvent) {
		const keyActions: Record<string, () => void> = {
			ArrowDown: () => this.navigateSelection(1),
			ArrowUp: () => this.navigateSelection(-1),
			Enter: () => this.activateActiveItem(),
		};

		const action = keyActions[e.key];
		if (action) {
			e.preventDefault();
			action();
		}
	}

	private navigateSelection(direction: number) {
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

	private activateActiveItem() {
		const item = getActiveItem(this.state);
		if (!item) return;

		if (item.href) {
			saveRecent(localStorage, item);
			window.location.href = item.href;
			this.closeSearch();
			return;
		}

		void this.runAction(item);
	}

	private async runAction(item: CommandItem) {
		try {
			const message = await item.run?.();
			if (typeof message === "string") {
				this.renderer.showFeedback(message);
			}
		} catch (error) {
			console.error("Command failed", error);
			this.renderer.showFeedback("Action failed");
		}
	}
}

let instance: SearchController | null = null;

export function initSearch(
	dialogRoot: HTMLElement,
	trigger: HTMLElement | null = null,
) {
	if (instance) {
		instance.cleanup();
	}
	instance = new SearchController(dialogRoot, trigger);
	instance.init();
}
