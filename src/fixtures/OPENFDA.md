# Public FDA snapshot

`openfdaSnapshot.json` is a small, curated snapshot of public openFDA records. It is checked in so the demo works with no network and no API key. It is **not live data**.

Retrieved: 2026-12-21.

## Why these records

The demo change is a supplier change for microcrystalline cellulose in a generic metformin ER 500 mg product. The snapshot includes three records that explicitly name that material or product:

| Record | Source | Why it is included |
|---|---|---|
| `D-0350-2023` | openFDA drug enforcement | Microcrystalline cellulose (Avicel PH-102) excipient recall for out-of-specification conductivity. |
| `D-1331-2020` | openFDA drug enforcement | Metformin hydrochloride extended-release 500 mg recall for NDMA above the acceptable intake level. |
| `SHORTAGE-0378-6002-91` | openFDA drug shortages | Metformin hydrochloride extended-release 500 mg product listed as To Be Discontinued. |

The snapshot intentionally excludes unrelated records and does not use MAUDE. A public recall or shortage is not proof that this change caused or will cause the same outcome.

## Exact queries

Run these commands to re-check the source records:

```bash
curl -s 'https://api.fda.gov/drug/enforcement.json?search=recall_number:%22D-0350-2023%22&limit=1' | jq '.results[0]'

curl -s 'https://api.fda.gov/drug/enforcement.json?search=recall_number:%22D-1331-2020%22&limit=1' | jq '.results[0]'

curl -s 'https://api.fda.gov/drug/shortages.json?search=package_ndc:%220378-6002-91%22&limit=1' | jq '.results[0]'
```

No API key is required for these public endpoints. openFDA asks for a key only at higher request rates.

## What is preserved

Each record keeps:

- Record identifier.
- Source endpoint and exact query.
- Official source URL.
- Retrieval date per record.
- Publication date.
- Recall or shortage reason.
- Product description.
- Company.
- Status and classification where available.

The JSON also keeps the snapshot retrieval date and the disclaimer in `meta`.

The three records were checked against their official openFDA endpoints on 2026-12-21. The preserved source values include the recall classification, report date, termination date, product description and reason. For the shortage record, the source identifier is the package NDC `0378-6002-91`; the app uses `SHORTAGE-0378-6002-91` as a stable display ID and validates the URL against the NDC.

## Validation

`src/engine/evidence.ts` validates every record before matching:

- Required strings must be non-empty.
- The URL must be an official `https://api.fda.gov/` endpoint for the declared source and must contain the source identifier.
- Dates must be ISO `YYYY-MM-DD`.
- `matchTerms` must contain at least one field with terms of three characters or more.
- Provenance must include `source: openFDA`, endpoint, query and retrieval date.
- Suggested categories must use the allowed values.

`src/forge/evidence.ts` validates snapshot metadata too. It rejects malformed records with an explicit warning, checks `meta.notLive`, and compares the declared record count with the usable record count. Warnings appear in the panel, draft and Rovo payload. The Jira analysis and risk score are unchanged.

## Matching rules

Matching is implemented in `src/engine/evidence.ts`:

- Text is lowercased, normalized, punctuation is removed, and whitespace is collapsed.
- Number-letter boundaries are split, so `500mg` and `500 mg` normalize the same way.
- A term must match as a whole phrase, not a substring. `Metforminx` does not match `metformin`.
- Conservative aliases cover common variations: `microcrystalline cellulose`, `Avicel`, `Avicel PH-102`; `metformin hydrochloride`, `metformin HCl`; and `metformin ER`, `metformin extended release`, `metformin hydrochloride extended release`.
- Product and ingredient matches carry more weight than a company-only match.
- Two or more matched field types produce `high` confidence. A product or ingredient match alone produces `medium`. A company-only match produces `low` and is capped at `low` relevance.
- Each result records the exact Jira key, summary, field, configured term and matched term.
- Historical changes, CAPAs and deviations are excluded from product matching. Only the current change and its directly linked records at depth 1 are used.
- Suggested review areas are display-only. They are not assessments and do not affect coverage or risk.
- Matching is deterministic and runs locally. No external call happens at runtime.

## Refresh procedure

1. Run the queries above.
2. Update the relevant fields in `openfdaSnapshot.json`.
3. Update `meta.retrievedAt` and each record's `provenance.retrievedAt`.
4. Run `npm test` and `npm run typecheck`.
5. Confirm the panel shows no snapshot warnings. If it does, fix the rejected record instead of hiding the warning.
6. Keep the set small and reviewable. Do not add patient-level or non-public data.

## License and attribution

openFDA data is public. See https://open.fda.gov/license/ for the current terms. The app shows the source URL and record identifier so a reviewer can inspect the original record.
