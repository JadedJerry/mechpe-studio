# MechPE Bench

An offline-first, mobile-first Progressive Web App (PWA) with a responsive desktop split-pane workbench for studying the **NCEES Principles and Practice of Engineering (PE) Mechanical** exams.

## Key Capabilities

- **October 2025 NCEES Mechanical Exam Taxonomy:** Instant switching across all three official PE Mechanical CBT exams—**Machine Design & Materials (MDM)**, **Thermal & Fluid Systems (TFS)**, and **HVAC & Refrigeration (HVACR, USCS-enforced)**—plus Knowledge Area and cross-cutting concept filters.
- **Unit-Aware Engineering Calculation Engine:** Line-by-line worksheet evaluation with mechanical USCS & SI units (`psi`, `ksi`, `psf`, `inH2O`, `cfm`, `gpm`, `Btu/hr`, `MBH`, `ton_ref`, `hp`, `lbf`/`lbm`/`g_c`, and offset-safe temperature differences `dF`/`dC`).
- **Hybrid Workbench & Adaptive Scaffolding:** 4-tier Comfort / Scaffolding Slider (*Exam → Assisted → Guided → Coached*) paired with an automatic evaluator that detects common PE unit/factor traps and escalates support after consecutive misses.
- **24 Parameterized Problem Templates + Custom Problem Studio:** Deterministic seeded problem generators across all three exams with parametric SVG schematics, plus custom problem entry and JSON backup/restore.
- **Device-Local PDF Reference & Importer:** Load your personal MyNCEES Reference Handbook or study guide PDFs strictly on your device (never uploaded or committed to Git) with full-text search, topic page bookmarks, auto-scan for problem Givens, and region cropping for diagrams.

## Local Development

```bash
# Install dependencies (bun or npm)
bun install

# Start development server
npm run dev

# Typecheck & run unit tests
npm run typecheck
npm run test:run

# Production PWA build
npm run build
```

## Git Workflow

Local Git hooks live in `.githooks/` and validate TypeScript, Vitest unit tests, and Conventional Commits before commit:

```bash
git config core.hooksPath .githooks
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for branching conventions and adding new parameterized problems.

## Deploying as a Mobile HTTPS PWA

1. **GitHub Pages (ready now):** Enable **Settings → Pages → Source: GitHub Actions** in this repository to deploy via `.github/workflows/deploy-pages.yml`. Open the HTTPS URL on iOS Safari or Android Chrome and choose **Add to Home Screen**.
2. **Future Google Cloud Sync & Cloud Run Hosting:** See [docs/google-cloud-integration.md](docs/google-cloud-integration.md) for plugging in Firestore + Firebase Auth behind the existing `StudyStorageAdapter` interface whenever you choose to enable Google Cloud.
