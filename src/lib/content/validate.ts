import type { GlossaryFileSchema, GlossaryStack, TopicSchema } from './schema';
import { findGlossaryTokens, isGlossaryId } from '../utils/glossaryTokens';

/**
 * Build-time runtime guard for topic JSON files. Throws with the offending
 * file path so bad content breaks `pnpm build` immediately (not at runtime).
 * Hand-rolled on purpose — the schema is small and we author all content.
 */

const DEPTH_KEYS = ['eli5', 'junior', 'senior', 'underTheHood'] as const;

/** Gotcha fields that are rendered as prose (and may carry glossary tokens). */
const GOTCHA_PROSE_KEYS = ['contextIntro', 'detailedAnswer', 'trapWarning'] as const;

/** Stack keys accepted in `GlossaryEntrySchema.equivalents`. */
const GLOSSARY_STACKS: readonly GlossaryStack[] = [
  'vanilla',
  'react',
  'angular',
  'vue',
  'svelte'
];

type RawRecord = Record<string, unknown>;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((entry) => isNonEmptyString(entry))
  );
}

function fail(path: string, message: string): never {
  throw new Error(`Invalid topic content in "${path}": ${message}`);
}

function failGlossary(path: string, message: string): never {
  throw new Error(`Invalid glossary content in "${path}": ${message}`);
}

export function assertValidTopic(
  raw: unknown,
  path: string,
  glossaryIds?: ReadonlySet<string>
): asserts raw is TopicSchema {
  if (!isRecord(raw)) fail(path, 'root must be an object');
  if (!isNonEmptyString(raw['id'])) fail(path, 'id must be a non-empty string');
  if (!isNonEmptyString(raw['title'])) fail(path, 'title must be a non-empty string');
  if (!isNonEmptyString(raw['subcategory']))
    fail(path, 'subcategory must be a non-empty string');
  if (!isNonEmptyString(raw['lastUpdated']))
    fail(path, 'lastUpdated must be a non-empty string');

  const category = raw['category'];
  if (category !== 'frontend' && category !== 'backend' && category !== 'interview')
    fail(path, `category must be 'frontend', 'backend' or 'interview', got ${String(category)}`);

  if (raw['versionContext'] !== undefined && !isNonEmptyString(raw['versionContext']))
    fail(path, 'versionContext, when present, must be a non-empty string');

  if (!isStringArray(raw['tags']) || (raw['tags'] as string[]).length < 3)
    fail(path, 'tags must be an array of at least 3 non-empty strings');
  if (!isStringArray(raw['prerequisites']) || (raw['prerequisites'] as string[]).length < 1)
    fail(path, 'prerequisites must be an array of at least 1 non-empty string');

  // progressiveExplaining: all 4 depth tiers non-empty.
  const progressive = raw['progressiveExplaining'];
  if (!isRecord(progressive)) fail(path, 'progressiveExplaining must be an object');
  for (const key of DEPTH_KEYS) {
    if (!isNonEmptyString(progressive[key]))
      fail(path, `progressiveExplaining.${key} must be a non-empty string`);
  }

  // rosettaStone (optional): non-empty string keys and values.
  const rosetta = raw['rosettaStone'];
  if (rosetta !== undefined) {
    if (!isRecord(rosetta)) fail(path, 'rosettaStone must be an object');
    for (const key of Object.keys(rosetta)) {
      if (!isNonEmptyString(key))
        fail(path, `rosettaStone key must be a non-empty string`);
      if (!isNonEmptyString(rosetta[key]))
        fail(path, `rosettaStone.${key} must be a non-empty string`);
    }
  }

  // codeComparison: both sides complete.
  const codeComparison = raw['codeComparison'];
  if (!isRecord(codeComparison)) fail(path, 'codeComparison must be an object');
  if (!isNonEmptyString(codeComparison['title']))
    fail(path, 'codeComparison.title must be a non-empty string');
  if (!isNonEmptyString(codeComparison['summary']))
    fail(path, 'codeComparison.summary must be a non-empty string');
  assertDiffSide(codeComparison['legacyOrBad'], path, 'legacyOrBad');
  assertDiffSide(codeComparison['modernOrGood'], path, 'modernOrGood');

  // interviewGotchas: 2 to 4 items.
  const gotchas = raw['interviewGotchas'];
  if (!Array.isArray(gotchas) || gotchas.length < 2 || gotchas.length > 4)
    fail(path, 'interviewGotchas must be an array of 2 to 4 items');
  for (let i = 0; i < gotchas.length; i++) {
    assertGotcha(gotchas[i], path, i);
  }

  // quiz (optional): 2+ well-formed multiple-choice questions.
  const quiz = raw['quiz'];
  if (quiz !== undefined) {
    if (!Array.isArray(quiz) || quiz.length < 2)
      fail(path, 'quiz, when present, must be an array of at least 2 items');
    for (let i = 0; i < quiz.length; i++) {
      assertQuizQuestion(quiz[i], path, i);
    }
  }

  // Glossary: every [[id]] must resolve to an entry in content/glossary/*.json.
  if (glossaryIds) assertGlossaryReferences(raw, path, glossaryIds);
}

function assertDiffSide(value: unknown, path: string, side: string): void {
  if (!isRecord(value)) fail(path, `codeComparison.${side} must be an object`);
  if (!isNonEmptyString(value['label']))
    fail(path, `codeComparison.${side}.label must be a non-empty string`);
  if (!isNonEmptyString(value['snippet']))
    fail(path, `codeComparison.${side}.snippet must be a non-empty string`);
  const fullFile = value['fullFile'];
  if (!isRecord(fullFile)) fail(path, `codeComparison.${side}.fullFile must be an object`);
  if (!isNonEmptyString(fullFile['filename']))
    fail(path, `codeComparison.${side}.fullFile.filename must be a non-empty string`);
  if (!isNonEmptyString(fullFile['language']))
    fail(path, `codeComparison.${side}.fullFile.language must be a non-empty string`);
  if (!isNonEmptyString(fullFile['code']))
    fail(path, `codeComparison.${side}.fullFile.code must be a non-empty string`);
}

function assertGotcha(value: unknown, path: string, index: number): void {
  if (!isRecord(value)) fail(path, `interviewGotchas[${index}] must be an object`);
  for (const key of ['question', 'contextIntro', 'detailedAnswer', 'trapWarning']) {
    if (!isNonEmptyString(value[key]))
      fail(
        path,
        `interviewGotchas[${index}].${key} must be a non-empty string`
      );
  }
}

function assertQuizQuestion(value: unknown, path: string, index: number): void {
  if (!isRecord(value)) fail(path, `quiz[${index}] must be an object`);
  if (!isNonEmptyString(value['question']))
    fail(path, `quiz[${index}].question must be a non-empty string`);
  if (!isStringArray(value['options']) || (value['options'] as string[]).length < 2)
    fail(path, `quiz[${index}].options must be an array of at least 2 non-empty strings`);
  const correctIndex = value['correctIndex'];
  if (
    typeof correctIndex !== 'number' ||
    correctIndex < 0 ||
    correctIndex >= (value['options'] as string[]).length
  )
    fail(path, `quiz[${index}].correctIndex must be a valid index into options`);
  if (!isNonEmptyString(value['explanation']))
    fail(path, `quiz[${index}].explanation must be a non-empty string`);
}

/* ------------------------------------------------------------------ */
/* Glossary                                                            */
/* ------------------------------------------------------------------ */

/** One prose field of a topic that may carry `[[id]]` glossary tokens. */
export interface TopicProseField {
  /** Dotted path used in error messages and for debugging. */
  field: string;
  value: string;
}

/**
 * Every glossary-scannable prose string in a raw topic document. The loader
 * uses this too, so "what gets validated" and "what gets shipped to the page"
 * can never drift apart.
 *
 * Deliberately excluded: `codeComparison.*.snippet`, `fullFile.code` and the
 * gotcha `question` — those are code or headings, not reading prose.
 */
export function topicProseFields(raw: unknown): TopicProseField[] {
  if (!isRecord(raw)) return [];
  const fields: TopicProseField[] = [];
  const push = (field: string, value: unknown): void => {
    if (typeof value === 'string') fields.push({ field, value });
  };

  const progressive = raw['progressiveExplaining'];
  if (isRecord(progressive)) {
    for (const key of DEPTH_KEYS) push(`progressiveExplaining.${key}`, progressive[key]);
  }

  const rosetta = raw['rosettaStone'];
  if (isRecord(rosetta)) {
    for (const framework of Object.keys(rosetta)) push(`rosettaStone.${framework}`, rosetta[framework]);
  }

  const codeComparison = raw['codeComparison'];
  if (isRecord(codeComparison)) push('codeComparison.summary', codeComparison['summary']);

  const gotchas = raw['interviewGotchas'];
  if (Array.isArray(gotchas)) {
    gotchas.forEach((gotcha, index) => {
      if (!isRecord(gotcha)) return;
      for (const key of GOTCHA_PROSE_KEYS) {
        push(`interviewGotchas[${index}].${key}`, gotcha[key]);
      }
    });
  }

  const quiz = raw['quiz'];
  if (Array.isArray(quiz)) {
    quiz.forEach((question, index) => {
      if (!isRecord(question)) return;
      push(`quiz[${index}].explanation`, question['explanation']);
    });
  }

  return fields;
}

function assertGlossaryReferences(
  raw: RawRecord,
  path: string,
  glossaryIds: ReadonlySet<string>
): void {
  for (const { field, value } of topicProseFields(raw)) {
    for (const token of findGlossaryTokens(value)) {
      if (!glossaryIds.has(token.id))
        fail(
          path,
          `${field} references unknown glossary term "${token.id}" (no content/glossary/*.json defines it)`
        );
    }
  }
}

export function assertValidGlossaryFile(
  raw: unknown,
  path: string
): asserts raw is GlossaryFileSchema {
  if (!isRecord(raw)) failGlossary(path, 'root must be an object mapping id -> entry');
  for (const [id, entry] of Object.entries(raw)) {
    if (!isGlossaryId(id))
      failGlossary(path, `glossary id "${id}" must be kebab-case (e.g. "call-stack")`);
    assertGlossaryEntry(entry, path, id);
  }
}

function assertGlossaryEntry(value: unknown, path: string, id: string): void {
  if (!isRecord(value)) failGlossary(path, `glossary["${id}"] must be an object`);
  if (!isNonEmptyString(value['term']))
    failGlossary(path, `glossary["${id}"].term must be a non-empty string`);
  if (!isNonEmptyString(value['eli5']))
    failGlossary(path, `glossary["${id}"].eli5 must be a non-empty string`);

  const equivalents = value['equivalents'];
  if (equivalents !== undefined) {
    if (!isRecord(equivalents))
      failGlossary(path, `glossary["${id}"].equivalents must be an object`);
    for (const [stack, name] of Object.entries(equivalents)) {
      if (!GLOSSARY_STACKS.includes(stack as GlossaryStack))
        failGlossary(
          path,
          `glossary["${id}"].equivalents.${stack} is not a known stack (${GLOSSARY_STACKS.join(', ')})`
        );
      if (!isNonEmptyString(name))
        failGlossary(path, `glossary["${id}"].equivalents.${stack} must be a non-empty string`);
    }
  }

  const relatedTopic = value['relatedTopic'];
  if (relatedTopic !== undefined) {
    if (!isNonEmptyString(relatedTopic) || !relatedTopic.startsWith('/'))
      failGlossary(
        path,
        `glossary["${id}"].relatedTopic must be an internal route path starting with "/"`
      );
  }
}

/**
 * Ids live in one namespace across every domain file, so a term is either
 * `shared.json`'s or `react.json`'s — never both. Two definitions would make
 * `[[id]]` resolve by file-system order, which is exactly the kind of silent
 * ambiguity this build is supposed to reject.
 */
export function assertUniqueGlossaryIds(
  files: ReadonlyArray<{ path: string; entries: GlossaryFileSchema }>
): void {
  const seen = new Map<string, string>();
  for (const file of files) {
    for (const id of Object.keys(file.entries)) {
      const previous = seen.get(id);
      if (previous !== undefined) {
        throw new Error(
          `Duplicate glossary id "${id}" in "${file.path}" — already defined in "${previous}"`
        );
      }
      seen.set(id, file.path);
    }
  }
}

/**
 * `relatedTopic` is a real link on the page, so it has to point at a real
 * topic route. Checked after both indexes exist (glossary first, then topics).
 */
export function assertGlossaryRelatedTopics(
  glossary: GlossaryFileSchema,
  topicRoutes: ReadonlySet<string>
): void {
  for (const [id, entry] of Object.entries(glossary)) {
    if (entry.relatedTopic === undefined) continue;
    const href = normalizeTopicRoute(entry.relatedTopic);
    if (!topicRoutes.has(href)) {
      throw new Error(
        `Glossary term "${id}" points relatedTopic at "${entry.relatedTopic}", which is not a topic route`
      );
    }
  }
}

/** `/frontend/javascript/closures` and `/frontend/javascript/closures/` match. */
export function normalizeTopicRoute(route: string): string {
  return route.endsWith('/') ? route.slice(0, -1) : route;
}