# Placid Relay

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/Tengbeh/placid-relay/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/Tengbeh/placid-relay/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

**Discover what comes next in DeFi.** Placid Relay is an offline-first protocol discovery and token-launch research terminal. It screens the complete sealed make.fun snapshot, adds a separately dated metadata enrichment, distinguishes record leads from evidence-backed references and exclusions, and gives eligible leads category-specific research workflows.

> A no-token-record lead is not proof of token absence. Placid Relay currently verifies **zero tokenless protocols**. A lead is a research queue item, never an airdrop promise or investment recommendation.

## Screenshots

| Ranked radar | Protocol research detail | Filtered radar |
| --- | --- | --- |
| ![Ranked radar](screenshots/01-board.png) | ![Protocol detail](screenshots/02-protocol-detail.png) | ![Filtered radar](screenshots/03-filtered-view.png) |

## What is included

- All **758** sealed snapshot records remain available in the explorer. The official **40/40** watchlist is preserved in the ranked board, including separately labeled reference and exclusion rows.
- **175** records pass the conservative no-token-record screen after checking the later directory enrichment and available relationship clues. None is independently verified tokenless. This screen is not proof of independence. Primary research removes Mezo Earn, the Bitlayer YBTC family, and BitFi Basis from independent launch leads; Curvance remains a reference row because its current documentation conflicts with its dated terms.
- Seven evidence-gated token ontology states: verified tokenless, native traded, wrapped/bridged, liquid-staking/restaking, governance, uncertain, and insufficient evidence. Lexical/category clues produce review flags, not verified token relationships. Dated primary documentation distinguishes dTAO Alpha tokens, Lido's LDO governance token plus stETH/wstETH relationships, Coinbase cbETH and WBTC as issuer-described derivatives, Plume Vaults share assets, USDD as a tokenized stablecoin product, and Lightning Network as Bitcoin infrastructure. These are scoped findings, not exhaustive audits.
- POIS is an observable-data opportunity proxy: snapshot TVL scale (40%), source-recorded tracking tenure (20%), one seven-day TVL movement observation (20%), and recorded network breadth (20%). Adoption, operational maturity, revenue, funding, ecosystem growth and launch plausibility remain unknown. Evidence confidence is separate from the raw opportunity score and applied once as a visible confidence adjustment.
- Category-matched `snapshot.mcap_usd / snapshot.tvl_usd` peer cohorts show paired peer slugs and ratios, duplicate-token/rename exclusions and sample size. These are circulating market-cap references, not FDV or enterprise value. Sparse cohorts use labeled low-confidence TVL sensitivities. Scenario bands are not statistical confidence intervals; no individual rewards or aggregate opportunity total is presented.
- The deterministic `valuation-diagnostic.json` reports leave-one-token-family-out errors for observed snapshot market-cap ratios and a same-heldout global-median baseline, including coverage and errors where category matching underperforms.
- Category-specific plans include lender/borrower, exchange, vault, allocator, curator, RWA, infrastructure, payment, staking and stablecoin workflows. The plans separate free research from optional higher-risk activity. No active quest, testnet or reward is claimed.
- Multi-select chain, category and token-classification filters; POIS min/max, source confidence, TVL, scenario value, risk and accessibility filters; ascending/descending sorting; local favorites and preferences; filtered JSON and formula-safe CSV exports.
- Search and detail views cover all 758 snapshot records. The planner stores task progress, local notes and user-entered cost assumptions in browser storage.
- Seven charts are computed from candidate lead rows. The dashboard uses no remote fonts, CDN, logos or runtime API calls.

## Research and data provenance

`input/snapshot.json.gz` is a lossless gzip of the exact sealed competition dataset: 758 protocols, 40 watchlist slugs and snapshot date **2026-11-14**. Decompression reproduces the original bytes and SHA-256 recorded in `input/README.md`. Values and identifiers are not replaced with live measurements. The parser preserves the source's `mcap_usd: -1` sentinel in `raw_mcap_usd` and treats it as unknown for analysis.

`research/defillama-enrichment.json.gz` is a lossless compressed research file fetched from the public DefiLlama bulk endpoint `https://api.llama.fi/protocols` on **2026-12-01**. Its recorded SHA-256 identifies the exact raw response. The enrichment matched 755 snapshot slugs; `drakewell`, `marginfi-lst` and `project-0` were not found in that response. It preserves source-reported URL, description, category, chains, current token metadata and prior names. A DefiLlama URL is a source lead, not automatically authenticated as the protocol's official domain. The bulk response did not provide parent-protocol relationships. Current enrichment TVL, market cap and change fields are explicitly excluded and never overwrite snapshot metrics.

`research/watchlist-site-audit.json.gz` records direct HTTP fetches for all **40/40** directory-reported watchlist URLs on **2026-12-01**: 38 returned 2xx/3xx and 2 returned 4xx. Each record separately labels extracted content as usable (29), script/app shell (6), empty (1), or blocked content (4; including two HTTP 4xx and two access-denial pages returned with HTTP 200). It stores status, final URL, page title/heading, a bounded page-text excerpt and exact-body SHA-256. This is only a dated accessibility/content pass: the directory does not authenticate those domains, and successful HTTP status is not a token or protocol audit.

`research/primary-evidence.json.gz` records eleven dated protocol-specific primary-source reviews as of **2026-12-01** with claim-level sources, confidence, limitations and next actions. **Six of 40 mandatory rows have focused primary-source token-role review**; five additional reviews cover non-watchlist token/product records. Other watchlist rows retain unresolved questions. The homepage fetches do not fill that gap, and no negative token claim is inferred from missing research. Current primary-source review includes:

- Bittensor's [dTAO whitepaper](https://www.bittensor.com/dtao-whitepaper) and [emissions documentation](https://www.bittensor.com/docs/concepts/emissions).
- Plume's [vault product](https://www.plume.org/vaults), [PLUME documentation](https://docs.plume.org/plume/tokens/plume-usdplume) and [pETH documentation](https://docs.plume.org/plume/tokens/plume-peth).
- The [Lightning Network project site](https://lightning.network/).
- USDD's [core features](https://docs.usdd.io/introduction/core-features), [deployment addresses](https://docs.usdd.io/developers/deployment-addresses) and [governance overview](https://docs.usdd.io/governance/overview).
- Lido's [DAO governance](https://docs.lido.fi/lido-dao/), [token integration guide](https://docs.lido.fi/guides/lido-tokens-integration-guide/) and [wstETH contract documentation](https://docs.lido.fi/contracts/wsteth/).
- Coinbase's [cbETH product documentation](https://help.coinbase.com/en/exchange/crypto-transfers/cbeth).
- WBTC's [whitepaper](https://www.wbtc.network/whitepaper) and [documentation FAQ](https://docs.wbtc.network/overview/faq).
- Mezo's [MEZO overview](https://mezo.org/docs/users/mezo), [Mezo Earn docs](https://mezo.org/docs/users/mezo-earn/overview/) and [April 2026 participation article](https://mezo.org/blog/getting-started-with-mezo-how-to-lock-vote-and-earn/). These identify MEZO, veMEZO and veBTC roles; pool activity in the article is historical, not a current reward claim.
- Bitlayer's [YBTC family docs](https://docs.bitlayer.org/docs/YBTCFamily/ybtc_family/), [YBTC.B documentation](https://docs.bitlayer.org/docs/YBTCFamily/YBTC.B/introduction/) and [BitVM bridge discontinuation notice](https://blog.bitlayer.org/bitvm-bridge-service-discontinuation/). The notice is dated May 2026 and concerns YBTC separately from YBTC.B; this project does not recommend bridge use or verify present redemption/backing.
- Curvance's [terms](https://www.curvance.com/terms-of-use), [CVE utility docs](https://docs.curvance.com/app/cve-token/token-utility.md), [Monad contract registry](https://docs.curvance.com/app/protocol-overview/monad-contract-addresses.md) and [bug-bounty scope](https://docs.curvance.com/app/security/bug-bounty-and-audits.md). The CVE documentation conflicts in time/scope with terms effective 22 November 2025; current issuance and independent trading remain unresolved. The bounty page defines a limited contribution route, not a promised reward.
- BitFi's [Kraken BFI listing announcement](https://blog.kraken.com/product/asset-listings/bfi-is-available-for-trading), [BFI claim page](https://www.bitfi.one/claim), [official homepage](https://www.bitfi.one/), [bfBTC docs](https://docs.bitfi.one/bitfis-cedefi/defi/bfbtc), [bfUSD docs](https://docs.bitfi.one/bitfis-cedefi/defi/bfusd) and [points documentation](https://docs.bitfi.one/points-program/overview). Kraken dated BFI trading live on 20 November 2026, after the snapshot. BitFi distinguishes BFI from bfUSD and bfBTC products. The claim and points pages are evidence only; no wallet was connected and no personal eligibility was inferred. Product backing, balances and market depth were not verified.

The static dashboard displays URLs as copyable text; it does not turn an unverified URL into a clickable wallet destination.

## Ranking and opportunity score

The board sorts descending by integer base-case scenario proxy (`implied_value_usd`); POIS is a separate 0–100 score. POIS weights are TVL scale 40%, observed source tracking tenure 20%, a single seven-day TVL movement 20%, and recorded network breadth 20%. Tracking tenure is not protocol age; the seven-day movement is not trend or stability; chain count is not user adoption. The separate 0–100 primary-source confidence rating describes only cited claims, not launch probability. Record completeness is a third, independent quantity.

Missing POIS dimensions remain null and available-weight coverage is displayed. Available proxy weights are renormalized to produce the raw score. A separate evidence adjustment multiplies the raw score by `0.75 + 0.25 × evidence_confidence/100`; unknown evidence uses a deliberately conservative 0.75 floor, weak sourced evidence scores above that floor, and well-supported cited claims approach 1.0. Confidence is not counted a second time as a POIS component. Displayed adjusted contributions reconcile to POIS. POIS is not launch probability, expected return or valuation.

## Scenario model limitations

For categories with at least five usable snapshot token families, the sensitivity model compares observed `mcap_usd / tvl_usd`, using category quantiles and a Tukey 1.5×IQR review when at least three observations remain. Shared Gecko IDs are deduplicated, peer slug/ratio pairs are preserved together, and renamed records are conservatively excluded when the later directory reports prior names. The snapshot cannot establish every peer's economic independence, so even matched cohorts remain low-confidence context.

`valuation-diagnostic.json` is a reproducible leave-one-token-family-out audit using known-token records in the sealed snapshot. Eligibility requires positive TVL and circulating market cap plus category, symbol and Gecko ID, with available derivative/parent/rename clues excluded. Each eligible Gecko ID is held out from its category peers; the model's five-peer minimum and existing IQR rule apply to the remaining category families. The comparison is the untrimmed global median ratio from the same remaining families, evaluated on the exact same held-out rows. There are **79 eligible records/families** and **36 held-out families** with at least five category peers (**45.57% coverage**). Category-median prediction median absolute log error is **1.604139** (typical multiplicative error **4.9736×**); the global-median baseline on those same 36 rows is **1.505602** (**4.5069×**). Category matching therefore did not beat the baseline in this sample. This cross-sectional check has no temporal forecasting interpretation; its large errors and limited coverage weaken valuation confidence. The diagnostic was not tuned on these outcomes and does not validate launch timing, FDV or user rewards.

If the sample is too small, conservative/base/bull multiples of 0.05×/0.20×/0.50× TVL are explicit analyst sensitivity assumptions. A clamped seven-day snapshot movement and observed source listing age are deterministic sensitivity factors; missing age is left unadjusted. Scenario ranges are broad sensitivity bands, not statistically calibrated intervals. Fully diluted value, token supply, enterprise value and user-level rewards are unavailable.

## Participation planner

The planner prioritizes read-only documentation review, verification of project domains and contracts, lawful terms/access review, and concrete product research. Workflow type is chosen from the snapshot category plus separately labeled current directory descriptions. Curator and allocator records receive mandate, vault, fees, liquidity, delegation and withdrawal-risk review; payments, staking, stablecoin, RWA and derivatives have their own risk-aware steps.

No snapshot field confirms active quests, testnets, incentives, transaction prices or reward eligibility. Each time range is a planning assumption. User-entered USD amounts are personal budget/cost assumptions, not measured gas costs. Financial actions remain optional and require the user to verify a current official domain, contract, permissions, terms and exit path first. Completing a planner task does not imply eligibility.

## Run and rebuild

Requires Node.js 22.18 or later. Runtime uses Node's standard library and a static browser client.

```sh
npm ci
npm run typecheck
npm run test:model
npm run dashboard:build
node --experimental-strip-types main.ts --input input/snapshot.json.gz --output out
```

The main build expects the three real screenshots in `screenshots/`, validates the board, writes `out/board.json`, `out/data.js`, `out/valuation-diagnostic.json`, the offline dashboard and a dossier. The generated `data.js` is deterministic browser payload from the sealed input and frozen research files; the committed root `data.js` sits beside `dashboard/index.html` so the dashboard opens offline. The snapshot and frozen enrichment/evidence JSON files are losslessly gzip-compressed in the repository; `main.ts` decompresses them using Node's standard library. `research/fetch-enrichment.mjs` is a **build-time live retrieval tool**; do not run it for a deterministic rebuild unless intentionally replacing the frozen enrichment and documenting the new date/hash.

Open `dashboard/index.html` directly for the committed offline dashboard. The adjacent `data.js` contains the precomputed static dataset. There is no wallet connection or runtime network access.

Browser regression QA (requires a Chromium binary; set `CHROMIUM_PATH` if it is not auto-discovered):

```sh
npm run qa:browser
```

Competition checks and transcript packaging use the official kit from the extracted starter directory. Set `MAKEFUN_KIT` to that directory and pass the true session bundle:

```sh
node cli/makefun.mjs check --kit "$MAKEFUN_KIT" --repo . --transcripts "$TRANSCRIPTS"
```

## Architecture

- `main.ts`: strict snapshot and enrichment validation, deterministic board build, board checks, static asset copy and dossier generation through the unchanged official vendor utility.
- `lib/model.ts`: validation, seven-state ontology, evidence-aware POIS, paired peer cohorts, sensitivity valuation and category-specific participation plans.
- `valuation-diagnostic.json`: generated held-out token-family results, observed peer pairs and comparison baseline.
- `research/`: frozen public metadata enrichment and dated primary-source evidence. `input/snapshot.json.gz` decompresses byte-for-byte to the sealed snapshot.
- `src/dashboard/`: readable authored HTML, CSS and JavaScript. `scripts/build-dashboard.mjs` produces compact shipped assets in `dashboard/`.
- `tests/model.test.ts` and `tests/browser-qa.mjs`: parser/model/board and real-browser regression tests.
- `vendor/makefun-board.ts`: exact official starter-kit utility copy.

## Known limitations

Six watchlist protocols have focused primary-source research; this is not exhaustive token, governance, trading-pair, contract, audit, legal, or relationship research. All 40 directory-reported sites received a dated fetch and content-quality label; only 29 yielded usable extracted text. This is not a full protocol investigation. Eleven protocol-specific primary-source reviews include five additional reviews outside the mandatory watchlist. The current directory enrichment is a single later metadata snapshot and cannot supply parent relationships for every record. Three sealed slugs were unmatched. Curvance remains uncertain because reviewed primary pages conflict; the claim in its terms is explicitly scoped to the terms' effective date, not assumed current. BitFi's BFI listing is post-snapshot and does not update sealed metrics. TVL can be noisy, double counted, or temporarily inflated. A protocol or token classification may change after the recorded research dates. Candidate counts are screening states, not verified tokenless opportunities. Scenario values are not FDV and do not predict individual airdrops.

## License

MIT. The official competition dossier helper is copied unchanged from the make.fun starter kit.
