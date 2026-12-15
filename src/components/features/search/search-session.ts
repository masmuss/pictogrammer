import type { SearchController } from "./search-controller";

export class SearchSession {
	private isOpen = false;

	constructor(
		private readonly dialogRoot: HTMLElement,
		private readonly trigger: HTMLElement | null,
		private readonly controller: SearchController,
	) {}

	init(): void {
		this.dialogRoot.addEventListener("dialog:change", this.onDialogChange);
		this.trigger?.addEventListener("click", this.onTriggerClick);
		document.addEventListener("keydown", this.onKeydown);
		this.controller.escBtnEl?.addEventListener(
			"click",
			this.onCloseButtonClick,
		);
		this.controller.inputEl?.addEventListener("input", this.onInput);
		this.controller.listEl?.addEventListener("mouseover", this.onListMouseover);
		this.controller.listEl?.addEventListener("click", this.onListClick);
		window.__openSearch = () => this.open();
		window.__closeSearch = () => this.close();
	}

	cleanup(): void {
		this.dialogRoot.removeEventListener("dialog:change", this.onDialogChange);
		this.trigger?.removeEventListener("click", this.onTriggerClick);
		document.removeEventListener("keydown", this.onKeydown);
		this.controller.escBtnEl?.removeEventListener(
			"click",
			this.onCloseButtonClick,
		);
		this.controller.inputEl?.removeEventListener("input", this.onInput);
		this.controller.listEl?.removeEventListener(
			"mouseover",
			this.onListMouseover,
		);
		this.controller.listEl?.removeEventListener("click", this.onListClick);
		delete window.__openSearch;
		delete window.__closeSearch;
	}

	private open(): void {
		this.emit("open");
	}

	private close(): void {
		this.emit("close");
	}

	private emit(action: "open" | "close"): void {
		this.dialogRoot.dispatchEvent(
			new CustomEvent("dialog:set", {
				detail: { open: action === "open" },
			}),
		);
	}

	private onDialogChange = (event: Event) => {
		const detail = (event as CustomEvent<{ open?: boolean }>).detail;
		this.isOpen = detail?.open ?? false;

		if (this.isOpen) {
			this.controller.open();
		} else {
			this.controller.close();
		}
	};

	private onTriggerClick = (): void => {
		this.open();
	};

	private onCloseButtonClick = (): void => {
		this.close();
	};

	private onInput = (event: Event): void => {
		this.controller.setQuery((event.target as HTMLInputElement).value);
	};

	private onListMouseover = (event: Event): void => {
		this.controller.handleOptionMouseover(event);
	};

	private onListClick = (event: MouseEvent): void => {
		this.controller.handleOptionClick(event);
	};

	private onKeydown = (event: KeyboardEvent): void => {
		if (this.isToggleKeyPress(event)) {
			event.preventDefault();
			if (this.isOpen) {
				this.close();
			} else {
				this.open();
			}
			return;
		}

		if (!this.isOpen) return;

		const keyActions: Record<string, () => void> = {
			ArrowDown: () => this.controller.moveSelection(1),
			ArrowUp: () => this.controller.moveSelection(-1),
			Enter: () => {
				if (this.controller.activateSelection() === "close") this.close();
			},
		};

		const action = keyActions[event.key];
		if (!action) return;

		event.preventDefault();
		action();
	};

	private isToggleKeyPress(event: KeyboardEvent): boolean {
		return (event.metaKey || event.ctrlKey) && event.key === "k";
	}
}
