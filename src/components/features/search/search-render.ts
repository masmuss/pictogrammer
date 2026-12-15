import { escapeHtml } from "./html";
import { renderCommandIcon } from "./search-icons";
import { renderOptionItem } from "./search-item-template";
import {
	optionId,
	type SearchGroupView,
	type SearchView,
} from "./search-view-model";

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
	inputIcon: HTMLSpanElement | null;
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
		inputIcon: null,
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
		inputIcon: content.querySelector<HTMLSpanElement>(
			"[data-search-input-icon]",
		),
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

	updateSelection(activeIndex: number): void {
		this.syncSelection(optionId(activeIndex));
		this.scrollSelectedIntoView();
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

	render(view: SearchView): void {
		this.el.spinner?.classList.toggle("hidden", !view.isSearching);
		this.el.input?.setAttribute(
			"aria-expanded",
			String(view.options.length > 0),
		);
		this.renderInputIcon(view.hasQuery);

		switch (view.mode) {
			case "results":
				this.renderResults(view);
				break;
			case "pending":
				this.hidePanels();
				break;
			case "empty":
				this.renderEmpty(view);
				break;
			case "hint":
				this.renderHint();
				break;
		}
	}

	private renderResults(view: SearchView): void {
		this.el.hint?.classList.add("hidden");
		this.el.empty?.classList.add("hidden");
		this.el.list?.classList.remove("hidden");

		this.el.status?.classList.toggle("hidden", view.countLabel === null);
		if (this.el.count && view.countLabel) {
			this.el.count.textContent = view.countLabel;
		}

		if (this.el.list) {
			this.el.list.innerHTML = view.groups
				.map((group) => this.renderGroup(group))
				.join("");
			this.syncSelection(view.activeOptionId);
			this.scrollSelectedIntoView();
		}
	}

	private renderInputIcon(hasQuery: boolean): void {
		const el = this.el.inputIcon;
		if (!el) return;

		const name = hasQuery ? "magnifying-glass" : "command";
		el.dataset.icon = name;
		el.innerHTML = renderCommandIcon(name, "h-5 w-5 shrink-0");
	}

	private renderGroup(group: SearchGroupView): string {
		const items = group.options.map(renderOptionItem).join("");

		if (!group.label) return items;

		return `<div role="group" aria-label="${escapeHtml(group.label)}">
			<div aria-hidden="true" class="text-muted-foreground px-3 pt-2 pb-1 text-xs font-medium tracking-wider uppercase">${escapeHtml(group.label)}</div>
			${items}
		</div>`;
	}

	private syncSelection(activeOptionId: string | null): void {
		const items = this.el.list?.querySelectorAll<HTMLElement>(
			"[data-search-result]",
		);

		items?.forEach((item) => {
			item.setAttribute("aria-selected", String(item.id === activeOptionId));
		});

		if (activeOptionId) {
			this.el.input?.setAttribute("aria-activedescendant", activeOptionId);
		} else {
			this.el.input?.removeAttribute("aria-activedescendant");
		}
	}

	private hidePanels(): void {
		this.el.hint?.classList.add("hidden");
		this.el.empty?.classList.add("hidden");
		this.el.list?.classList.add("hidden");
		this.el.status?.classList.add("hidden");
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

	private renderEmpty(view: SearchView): void {
		this.el.hint?.classList.add("hidden");
		this.el.empty?.classList.remove("hidden");
		if (this.el.empty) {
			this.el.empty.innerHTML = `<p class="text-muted-foreground">${escapeHtml(view.emptyMessage ?? "")}</p>`;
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
