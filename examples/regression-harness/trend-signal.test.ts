/**
 * Regression harness: synthetic fixture -> decision function -> assert.
 *
 * This is the layer that catches a wrong agent output before any behavior
 * change ships. The POINT is the structure, not the numbers — the fixture
 * values here are dummies. In production, a suite of deterministic fixtures
 * gates the decision logic; a change that breaks an expected classification
 * fails the suite and never reaches live capital.
 *
 * Redacted: real thresholds and the production fixture values.
 */

// Placeholder decision function — the system under test.
// Real implementation and thresholds are not in this repo.
type Bar = { close: number; fastMA: number; slowMA: number };
type Signal = "FLAT" | "BASE" | "FULL";
declare function detectTrendSignal(bars: Bar[]): Signal;

interface Fixture {
  name: string;
  bars: Bar[];
  expected: Signal;
}

// Dummy fixtures — they illustrate the shape, not the strategy.
const FIXTURES: Fixture[] = [
  {
    name: "FIXTURE-01 flat: price below slow MA",
    bars: [{ close: 100, fastMA: 101, slowMA: 102 }],
    expected: "FLAT",
  },
  {
    name: "FIXTURE-02 base: two-bar reclaim above slow MA",
    bars: [
      { close: 105, fastMA: 104, slowMA: 103 },
      { close: 106, fastMA: 105, slowMA: 103 },
    ],
    expected: "BASE",
  },
  // ... the production suite runs 16 fixtures, covering entry, exit,
  //     and the re-entry filter cases.
];

export function runRegression(): { passed: number; failed: string[] } {
  const failed: string[] = [];
  for (const f of FIXTURES) {
    const got = detectTrendSignal(f.bars);
    if (got !== f.expected) {
      failed.push(`${f.name}: expected ${f.expected}, got ${got}`);
    }
  }
  return { passed: FIXTURES.length - failed.length, failed };
}
