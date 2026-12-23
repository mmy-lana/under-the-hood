/**
 * Content model — mirrors SPEC §3 exactly. Single source of truth for every
 * topic JSON file under `content/**`. No ad-hoc types anywhere else.
 */

export type TopicCategory = 'frontend' | 'backend' | 'interview';
export type RosettaFramework = string;
export interface ProgressiveDepth {
  /** Real-world physical metaphor, ZERO jargon (no "DOM", "function", "memory"). */
  eli5: string;
  /** Practical API level: how to use, modern syntax vs legacy. */
  junior: string;
  /** Architectural impact: re-render boundaries, lifecycle, garbage collection. */
  senior: string;
  /** Low-level mechanics: DOM ops, AST transformations, memory/microtasks. */
  underTheHood: string;
}

export interface FullFile {
  filename: string;
  language: string;
  code: string;
}

export interface DiffSide {
  label: string;
  snippet: string;
  fullFile: FullFile;
}

export interface CodeComparison {
  title: string;
  summary: string;
  legacyOrBad: DiffSide;
  modernOrGood: DiffSide;
}

export interface InterviewGotcha {
  question: string;
  /** The setup: why interviewers ask this and the real-world scenario. */
  contextIntro: string;
  /** The deep mechanical answer explaining why it behaves that way. */
  detailedAnswer: string;
  /** The common naive mistake candidates make. */
  trapWarning: string;
}

export interface QuizQuestion {
  question: string;
  /** Answer choices; at least 2, one of which is correct. */
  options: string[];
  /** Index into `options` pointing at the correct choice. */
  correctIndex: number;
  /** Why the correct answer is correct, revealed after answering. */
  explanation: string;
}

/** Stack keys a glossary entry may name an equivalent for. */
export type GlossaryStack = 'vanilla' | 'react' | 'angular' | 'vue' | 'svelte';

/**
 * One term in `content/glossary/*.json`. Topic prose points at it with
 * `[[id]]` or `[[id|display text]]`.
 */
export interface GlossaryEntrySchema {
  /** Display title, e.g. "LView (Logical View)". */
  term: string;
  /** 1-3 plain-English sentences with no unexplained jargon. */
  eli5: string;
  /** Optional Rosetta Stone cross-stack names for the same idea. */
  equivalents?: Partial<Record<GlossaryStack, string>>;
  /** Optional internal route path, e.g. "/frontend/javascript/closures". */
  relatedTopic?: string;
}

/** One glossary domain file: kebab-case id -> entry. */
export type GlossaryFileSchema = Record<string, GlossaryEntrySchema>;

/** Merged index across every `content/glossary/*.json` file. */
export type GlossaryIndex = GlossaryFileSchema;

export interface TopicSchema {
  id: string;
  title: string;
  category: TopicCategory;
  subcategory: string;
  /** e.g. 'Angular 17+', 'React 19+'. */
  versionContext?: string;
  /** YYYY-MM-DD */
  lastUpdated: string;
  tags: string[];
  prerequisites: string[];
  progressiveExplaining: ProgressiveDepth;
  /** Framework equivalents keyed by `react|angular|vue|svelte`. */
  rosettaStone?: Record<string, string>;
  codeComparison: CodeComparison;
  /** 2 to 4 gotchas required. */
  interviewGotchas: InterviewGotcha[];
  /** Optional reinforcement quiz, 2+ questions when present. */
  quiz?: QuizQuestion[];
}