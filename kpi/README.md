# Lumen KPIs

What Lumen measures about itself, and one record of the values for each week.

- `definitions.json`: what each KPI means, how it is calculated, its source,
  its evidence, its limits, its target, and its owner. `null` means "not set".
  A target is a percentage for a KPI with a total, such as 76 of 80, because
  the total changes. Otherwise it is a count.
- `records/<year>-W<week>.json`: the values of one week (ISO week, UTC).
- `schema/`: the shape of both.

Storybook shows them on the `Maturity and conformance` page, under "Weekly
KPIs", with the breakdown, the trend, a link to the evidence, and CSV and JSON downloads.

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
- **A total can list its parts.** A KPI with a `breakdown` in `definitions.json`
  saves the size of each part. Records from before 2027 do not have it.
- **Do not fill in past weeks.** Most sources only show the present.
- The CI pass rate covers the last complete week before the record. The other
  values are from the day of the record.

## Add a KPI

Add it to `definitions.json` and add a collector with the same `id` in
`scripts/kpi.mjs`. Reuse a source that exists; do not count the same thing a
second time. A test fails when one of the two is missing.

KPIs with no data yet, such as adoption, are listed in
`docs/remediation-tracker.md` (P2.08).
