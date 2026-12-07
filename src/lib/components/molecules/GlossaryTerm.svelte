<script lang="ts">
  import { ArrowUpRight, X } from '@lucide/svelte';
  import type { GlossaryEntrySchema, GlossaryStack } from '$lib/content/schema';

  interface GlossaryTermProps {
    entry: GlossaryEntrySchema;
    /** Visible text — `[[id|label]]` may differ from `entry.term`. */
    label: string;
  }

  let { entry, label }: GlossaryTermProps = $props();

  // Hydration-stable unique ids: the same card can appear on several cards of
  // one page, so the title/aria wiring cannot use the glossary id alone.
  const uid = $props.id();
  const cardId = `glossary-${uid}`;
  const titleId = `glossary-${uid}-title`;

  const STACK_LABELS: Record<GlossaryStack, string> = {
    vanilla: 'Vanilla',
    react: 'React',
    angular: 'Angular',
    vue: 'Vue',
    svelte: 'Svelte'
  };

  const equivalents = $derived(
    (Object.entries(entry.equivalents ?? {}) as Array<[GlossaryStack, string]>).filter(
      ([, name]) => name.trim().length > 0
    )
  );

  // The site prerenders with `trailingSlash: 'always'`, so accept either form
  // in content and link to the canonical one.
  const href = $derived(
    entry.relatedTopic === undefined
      ? undefined
      : entry.relatedTopic.endsWith('/')
        ? entry.relatedTopic
        : `${entry.relatedTopic}/`
  );

  /** Grace period so the cursor can travel from the trigger onto the card. */
  const LEAVE_GRACE_MS = 180;
  /** Keep the floating card clear of the viewport edges. */
  const VIEWPORT_MARGIN = 12;
  const CARD_GAP = 8;

  let trigger = $state<HTMLButtonElement>();
  let card = $state<HTMLSpanElement>();

  let open = $state(false);
  let pinned = $state(false);
  /** Set while Escape returns focus to the trigger, so the focus event it
   *  causes does not immediately undo the dismissal. */
  let suppressFocusOpen = false;
  let placement = $state<'top' | 'bottom'>('bottom');
  let cardTop = $state(0);
  let cardLeft = $state(0);

  let closeTimer: ReturnType<typeof setTimeout> | undefined;

  function cancelClose(): void {
    if (closeTimer === undefined) return;
    clearTimeout(closeTimer);
    closeTimer = undefined;
  }

  function show(): void {
    cancelClose();
    open = true;
  }

  /** Hover/focus leaving is soft: a move onto the card within the grace
   *  window cancels the close, which is what makes the card hoverable. */
  function scheduleClose(): void {
    cancelClose();
    closeTimer = setTimeout(() => {
      closeTimer = undefined;
      if (!pinned) open = false;
    }, LEAVE_GRACE_MS);
  }

  function close(): void {
    cancelClose();
    pinned = false;
    open = false;
  }

  /** Keyboard users get the same preview as pointer users. */
  function onTriggerFocus(): void {
    if (suppressFocusOpen) {
      suppressFocusOpen = false;
      return;
    }
    show();
  }

  /** Click/tap toggles a pin, so the card survives the pointer leaving. */
  function togglePinned(): void {
    cancelClose();
    if (pinned) {
      pinned = false;
      open = false;
      return;
    }
    pinned = true;
    open = true;
  }

  /** Focus moving within the trigger + card pair keeps it open. */
  function onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && (trigger?.contains(next) || card?.contains(next))) return;
    scheduleClose();
  }

  /**
   * Anchor the card to the trigger: prefer below, flip above when the space
   * below is too small, then clamp both axes inside the viewport so it stays
   * readable on a phone as well as a wide desktop.
   */
  function place(): void {
    if (!trigger || !card) return;
    const rect = trigger.getBoundingClientRect();
    const { width, height } = card.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    const roomBelow = viewportHeight - rect.bottom - CARD_GAP - VIEWPORT_MARGIN;
    const roomAbove = rect.top - CARD_GAP - VIEWPORT_MARGIN;
    const flip = height > roomBelow && roomAbove > roomBelow;
    placement = flip ? 'top' : 'bottom';

    const preferredTop = flip ? rect.top - height - CARD_GAP : rect.bottom + CARD_GAP;
    const maxTop = Math.max(VIEWPORT_MARGIN, viewportHeight - height - VIEWPORT_MARGIN);
    cardTop = Math.min(Math.max(preferredTop, VIEWPORT_MARGIN), maxTop);

    const maxLeft = Math.max(VIEWPORT_MARGIN, viewportWidth - width - VIEWPORT_MARGIN);
    cardLeft = Math.min(Math.max(rect.left, VIEWPORT_MARGIN), maxLeft);
  }

  // Re-anchor on open and follow the trigger while the page moves under it.
  $effect(() => {
    if (!open || !trigger || !card) return;
    place();
    const reflow = (): void => place();
    window.addEventListener('scroll', reflow, { capture: true, passive: true });
    window.addEventListener('resize', reflow);
    return () => {
      window.removeEventListener('scroll', reflow, true);
      window.removeEventListener('resize', reflow);
    };
  });

  // Dismissal: pointer down outside the trigger + card, or Escape.
  $effect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent): void {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (trigger?.contains(target) || card?.contains(target)) return;
      close();
    }
    function onKeydown(event: KeyboardEvent): void {
      if (event.key !== 'Escape') return;
      close();
      suppressFocusOpen = true;
      trigger?.focus();
      // If focus did not move (Escape pressed while the trigger itself had
      // focus) nothing consumed the flag, so clear it on the next task.
      setTimeout(() => {
        suppressFocusOpen = false;
      }, 0);
    }
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeydown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeydown);
    };
  });
</script>

<!--
  Rendered inside reading paragraphs, so every element here is phrasing
  content: the preview card is a `span` drawn as a block via CSS. A `div`
  would close the surrounding <p> in the HTML parser and break hydration.

  Whitespace control matters here: these elements sit in the middle of authored
  prose, so any indentation the template leaks becomes a visible double space
  around the term. The boundaries (`</button>`, `{#if}`, the card's opening
  tag, `{/if}`) are therefore kept on one line and the label no longer wraps.
-->
<span onfocusout={onFocusOut}><button
    type="button"
    bind:this={trigger}
    aria-expanded={open}
    aria-haspopup="dialog"
    aria-controls={open ? cardId : undefined}
    class="inline cursor-help border-b border-dotted border-current bg-transparent text-inherit transition-colors hover:border-accent hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
    onmouseenter={show}
    onmouseleave={scheduleClose}
    onfocus={onTriggerFocus}
    onclick={togglePinned}
  >{label}</button>{#if open}<span
      id={cardId}
      bind:this={card}
      role="dialog"
      tabindex="-1"
      aria-labelledby={titleId}
      data-placement={placement}
      class="fixed z-50 block w-[min(20rem,calc(100vw-1.5rem))] rounded-xl border border-border bg-surface p-3 text-left shadow-lg"
      style:top="{cardTop}px"
      style:left="{cardLeft}px"
      onmouseenter={cancelClose}
      onmouseleave={scheduleClose}
    >
      <span class="flex items-start justify-between gap-2">
        <span id={titleId} class="text-sm font-semibold text-text">{entry.term}</span>
        <button
          type="button"
          class="-m-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors hover:text-text focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
          aria-label="Close glossary preview"
          onclick={close}
        >
          <X class="h-4 w-4" aria-hidden="true" />
        </button>
      </span>

      <span class="reading-prose mt-1 block text-sm leading-relaxed text-text-muted">
        {entry.eli5}
      </span>

      {#if equivalents.length > 0}
        <span class="mt-3 block text-xs font-bold uppercase tracking-wide text-accent">
          Same idea in other stacks
        </span>
        <span class="mt-1.5 flex flex-wrap gap-1.5">
          {#each equivalents as [stack, name] (stack)}
            <span
              class="inline-flex max-w-full items-baseline gap-1 rounded-full border border-border bg-canvas px-2 py-0.5 text-xs"
            >
              <span class="font-semibold text-text">{STACK_LABELS[stack]}</span>
              <span class="min-w-0 text-text-muted">{name}</span>
            </span>
          {/each}
        </span>
      {/if}

      {#if href}
        <a
          {href}
          data-sveltekit-preload-data="hover"
          class="mt-2 inline-flex min-h-11 items-center gap-1 text-sm font-medium text-accent hover:underline focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
        >
          Read full topic
          <ArrowUpRight class="h-4 w-4" aria-hidden="true" />
        </a>
      {/if}
    </span>{/if}</span>
