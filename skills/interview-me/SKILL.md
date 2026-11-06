---
name: interview-me
description: Extracts what the user actually wants instead of what they think they should want, through a one-question-at-a-time interview (using the agent's structured question tool) until about 95% confidence about the underlying intent. Use when an ask is underspecified ("build me X" without "for whom" or "why now"), when the user says "interview me", "grill me", or "are we sure?", or when you catch yourself silently filling in ambiguous requirements before any plan, spec, or code exists.
---

# Interview Me

## Overview

What people ask for and what they actually want are different things. They ask for "a dashboard" because that is what one asks for, not because a dashboard solves their problem. They say "make it faster" without a number to hit.

The cheapest moment to find this gap is before any plan, spec, or code exists. Once building has started, switching costs are real and the user rationalizes the wrong thing into a "good enough" thing.

This skill closes the gap first. It is stage 1 of the `define-and-plan` chain: `idea-refine` generates variations from an intent, `spec-driven-development` writes requirements down, and this skill comes before both — you ask **one question at a time, with your best guess attached**, until you can predict what the user will say before they say it.

## When to Use

- The ask is missing at least one of: **who** it is for, **why** now, what **success** looks like, what the binding **constraint** is
- The request is conventional rather than specific ("build me X", "make it faster") and you can't unpack the convention without guessing
- You are tempted to start from assumptions you haven't surfaced
- Two reasonable values are in tension (simplicity vs. flexibility, cost vs. speed) and the user hasn't chosen
- The user invokes it: "interview me", "grill me", "before we start, are we sure?", "stress-test my thinking"

**When NOT to use:**

- The ask is unambiguous and self-contained ("rename this variable", "fix this typo")
- The user explicitly asked for speed over verification — note the risk once, then proceed
- Pure information requests and mechanical operations
- You already have ≥95% confidence — re-read the stop condition below before assuming you do

**Non-interactive contexts** (CI, scheduled runs, autonomous loops): do not run this skill. If the ask is underspecified, report that as a blocker instead of guessing.

## The Process

### Step 0: Read before you ask

Look at what is readable first — the repo, existing docs, earlier stage files of this initiative. Every question you can answer by reading is a question you waste the user's attention on. Interview only about intent.

### Step 1: Hypothesize, with a confidence number

Before asking anything, write your current best read of what the user wants in **one sentence**, plus an honest confidence number (0–100%), in the chat:

```
HYPOTHESIS: You want a way to answer "how are we doing?" in standup, and "dashboard" was the convention that came to mind.
CONFIDENCE: ~30% — missing: who it's for, what "metrics" means here, and what success looks like
```

The number forces honesty. If you wrote a high number but can't predict the user's reaction to your next three questions, the number is wrong. Below ~70%, always add the reason on the same line, so the user knows exactly what the interview needs to surface.

### Step 2: Ask one question at a time, with your guess as the first option

Use the agent's structured question tool (Claude Code: `AskUserQuestion`). If there is none, ask in plain text in the same shape.

- **One question per call.** Wait for the answer before composing the next; the third question usually depends on the first answer.
- **Your best guess is the first option, labelled `(Recommended)`,** with the reasoning in its description. The user reacts faster to a concrete guess than they generate an answer from nothing, and a guess commits you to a hypothesis you can be visibly wrong about.
- **Offer 2–4 options** that are genuinely different. Include one that contradicts your guess when that is plausible — it counters the polite user who agrees just to be agreeable.
- **The tool adds a free-text "Other" by itself.** Don't list "something else".
- **Plain language, in the user's language.** Use the language they wrote in, not the language of this skill. Explain unavoidable jargon in half a sentence.
- Questions with no sensible options ("what happened the last time you tried?") go in plain chat.

Why not a batch: the user can't react to hypotheses buried in a list, batches invite skim-reading, and the user's energy for careful thought is finite — spend it one question at a time.

### Step 3: Listen for "want vs. should want"

The most dangerous answers describe what a thoughtful answer *sounds like* rather than what the user wants. Watch for:

- Best-practice talk without specifics ("scalable", "clean architecture", "modern", "robust")
- Deference to convention ("the way most apps do it", "the standard approach")
- "I should probably…", "I think I'm supposed to…", "good practice says…"

When you hear these, ask:

> *"If you didn't have to justify this to anyone, what would you actually want?"*

That one question often does more than the previous five.

### Step 4: Restate intent in the user's own words

When confidence is high, write back what you now think the user wants — 5–8 lines, their words where possible, confirmable line by line:

```
Here's what I now think you want:

- Outcome:      <one line>
- User:         <one line — who benefits>
- Why now:      <one line — what changed>
- Success:      <one line — how we know it worked>
- Constraint:   <one line — the binding limit>
- Out of scope: <one line — what we're explicitly not doing>
```

Then ask for confirmation through the question tool: *Yes / Refine / No*. **"Out of scope" is non-negotiable** — half of misalignment is silent disagreement about what is not being built.

### Step 5: Confirm — an explicit yes, not "whatever you think"

The gate is an explicit yes. These are **not** yes:

- "Whatever you think is best." → delegation; they don't have 95% confidence either. Re-ask with two concrete options.
- "Sounds good." / "Sure, let's go." → ambiguous, often a polite exit. Ask what they'd refine.
- Silence, then "okay let's start." → they gave up on the interview, they didn't converge. Ask whether you missed something.

If they correct you, fold the correction in, restate, and loop until you get an explicit yes.

### The 95% confidence stop

You are done when you can answer yes to:

> *Can I predict the user's reaction to the next three questions I would ask?*

That is a checkable test, not a vibe. It also has a floor: if you've gone several rounds and still can't predict, that is information about the ask. Stop and say so: "I've asked N questions and I still can't predict your reactions. Something foundational is missing — want to step back?"

## Output

A **confirmed statement of intent**: the Step 4 restate plus an explicit yes from Step 5. Nothing downstream may be produced before it exists.

- **Inside the `define-and-plan` chain:** after the yes, write it as the first section ("Confirmed intent") of `00-idea-refine.md` in the initiative folder, and update `STATUS.md`.
- **Standalone:** offer to save it to `docs/intent/<topic>.md`. Save only if the user agrees.

Never save before the yes: the file itself would imply an approval the user didn't give.

## Example

**Without this skill:**

```
User:  build me a dashboard for our metrics
Agent: <starts proposing chart libraries and layouts>
```

The agent has assumed who it is for, which metrics, what "our" means, and what success is. Each assumption is a place the user can later say "that's not what I meant."

**With this skill:**

```
User: build me a dashboard for our metrics

Agent (chat):
HYPOTHESIS: You want a way to answer "how are we doing?" in standup; "dashboard" is just the conventional answer.
CONFIDENCE: ~30% — missing: who it's for, what "metrics" are, what success looks like

Agent (question tool):
Q: When you say "how are we doing?", who is asking?
   1. The engineering team, in standup (Recommended) — "we" usually scopes that way
   2. Just you
   3. Someone up the chain (manager, exec, board)

User: Just me. I keep losing track of which experiments are running.

Agent: Updated read — not a team dashboard at all, a personal experiment tracker.
CONFIDENCE: ~60% — missing: what "early signal" means, and what done looks like.
<next question, one at a time>
```

Two questions in, the real ask turns out to be "a list", not "a dashboard". Different artifact, different scope, different work.

## Interaction with Other Skills

- **`define-and-plan`** runs this skill as stage 1 and stores the result.
- **`idea-refine`** — downstream. If the confirmed intent is "I want X but don't know how to scope it", hand off to generate variations against the now-explicit intent.
- **`spec-driven-development`** — downstream. If the intent is concrete, hand off to write it down.

## Common Rationalizations

| Rationalization | Reality |
|---|---|
| "The ask is clear enough" | If you can't write the desired outcome in one sentence right now, it isn't. Run Step 1 before deciding. |
| "Asking questions wastes their time" | Four to six targeted questions cost minutes. Building the wrong thing costs far more, and the user pays. |
| "I'll figure it out as I build" | Switching costs after code exists are many times what they are now. Discovery during implementation is rework. |
| "They said 'whatever you think', so I'll decide" | That is delegation, not a decision. Re-ask with two concrete options. |
| "I should give them several options to pick from" | Options work when the user knows what they want. They don't yet. Listing options widens the search; asking narrows it. |
| "Attaching my guess is leading them" | Leading is the point — reacting is faster than generating. The risk is sycophancy; counter it by offering an option that contradicts your guess. |
| "I get it now, we've talked enough" | Test it: can you predict their reaction to the next three questions? |
| "They said yes, so we're done" | If the yes followed a vague restate, it is hollow. Restate concretely and re-confirm. |

## Red Flags

- Several questions in one message or one tool call — that is batching, not interviewing
- A question without your hypothesis attached — that is surveying, not committing
- Accepting "whatever you think is best" as a final answer
- A spec, plan, or task list produced before the user confirmed the restate
- "What would be best practice?" instead of "what do you actually want?"
- A sophistication-signaling answer ("scalable", "clean") accepted without probing
- Three rounds with no visible rise in confidence — you're asking the wrong questions; reframe
- A confidence below ~70% with no reason attached
- The intent saved before the user confirmed it
- No "Out of scope" line in the restate
- Asking the user something the repo or docs already answer

## Verification

- [ ] The first turn stated a hypothesis with a confidence number
- [ ] Every confidence below ~70% carried a one-line reason
- [ ] Questions went one at a time, each with your guess as the first option
- [ ] At least one "what would you want if you didn't have to justify it?" probe ran after a convention- or sophistication-signaling answer
- [ ] A restate with Outcome / User / Why now / Success / Constraint / Out of scope was written back
- [ ] The user confirmed it with an explicit yes
- [ ] At the stop point, you could predict reactions to your next three questions
- [ ] Any handoff to a downstream skill was framed in terms of the confirmed intent, not the original vague ask
