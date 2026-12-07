# Under The Hood

> **A curated, AI-assisted set of front-end and backend engineering notes — each concept explained across four progressive depths, from an ELI5 metaphor to engine internals.**
>
> These notes are drafted with AI assistance and curated by hand. They are **not** a technical publication and carry no claim of peer review, original research, or professional engineering approval — see [AI Assistance and Content Provenance](#ai-assistance-and-content-provenance).

[![SvelteKit](https://img.shields.io/badge/SvelteKit-5.0_(Runes)-FF3E00?style=flat&logo=svelte&logoColor=white)](https://svelte.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.0-06B6D4?style=flat&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Static SSG](https://img.shields.io/badge/Rendering-100%25_Static_SSG-10B981?style=flat)](#)
[![License: MIT](https://img.shields.io/badge/License-MIT-amber.svg)](LICENSE)

---

## Live Demo
* **Production deployment**: [underthehood.mmylana.my.id](https://underthehood.mmylana.my.id)
* **Author's portfolio**: [mmylana.my.id](https://mmylana.my.id) — a separate personal site, not this project.

---

## Why "Under The Hood"?

Most framework documentations suffer from two extremes:
1. **Too shallow**: Basic tutorials stop at *"here is the syntax, it just works."*
2. **Too fragmented**: You have to jump between 5 different blog posts, GitHub RFCs, and source code files to understand what happens in the DOM, compiler AST, or memory heap when things break.

**Under The Hood** collects these into a unified **Universal Concept Matrix** for top Frontend and Backend stacks — AI-assisted study notes that can be read at whatever level of detail you need, without wading through fluff.

---

## AI Assistance and Content Provenance

Every note in this repository was **drafted with AI assistance and then curated by hand**. Nothing here is peer-reviewed, independently verified against upstream sources, or presented as original research. Treat the notes as study aids — not as a technical publication, and not as a professional engineering credential.

Provenance labels are recorded in the topic inventory (`CURATED.md`):

| Label | Meaning |
| --- | --- |
| `[EXISTING]` | Already generated (with AI assistance), validated, and live in the repository. |
| `[NEW]` | Added to the inventory after the original build batch. The note file exists in `content/` and is published like every other entry. |

Precisely what those words mean here:

* **Validated** — the JSON satisfies the schema and structural rules enforced at build time by `src/lib/content/validate.ts` (four non-empty depth fields, two to four gotcha cards, a well-formed quiz when present, no dangling `[[id]]` glossary references, required keys present). It is a *structural* check, not a factual review.
* **Curated** — edited for clarity, structure, and consistency. It is not a fact-check against primary sources, and no third party has reviewed the content.

---

## Key Features

* **4 Progressive Cognitive Depths (Zero-Jargon to Engine Level)**:
  *  **ELI5**: Pure physical real-world metaphor (no jargon, zero mention of "DOM" or "memory").
  *  **Junior**: Practical API usage, syntax comparisons, and boilerplate elimination.
  *  **Senior**: Architecture, change detection overhead, lifecycle bounds, and GC pressure.
  *  **Under The Hood**: Low-level runtime/compiler mechanics (AST transforms, DOM `Node.insertBefore`, JVM continuations, Go `hchan` ring buffer mutex, V8 ArrayBuffers).
* **3-Theme Reading Engine**:
  *  **Warm Paper (Kindle / E-Ink)**: Warm parchment `#F7F2E8` with deep charcoal text to eliminate blue-light fatigue. *(Default)*
  *  **Obsidian Dark**: High-contrast slate navy `#0F172A` with JetBrains/VS Code palettes.
  *  **Studio Light**: Clean, crisp daylight reading mode.
  * *Code Invariant*: Code snippets and diff modals always retain an authentic `#1E1E1E` dark IDE theme across all modes for maximum token contrast.
* **Rosetta Stone Cross-Framework Matrix**: Compare syntactic and mechanical equivalents across **React**, **Angular**, **Vue**, and **Svelte** side-by-side.
* **Side-by-Side & Stacked Diff Viewer**:
  * **Desktop ($\ge$1024px)**: 2-column split view with synchronized ratio scrolling.
  * **Mobile (<1024px)**: Stacked vertical stream (Top: Legacy $\rightarrow$ Bottom: Modern) with horizontal code preservation.
* **Interview Gotcha Cards**: Two to four structured gotchas per topic featuring:
  *  `Context`: The real-world scenario and why interviewers test this.
  *  `The Mechanical Answer`: Concrete technical breakdown.
  *  `Trap Warning`: The common naive assumption candidates make.
* **Optional Quick Quiz**: Topics that ship a `quiz` array get an interactive multiple-choice card per question — pick an answer, the correct option and your mistake are highlighted with the explanation revealed, then "Try again" to reset. Topics without a quiz simply skip the section.
* **Global Glossary with Hover Cards**: Prose marks a term with `[[id]]`, which renders as a dotted-underline trigger. Hover, focus or tap it for a Wikipedia-style preview — a plain-English definition, the same idea named in other stacks, and a link into the full topic. A page only ships the entries it actually references, so the glossary can grow without weighing any page down.
* **Static Performance (heavy lifting at build time)**:
  * Pre-rendered using SvelteKit SSG (`@sveltejs/adapter-static`) — every page is fully readable HTML before any JavaScript runs.
  * Shiki syntax highlighting runs **strictly at build time** — no runtime highlighter bundle ships to the browser.
  * Client-side JS is limited to SvelteKit hydration plus the search palette (~200 KB of JS in total; the main layout chunk is ~65 KB).
* **Instant Fuzzy Search (`⌘K` / `Ctrl+K`)**: Fast client-side search powered by Fuse.js with highlighted matches (`<mark>`).
* **Scalable Accordion Sidebar**: Subcategories auto-collapse and expand only the active topic's framework to effortlessly support 50+ topics per stack.

---

##  Tech Stack

* **Framework**: SvelteKit 5 (with native Runes: `$state`, `$derived`, `$props()`, `$effect.pre`)
* **Static Site Generation**: `@sveltejs/adapter-static` (`strict: true`, `trailingSlash: 'always'`)
* **Styling**: Tailwind CSS v4 (CSS theme variables and responsive container queries)
* **Syntax Highlighting**: Shiki (build-time static HTML tokenization)
* **Search**: `fuse.js`
* **Icons**: `@lucide/svelte`

---

##  Content Library

A curated, AI-assisted set of notes across 19 stacks, with the same small set of
entries per stack so the library grows predictably. Highlights:

### Frontend
* **Angular**: `@for` vs `*ngFor`, `@defer` Deferrable Views, Signals vs RxJS Observables
* **React**: React Compiler Auto-Memoization, Server Components Boundary (RSC), `useEffect` vs DOM Paint Cycle
* **Vue**: Proxy & Reflect Reactivity Trapping, `<script setup>` Compiler Mechanics, `v-memo` DOM Patch Bailout
* **Svelte**: Svelte 5 Runes vs Svelte 4 `let`, Svelte 5 `{#snippet}` vs Slots, No Virtual DOM Architecture
* **Next.js**: App Router Caching Layers, Server Actions RPC Protocol, Streaming SSR with Suspense
* **Also covered**: CSS engine mechanics, JavaScript semantics, browser internals, SolidJS, HTMX, Bun

### Backend
* **Java & Spring Boot**: JVM Stack vs Heap & Escape Analysis, Virtual Threads (Project Loom), Spring Bean Lifecycle & CGLIB Proxies
* **Go (Golang)**: `hchan` Ring Buffer & Mutex Locking, GMP Scheduler & Work Stealing, Slices 3-Word Header & Aliasing
* **Node.js & NestJS**: Event Loop Phases & Microtask Drain, Buffer Memory vs Streams Backpressure, NestJS Dependency Injection Container
* **Python & FastAPI**: CPython GIL vs Asyncio Event Loop, Generator Frame Memory Suspension, FastAPI Pydantic v2 Rust Validation Pipeline
* **Rust**: Borrow Checker & Non-Lexical Lifetimes, Smart Pointers (`Box`, `Rc`, `Arc`), Tokio Work-Stealing Task Scheduler

---

##  Getting Started

### Prerequisites
* Node.js $\ge$ 20.0.0
* `pnpm` $\ge$ 9.0.0

### Installation & Local Development

```bash
# 1. Clone the repository
git clone https://github.com/mmy-lana/under-the-hood.git
cd under-the-hood

# 2. Install dependencies
pnpm install

# 3. Start local development server
pnpm dev

# 4. Open in browser
http://localhost:5173
```

### Production Build & SSG Verification

```bash
# Run type checking
pnpm check

# Build static output to /build
pnpm build

# Preview static build locally
pnpm preview
```

---

## How to Add a New Topic

Adding content requires **zero UI or code configuration**. Simply create a `.json` file under `content/<category>/<subcategory>/<id>.json`:

```json
{
  "id": "my-new-topic",
  "title": "Topic Title",
  "category": "frontend",
  "subcategory": "react",
  "versionContext": "React 19+",
  "lastUpdated": "2026-08-29",
  "tags": ["react", "performance", "dom"],
  "prerequisites": ["Basic understanding of X"],
  "progressiveExplaining": {
    "eli5": "Real-world physical metaphor without any technical jargon.",
    "junior": "Practical API walkthrough and clean modern code.",
    "senior": "Architectural trade-offs, re-renders, and lifecycle bounds.",
    "underTheHood": "Low-level engine execution, AST transforms, memory, and scheduler mechanics."
  },
  "rosettaStone": {
    "react": "// React syntax",
    "vue": "// Vue syntax",
    "angular": "// Angular syntax",
    "svelte": "// Svelte syntax"
  },
  "codeComparison": {
    "title": "Legacy vs Modern Pattern",
    "summary": "Short explanation of the difference.",
    "legacyOrBad": {
      "label": "Legacy Pattern",
      "snippet": "// OLD: ...",
      "fullFile": {
        "filename": "old-file.ts",
        "language": "typescript",
        "code": "// Complete legacy code with inline // OLD comment markers"
      }
    },
    "modernOrGood": {
      "label": "Modern Pattern",
      "snippet": "// NEW: ...",
      "fullFile": {
        "filename": "modern-file.ts",
        "language": "typescript",
        "code": "// Complete modern code with inline // KEY CHANGE comment markers"
      }
    }
  },
  "interviewGotchas": [
    {
      "question": "First tricky interview question?",
      "contextIntro": "Why interviewers ask this and the real-world scenario.",
      "detailedAnswer": "Deep mechanical explanation.",
      "trapWarning": "The common naive mistake candidates make."
    },
    {
      "question": "Second tricky interview question?",
      "contextIntro": "Why interviewers ask this and the real-world scenario.",
      "detailedAnswer": "Deep mechanical explanation.",
      "trapWarning": "The common naive mistake candidates make."
    }
  ]
}
```

On build, the static builder automatically ingests, validates, syntax-highlights, indexes for search, and generates the route.

---

## Future Roadmap & Considerations

Ideas and features planned for future releases:

* [ ] **Reading Progress Bar**: A subtle 2px accent line at the top of the header indicating scroll progress.
* [ ] **Power-User Keyboard Shortcuts**:
  * `J` / `K` $\rightarrow$ Navigate to Previous / Next topic.
  * `1`, `2`, `3`, `4` $\rightarrow$ Quickly jump between reading depths (`ELI5`, `Junior`, `Senior`, `Under The Hood`).
* [ ] **Print / PDF Cheat Sheet Export**: Optimized `@media print` stylesheets to export any article into a 1-page PDF study sheet.
* [ ] **Additional Framework Expansions**:
  * Frontend: SolidJS, Qwik, HTMX, Astro Islands.
  * Backend: Kotlin / Ktor, Bun runtime, Elixir / Phoenix LiveView, Rust Axum.
* [ ] **Interactive Visual Memory / DOM Flowcharts**: Lightweight SVG / ASCII interactive diagram cards showing memory pointer changes and DOM tree operations.
* [ ] **Interview Quiz Mode**: Interactive flashcard mode quizzing candidates on the gotchas before revealing the mechanical answer.

---

## License

Distributed under the MIT License. See `LICENSE` for more information.

Third-party software bundled into the built site is listed in [`NOTICE`](static/NOTICE) (also served at `/NOTICE` and linked from the site footer).

See [`SECURITY.md`](SECURITY.md) for private vulnerability reporting and [`CONTRIBUTING.md`](CONTRIBUTING.md) for development setup and the content schema.

---

**Under The Hood** — Crafted with ❤️ by [mmy-lana](https://mmylana.my.id)
