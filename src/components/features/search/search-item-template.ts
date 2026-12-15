import { escapeHtml, sanitizeExcerpt } from "./html";
import { renderCommandIcon } from "./search-icons";
import type { SearchOptionView } from "./search-view-model";

export function renderOptionItem(option: SearchOptionView): string {
	const item = option.command;
	const tag = item.href ? "a" : "button";
	const target = item.href
		? `href="${escapeHtml(item.href)}"`
		: 'type="button"';
	const subtitle = item.subtitle
		? `<p class="text-muted-foreground mt-1 line-clamp-1 text-xs leading-snug wrap-break-word">${
				item.kind === "content"
					? sanitizeExcerpt(item.subtitle)
					: escapeHtml(item.subtitle)
			}</p>`
		: "";

	return `
      <${tag} ${target}
         id="${option.optionId}"
         data-search-result
         data-command-id="${escapeHtml(item.id)}"
         data-option-index="${option.index}"
         class="group aria-selected:bg-muted aria-selected:ring-border block w-full rounded-lg p-3 text-left transition-[background-color,box-shadow] duration-150 ease-out hover:bg-muted aria-selected:ring-1 motion-reduce:transition-none"
         role="option"
         aria-selected="${option.selected}"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-2">
            ${renderCommandIcon(item.icon)}
            <h3 class="group-aria-selected:text-primary truncate text-sm font-semibold transition-colors duration-150 group-hover:text-primary motion-reduce:transition-none">${escapeHtml(item.label)}</h3>
          </div>
          <span class="text-muted-foreground group-aria-selected:opacity-100 shrink-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100 motion-reduce:transition-none">
            ${renderCommandIcon("key-return")}
          </span>
        </div>
        ${subtitle}
      </${tag}>
    `;
}
