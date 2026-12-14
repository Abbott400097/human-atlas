# Human Atlas / 人类名人堂

A bilingual public atlas of documented human achievement. A searchable taxonomy is not a ranking. Human Atlas distinguishes measured standings, official prizes and work credits. No universal score, fabricated placement, or anonymous popularity voting.

[Open the public atlas](https://human-atlas-world.bingxi424286.chatgpt.site/) · [GitHub Pages](https://abbott400097.github.io/human-atlas/) · [榜单口径 / Board rules](BOARD-RULES.md) · [数据出处 / Data provenance](DATA-PROVENANCE.md)

## Run
The deployed static site lives in dist/. Rebuild with Python 3 (standard library only):
  1. Run sh scripts/fetch-data.sh.
  2. Run python3 scripts/build.py.
  3. Serve dist with any static HTTP server. For local development, python3 -m http.server 8080 --directory dist.
  4. Run `node --check dist/app.js` and `node --test tests/*.test.mjs`.

The browser uses bundled snapshots. Raw archives belong in ignored `data/`; checked-in editorial records in `snapshots/editorial-records.json` and `snapshots/curated-provenance.json` are included by both the merge and full build.

## Protocol
The browser checks Lichess on board open and every two minutes while visible. A build-time snapshot is the fallback. This is not an unattended server ingestion service. Nobel Prize pages display award history, not rankings. External boards link to the authority's result without claiming the list has been imported. The majority of entries are unranked directory entries, not estimates of who is best. The evidence intake saves a draft locally and exports JSON. It does not transmit it or make it public.

To establish a new board, publish the domain definition, eligible population, measurement window, eligibility/verification policy, scoring and tie rules, source license, snapshot time, correction process and sample result. For each evidence item include a stable identity or deliberate public alias, source, contribution, attribution to individual or team, timestamp, and review status. Never include nonpublic contact data. Independent scoring rules should be separately versioned.

The next missing pieces are a permissions-managed shared review queue, versioned evidence history, correction and opt-out process, and automated imports with provenance across independent domains. Do not silently promote a pending entry to ranked.

## Licensing
The original source code is MIT. That license does not apply to third-party data. Occupational data is from the O*NET 31.0 Database by the U.S. Department of Labor, Employment and Training Administration, under CC BY 4.0. This project selects titles and definitions and maps them to its own domains, without implying endorsement. Chess facts and award history come from Lichess and the Nobel Prize API. Official external sources retain their respective rights and display terms. The repository includes attributed, derived snapshots and limited editorial records, not a blanket license to reuse source data, full archives, or media.

## GitHub Pages
For a project site in a new GitHub repository, select Settings → Pages → Build and deployment → GitHub Actions. On pushes to main, the workflow publishes the checked-in validated snapshot. Manual runs and the six-hour schedule fetch configured feeds and publish a rebuilt snapshot. WCA, Olympic and award records remain dated snapshots until explicitly re-imported; a failed refresh leaves the previous deployment intact. GitHub scheduled runs may be delayed; the website displays the dataset's own timestamps. No deploy token, private Site ID, credentials, private browser storage or personal files belong in the repository.

## Recompute the ranking
Run node scripts/rank.mjs path/to/current.json path/to/previous.json to reproduce the score, rank, tie and movement explanation for a numeric board. The prior argument is optional. It must use the same rule signature and predate the current snapshot. Run node --test tests/*.test.mjs for regression tests.

## External ranking snapshots
The source-specific importers define what a ranking means. F1DB data is CC BY 4.0; this site reorders selected competition statistics. The MoMA collection dataset is CC0; accession counts describe one institution, not artistic merit. Stack Exchange reputation is platform participation, not professional credentials; profile attribution is retained and no post content is copied. See the board page for the source and timestamp.
