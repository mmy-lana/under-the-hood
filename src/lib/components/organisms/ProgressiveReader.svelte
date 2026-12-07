<script lang="ts">
  import RichText from '$lib/components/molecules/RichText.svelte';
  import type { GlossaryEntrySchema, ProgressiveDepth } from '$lib/content/schema';
  import type { DepthTier } from '$lib/types';

  interface ProgressiveReaderProps {
    depths: ProgressiveDepth;
    active: DepthTier;
    /** PERF-003: only the glossary entries this topic references. */
    glossary?: Record<string, GlossaryEntrySchema>;
  }

  let { depths, active, glossary = {} }: ProgressiveReaderProps = $props();

  const LABELS: Record<DepthTier, string> = {
    eli5: 'Explain it like I am five',
    junior: 'The practical view',
    senior: 'The architectural view',
    underTheHood: 'Under the hood'
  };
</script>

<article class="rounded-xl border border-border bg-surface p-4 sm:p-6" aria-live="polite">
  <header class="mb-3">
    <p class="text-xs font-bold uppercase tracking-wider text-accent">
      {LABELS[active]}
    </p>
  </header>
  <div class="reading-prose text-base leading-relaxed text-text">
    {#if active === 'eli5'}
      <p><RichText text={depths.eli5} {glossary} /></p>
    {:else if active === 'junior'}
      <p><RichText text={depths.junior} {glossary} /></p>
    {:else if active === 'senior'}
      <p><RichText text={depths.senior} {glossary} /></p>
    {:else}
      <p><RichText text={depths.underTheHood} {glossary} /></p>
    {/if}
  </div>
</article>
