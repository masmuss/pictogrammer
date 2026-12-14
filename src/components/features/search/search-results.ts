import { escapeHtml, sanitizeExcerpt } from "./html";
import type { CommandItem } from "./search-commands";

export function renderResultItem(item: CommandItem, selected: boolean): string {
	return `
      <a href="${escapeHtml(item.href ?? "#")}"
         data-search-result
         data-command-id="${escapeHtml(item.id)}"
         class="group block rounded-lg p-3 transition-colors ${
						selected ? "bg-muted ring-border ring-1" : "hover:bg-muted"
					}"
         role="option"
         aria-selected="${selected}"
      >
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-semibold ${
						selected ? "text-primary" : "group-hover:text-primary"
					}">${escapeHtml(item.label)}</h3>
          <svg class="text-muted-foreground h-4 w-4 transition-transform ${
						selected ? "translate-x-1" : "group-hover:translate-x-1"
					}" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
        </div>
        <p class="text-muted-foreground mt-1 line-clamp-2 text-xs">${sanitizeExcerpt(item.subtitle ?? "")}</p>
      </a>
    `;
}
