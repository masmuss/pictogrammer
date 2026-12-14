import { MIN_QUERY_LENGTH } from "@/lib/search/constants";
import { escapeHtml } from "./html";
import type { CommandGroup } from "./search-commands";
import { renderResultItem } from "./search-results";
import type { SearchState } from "./search-state";

interface SearchElements {
	input: HTMLInputElement | null;
	list: HTMLDivElement | null;
	status: HTMLDivElement | null;
	count: HTMLSpanElement | null;
	empty: HTMLDivElement | null;
	hint: HTMLDivElement | null;
	spinner: HTMLDivElement | null;
	escBtn: HTMLButtonElement | null;
	feedback: HTMLSpanElement | null;
}

function queryElements(content: HTMLElement | null): SearchElements {
	const empty: SearchElements = {
		input: null,
		list: null,
		status: null,
		count: null,
		empty: null,
		hint: null,
		spinner: null,
		escBtn: null,
		feedback: null,
	};
	if (!content) return empty;

	return {
		input: content.querySelector<HTMLInputElement>("[data-search-input]"),
		list: content.querySelector<HTMLDivElement>("[data-search-list]"),
		status: content.querySelector<HTMLDivElement>("[data-search-status]"),
		count: content.querySelector<HTMLSpanElement>("[data-search-count]"),
		empty: content.querySelector<HTMLDivElement>("[data-search-empty]"),
		hint: content.querySelector<HTMLDivElement>("[data-search-hint]"),
		spinner: content.querySelector<HTMLDivElement>("[data-search-spinner]"),
		escBtn: content.querySelector<HTMLButtonElement>("[data-search-esc]"),
		feedback: content.querySelector<HTMLSpanElement>("[data-search-feedback]"),
	};
}

export class SearchRenderer {
	private readonly el: SearchElements;
	private feedbackTimer: ReturnType<typeof setTimeout> | null = null;

	constructor(dialogRoot: HTMLElement) {
		const content = dialogRoot.querySelector<HTMLElement>(
			'[data-slot="dialog-content"]',
		);
		this.el = queryElements(content);
	}

	get inputEl(): HTMLInputElement | null {
		return this.el.input;
	}

	get listEl(): HTMLDivElement | null {
		return this.el.list;
	}

	get escBtnEl(): HTMLButtonElement | null {
		return this.el.escBtn;
	}

	focusInput(): void {
		requestAnimationFrame(() => this.el.input?.focus());
	}

	updateSelection(activeId: string | null): void {
		this.syncOptions(activeId);
		this.scrollSelectedIntoView();
	}

	private syncOptions(activeId: string | null): void {
		const items = this.el.list?.querySelectorAll<HTMLElement>(
			"[data-search-result]",
		);
		if (!items) return;

		let activeOptionId: string | null = null;
		items.forEach((item, index) => {
			const optionId = `search-option-${index}`;
			item.id = optionId;

			const selected = item.getAttribute("data-command-id") === activeId;
			item.setAttribute("aria-selected", String(selected));
			if (selected) activeOptionId = optionId;
		});

		if (activeOptionId) {
			this.el.input?.setAttribute("aria-activedescendant", activeOptionId);
		} else {
			this.el.input?.removeAttribute("aria-activedescendant");
		}
	}

	showFeedback(message: string): void {
		const el = this.el.feedback;
		if (!el) return;

		el.textContent = message;
		el.classList.remove("hidden");

		if (this.feedbackTimer) clearTimeout(this.feedbackTimer);
		this.feedbackTimer = setTimeout(() => {
			el.classList.add("hidden");
			this.feedbackTimer = null;
		}, 1600);
	}

	render(state: SearchState): void {
		this.el.spinner?.classList.toggle("hidden", !state.isSearching);
		this.el.input?.setAttribute(
			"aria-expanded",
			String(state.flatItems.length > 0),
		);

		if (state.flatItems.length > 0) {
			this.renderGroups(state);
		} else if (state.isSearching) {
			this.renderPending();
		} else if (state.query.trim().length >= MIN_QUERY_LENGTH) {
			this.renderEmpty(state);
		} else {
			this.renderHint();
		}
	}

	private renderPending(): void {
		this.el.hint?.classList.add("hidden");
		this.el.empty?.classList.add("hidden");
		this.el.list?.classList.add("hidden");
		this.el.status?.classList.add("hidden");
	}

	private renderGroups(state: SearchState): void {
		this.el.hint?.classList.add("hidden");
		this.el.empty?.classList.add("hidden");
		this.el.list?.classList.remove("hidden");

		const isSearch = state.query.trim().length >= MIN_QUERY_LENGTH;
		this.el.status?.classList.toggle("hidden", !isSearch);
		if (isSearch && this.el.count) {
			this.el.count.textContent = `${state.flatItems.length} results found`;
		}

		if (this.el.list) {
			this.el.list.innerHTML = state.groups
				.filter((group) => group.items.length > 0)
				.map((group) => this.renderGroup(group, state.activeId))
				.join("");
			this.syncOptions(state.activeId);
			this.scrollSelectedIntoView();
		}
	}

	private renderGroup(group: CommandGroup, activeId: string | null): string {
		const items = group.items
			.map((item) => renderResultItem(item, item.id === activeId))
			.join("");

		if (!group.label) return items;

		return `<div role="group" aria-label="${escapeHtml(group.label)}">
			<div aria-hidden="true" class="text-muted-foreground px-3 pt-2 pb-1 text-xs font-medium tracking-wider uppercase">${escapeHtml(group.label)}</div>
			${items}
		</div>`;
	}

	private scrollSelectedIntoView(): void {
		const list = this.el.list;
		const item = list?.querySelector<HTMLElement>(
			'[data-search-result][aria-selected="true"]',
		);
		if (!list || !item) return;

		const listRect = list.getBoundingClientRect();
		const itemRect = item.getBoundingClientRect();
		if (itemRect.top < listRect.top) {
			list.scrollTop += itemRect.top - listRect.top;
		} else if (itemRect.bottom > listRect.bottom) {
			list.scrollTop += itemRect.bottom - listRect.bottom;
		}
	}

	private renderEmpty(state: SearchState): void {
		this.el.hint?.classList.add("hidden");
		this.el.empty?.classList.remove("hidden");
		if (this.el.empty) {
			this.el.empty.innerHTML = `<p class="text-muted-foreground">No results for "${escapeHtml(state.query)}"</p>`;
		}
		this.el.list?.classList.add("hidden");
		this.el.status?.classList.add("hidden");
	}

	private renderHint(): void {
		this.el.hint?.classList.remove("hidden");
		this.el.empty?.classList.add("hidden");
		this.el.list?.classList.add("hidden");
		this.el.status?.classList.add("hidden");
	}
}
