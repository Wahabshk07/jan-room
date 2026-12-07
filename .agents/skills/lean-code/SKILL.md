---
name: lean-code
description: Apply the user's strict minimal-code rule to every change in Jam Room.
---

# Lean Code Rule

The user's explicit rule: **if 5 lines can do the work, do not write extra code to do it.**

## Required behavior
- Write the smallest clear implementation that fully satisfies the requirement.
- Prefer existing language, framework, and project primitives over custom helpers, wrappers, classes, or dependencies.
- Do not add an abstraction used only once unless it removes real complexity or protects a meaningful boundary.
- Do not duplicate validation, state, configuration, or error handling already enforced at a trusted boundary.
- Do not add comments that merely restate the code; explain only non-obvious decisions and constraints.
- Do not add speculative extensibility, generic frameworks, unnecessary options, or boilerplate.
- Reuse existing project patterns and dependencies; avoid adding a package for a task already handled by the platform.
- Keep functions and files focused. Split code only when it improves cohesion, reuse, or testability—not to satisfy arbitrary line-count aesthetics.
- Tests must be concise but must still cover behavior, security boundaries, and regressions. Never remove meaningful tests just to reduce line count.

## Decision check before every change
1. What is the smallest correct implementation?
2. Does this code already exist elsewhere?
3. Can built-in APIs or an existing project utility replace new code?
4. Am I validating the same input twice at the same trust boundary?
5. Is every new line necessary for correctness, security, or maintainability?

If a five-line solution is sufficient, use five lines. Do not inflate code to look sophisticated. Correctness, security, readability, and tests take priority over minimizing line count at any cost.
