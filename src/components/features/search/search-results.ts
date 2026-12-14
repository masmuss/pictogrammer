import { escapeHtml, sanitizeExcerpt } from "./html";
import type { CommandItem } from "./search-commands";
import { renderCommandIcon } from "./search-icons";

export function renderResultItem(item: CommandItem, selected: boolean): string {
	const subtitle = item.subtitle
		? `<p class="text-muted-foreground mt-1 line-clamp-2 text-xs">${
				item.kind === "content"
					? sanitizeExcerpt(item.subtitle)
					: escapeHtml(item.subtitle)
			}</p>`
		: "";

	return `
      <a href="${escapeHtml(item.href ?? "#")}"
         data-search-result
         data-command-id="${escapeHtml(item.id)}"
         class="group aria-selected:bg-muted aria-selected:ring-border block rounded-lg p-3 transition-[background-color,box-shadow] duration-150 ease-out hover:bg-muted aria-selected:ring-1 motion-reduce:transition-none"
         role="option"
         aria-selected="${selected}"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex min-w-0 items-center gap-2">
            ${renderCommandIcon(item.icon)}
            <h3 class="group-aria-selected:text-primary truncate text-sm font-semibold transition-colors duration-150 group-hover:text-primary motion-reduce:transition-none">${escapeHtml(item.label)}</h3>
          </div>
          <svg class="text-muted-foreground group-aria-selected:translate-x-1 h-4 w-4 shrink-0 transition-transform duration-150 ease-out group-hover:translate-x-1 motion-reduce:transition-none" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
        </div>
        ${subtitle}
      </a>
    `;
}
