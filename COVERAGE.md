# Test coverage

Regenerate this snapshot with the commands in the [README](README.md#tests-and-coverage).

## React frontend

Vitest measures the TypeScript and TSX application sources with V8. The totals include the browser entry point.

| Source | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: |
| **All frontend source** | 87.35% | 82.48% | 84.44% | 90.44% |
| api.ts | 100% | 90% | 100% | 100% |
| App.tsx | 74.57% | 72.72% | 76% | 78.84% |
| calculator.ts | 93.33% | 87.67% | 100% | 94.54% |
| Icon.tsx | 100% | 100% | 100% | 100% |
| main.tsx | 0% | 100% | 100% | 0% |
| useCalculator.ts | 95.23% | 80% | 87.5% | 100% |

## Go backend

Go measures executable statements across all packages, including server startup.

| Package | Covered / total statements | Coverage |
| --- | ---: | ---: |
| **All Go packages** | 85 / 97 | 87.6% |
| calculator/cmd/server | 0 / 12 | 0.0% |
| calculator/internal/api | 55 / 55 | 100.0% |
| calculator/internal/calculate | 30 / 30 | 100.0% |
