type Reason = "escape" | "native" | "action";
export interface Options {
	open?: boolean;
	defaultOpen?: boolean;
	fallback?: HTMLElement;
	onOpenChange?: (next: boolean, reason: Reason) => void;
}
export function mount(dialog: HTMLDialogElement, options: Options = {}) {
	const controlled = options.open !== undefined;
	let open = false,
		disposed = false,
		ownCloses = 0;
	let trigger: HTMLElement | null = null;
	function sync(next: boolean) {
		if (disposed) return;
		if (next) {
			if (!open)
				trigger = dialog.ownerDocument.activeElement as HTMLElement | null;
			if (!dialog.open) dialog.showModal();
		} else if (open) {
			if (dialog.open) {
				ownCloses++;
				dialog.close();
			}
			trigger?.focus();
			if (
				!trigger?.isConnected ||
				dialog.ownerDocument.activeElement !== trigger
			)
				options.fallback?.focus();
		}
		open = next;
	}
	function request(next: boolean, reason: Reason = "action") {
		if (disposed || next === open) return;
		if (!controlled) sync(next);
		options.onOpenChange?.(next, reason);
	}
	function cancel(e: Event) {
		e.preventDefault();
		request(false, "escape");
	}
	function closed() {
		// A queued close from a previous mount can arrive after reopening.
		if (dialog.open && !ownCloses) return;
		if (ownCloses) {
			ownCloses--;
			return;
		}
		request(false, "native");
		sync(open);
	}
	function wrap(event: KeyboardEvent) {
		if (
			event.key !== "Tab" ||
			event.defaultPrevented ||
			event.ctrlKey ||
			event.altKey ||
			event.metaKey
		)
			return;
		const stops = Array.from(
			dialog.querySelectorAll<HTMLElement>(
				"button,a[href],input,select,textarea,[tabindex]",
			),
		).filter(
			(el) =>
				el.tabIndex >= 0 &&
				!el.matches(":disabled") &&
				!el.closest("[inert]") &&
				el.getClientRects().length &&
				getComputedStyle(el).visibility === "visible",
		);
		const first = stops[0],
			last = stops.at(-1);
		if (event.target === (event.shiftKey ? first : last)) {
			event.preventDefault();
			(event.shiftKey ? last : first)?.focus();
		}
	}
	sync(options.open ?? options.defaultOpen ?? false);
	dialog.addEventListener("keydown", wrap);
	dialog.addEventListener("cancel", cancel);
	dialog.addEventListener("close", closed);
	return {
		request,
		update(next: boolean) {
			if (controlled) sync(next);
		},
		dispose() {
			dialog.removeEventListener("keydown", wrap);
			dialog.removeEventListener("cancel", cancel);
			dialog.removeEventListener("close", closed);
			sync(false);
			disposed = true;
		},
	};
}
