<script lang="ts">
  import { CircleCheck, CircleQuestionMark, CircleX, RotateCcw } from '@lucide/svelte';
  import Button from '$lib/components/atoms/Button.svelte';
  import RichText from '$lib/components/molecules/RichText.svelte';
  import { cn } from '$lib/utils/cn';
  import type { GlossaryEntrySchema, QuizQuestion } from '$lib/content/schema';

  interface QuizCardProps {
    quiz: QuizQuestion;
    index: number;
    /** PERF-003: only the glossary entries this topic references. */
    glossary?: Record<string, GlossaryEntrySchema>;
  }

  let { quiz, index, glossary = {} }: QuizCardProps = $props();

  // `null` = unanswered. Starting unanswered keeps the prerendered HTML identical
  // to the pre-hydration DOM — same reasoning as InterviewGotchaCard's initial
  // `open` capture (no post-hydration layout shift).
  let selected = $state<number | null>(null);

  const answered = $derived(selected !== null);
  const isCorrect = $derived(selected === quiz.correctIndex);
  const questionId = $derived(`quiz-${index}-question`);
  const feedbackId = $derived(`quiz-${index}-feedback`);

  type OptionState = 'idle' | 'correct' | 'wrong' | 'muted';

  const optionTones: Record<OptionState, string> = {
    idle: 'border-border bg-surface text-text hover:border-accent hover:bg-canvas',
    // Tints mirror the trap block in InterviewGotchaCard: a low-alpha hue reads
    // correctly in every data-theme. The green/red *text* comes from the
    // data-theme-driven .text-diff-modern / .text-danger helpers (A11Y-002),
    // never from OS-scheme `dark:` variants.
    correct: 'border-emerald-600/40 bg-emerald-500/10 text-text',
    wrong: 'border-red-500/40 bg-red-500/10 text-text',
    muted: 'border-border bg-canvas text-text-muted'
  };

  function optionState(optionIndex: number): OptionState {
    if (selected === null) return 'idle';
    if (optionIndex === quiz.correctIndex) return 'correct';
    if (optionIndex === selected) return 'wrong';
    return 'muted';
  }

  function choose(optionIndex: number): void {
    // The first answer locks in: this is self-assessment, not a high score.
    if (selected !== null) return;
    selected = optionIndex;
  }

  function reset(): void {
    selected = null;
  }

  function optionLetter(optionIndex: number): string {
    return String.fromCharCode(65 + optionIndex);
  }
</script>

<article class="overflow-hidden rounded-xl border border-border bg-surface">
  <div class="space-y-4 px-4 py-4 sm:px-5">
    <h3 id={questionId} class="flex items-center gap-3 text-base font-semibold text-text">
      <CircleQuestionMark class="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
      <span class="text-xs font-bold uppercase tracking-wide text-accent">
        Question {index + 1}
      </span>
      <span class="min-w-0 flex-1 text-balance">{quiz.question}</span>
    </h3>

    <div class="space-y-2" role="group" aria-labelledby={questionId}>
      {#each quiz.options as option, optionIndex (optionIndex)}
        {@const state = optionState(optionIndex)}
        <button
          type="button"
          aria-disabled={answered}
          class={cn(
            'flex min-h-11 w-full items-center gap-3 rounded-md border px-3 py-2 text-left text-sm transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none',
            optionTones[state],
            answered && 'cursor-default'
          )}
          onclick={() => choose(optionIndex)}
        >
          <span
            class={cn(
              'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs',
              state === 'correct' || state === 'wrong' ? 'border-current' : 'border-border'
            )}
            aria-hidden="true"
          >
            {optionLetter(optionIndex)}
          </span>
          <span class="min-w-0 flex-1 text-balance">{option}</span>
          {#if state === 'correct'}
            <CircleCheck class="h-5 w-5 shrink-0 text-diff-modern" aria-hidden="true" />
          {:else if state === 'wrong'}
            <CircleX class="h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
          {/if}
        </button>
      {/each}
    </div>

    <!-- aria-live: the verdict + explanation appear only after answering, so
         screen readers announce the result instead of it silently mounting. -->
    <div id={feedbackId} aria-live="polite">
      {#if answered}
        <div
          class={cn(
            'space-y-3 rounded-md border p-3',
            isCorrect
              ? 'border-emerald-600/40 bg-emerald-500/5'
              : 'border-red-500/30 bg-red-500/5'
          )}
        >
          <p
            class={cn(
              'flex items-center gap-2 text-sm font-semibold',
              isCorrect ? 'text-diff-modern' : 'text-danger'
            )}
          >
            {#if isCorrect}
              <CircleCheck class="h-4 w-4" aria-hidden="true" />
              Correct
            {:else}
              <CircleX class="h-4 w-4" aria-hidden="true" />
              Not quite
            {/if}
          </p>
          <p class="reading-prose text-sm leading-relaxed text-text">
            <RichText text={quiz.explanation} {glossary} />
          </p>
          <Button variant="ghost" size="sm" onclick={reset}>
            <RotateCcw class="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </div>
      {/if}
    </div>
  </div>
</article>
