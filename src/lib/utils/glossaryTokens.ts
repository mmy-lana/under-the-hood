/**
 * Glossary token syntax, shared by the build-time validator
 * (`src/lib/content/validate.ts`) and the renderer
 * (`src/lib/components/molecules/RichText.svelte`).
 *
 * Having one parser means a token can never validate at build time and then
 * render differently (or not at all) in the browser.
 *
 *   [[closure]]            -> { id: 'closure', label: 'closure' }
 *   [[closure|a closure]]  -> { id: 'closure', label: 'a closure' }
 *
 * Only kebab-case ids count as tokens. Everything else between `[[` and `]]`
 * — most importantly the ECMAScript internal-method notation this content
 * uses heavily (`[[Get]]`, `[[Set]]`, `[[Prototype]]`) — stays literal text.
 * That leniency is deliberate: prose about the spec must not need escaping.
 */

export interface GlossaryToken {
  id: string;
  /** Visible text: the display text from `[[id|display text]]`, else the id. */
  label: string;
  /** Character offset of the opening `[[`. */
  start: number;
  /** Character offset just past the closing `]]`. */
  end: number;
}

/** One piece of prose after tokens are split out of it. */
export type RichTextSegment =
  | { kind: 'text'; text: string }
  | { kind: 'term'; id: string; label: string };

/** A segment after glossary lookups: plain text, or a term to render. */
export type ResolvedSegment<T extends { term: string; eli5: string }> =
  | { kind: 'text'; text: string }
  | { kind: 'term'; id: string; label: string; entry: T };

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** True for a well-formed glossary id (`call-stack`, `lview`, `v8-ic`). */
export function isGlossaryId(value: string): boolean {
  return ID_PATTERN.test(value);
}

/**
 * Every glossary token in `text`, in source order. Non-token `[[...]]`
 * sequences (e.g. `[[Get]]`) are skipped instead of reported as errors.
 */
export function findGlossaryTokens(text: string): GlossaryToken[] {
  const tokens: GlossaryToken[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    const open = text.indexOf('[[', cursor);
    if (open === -1) break;
    const close = text.indexOf(']]', open + 2);
    if (close === -1) break;

    const body = text.slice(open + 2, close);
    const pipe = body.indexOf('|');
    const id = (pipe === -1 ? body : body.slice(0, pipe)).trim();
    const display = pipe === -1 ? '' : body.slice(pipe + 1).trim();

    // Nested `[[` (or an empty display text after an explicit pipe) is not a
    // token: leave it as prose and keep scanning from the opening brackets, so
    // a well-formed token later in the same string is still found.
    const malformed = body.includes('[[') || (pipe !== -1 && display.length === 0);
    if (malformed || !isGlossaryId(id)) {
      cursor = open + 2;
      continue;
    }

    tokens.push({ id, label: display.length > 0 ? display : id, start: open, end: close + 2 });
    cursor = close + 2;
  }
  return tokens;
}

/**
 * Split prose into text and term segments so a renderer can interleave
 * `<GlossaryTerm>` components without re-parsing the source.
 */
export function splitRichText(text: string): RichTextSegment[] {
  const tokens = findGlossaryTokens(text);
  if (tokens.length === 0) return [{ kind: 'text', text }];

  const segments: RichTextSegment[] = [];
  let cursor = 0;
  for (const token of tokens) {
    if (token.start > cursor) {
      segments.push({ kind: 'text', text: text.slice(cursor, token.start) });
    }
    segments.push({ kind: 'term', id: token.id, label: token.label });
    cursor = token.end;
  }
  if (cursor < text.length) segments.push({ kind: 'text', text: text.slice(cursor) });
  return segments;
}

/** Unique glossary ids referenced by `text`, in first-seen order. */
export function collectGlossaryIds(text: string): string[] {
  const ids: string[] = [];
  for (const token of findGlossaryTokens(text)) {
    if (!ids.includes(token.id)) ids.push(token.id);
  }
  return ids;
}

/**
 * Segments ready to render, with two rules applied:
 *
 * 1. An id missing from `glossary` renders as its plain label — content never
 *    breaks because a definition is unavailable to the page.
 * 2. Only the FIRST mention of an id within this block stays interactive; the
 *    rest fall back to plain text so one paragraph gets one hover target
 *    instead of ten.
 */
export function resolveRichText<T extends { term: string; eli5: string }>(
  text: string,
  glossary: Record<string, T>
): Array<ResolvedSegment<T>> {
  const seen = new Set<string>();
  return splitRichText(text).map((segment): ResolvedSegment<T> => {
    if (segment.kind === 'text') return segment;
    const entry = glossary[segment.id];
    if (entry === undefined || seen.has(segment.id)) {
      return { kind: 'text', text: segment.label };
    }
    seen.add(segment.id);
    return { kind: 'term', id: segment.id, label: segment.label, entry };
  });
}
