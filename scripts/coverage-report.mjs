import { readFile, writeFile } from 'node:fs/promises'
import { basename } from 'node:path'

const project = new URL('../', import.meta.url)
const react = JSON.parse(await readFile(new URL('frontend/coverage/coverage-summary.json', project), 'utf8'))
const goProfile = await readFile(new URL('backend/coverage.out', project), 'utf8')

const packages = new Map()
const goTotal = { covered: 0, total: 0 }
for (const line of goProfile.trim().split(/\r?\n/).slice(1)) {
  const match = line.match(/^(.+)\/[^/]+\.go:[\d.,]+ (\d+) (\d+)$/)
  if (!match) throw new Error('Unrecognized Go coverage record: ' + line)
  const [, name, count, hits] = match
  const size = Number(count)
  const covered = Number(hits) > 0 ? size : 0
  const stats = packages.get(name) ?? { covered: 0, total: 0 }
  stats.covered += covered
  stats.total += size
  packages.set(name, stats)
  goTotal.covered += covered
  goTotal.total += size
}

function goRow(label, { covered, total }) {
  return `| ${label} | ${covered} / ${total} | ${(100 * covered / total).toFixed(1)}% |`
}

function reactRow(label, stats) {
  const measures = ['statements', 'branches', 'functions', 'lines']
  return '| ' + [label, ...measures.map(key => stats[key].pct + '%')].join(' | ') + ' |'
}

const report = [
  '# Test coverage',
  '',
  'Regenerate this snapshot with the commands in the [README](README.md#tests-and-coverage).',
  '',
  '## React frontend',
  '',
  'Vitest measures the TypeScript and TSX application sources with V8. The totals include the browser entry point.',
  '',
  '| Source | Statements | Branches | Functions | Lines |',
  '| --- | ---: | ---: | ---: | ---: |',
  reactRow('**All frontend source**', react.total),
  ...Object.entries(react).filter(([key]) => key !== 'total')
    .map(([key, stats]) => [basename(key.replaceAll('\\', '/')), stats])
    .sort(([a], [b]) => a.localeCompare(b, 'en'))
    .map(([name, stats]) => reactRow(name, stats)),
  '',
  '## Go backend',
  '',
  'Go measures executable statements across all packages, including server startup.',
  '',
  '| Package | Covered / total statements | Coverage |',
  '| --- | ---: | ---: |',
  goRow('**All Go packages**', goTotal),
  ...[...packages].sort(([a], [b]) => a.localeCompare(b, 'en')).map(([name, stats]) => goRow(name, stats)),
  '',
]
await writeFile(new URL('COVERAGE.md', project), report.join('\n'))
console.log('Updated COVERAGE.md')
