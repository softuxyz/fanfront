<script lang="ts">
	import '#lib/wiki-content.css';

	let { html }: { html: string } = $props();

	/** Re-implements the few bits of Fandom's JS that content depends on. */
	function enhance(node: HTMLElement, _html: string) {
		function setup() {
			// Tabbers (infobox image tabs, <tabber> blocks). Fandom emits two layouts:
			// tabs inside .wds-tabs__wrapper, or a ul.wds-tabs directly in the tabber.
			for (const tabber of node.querySelectorAll<HTMLElement>('.wds-tabber, .tabber')) {
				if (tabber.dataset.ff) continue;
				tabber.dataset.ff = '1';
				const tabs = [...tabber.querySelectorAll<HTMLElement>('.wds-tabs__tab')].filter(
					(t) => t.closest('.wds-tabber, .tabber') === tabber
				);
				const panels = [...tabber.children].filter((c): c is HTMLElement =>
					c.classList.contains('wds-tab__content')
				);
				tabs.forEach((tab, i) => {
					tab.addEventListener('click', () => {
						tabs.forEach((t, j) => {
							t.classList.toggle('wds-is-current', i === j);
							t.setAttribute('aria-selected', String(i === j));
						});
						panels.forEach((p, j) => p.classList.toggle('wds-is-current', i === j));
					});
				});
			}

			// Custom toggles: .mw-customtoggle-X shows/hides #mw-customcollapsible-X.
			for (const el of node.querySelectorAll<HTMLElement>('[id^="mw-customcollapsible-"]')) {
				if (el.dataset.ff) continue;
				el.dataset.ff = '1';
				el.classList.add('ff-custom');
				if (el.classList.contains('mw-collapsed')) el.classList.add('ff-collapsed');
			}
			for (const t of node.querySelectorAll<HTMLElement>('[class*="mw-customtoggle-"]')) {
				if (t.dataset.ff) continue;
				t.dataset.ff = '1';
				const ids = [...t.classList]
					.filter((c) => c.startsWith('mw-customtoggle-'))
					.map((c) => 'mw-customcollapsible-' + c.slice('mw-customtoggle-'.length));
				t.style.cursor = 'pointer';
				t.addEventListener('click', () => {
					for (const id of ids) {
						node.querySelectorAll<HTMLElement>(`[id="${id}"]`).forEach((c) => c.classList.toggle('ff-collapsed'));
					}
				});
			}

			// Ordinary collapsible tables/divs get a show/hide button.
			for (const el of node.querySelectorAll<HTMLElement>('table.mw-collapsible, div.mw-collapsible')) {
				if (el.dataset.ff) continue;
				el.dataset.ff = '1';
				const btn = document.createElement('button');
				btn.type = 'button';
				btn.className = 'ff-collapse';
				const update = () => {
					btn.textContent = el.classList.contains('ff-collapsed') ? 'show' : 'hide';
				};
				if (el.classList.contains('mw-collapsed')) el.classList.add('ff-collapsed');
				update();
				btn.addEventListener('click', () => {
					el.classList.toggle('ff-collapsed');
					update();
				});
				const headerCell =
					el.tagName === 'TABLE'
						? el.querySelector('tr:first-child > th:last-child, tr:first-child > td:last-child')
						: null;
				(headerCell ?? el).prepend(btn);
			}
		}
		setup();
		return { update: setup };
	}
</script>

<div class="wiki-content" use:enhance={html}>
	{@html html}
</div>
