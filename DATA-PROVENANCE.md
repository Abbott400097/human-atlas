# How to audit a Human Atlas board

Explore and the subject tree organize boards; they do not measure people across disciplines. Each board now separates: who provides the data, which number is compared, who assigned the placement, and which date or version applies. A catalog build date is not a claim that the underlying result is current. Open the numbered source ledger to see which document each row cites. A profile is identification, not proof of a number.

| Board | Original data | What Human Atlas does |
| --- | --- | --- |
| [Chopin 2025](https://www.chopincompetition.pl/en/newsroom/xix-chopin-competition-jury-scores?id=144&type=news) | Official results PDF: p. 4 `Wynik` (cumulative total); p. 5 `Miejsce` (prize). | Stage III: sorts 20 cumulative scores, ties at displayed precision. Final: preserves the jury’s awards, including shared prizes; no assigned rank for non-winners. |
| [IMO 2026](https://www.imo-official.org/results/individual/year/2026/) | Official `Rank` and `Points`. | Displays the top 30 ranks with everyone tied at the cutoff. Both numbers are covered by the same official table. |
| [IChO 2026](https://icho2026.uz/results/rankings.pdf#page=1) | Official `Rank`, `Student Code` and `Total`. | Displays the first 30. Does not reconstruct totals from rounded theory and practical components. |
| [WCA 3×3 average](https://www.worldcubeassociation.org/results/rankings/333/average) | Dated public export; where available a specific competition result. | Displays best averages through rank 25 including ties. Personal profiles are separate links. |
| [F1DB](https://github.com/f1db/f1db/releases) | Release CSV ZIP; `f1db-drivers.csv`, one named career-statistics column per board. | Sorts driver totals, keeping ties. Source release date and import time are different. Driver YAML pages identify drivers, not their totals. |
| Paris or historical Olympic arts | Pinned olympicAthletes data and cited upstream results. | Atlas trial metric, not official personal standings. Gold/silver/bronze weights are 3/2/1, subject to event coverage noted on each board. |

A SHA-256 is listed only for verified source downloads that can be fingerprinted. Compare the full original download (not the browser's HTML wrapper), for example `sha256sum rankings.pdf`. Individual board scope, licenses or required attribution appear with source notes. Source data keeps its own terms; the MIT license licenses this project's code.

Bundled sources can remain authoritative but stale. Do not relabel old snapshots as live. To flag a source or transcription error, open a GitHub issue naming the board, row, original link and correction. Private evidence drafts are not uploaded by the site.
