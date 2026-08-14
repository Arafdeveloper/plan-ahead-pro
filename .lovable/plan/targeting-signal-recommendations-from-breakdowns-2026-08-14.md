# Targeting Signal Recommendations from Breakdowns

Add a "Targeting Recommendations" card inside the Breakdowns section of the Ads Auditor that reads the already-fetched breakdown rows and tells you, campaign-wise, where to push budget and where you are wasting money.

## What you see

A card directly above the breakdown charts, scoped to the selected campaign (or all campaigns):

- **Winners** — the age bands, gender, placements, platforms, devices and countries with the best ROAS / lowest CPA above a minimum spend threshold. Each line shows: segment, spend, purchases, ROAS, CPA, and share of total purchases.
- **Wastage** — segments burning spend with ROAS below breakeven (or zero purchases above a spend floor). Shows wasted $ per segment and total.
- **Recommended targeting** — a plain-language summary line, e.g. "Target 25-34 + 35-44, Female, on Instagram Reels + Facebook Feed, mobile, in Bangladesh."
- **Projected impact** — if the wasted spend were moved to the winning segments at their observed ROAS: estimated extra revenue, extra purchases, and improved blended ROAS. Shown as "estimate based on current-range data" so it is clearly a projection, not a promise.
- Each recommendation gets a confidence tag (High / Medium / Low) based on how much spend and how many purchases sit behind it.
- EN/BN aware wording follows the existing language toggle.

Ad-set level: the breakdown table stores campaign-level rows only, so ad-set performance is derived from the existing campaign/ad rows already loaded on the Auditor page (spend, purchases, ROAS per ad set) and listed in the same Winners/Wastage format.

## How it works

1. `src/lib/targeting-signals.ts` (new, pure logic, no network)
   - `buildSegments(rows, def)` reuses `aggregateRows` from `ad-breakdowns.ts`.
   - Scoring per segment: ROAS vs campaign blended ROAS, CPA vs blended CPA, purchase share, spend share.
   - Thresholds: a segment needs >= 5% of campaign spend or >= 3 purchases to be rated; otherwise it is "insufficient data".
   - Classify: `winner` (ROAS >= 1.2x blended and purchases >= 3), `waste` (ROAS < 1 or zero purchases with spend >= 5% of total), else `neutral`.
   - `projectImpact(winners, wasted)` — reallocated spend x weighted winner ROAS, minus what that spend currently returns.
   - Returns a typed `TargetingReport` with per-dimension winners, wastage, headline sentence parts and confidence.

2. `src/components/ads/TargetingSignals.tsx` (new)
   - Renders the report: headline recommendation, two columns (Scale / Cut), projected impact strip, confidence badges.
   - Semantic tokens only, works in day/night mode.

3. `src/components/ads/BreakdownSection.tsx`
   - Compute the report from the same `scoped` rows already in memory (gender, age, placement, platform, device, country keys) and render `<TargetingSignals />` above the chart grid.
   - The dimensions used for recommendations are auto-synced even if their chips are off, so the advice is complete regardless of which charts are toggled on.

No database migration, no edge function, no extra AI call — all derived from breakdown data already cached in `ad_breakdown_metrics`.
