# Publication Package — "Build Real Web Apps With Claude Code"

Companion artifacts for the blog post `apps/web/src/content/blog/build-web-apps-with-claude-code.ts` (live at `/blog/build-web-apps-with-claude-code`). Everything here lives outside the `BlogPost` schema (SEO, social, distribution, visuals) so the article file stays clean.

- **Slug:** `build-web-apps-with-claude-code`
- **Word count:** ~4,600 (target range 3,000–5,000) · **Reading time:** 19 min
- **Primary audience:** non-developers — founders, PMs, designers, ops, students

---

## 1. SEO block

**Title (H1):** Build Real Web Apps With Claude Code — Even If You've Never Written a Line of Code

**Meta description (~155 chars):**
> You don't need to learn syntax to build a real web app. Here's how non-coders use Claude Code to plan, build, test, and ship software — honestly, limits included.

**URL slug:** `build-web-apps-with-claude-code`

**Primary keywords:** Claude Code · build apps without coding · AI coding assistant
**Secondary:** build web apps with Claude · Claude Code tutorial · AI software development · no-code vs AI coding · AI programming assistant · create websites using AI
**Long-tail:** how to build a web app without knowing how to code · Claude Code for non-programmers · is Claude Code good for beginners · build an expense tracker with AI · AI pair programming for beginners

**On-page placement (already woven into the draft):** primary keywords appear in the H1/subtitle, the hero's first ~100 words, several section headings ("Why Software Development Is Changing", "How Claude Code Works", "Where Claude Code Struggles"), the FAQ, and the conclusion. No stuffing — density stays natural.

**Suggested FAQ schema (JSON-LD)** — if/when the blog route gains a Server Component with metadata, emit `FAQPage` structured data from the 9 Q&As in the article's FAQ section. Not wired today (client-rendered, auth-gated app); listed here for when SEO plumbing is added.

**Title A/B alternatives** (the other 9 from planning, ready to swap):
1. You Don't Have to Learn to Code. You Have to Learn to Manage One.
2. The Non-Coder's Guide to Building Web Apps With Claude Code
3. From Idea to Live App: Building Software With Claude Code When You Can't Code
4. Claude Code for the Rest of Us: Ship a Real Web App Without Programming
5. Stop Writing Code. Start Directing It. A Claude Code Guide for Non-Developers
6. How a Non-Programmer Can Build (and Ship) a Real Web App With Claude Code
7. Managing an AI Engineer: Building Web Apps With Claude Code, Honestly
8. Zero to Shipped: A 4-Week Plan to Build Web Apps With Claude Code
9. What Claude Code Actually Is — and How Non-Coders Build Real Apps With It

---

## 2. Hero image brief

A calm, editorial split-scene illustration:
- **Left:** a non-technical person at a laptop, sketching an app idea on a sticky note.
- **Right:** that sketch resolving into a clean expense-tracker UI (form + list + a small bar chart).
- **Connector:** a thread of chat bubbles between the two halves — the "conversation, not code" thesis made visual.
- **Style:** Cortex palette (indigo `#4f46e5` on zinc), Geist-like type, generous whitespace, subtle grid, light + dark variants.

**Alt concept (strong for social/OG):** a simple org chart — one **human** box points to an **"AI engineer"** box, which fans out into four cards: *Plan · Edit · Test · Deploy.* Reinforces "you manage an engineer." Clean enough to double as the OpenGraph card.

---

## 3. Suggested diagrams

1. **"You manage an engineer" org chart** — Human → AI Engineer → {Plan, Edit, Run, Test, Deploy}. Anchors the mindset section.
2. **The build loop** — a circle: *Describe → Plan → Review → Build → Test → Ship → (feedback) → Describe.* Pairs with "How Claude Code Works" and the prompting section.
3. **The bottleneck shift** — two stacked bars. Traditional: a thick "translate idea → syntax" layer at the bottom. AI-assisted: that layer greyed out/removed, "clear thinking & judgment" rising to the top. Pairs with "Why Software Development Is Changing."
4. **4-week roadmap timeline** — a horizontal track, Week 1→4, one milestone label each (Get comfortable · Build something real · Make it good & safe · Iterate & level up). Mirrors the final checklist.

---

## 4. Pull quotes

- "The bottleneck was never ideas. It was translation. Remove the translation tax, and a lot more people get to build."
- "You are no longer a typist. You are a manager."
- "A good bug report is half the fix."
- "It can be completely certain and completely wrong. That's the one failure mode to internalize."
- "The future isn't fewer builders. It's more of them — with the boring translation layer finally handled."

---

## 5. Social snippets (short, platform-agnostic)

- "You don't need to learn to code. You need to learn to manage one. A field guide for non-coders building real web apps with Claude Code 👇"
- "No-code has a ceiling. Claude Code hands you the real thing — and the responsibility that comes with it. Here's how to start, honestly."
- "We built a working expense tracker without writing code — and we're honest about where AI still needs a human. New on Cortex."
- "Plan first. Review always. Commit often. Ship small. The habits that separate people who *play* with AI from people who *ship* with it."

---

## 6. LinkedIn post

> A founder I know can't code. Last month she needed an internal expense tool. Agencies quoted four figures and three weeks. She described what she wanted to Claude Code and her team was using it by Sunday night.
>
> That story is becoming ordinary — and it's not because the app was impressive (it was a boring expense tracker). It's because the *way* software gets built has quietly changed.
>
> I wrote a no-hype guide for the people this shift matters most to: founders, PMs, designers, ops leads, students — anyone with an idea stuck behind "but I can't build it."
>
> A few things it covers:
> • What Claude Code actually is (and how it differs from ChatGPT, IDEs, and no-code)
> • The real mindset shift: you're not writing code, you're *managing an engineer*
> • A full walkthrough — building an expense tracker from idea to deployed app
> • How to prompt well (bad prompt vs good prompt, side by side)
> • An honest look at where AI still struggles — architecture, security, scale, edge cases
> • A realistic 4-week roadmap from zero to shipped
>
> The honest part matters most. AI-assisted development is real and genuinely accessible — and it has hard limits. Pretending otherwise sets people up to fail.
>
> If you've been on the fence about building something, this is your nudge. Link in comments.
>
> #ClaudeCode #AI #NoCode #BuildInPublic #ProductManagement

---

## 7. X / Twitter thread

1/ You don't have to learn to code anymore.

You have to learn to *manage* one.

A thread for non-coders on building real web apps with Claude Code — honestly, limits included 🧵

2/ First, kill the confusion.

Chat AI (ChatGPT, Claude in a browser) = a consultant on the phone. Hands you text to copy-paste.

Claude Code = a contractor who shows up with tools. It reads, writes, runs, and tests real files in your project.

3/ The mental unlock:

You're not a typist. You're a manager.

Picture a brilliant intern — absurdly fast, read everything, never tired — who takes you completely literally and has no idea what your business is.

Your job: context, clear tasks, review, feedback.

4/ Why now?

For 50 years the tax on building software was *translation* — turning ideas into exact syntax.

When AI handles the translation, the bottleneck moves up: to clear thinking and judgment.

Skills a lot of non-coders already have.

5/ Proof it's real: an expense tracker, start to finish.

Idea → requirements → ask for a PLAN (not code) → UI → database → login → tests → deploy → iterate.

Each step is one small, reviewable request. Not one giant prompt.

6/ Prompting = clear communication, not magic words.

❌ "make it better"
✅ "move the total to the top, make it larger, label it 'Spent this month'"

The AI can't read your taste. Describe it.

7/ The honest part (the one hype threads skip):

Claude Code struggles with big legacy codebases, system architecture, security threat models, scale, and weird business-logic edge cases.

For money/health/legal/personal data: a human reviews before you ship. Non-negotiable.

8/ This is NOT "AI replaces developers."

It's the job moving up — from typing syntax to shaping intent, judging quality, owning architecture.

More people get to build. Taste and judgment get *more* valuable.

9/ Want to actually start?

Week 1: build a throwaway to-do app, learn the loop.
Week 2: build something real + a database + login.
Week 3: tests, secrets, deploy.
Week 4: iterate on real feedback.

One month. A few hours a week.

10/ You don't need permission or a CS degree. You need an idea and the willingness to direct one very fast, very literal engineer.

Full guide (with the expense-tracker walkthrough + prompt cheatsheet) on Cortex 👇
[link]

---

## 8. Newsletter summary

**Subject line options:**
- "You don't have to learn to code. You have to learn to manage one."
- "Build a real web app this month — no coding required (honestly)"
- "The non-coder's guide to Claude Code"

**Body (~120 words):**
> Most "build apps with AI" content is either hype or homework. This one is neither. Our new guide walks non-developers — founders, PMs, designers, ops, students — through building a real web app with Claude Code, using an expense tracker as the running example: idea → plan → UI → database → login → tests → deploy → iterate.
>
> The throughline is a mindset shift: you're not writing code, you're *managing an engineer*. We cover how to prompt well (with a bad-vs-good cheatsheet), a best-practices checklist you can tick off, and — importantly — an honest map of where AI still struggles and where you need a human.
>
> It ends with a realistic 4-week roadmap from zero to shipped. **[Read it →]**

---

## 9. Internal linking suggestions (Cortex)

Outbound from this post (some already referenced in the conclusion):
- **AI roadmap** (`src/content/roadmaps/ai.ts`) — "explore the Cortex AI roadmap to go deeper." Natural next step for readers who want structured learning.
- **The Production AI Agent Playbook** (`/blog/ai-agent-playbook`) — "when you're ready to think about AI systems seriously." Already linked in the conclusion and FAQ; the two posts bookend beginner → advanced.
- **AI Agents / LangGraph / CrewAI roadmaps** (`src/content/roadmaps/ai-agents.ts`, `langgraph.ts`, `crewai.ts`) — for readers curious about the "multi-agent workflows" mentioned in the future section.
- **Project catalog** (`src/content/projects/`) — link the expense-tracker walkthrough to any hands-on build specs as practice projects.
- **12 Week Year goals** (twelve-week feature) — tie the 4-week roadmap into the app's own goal-tracking as a "make this a goal" CTA.

Inbound to this post (add links from):
- The **AI roadmap's** earliest/intro nodes → this as the "start here if you don't code yet" on-ramp.
- The **AI Agent Playbook** intro → this post as the gentler prerequisite.
- Any **/learnings** or homepage surface featuring beginner content.

---

## 10. Suggested follow-up posts

1. **"Prompting for Non-Coders: A Field Guide"** — expand section-10/11 into a standalone: context-setting, decomposition, review rituals, catching hallucinations, prompt patterns you can reuse.
2. **"From Weekend Project to Real Users"** — the next stage: backups, monitoring, cost control, when to bring in a developer, how to hand off.
3. **"No-Code vs. Claude Code: How to Choose"** — an honest decision guide (Bubble/Webflow/Airtable vs. AI-assisted real code), with a decision matrix in the `table` section style.
4. **"How to Read an AI's Plan (Like an Engineering Manager)"** — teach the review skill directly: what a good plan looks like, red flags, the questions to ask before approving.
5. **"Security Basics When You Can't Code"** — secrets, authentication, data privacy, and the "get a human review" line — for people shipping their first real app.
6. **"Your Second App: Leveling Up After the Expense Tracker"** — introduce slightly richer concepts (relationships between data, roles/permissions, integrations) through a new build.

---

## Notes / caveats

- **Product accuracy:** the article deliberately avoids specific prices, model names, version numbers, and quantitative limits so it stays accurate as Claude Code evolves. If you want concrete pricing/quickstart steps, add a short, dated "as of <date>" callout rather than baking specifics into the evergreen prose.
- **No image support in the schema:** the hero-image and diagram briefs above are for social/OG use or a future schema extension; the live post renders text-only per Cortex's current `BlogPost` type.
- **SEO is content-only** by decision: technical SEO (Server Component route, `generateMetadata`, OpenGraph, `sitemap.ts`, FAQ JSON-LD) is not wired, consistent with the app being client-rendered and auth-gated today.
