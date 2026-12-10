<script lang="ts">
	let {
		placeholder = 'Write a comment…',
		submitLabel = 'Post',
		initial = '',
		autofocus = false,
		onsubmit,
		oncancel
	}: {
		placeholder?: string;
		submitLabel?: string;
		initial?: string;
		autofocus?: boolean;
		/** Resolve to clear the box; throw an Error to show its message. */
		onsubmit: (text: string) => Promise<void>;
		oncancel?: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let text = $state(initial);
	let busy = $state(false);
	let err = $state('');
	let box: HTMLTextAreaElement;

	$effect(() => {
		if (autofocus) box.focus();
	});

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!text.trim() || busy) return;
		busy = true;
		err = '';
		try {
			await onsubmit(text);
			text = '';
		} catch (x) {
			err = (x as Error).message;
		} finally {
			busy = false;
		}
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
			e.preventDefault();
			(e.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
		} else if (e.key === 'Escape' && oncancel) {
			oncancel();
		}
	}
</script>

<form class="composer" onsubmit={submit}>
	<textarea
		class="input"
		bind:this={box}
		bind:value={text}
		{placeholder}
		rows="3"
		disabled={busy}
		{onkeydown}
	></textarea>
	{#if err}<p class="notice error">{err}</p>{/if}
	<div class="row">
		<span class="muted hint">Ctrl+Enter to send</span>
		{#if oncancel}
			<button type="button" class="btn" onclick={oncancel} disabled={busy}>Cancel</button>
		{/if}
		<button class="btn primary" disabled={busy || !text.trim()}>{busy ? 'Sending…' : submitLabel}</button>
	</div>
</form>

<style>
	.composer {
		display: flex;
		flex-direction: column;
		gap: 0.5em;
	}
	textarea {
		resize: vertical;
		min-height: 4.5em;
	}
	.row {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 0.5em;
	}
	.hint {
		margin-right: auto;
		font-size: 0.8rem;
	}
	.notice {
		margin: 0;
	}
</style>
