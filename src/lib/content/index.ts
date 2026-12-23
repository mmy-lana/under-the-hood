import type { GlossaryEntrySchema, GlossaryIndex, TopicSchema } from './schema';
import {
  assertGlossaryRelatedTopics,
  assertUniqueGlossaryIds,
  assertValidGlossaryFile,
  assertValidTopic,
  topicProseFields
} from './validate';
import { collectGlossaryIds } from '../utils/glossaryTokens';

/**
 * Content ingestion for the topic JSON files (PERF-001 split).
 *
 * This module serves two very different consumers:
 *
 * 1. CLIENT chrome (HeaderNav's framework <select>) needs only the list of
 *    subcategory *names*. It reads `topicsBySubcategory` keys, so that record
 *    is derived from glob PATHS only — no content JSON enters the client
 *    bundle through it.
 *
 * 2. SERVER code (route +page.server.ts load functions, run during prerender)
 *    needs the full topics. They come from `allTopics` & friends, which are
 *    built lazily inside `/* @__PURE__ *\/`-annotated initializers so that any
 *    client chunk that does not reference them drops both the builder calls
 *    (including the `assertValidTopic` validation) and the eagerly imported
 *    JSON modules entirely.
 *
 * Every module still passes through assertValidTopic, so invalid content fails
 * `pnpm build` immediately with the offending file path.
 */

type GlobModules = Record<string, unknown>;

/* ------------------------------------------------------------------ */
/* Client-safe path index (no content JSON)                            */
/* ------------------------------------------------------------------ */

// Topic JSON only, deliberately spelled out instead of `/content/**/*.json`:
// `content/glossary/*.json` lives under the same tree but is a different
// document shape, and a glossary file must never be parsed as a topic.
//
// The literal pattern has to stay inline (twice) — `import.meta.glob` is
// `vite:import-glob` syntax, not a runtime function, so a pattern held in a
// variable is not expanded and silently matches nothing.

// Lazy glob: only the path keys are consumed, so no JSON is materialised.
const contentPaths = Object.keys(
  import.meta.glob('/content/{frontend,backend,interview}/**/*.json')
);

function subcategoryFromPath(path: string): string {
  // "/content/<category>/<subcategory>/<id>.json" -> "<subcategory>"
  return path.split('/')[3] ?? '';
}

/**
 * Subcategory index for the client-side framework filter (HeaderNav reads the
 * keys only). Values intentionally stay empty — real grouping for server
 * consumers is provided by `groupBySubcategory` below.
 */
export const topicsBySubcategory: Record<string, TopicSchema[]> = (() => {
  const acc: Record<string, TopicSchema[]> = {};
  for (const path of contentPaths) {
    const name = subcategoryFromPath(path);
    if (name && !(name in acc)) acc[name] = [];
  }
  return acc;
})();

/* ------------------------------------------------------------------ */
/* Glossary (build-time / server-only)                                 */
/* ------------------------------------------------------------------ */

// Domain-split so a term owner is obvious: shared.json for cross-stack ideas,
// one file per stack. Any file may be `{}` (or absent), so a fresh checkout
// with no glossary terms still builds.
const glossaryModules: GlobModules = import.meta.glob('/content/glossary/*.json', {
  eager: true,
  import: 'default'
}) as GlobModules;

interface LoadedGlossary {
  index: GlossaryIndex;
  ids: ReadonlySet<string>;
}

function loadGlossary(): LoadedGlossary {
  const files = Object.entries(glossaryModules).map(([path, module]) => {
    assertValidGlossaryFile(module, path);
    return { path, entries: module };
  });
  assertUniqueGlossaryIds(files);

  const index: GlossaryIndex = {};
  for (const file of files) Object.assign(index, file.entries);
  return { index, ids: new Set(Object.keys(index)) };
}

/**
 * Declared before `allTopics` on purpose: topic validation needs the id set to
 * reject dangling `[[id]]` references, so the glossary must exist first.
 */
const glossary: LoadedGlossary = /* @__PURE__ */ loadGlossary();

/* ------------------------------------------------------------------ */
/* Full topic data (build-time / server-only)                          */
/* ------------------------------------------------------------------ */

// With `import: 'default'` each glob module value IS the parsed JSON
// object (not `{ default: obj }`), so the module is validated directly.
const modules: GlobModules = import.meta.glob('/content/{frontend,backend,interview}/**/*.json', {
  eager: true,
  import: 'default'
}) as GlobModules;

function loadAllTopics(): TopicSchema[] {
  const rawTopics: TopicSchema[] = [];
  for (const [path, module] of Object.entries(modules)) {
    assertValidTopic(module, path, glossary.ids);
    rawTopics.push(module as TopicSchema);
  }
  // A non-literal or mistyped glob pattern yields no modules instead of an
  // error, which would ship an empty site. Fail loudly instead.
  if (rawTopics.length === 0) {
    throw new Error(
      'No topic JSON matched the import.meta.glob patterns in src/lib/content/index.ts'
    );
  }
  const topics = [...rawTopics].sort(compareTopics);
  assertGlossaryRelatedTopics(
    glossary.index,
    new Set(topics.map((topic) => `/${topic.category}/${topic.subcategory}/${topic.id}`))
  );
  return topics;
}

function compareTopics(a: TopicSchema, b: TopicSchema): number {
  const byDate = b.lastUpdated.localeCompare(a.lastUpdated);
  if (byDate !== 0) return byDate;
  return a.title.localeCompare(b.title);
}

export const allTopics: TopicSchema[] = /* @__PURE__ */ loadAllTopics();

/** Real subcategory grouping (values included) — server consumers only. */
export function groupBySubcategory(topics: TopicSchema[]): Record<string, TopicSchema[]> {
  return topics.reduce<Record<string, TopicSchema[]>>((acc, topic) => {
    const list = acc[topic.subcategory] ?? [];
    list.push(topic);
    acc[topic.subcategory] = list;
    return acc;
  }, {});
}

/**
 * List-view projection (PERF-001): the layout sidebar, homepage grid, and
 * search palette only need id/title/category/subcategory/tags/lastUpdated.
 * Full topic bodies stay on the topic pages' own data.
 *
 * The result is widened to `TopicSchema[]` at this single boundary because
 * consumer prop/data signatures (SidebarToC, HomeData) still ask for
 * `TopicSchema[]`; only the summary fields listed above are populated.
 */
export function topicSummaries(topics: TopicSchema[]): TopicSchema[] {
  return topics.map((topic) =>
    ({
      id: topic.id,
      title: topic.title,
      category: topic.category,
      subcategory: topic.subcategory,
      lastUpdated: topic.lastUpdated,
      tags: topic.tags
    }) as TopicSchema
  );
}

export function findTopic(
  category: string,
  subcategory: string,
  id: string
): TopicSchema | undefined {
  return allTopics.find(
    (topic) =>
      topic.category === category && topic.subcategory === subcategory && topic.id === id
  );
}

/** The merged glossary index (id -> entry) — server consumers only. */
export function allGlossaryEntries(): GlossaryIndex {
  return glossary.index;
}

/**
 * The glossary slice a single topic actually references (PERF-003).
 *
 * The topic page ships this to the browser instead of the whole glossary, so
 * the prerendered HTML/`__data.json` grows with the number of terms a topic
 * mentions — not with the size of `content/glossary/`. A page with no tokens
 * ships `{}`.
 */
export function glossaryForTopic(topic: TopicSchema): Record<string, GlossaryEntrySchema> {
  const subset: Record<string, GlossaryEntrySchema> = {};
  for (const { value } of topicProseFields(topic)) {
    for (const id of collectGlossaryIds(value)) {
      const entry = glossary.index[id];
      if (entry !== undefined && subset[id] === undefined) subset[id] = entry;
    }
  }
  return subset;
}
