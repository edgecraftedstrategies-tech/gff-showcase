# Decision-to-Outcome Traces

Real records from the live append-only `action_log` + `closed_positions` stores, sanitized. Position identifiers, sizes, price bands, regime-bucket labels, gate/state codenames, and numeric thresholds are masked; timestamps (shown relative), decision verbs, gate structure, policy citations, lifecycle states, and performance ratios are preserved.

The proof is the join: the same position id appears in policy-cited agent decisions **and** in the realized outcome, with decision timestamps preceding the close. Two positions, two distinct lifecycle paths. Both a net-positive and a net-negative case are shown, on purpose — attribution without cherry-picking.

---

## POS-A — single-asset (VOL/STABLE) · out-of-range timestop path

Agent evaluated the position every 4 hours, running a multi-gate decision ladder each cycle.

```
T+12h  LIFECYCLE_EVAL -> REANCHOR (P2)
       state = RANGE_STALL · R = 0.00
       out-of-range timestop gate: NOT FIRED (timer < threshold)
       6 alternative gates evaluated, none fired

T+16h  LIFECYCLE_EVAL -> FLAG (P3)        timer approaching threshold

T+28h  LIFECYCLE_EVAL -> REANCHOR (P2)
       out-of-range timestop gate: FIRED (timer >= threshold)
       cited: lifecycle-policy section RANGE_STALL
       inputs: regime = risk-off · phase = RANGE_STALL · R = 0.00 · IL = elevated
       alternatives checked & not fired:
         TARGET_REACHED · CONVERSION_LOCK · SHOCK_GUARD · STALLED ·
         MAX_HOLD · TREND_REVERSAL

OUTCOME (realized): held 44h -> exited per timestop
       fee APR 11.7%  ·  IL -0.14%  ·  vs-HODL -0.08%  ·  R = 0  ·  data_quality: full
```

A disciplined, slightly net-negative exit — the lifecycle timer cut a position that went out of range and stayed there. The signal isn't the -0.08%; it's that the control fired on schedule, against cited policy, after explicitly clearing six other gates.

---

## POS-B — cross-asset (VOL/VOL) · regime-expansion exit path

A different lifecycle entirely. In a single cycle the agent ran four independent checks — three declining, one firing:

```
T  (single cycle; position had been in range 3 days)
   REGIME_EXIT_EVAL   -> FIRE      regime classification widened beyond deploy band
   BREACH_EVAL        -> NO_FIRE   breach metric below threshold
   RANGE_EVAL         -> NO_FIRE   in range
   LIFECYCLE_DECISION -> WITHDRAW (P1)
        state = Regime-Exit · R = 0.45
        reason: current regime classified several bands wider than the band the
                position was sized for -> width too tight; exit
        cited: lifecycle-policy

OUTCOME (realized): held 68h (3 days) -> regime-expansion exit
       fee APR 15.1%  ·  IL +0.14%  ·  vs-HODL +0.25%  ·  R = 0.45  ·  data_quality: full
```

A net-positive exit driven by **regime detection, not range** — the agent withdrew because the market's volatility regime widened past what the position's width was built for, even though price never left the band.

---

## What the pair proves

- The agent evaluates on a fixed cadence and runs **multiple independent decision gates per cycle**, each with an explicit fire / no-fire reason.
- **Two distinct exit lifecycles** — out-of-range timestop (POS-A) and regime-expansion (POS-B) — both modeled as state machines, not heuristics.
- **Every decision cites the policy** it executed against.
- Outcomes are recorded immutably with full attribution (fees, IL, vs-HODL, R) — net-positive (POS-B) and net-negative (POS-A) alike. No cherry-picking.
- The **decision -> execution -> outcome** chain reconstructs end-to-end from the audit store. The agent didn't just act; the system can show *why*, *under which policy*, and *what happened*.
