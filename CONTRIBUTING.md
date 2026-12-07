# Contributing to Under The Hood

Thanks for your interest in contributing! This project is a fully static
documentation site — most contributions are **new topic content**.

## Development setup

- **Node.js ≥ 20** and **pnpm ≥ 9** (pinned via `packageManager`).

```bash
pnpm install        # install dependencies (lockfile is authoritative)
pnpm dev            # local dev server
pnpm check          # svelte-check (strict TypeScript)
pnpm lint           # ESLint
pnpm build          # production SSG build (fails on invalid content)
```

All three of `pnpm check`, `pnpm lint`, and `pnpm build` must pass before a PR
is merged (CI runs the same commands — see `.github/workflows/ci.yml`).

## Adding a topic

Create `content/<category>/<subcategory>/<id>.json`. The build validates every
file and fails with the offending path if the shape is wrong (see
`src/lib/content/validate.ts` for the authoritative rules):

- `id`, `title`, `category` (`frontend`|`backend`), `subcategory`,
  `lastUpdated` (`YYYY-MM-DD`) — required non-empty strings.
- `tags`: **at least 3** non-empty strings.
- `prerequisites`: **at least 1** non-empty string.
- `progressiveExplaining`: all four depths (`eli5`, `junior`, `senior`,
  `underTheHood`) non-empty.
- `codeComparison`: `title`, `summary`, and both `legacyOrBad`/`modernOrGood`
  sides with `label`, `snippet`, and `fullFile` (`filename`, `language`,
  `code`).
- `interviewGotchas`: **two to four** entries with `question`, `contextIntro`,
  `detailedAnswer`, `trapWarning`.
- `quiz` (optional): **at least two** questions, each with a non-empty
  `question`, at least two non-empty `options`, a `correctIndex` that indexes
  into `options`, and a non-empty `explanation`. Omit the key entirely for
  topics with no quiz — the topic page renders the section only when it exists
  and is non-empty.
- `rosettaStone` (optional): framework → code snippet. Unknown frameworks fall
  back to plain-text highlighting; prefer keys already used in `content/`
  (see `ROSETTA_LANG` in the topic `+page.server.ts`).

The "How to Add a New Topic" section in `README.md` shows a complete example.

## Adding a glossary term

Themes live in `content/glossary/*.json`, split by domain: `shared.json` for
cross-stack ideas, one file per stack (`js-engine.json`, `react.json`,
`angular.json`, `svelte.json`, …) otherwise. Add files as needed; the folder may
be empty. Each file maps a **kebab-case id** to one entry:

```json
"lview": {
  "term": "LView (Logical View)",
  "eli5": "1-3 plain-English sentences with no unexplained jargon.",
  "equivalents": { "react": "Fiber node", "vue": "Component instance + vnode subtree" },
  "relatedTopic": "/frontend/angular/custom-structural-directives-viewcontainer"
}
```

- `term` and `eli5` are required. `equivalents` (keys: `vanilla`, `react`,
  `angular`, `vue`, `svelte`) and `relatedTopic` are optional — the link needs a
  real topic route, and the build rejects one that 404s.
- Ids are global: the same id in two files fails the build.
- Reference a term from topic prose with `[[id]]` or `[[id|display text]]`.
  Display text is what readers see, so keep the sentence unchanged:
  `the [[virtual-dom|virtual DOM]]` renders as "the virtual DOM".
- An `[[id]]` with no definition fails `pnpm build`. Only kebab-case ids are
  tokens, so spec notation like `[[Get]]` or `[[Prototype]]` stays literal
  prose, and code snippets/code panes are never tokenized.
- Within one prose block only the first mention becomes interactive; later ones
  render as plain text.

## Style & scope notes

- Keep titles free of unescaped HTML intent; titles are rendered as text
  everywhere (search palette escapes them too).
- Prefer concrete, mechanical explanations over marketing language; the four
  depth tiers are the product.
- Code snippets should show the legacy/modern contrast the topic claims.

## Reporting bugs

Use GitHub issues for content errors and UI bugs. For security issues, see
`SECURITY.md` (private reporting only).
