<script lang="ts">
  import GlossaryTerm from '$lib/components/molecules/GlossaryTerm.svelte';
  import { resolveRichText } from '$lib/utils/glossaryTokens';
  import type { GlossaryEntrySchema } from '$lib/content/schema';

  interface RichTextProps {
    /** Prose that may contain `[[id]]` / `[[id|display text]]` tokens. */
    text: string;
    /**
     * Only the entries this topic references (see `glossaryForTopic`). An id
     * missing here — or any token on a page without a glossary — renders as
     * plain text, so content never breaks over a missing definition.
     */
    glossary?: Record<string, GlossaryEntrySchema>;
  }

  let { text, glossary = {} }: RichTextProps = $props();

  /**
   * Token parsing, missing-entry fallback and per-block dedupe all live in
   * `resolveRichText` (pure, unit-tested). Derived — not accumulated during
   * render — so new text starts from a clean slate.
   */
  const segments = $derived(resolveRichText(text, glossary));
</script>

<!--
  Everything below is on ONE line on purpose. The rendered output must be the
  authored prose verbatim: an indented `{#each}` would inject whitespace
  between segments and turn "the virtual DOM in prose" into "...DOM  in prose".
-->
{#each segments as segment, i (i)}{#if segment.kind === 'term'}<GlossaryTerm entry={segment.entry} label={segment.label} />{:else}{segment.text}{/if}{/each}
