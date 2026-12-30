# Lumen KPIs

What Lumen measures about itself, and one record of the values for each week.

- `definitions.json`: what each KPI means, how it is calculated, its source,
  its limits, its target, and its owner. `null` means "not set".
- `records/<year>-W<week>.json`: the values of one week (ISO week, UTC).
- `schema/`: the shape of both.

## Commands

```bash
pnpm kpi            # print today's values; saves nothing
pnpm kpi --record   # save this week's record, then commit the new file
```

Both need `gh` with a sign-in, for the CI results. They read `origin/main`, not
the files you have open, and the record names that commit.

## Rules

- **A record is never changed.** A second record for the same week is refused.
- **Missing is not zero.** A value that cannot be read has the status `missing`
  and a reason. `--record` then saves nothing; try again, or use
  `--allow-missing` when the data really does not exist.
- **Each value says how it was found:** `automatic`, `estimated`, or `missing`.
- **Give a KPI a new `version` when its calculation or source changes.** Values
  with different versions are not compared. Do not change old records.
- **Do not fill in past weeks.** Most sources only show the present.
- The CI pass rate covers the last complete week before the record. The other
  values are from the day of the record.

## Add a KPI

Add it to `definitions.json` and add a collector with the same `id` in
`scripts/kpi.mjs`. Reuse a source that exists; do not count the same thing a
second time. A test fails when one of the two is missing.

KPIs with no data yet, such as adoption, are listed in
`docs/remediation-tracker.md` (P2.08).
