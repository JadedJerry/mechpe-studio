# Contributing to MechPE Bench

## Git Branching & Commit Conventions

- **`main`** is always buildable and passes `npm run typecheck` and `npm run test:run`.
- Develop features on short-lived branches:
  - `feat/<scope>` — new functionality
  - `content/<exam-topic>` — new parameterized engineering problem templates or reference formulas
  - `fix/<scope>` — bug fixes or engineering formula corrections
  - `docs/<scope>` — documentation updates
- Use **Conventional Commits** (`type(scope): summary`), validated automatically by `.githooks/commit-msg`.
- Activate local hooks once per clone:
  ```bash
  git config core.hooksPath .githooks
  ```

## Authoring New Parameterized Problems

1. Map the template to its exact **October 2025 NCEES Exam ID, Knowledge Area, and Subtopic** in `src/data/nceesTaxonomy.ts`.
2. Author 100% original engineering problems—never copy copyrighted NCEES or commercial exam text.
3. Use descriptive variable symbols (e.g., `F_load`, `D_pipe`, `CFM`) that do not shadow single-letter SI units (`m`, `s`, `g`, `N`, `W`, `J`, `K`).
4. Compute all intermediate guided checkpoint answers and the final expected value dynamically through `evaluateWorksheet()` in `src/engine/calculator.ts`.
5. Run `npm run test:run` so `src/problems/__tests__/problems.test.ts` validates your new template across multiple random seeds.
