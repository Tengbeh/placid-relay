/** Deterministic, evidence-aware transforms for make.fun's sealed protocol snapshot. */
export interface Protocol {
  slug: string; name: string; category: string | null; chains: string[]; tvl_usd: number;
  change_7d: number | null; mcap_usd: number | null; listed_at: string | null;
  gecko_id: string | null; symbol: string | null; raw_mcap_usd?: number;
}
export interface Snapshot { as_of: string; source: string; floor_usd: number; protocols: Protocol[]; watchlist: string[] }
export interface EnrichmentRow { slug: string; source_record: 'matched'|'not-found'; official_url_reported: string|null; url_evidence?: string; description_reported: string|null; current_category_reported: string|null; current_chains_reported: string[]; current_token_metadata_reported: {symbol:string|null;gecko_id:string|null;cmc_id:string|null}|null;parent_protocol_reported:string|null;parent_protocol_status:string; previous_names_reported:string[]; parent_protocol:{value:string|null;status:string} }
export interface Enrichment { schema:string; source:string; retrieved_at:string; raw_response_sha256:string; raw_response_bytes:number; source_records:number; snapshot_records:number; matched_records:number; unmatched_slugs:string[]; fields_used:string[]; excluded_source_fields:string[]; rows:EnrichmentRow[] }
export interface PrimaryRecord { slug:string; reviewed_at:string; token_status:string; ontology:Ontology; opportunity_status:string; confidence:string; evidence_confidence:number; official_domain_verified:string|null; relationships:string[]; related_assets?:{symbol:string;relationship:string;underlying_asset:string;claim:string}[]; evidence:{url:string;claim:string;source_type:string}[]; unresolved:string[]; next_actions:string[] }
export interface PrimaryEvidence { schema:string; retrieved_date:string; temporal_note:string; records:PrimaryRecord[] }
export interface WatchlistAuditRecord { slug:string;source_reported_url:string|null;final_url:string|null;fetch_status:number|'no-directory-url'|string;page_title:string|null;page_heading:string|null;page_excerpt:string|null;body_sha256:string|null;retrieved_date:string;content_status:'usable'|'blocked'|'script-shell'|'empty'|'error';content_status_note:string;domain_authentication:string;review_scope:string;token_status_review:string }
export interface WatchlistAudit { schema:string;retrieved_date:string;scope:string;method:string;snapshot_watchlist_count:number;records:WatchlistAuditRecord[] }
export type Ontology = 'verified-tokenless' | 'native-traded' | 'wrapped-bridged' | 'liquid-staking' | 'governance' | 'uncertain' | 'insufficient-evidence';
export interface FarmStep { title: string; text: string; cost: string; cost_kind: 'free' | 'unknown' | 'optional'; minutes: [number, number]; risk: 'low' | 'medium' | 'high'; prerequisite: string }
export interface Candidate extends Protocol {
  rank?: number; token_class: string; token_label: string; ontology: Ontology; ontology_basis: string;
  relationship_clues: string[]; candidate: boolean; watchlist: boolean; verification_status: string;
  verification_date: string|null; evidence_quality: string; confidence: number|null; confidence_label: string;
  evidence_coverage: number; record_completeness:number; research_confidence:number|null; confidence_adjustment: number; age_days: number | null;
  opportunity_status:string; official_url_reported:string|null; official_domain_verified:string|null; url_evidence:string; description_reported:string|null; current_category_reported:string|null; current_chains_reported:string[]; current_token_metadata_reported:{symbol:string|null;gecko_id:string|null;cmc_id:string|null}; parent_protocol_reported:string|null;parent_protocol_status:string;previous_names_reported:string[]; primary_evidence:PrimaryRecord|null;source_review:WatchlistAuditRecord|null;
  pois: number; pois_raw: number; components: Record<string, number | null>;
  weighted: Record<string, number | null>; adjusted_contributions: Record<string, number | null>;
  available_weight: number; missing: string[]; unresolved: string[]; next_actions: string[];
  source_references: { name: string; uri: string; as_of: string; fields: string[] }[];
  value_usd: number; value_label: string; value_confidence: string; value_method: string;
  value_multiple: number | null; scenarios: { conservative: number; base: number; bull: number };
  scenario_ranges: { conservative: [number, number]; base: [number, number]; bull: [number, number] };
  comparable: { category: string | null; n: number; peer_slugs: string[]; peer_ratios: number[]; excluded_outliers: string[]; excluded_related_slugs:string[]; median: number | null; p10: number | null; p25: number | null; p75: number | null; p90: number | null; source_field: string; note: string };
  farm_steps: string[]; farm_plan: { title: string; category_fit: string; steps: FarmStep[]; total_minutes: [number, number]; access: string; capital: string; risk: 'low' | 'medium' | 'high'; eligibility: string; time_estimate_type:'planning assumption' };
}
export interface RadarData {
  as_of: string; source: string; floor_usd: number; watchlist_size: number; research:{enrichment_retrieved_at:string|null;enrichment_sha256:string|null;enrichment_matched:number;enrichment_unmatched:string[];primary_review_date:string|null;primary_reviewed_records:number;watchlist_primary_reviewed_records:number;watchlist_page_fetches:number;watchlist_page_successes:number;watchlist_page_blocked:number;watchlist_page_usable:number;watchlist_page_script_shell:number;watchlist_page_empty:number;watchlist_page_content_blocked:number;watchlist_page_errors:number};
  protocols: Candidate[]; board: Candidate[]; comparable_cohorts: Record<string, Candidate['comparable']>; watchlist_research:WatchlistAuditRecord[]; summary: Record<string, number>;
  model: { name: string; version: string; weights: Record<string, number>; valuation: string; confidence: string; missing: string };
}

const DAY = 86_400_000;
const DAY_MS = 86_400_000;
const DERIVATIVE_CATEGORIES = new Set(['Bridge', 'Canonical Bridge', 'Liquid Staking', 'Liquid Restaking', 'Restaked BTC', 'CEX']);
const LST_CATEGORIES = new Set(['Liquid Staking', 'Liquid Restaking', 'Restaked BTC']);
const EXCHANGE = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/i;
const WRAPPED = /\b(wrapped|bridged|staking derivative)\b/i;
const STAKED = /\b(liquid staking|liquid restaking|restaked|staked|staking)\b/i;
const VERSION = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;
const POIS_WEIGHTS = {
  'TVL scale': 40,
  'Observed tracking tenure': 20,
  'Seven-day TVL movement': 20,
  'Recorded network breadth': 20
};
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;
const validDate = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
const nullableString = (x: unknown): x is string | null => x === null || typeof x === 'string' && x.trim().length > 0;
const nullableNumber = (x: unknown): x is number | null => x === null || typeof x === 'number' && Number.isFinite(x) && x >= 0;

/** Validate every sealed field before any model transform runs. */
export function parseSnapshot(source: string): Snapshot {
  let raw: unknown;
  try { raw = JSON.parse(source); } catch { throw new Error('Snapshot is not valid JSON.'); }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Snapshot must be a JSON object.');
  const s = raw as Record<string, unknown>;
  if (!validDate(s.as_of)) throw new Error('Snapshot as_of must be a real YYYY-MM-DD date.');
  if (typeof s.source !== 'string' || !s.source.trim()) throw new Error('Snapshot source must be a non-empty string.');
  if (typeof s.floor_usd !== 'number' || !Number.isSafeInteger(s.floor_usd) || s.floor_usd <= 0) throw new Error('Snapshot floor_usd must be a positive safe integer.');
  if (!Array.isArray(s.protocols) || !Array.isArray(s.watchlist)) throw new Error('Snapshot protocols and watchlist must be arrays.');
  const protocols: Protocol[] = [], seen = new Set<string>();
  const required = ['slug','name','category','chains','tvl_usd','change_7d','mcap_usd','listed_at','gecko_id','symbol'];
  for (let i = 0; i < s.protocols.length; i++) {
    const value: unknown = s.protocols[i];
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Protocol ${i} must be an object.`);
    const p = value as Record<string, unknown>;
    if (Object.keys(p).length !== required.length || required.some(k => !Object.hasOwn(p, k))) throw new Error(`Protocol ${i} must carry exactly the ten snapshot fields.`);
    if (typeof p.slug !== 'string' || !/^[a-z0-9][a-z0-9._()+-]{0,127}$/.test(p.slug)) throw new Error(`Protocol ${i} has an unsafe slug.`);
    if (seen.has(p.slug)) throw new Error(`Duplicate protocol slug ${p.slug}.`);
    seen.add(p.slug);
    if (typeof p.name !== 'string' || !p.name.trim() || p.name.length > 300) throw new Error(`Protocol ${p.slug} has an invalid name.`);
    if (!(p.category === null || typeof p.category === 'string' && p.category.trim().length > 0)) throw new Error(`Protocol ${p.slug} has an invalid category.`);
    if (!Array.isArray(p.chains) || p.chains.some(c => typeof c !== 'string' || !c.trim() || c.length > 100)) throw new Error(`Protocol ${p.slug} has invalid chains.`);
    if (new Set(p.chains as string[]).size !== (p.chains as string[]).length) throw new Error(`Protocol ${p.slug} repeats a chain.`);
    if (typeof p.tvl_usd !== 'number' || !Number.isSafeInteger(p.tvl_usd) || p.tvl_usd < 0) throw new Error(`Protocol ${p.slug} has invalid TVL.`);
    if (!(p.change_7d === null || typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) && p.change_7d >= -100 && p.change_7d <= 100_000)) throw new Error(`Protocol ${p.slug} has invalid change_7d.`);
    if (!(p.mcap_usd === null || typeof p.mcap_usd === 'number' && Number.isSafeInteger(p.mcap_usd) && (p.mcap_usd >= 0 || p.mcap_usd === -1))) throw new Error(`Protocol ${p.slug} has invalid mcap_usd.`);
    if (!(p.listed_at === null || validDate(p.listed_at))) throw new Error(`Protocol ${p.slug} has an invalid listed_at date.`);
    if (!nullableString(p.gecko_id) || !nullableString(p.symbol)) throw new Error(`Protocol ${p.slug} has invalid token metadata.`);
    // One sealed row uses -1 as an undocumented missing-value sentinel; preserve it while treating it as unknown.
    protocols.push(p.mcap_usd === -1 ? { ...p, mcap_usd: null, raw_mcap_usd: -1 } as unknown as Protocol : p as unknown as Protocol);
  }
  const watchlist: string[] = [], watchSeen = new Set<string>();
  for (const slug of s.watchlist) {
    if (typeof slug !== 'string' || !seen.has(slug)) throw new Error(`Watchlist contains an unknown protocol slug: ${String(slug)}.`);
    if (watchSeen.has(slug)) throw new Error(`Watchlist repeats slug ${slug}.`);
    watchSeen.add(slug); watchlist.push(slug);
  }
  return { as_of: s.as_of, source: s.source, floor_usd: s.floor_usd, protocols, watchlist };
}

function age(asOf: string, listedAt: string | null): number | null {
  if (!listedAt) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`), b = Date.parse(`${listedAt}T00:00:00Z`);
  return Number.isFinite(a) && Number.isFinite(b) ? Math.max(0, Math.floor((a - b) / DAY_MS)) : null;
}
function relationshipClues(p: Protocol, enrichment?: EnrichmentRow): string[] {
  const clues: string[] = [];
  if (DERIVATIVE_CATEGORIES.has(p.category ?? '') || /cross.?chain bridge|bridge/i.test(p.category??'')) clues.push(`category review clue: ${p.category}`);
  if (WRAPPED.test(p.name)) clues.push('name contains wrapper/bridge marker');
  if (STAKED.test(p.name)) clues.push('name contains staking/restaking marker');
  if (EXCHANGE.test(p.name) || /\bCEX\b/i.test(p.category??'')) clues.push('exchange/platform clue; not a wrapped-token classification');
  if (VERSION.test(p.name)) clues.push('name ends with a version marker');
  if (enrichment?.previous_names_reported.length) clues.push(`source-reported previous names: ${enrichment.previous_names_reported.join(', ')}`);
  if (enrichment?.parent_protocol.value) clues.push(`source-reported parent protocol: ${enrichment.parent_protocol.value}`);
  return clues;
}
function ontology(p: Protocol, clues: string[], enrichment?:EnrichmentRow, primary?:PrimaryRecord|null): { status: Ontology; basis: string; tokenClass: string; label: string } {
  if(primary) return {status:primary.ontology,basis:primary.token_status,tokenClass:primary.opportunity_status,label:`${primary.ontology} · primary-source reviewed`};
  if(p.gecko_id!==null||p.symbol!==null||p.mcap_usd!==null||enrichment?.current_token_metadata_reported?.symbol||enrichment?.current_token_metadata_reported?.gecko_id)
    return {status:'uncertain',basis:'Token metadata is recorded in the sealed snapshot or a later DefiLlama directory snapshot. This does not establish native status, governance role, economic independence, or active trading.',tokenClass:'token-metadata-review',label:'Token metadata · independent status unknown'};
  if(clues.length) return {status:'uncertain',basis:`Unverified relationship/category clue only: ${clues.join('; ')}. This is a review flag, not proof of wrapping, staking, or a token relationship.`,tokenClass:'relationship-review',label:'Relationship clue · unverified'};
  return { status: 'insufficient-evidence', basis: 'No token metadata appears in the sealed snapshot or joined current directory fields. This does not prove tokenlessness.', tokenClass: 'no-token-record', label: 'No token record · unverified' };
}
function categoryKind(p: Protocol, enrichment?:EnrichmentRow): string {
  const category=(p.category??'').trim().toLowerCase();
  const categoryRules:[RegExp,string][]=[
    [/risk curators?/,'curator'],[/onchain capital allocator|liquidity manager/,'allocator'],
    [/stablecoin|stable coin|algo-stables|reserve currency|synthetic dollar|^cdp$|cdp manager|dual-token stablecoin/,'stablecoin'],
    [/^payments?$|lightning network/,'payments'],[/^restaking$|liquid staking|liquid restaking|restaked btc|staking pool/,'staking'],
    [/^options?$|derivatives?|interest rate derivatives|options vault|yield trading|basis trading|synthetics|leveraged farming/,'derivatives'],
    [/^lending$|uncollateralized lending/,'lending'],[/indexes|\bindex\b/,'index'],
    [/\bdexs?\b|exchange|otc marketplace/,'exchange'],[/^rwa$|real world assets/,'rwa'],
    [/insurance/,'insurance'],[/collateral markets|collateral management/,'collateral'],
    [/anchor btc/,'bitcoin-anchor'],[/decentralized btc/,'bitcoin-issuer'],[/bridge|chain/,'infrastructure'],
    [/onchain capital allocator|vault|yield|farm/,'vault']
  ];
  for(const [rule,kind] of categoryRules)if(rule.test(category))return kind;
  // Use a source-reported category only when the sealed category is absent.
  const current=(enrichment?.current_category_reported??'').trim().toLowerCase();
  if(!category&&current){for(const [rule,kind] of categoryRules)if(rule.test(current))return kind;}
  const name=`${p.slug} ${p.name}`.toLowerCase();
  if(/lightning network/.test(name))return 'payments';
  if(/b14g/.test(p.slug))return 'staking';
  if(/subfrost/.test(p.slug))return 'bitcoin-issuer';
  if(/bitlayer-ybtc-family/.test(p.slug))return 'bitcoin-anchor';
  if(/set-protocol/.test(p.slug))return 'index';
  if(/mezo-earn/.test(p.slug))return 'governance-incentives';
  const description=(enrichment?.description_reported??'').toLowerCase();
  if(/risk curator|curation|risk management/.test(description))return 'curator';
  if(/capital allocator|vault platform|managed vault/.test(description))return 'allocator';
  if(/payment channel|lightning payment/.test(description))return 'payments';
  if(/restaking|liquid staking/.test(description))return 'staking';
  if(/options|derivative|structured|leveraged|perpetual|futures/.test(description))return 'derivatives';
  if(/lending|borrow|credit|money market/.test(description))return 'lending';
  if(/stablecoin|stable coin|synthetic dollar|dollar-pegged/.test(description))return 'stablecoin';
  if(/rwa|real world|treasury|tokenized/.test(description))return 'rwa';
  if(/oracle|infrastructure|bridge|interoperability|rpc/.test(description))return 'infrastructure';
  if(/vault|yield/.test(description))return 'vault';
  return 'general';
}
function farmPlan(p: Protocol, isWatch: boolean, enrichment?:EnrichmentRow, primary?:PrimaryRecord|null, candidate=true): Candidate['farm_plan'] {
  const kind = categoryKind(p,enrichment);
  const reportedUrl=enrichment?.official_url_reported??null;
  const domainText=primary?.official_domain_verified?`A primary-source domain was reviewed on ${primary.reviewed_at}: ${primary.official_domain_verified}.`:`No primary-source project domain has been authenticated. The later DefiLlama directory reports ${reportedUrl??'no URL'}; cross-check it against primary documentation before wallet use.`;
  const common:FarmStep[] = [
    { title:'Verify official source',text:`${domainText} Confirm any linked app and contract addresses from current official documentation; a directory URL alone is not proof.`,cost:'Free, read-only',cost_kind:'free',minutes:[10,20],risk:'low',prerequisite:'Cross-check the source-reported domain; do not connect a wallet yet.' },
    { title:'Review current rules and exit path',text:'Read official docs, access restrictions, token/contracts, terms, withdrawal/permissions and current audit statements. No live quest, testnet or reward is confirmed in these sources.',cost:'Free, read-only',cost_kind:'free',minutes:[10,25],risk:'low',prerequisite:'Use official current documentation; no financial action until verified.' }
  ];
  const workflows:Record<string,FarmStep[]>={
    lending:[{title:'Map the lending loop',text:'Compare supported assets, oracle, LTV, liquidation threshold and utilization. In a documented test environment, supply test assets, borrow only if permitted, repay and withdraw.',cost:'Free to review; testnet availability unknown; mainnet cost unknown',cost_kind:'optional',minutes:[20,40],risk:'medium',prerequisite:'Verify contracts, collateral, borrow terms and full exit.'},{title:'Report a concrete market issue',text:'Record a reproducible issue in parameters, oracle display or withdrawal UX and submit it through the verified feedback channel.',cost:'Free',cost_kind:'free',minutes:[10,20],risk:'low',prerequisite:'Read-only review; follow community and disclosure rules.'}],
    exchange:[{title:'Test a documented route',text:'Use an official test environment if one exists; compare quotes, slippage, settlement, fees and route behavior. Do not create artificial volume or self-trade.',cost:'Testnet availability and mainnet costs unknown',cost_kind:'optional',minutes:[15,30],risk:'medium',prerequisite:'Verify official contracts and fee schedule.'},{title:'Assess LP exposure',text:'Compare pool composition, depth, fees, impermanent loss and withdrawal rules. Liquidity is optional and must never be used to farm volume.',cost:'Unknown; illustrative budget is user-entered',cost_kind:'optional',minutes:[15,30],risk:'high',prerequisite:'Verify pool assets, address, permissions and exit path.'}],
    vault:[{title:'Trace the share lifecycle',text:'Review strategy, underlying assets, share accounting, fees, queues, pauses, slashing and depeg exposures. Use a documented test environment only if officially available.',cost:'Free to review; testnet availability unknown',cost_kind:'optional',minutes:[20,35],risk:'medium',prerequisite:'Understand redemption, liquidity and pause conditions.'},{title:'Optional verified live use',text:'Only if the official contract and exit route are verified, a user may choose a self-limited amount. No gas price or return is estimated.',cost:'Unknown; user-entered spending cap only',cost_kind:'optional',minutes:[15,30],risk:'high',prerequisite:'Verify address, fee quote, terms and withdrawal before deposit.'}],
    allocator:[{title:'Compare allocator vault mandates',text:'For each vault, compare mandate, underlying assets, curator, leverage, caps, fees, performance methodology, liquidity and withdrawal queue. Treat reported yield as a changing risk indicator.',cost:'Free, read-only',cost_kind:'free',minutes:[20,40],risk:'low',prerequisite:'Identify each vault and its official risk disclosure.'},{title:'Review exits and permissions',text:'Map each vault share token to its vault, inspect withdrawal delay/penalties, token approvals and delegated operator roles. Do not deposit before address and redemption checks.',cost:'Free, read-only',cost_kind:'free',minutes:[15,30],risk:'low',prerequisite:'Verify official vault address and revoke unused approvals.'}],
    curator:[{title:'Audit curator mandate and conflicts',text:'Compare disclosed risk methodology, asset caps, oracle assumptions, stress tests, conflicts, monitoring cadence and who can change parameters. Record evidence gaps.',cost:'Free, read-only',cost_kind:'free',minutes:[20,40],risk:'low',prerequisite:'Use primary disclosures; distinguish curator from protocol issuer.'},{title:'Trace delegated vault risk',text:'If documented, identify the vaults and strategies managed, underlying collateral, upgrade authority, withdrawal queue and curator removal process. No delegation is required.',cost:'Free to review; any delegation capital is optional and unknown',cost_kind:'optional',minutes:[15,35],risk:'medium',prerequisite:'Verify exact vault/role and withdrawal/undelegation path.'}],
    rwa:[{title:'Check legal access and recourse',text:'Read issuer terms, jurisdiction/KYC restrictions, custody and bankruptcy-remoteness disclosures, transfer controls and redemption obligations. Skip access if eligibility is unclear.',cost:'Free, read-only',cost_kind:'free',minutes:[15,35],risk:'low',prerequisite:'Confirm lawful eligibility; do not bypass restrictions.'},{title:'Verify asset and redemption evidence',text:'Trace the asset, custodian, valuation cadence, fees, attestations and redemption schedule to primary documents; ask a focused question if evidence is missing.',cost:'Free',cost_kind:'free',minutes:[15,25],risk:'low',prerequisite:'Do not fund unclear legal, custody or redemption claims.'}],
    infrastructure:[{title:'Map dependencies and trust boundaries',text:'Document supported networks, bridges, operators, validators, upgrade keys and failure modes. Use read-only endpoints from official docs; do not run unreviewed code.',cost:'Free to review; infrastructure cost unknown',cost_kind:'free',minutes:[20,40],risk:'low',prerequisite:'Verify software source and credential scope.'},{title:'Submit reproducible feedback',text:'Send a specific integration, documentation or reliability report via a verified channel and follow responsible disclosure.',cost:'Free',cost_kind:'free',minutes:[15,30],risk:'low',prerequisite:'Follow contribution and security disclosure rules.'}],
    payments:[{title:'Understand channel funding and close',text:'Study channel opening, liquidity, routing, unilateral close, timeout and fee behavior. A read-only review requires no transaction and Lightning channels use BTC liquidity.',cost:'Free, read-only',cost_kind:'free',minutes:[15,30],risk:'low',prerequisite:'Verify wallet and counterparty requirements; never share seed phrases.'},{title:'Optional small payment test',text:'Only if an official service and a trusted self-custodial wallet are verified, a user may test a small payment. This is product use, not an incentive.',cost:'Unknown; BTC liquidity and fees are user choices',cost_kind:'optional',minutes:[10,20],risk:'medium',prerequisite:'Verify recipient, channel liquidity and close/recovery process.'}],
    stablecoin:[{title:'Review peg and issuer mechanics',text:'Map collateral, mint/burn, redemption, reserve, freeze/admin and cross-chain bridge dependencies. Check current contracts and governance evidence in official docs.',cost:'Free, read-only',cost_kind:'free',minutes:[20,40],risk:'low',prerequisite:'Distinguish stablecoin product token from any separate governance token.'},{title:'Observe redemption path',text:'Use public documentation or a supported test environment to trace mint/redeem limits, fees and settlement. Do not deposit to chase points.',cost:'Free to review; transaction cost unknown',cost_kind:'optional',minutes:[15,30],risk:'medium',prerequisite:'Verify chain, contract, reserve disclosure and exit terms.'}],
    'bitcoin-anchor':[{title:'Trace the Bitcoin bridge or anchor model',text:'Identify whether the product uses a lock, signer set, federation, light client or canonical bridge. Record custody assumptions, peg failure, withdrawal delay and the exact asset relationship; a bridge page is not proof of security.',cost:'Free, read-only',cost_kind:'free',minutes:[20,40],risk:'low',prerequisite:'Verify current bridge contracts, operators and redemption path from primary docs.'},{title:'Review proof and exit mechanics',text:'Compare mint/burn accounting, reserve evidence, rate limits, pauses and emergency exits. Do not bridge assets for possible rewards.',cost:'No capital recommended',cost_kind:'free',minutes:[15,30],risk:'low',prerequisite:'Understand Bitcoin-side and destination-chain recovery before any use.'}],
    'bitcoin-issuer':[{title:'Inspect asset issuance and redemption',text:'Distinguish native Bitcoin from issued or signed network assets. Review signer threshold, mint/burn policy, backing or trust assumptions, redemption and app dependencies.',cost:'Free, read-only',cost_kind:'free',minutes:[20,40],risk:'low',prerequisite:'Verify issuer documentation and exact asset contract; do not assume trustless backing.'},{title:'Review network and wallet requirements',text:'Read current official app/API docs and supported wallet process. No activity or reward program is confirmed by this record.',cost:'Free to review; transaction cost unknown',cost_kind:'free',minutes:[15,25],risk:'low',prerequisite:'Use only independently verified software and addresses.'}],
    index:[{title:'Inspect index construction and rebalance rules',text:'Review constituent eligibility, weights, oracle/pricing, rebalance frequency, fees, collateralization and pause/upgrade controls. Underlying assets such as WBTC are not an issuer token.',cost:'Free, read-only',cost_kind:'free',minutes:[20,40],risk:'low',prerequisite:'Verify index methodology and all constituent token addresses.'},{title:'Trace portfolio token redemption',text:'Map the index/share token to its underlying basket, mint/redeem slippage and liquidity. Do not create volume or buy a basket for a speculative reward.',cost:'Free, read-only',cost_kind:'free',minutes:[15,25],risk:'low',prerequisite:'Confirm the live contract and exit path from current docs.'}],
    'governance-incentives':[{title:'Separate governance from reward claims',text:'Review governance power, proposal/quorum rules, reward allocation and eligible actions from primary sources. A governance-themed product name does not prove a transferable governance token or active points campaign.',cost:'Free, read-only',cost_kind:'free',minutes:[20,35],risk:'low',prerequisite:'Verify token, contract, current campaign dates and eligibility terms.'},{title:'Follow only published participation rules',text:'If an official current contribution or lock program is documented, assess lock duration, loss/withdrawal terms and eligibility before choosing to participate. No deposit is recommended by this plan.',cost:'No capital recommended; optional costs unknown',cost_kind:'unknown',minutes:[15,30],risk:'medium',prerequisite:'Verify terms and exit route; never assume rewards.'}],
    insurance:[{title:'Read coverage and claims terms',text:'Inspect covered events, exclusions, claims evidence, assessor authority, payout currency, waiting periods, capital slashing and dispute process.',cost:'Free, read-only',cost_kind:'free',minutes:[20,40],risk:'low',prerequisite:'Read current policy and protocol-specific coverage terms.'},{title:'Review underwriting exposure',text:'Compare staked collateral, concentration, correlated risks, liquidity and withdrawal/claim timing. No staking is needed for research.',cost:'Free, read-only',cost_kind:'free',minutes:[15,30],risk:'low',prerequisite:'Verify contracts and slashing/exit terms before any optional capital use.'}],
    collateral:[{title:'Map commitment and release conditions',text:'Identify which assets are committed to which obligations, operator discretion, slashing, withdrawal queues and priority under failure.',cost:'Free, read-only',cost_kind:'free',minutes:[20,40],risk:'low',prerequisite:'Check primary vault, operator and service-contract documentation.'},{title:'Review integrations and correlated risk',text:'Trace integrations to credit, insurance, stablecoin and RWA products. Do not treat integration count or rewards copy as independent user demand.',cost:'Free, read-only',cost_kind:'free',minutes:[15,30],risk:'low',prerequisite:'Verify each integration and its current status independently.'}],
    staking:[{title:'Review validator and slashing model',text:'Compare operator selection, delegation limits, unbonding, slashing, restaking opt-in and correlated risks. No delegation is required.',cost:'Free, read-only',cost_kind:'free',minutes:[20,40],risk:'low',prerequisite:'Confirm the underlying asset, withdrawal delay and slashing conditions.'},{title:'Use test environment only if verified',text:'If the protocol publishes an active official testnet, follow its instructions without creating accounts or identities in violation of its rules.',cost:'Faucet/access unknown; mainnet costs unknown',cost_kind:'optional',minutes:[15,30],risk:'medium',prerequisite:'Verify official domain and current testnet notice.'}],
    derivatives:[{title:'Map payoff and liquidation',text:'Read contract, margin, oracle, expiry, settlement and liquidation rules. Use official test environment only if currently confirmed; do not open a position for points.',cost:'Free to review; testnet unknown',cost_kind:'optional',minutes:[20,40],risk:'medium',prerequisite:'Understand full-loss scenarios and settlement.'},{title:'Report model or UX gaps',text:'Check example payoffs and liquidation displays against documentation and submit reproducible feedback via the official channel.',cost:'Free',cost_kind:'free',minutes:[10,20],risk:'low',prerequisite:'No live position; follow disclosure rules.'}],
    general:[{title:'Map the product and dependencies',text:'Use the source-reported description as a lead, then verify the project docs and identify the actual user, operator, contract and dependency model.',cost:'Free, read-only',cost_kind:'free',minutes:[15,30],risk:'low',prerequisite:'Cross-check official website before wallet connection.'},{title:'Send useful product feedback',text:'Report one specific documentation or usability issue in a verified official channel. Do not spam, use multiple identities or imply rewards.',cost:'Free',cost_kind:'free',minutes:[10,20],risk:'low',prerequisite:'Respect posting and disclosure rules.'}]
  };
  const steps:FarmStep[]=candidate?[...common,...workflows[kind]!]:[{title:'Research reference only',text:`This record is ${primary?.opportunity_status??'not screened as an independent token launch opportunity'}. Review cited evidence and unresolved relationships; do not use it as an airdrop-farming recommendation.`,cost:'Free, read-only',cost_kind:'free',minutes:[10,20],risk:'low',prerequisite:'Review evidence and uncertainty before any interaction.'},{title:'Check new primary evidence',text:'Research the reference record only; do not treat it as an independent token opportunity unless a current primary source establishes that distinction.',cost:'Free, read-only',cost_kind:'free',minutes:[10,20],risk:'low',prerequisite:'Cite and date new evidence; do not infer eligibility.'},{title:'Do not deposit for rewards',text:'No suitable or confirmed participation/reward scheme is established for this reference record.',cost:'No capital recommended',cost_kind:'free',minutes:[5,10],risk:'low',prerequisite:'No wallet action.'}];
  const total:[number,number]=[steps.reduce((s,x)=>s+x.minutes[0],0),steps.reduce((s,x)=>s+x.minutes[1],0)];
  const risk=steps.some(s=>s.risk==='high')?'high':steps.some(s=>s.risk==='medium')?'medium':'low';
  return {title:`${p.category||'Protocol'} research plan`,category_fit:kind,steps,total_minutes:total,access:'Free-first; optional actions clearly marked',capital:candidate&&steps.some(s=>s.cost_kind==='optional')?'No capital needed for review; optional financial cost is unknown':'No capital recommended',risk,eligibility:`Speculative. No rewards or eligible campaigns are confirmed. ${isWatch?'Official watchlist record.':''}`,time_estimate_type:'planning assumption'};
}

function scoreComponents(p: Protocol, ageDays: number | null, confidence: number|null, maxTvl: number) {
  const tvlScale = clamp(Math.log10(Math.max(1, p.tvl_usd) / 5_000_000) / Math.log10(Math.max(1.01, maxTvl / 5_000_000)), 0, 1) * 100;
  const trackingTenure = ageDays===null?null:clamp(ageDays/1825*100,0,100);
  const weeklyMovement = p.change_7d===null?null:clamp(50+clamp(p.change_7d,-50,50),0,100);
  const networkBreadth = p.chains.length?clamp(Math.log2(p.chains.length+1)/Math.log2(9)*100,0,100):null;
  const components: Record<string, number | null> = {
    'Ecosystem and market relevance': null,
    'TVL scale': tvlScale,
    'User adoption and activity': null,
    'Observed tracking tenure': trackingTenure,
    'Seven-day TVL movement': weeklyMovement,
    'Protocol maturity and longevity': null,
    'Revenue and economic sustainability': null,
    'Funding and strategic backing': null,
    'Recorded network breadth': networkBreadth,
    'Ecosystem growth potential': null,
    'Token-launch plausibility': null,
  };
  const missing = Object.entries(components).filter(([,v])=>v===null).map(([k])=>k);
  const availableWeight = Object.entries(components).reduce((s,[k,v])=>s+(v===null?0:(POIS_WEIGHTS[k as keyof typeof POIS_WEIGHTS]??0)),0);
  const weighted: Record<string, number | null> = {}, adjustedContributions: Record<string, number | null> = {};
  for (const [key,value] of Object.entries(components)) weighted[key] = value===null ? null : round(value*(POIS_WEIGHTS[key as keyof typeof POIS_WEIGHTS]??0)/availableWeight,3);
  const raw = Object.values(weighted).reduce<number>((s,v)=>s+(v??0),0);
  const adjustment = round(0.75 + 0.25 * (confidence??0) / 100,4);
  for (const [key,value] of Object.entries(weighted)) adjustedContributions[key] = value===null ? null : round(value*adjustment,3);
  const pois = round(Object.values(adjustedContributions).reduce<number>((s,v)=>s+(v??0),0),1);
  return { components, weighted, adjustedContributions, availableWeight, missing, raw: round(raw,3), adjustment, pois };
}
function quantile(values: number[], q: number): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a,b)=>a-b), at = (sorted.length-1)*q, lo=Math.floor(at), hi=Math.ceil(at);
  return sorted[lo]!+(sorted[hi]!-sorted[lo]!)*(at-lo);
}
function comparableCohorts(protocols: Protocol[],enrichment?:Enrichment) {
  const groups = new Map<string, { p: Protocol; ratio: number }[]>();const excludedRelated=new Map<string,string[]>();const extra=new Map((enrichment?.rows??[]).map(x=>[x.slug,x]));const familySeen=new Set<string>();
  for (const p of [...protocols].sort((a,b)=>a.slug.localeCompare(b.slug))) {
    if (!p.category || !p.gecko_id || !p.symbol || !p.mcap_usd || p.mcap_usd <= 0 || p.tvl_usd <= 0 || relationshipClues(p,extra.get(p.slug)).length > 0) continue;
    const previous=extra.get(p.slug)?.previous_names_reported??[];if(previous.length){const list=excludedRelated.get(p.category)??[];list.push(p.slug);excludedRelated.set(p.category,list);continue;}
    const family=p.gecko_id;if(familySeen.has(family)){const list=excludedRelated.get(p.category)??[];list.push(p.slug);excludedRelated.set(p.category,list);continue;}familySeen.add(family);
    const cohort = groups.get(p.category) ?? [];
    cohort.push({ p, ratio: p.mcap_usd / p.tvl_usd }); groups.set(p.category, cohort);
  }
  const result = new Map<string, Candidate['comparable']>();
  for (const [category, raw] of groups) {
    const ratios = raw.map(x=>x.ratio), q1=quantile(ratios,.25)!, q3=quantile(ratios,.75)!;
    const low=q1-1.5*(q3-q1), high=q3+1.5*(q3-q1);
    const valid=raw.filter(x=>x.ratio>=low&&x.ratio<=high), excluded=raw.filter(x=>x.ratio<low||x.ratio>high);
    const usedIqr=valid.length>=3, use=usedIqr?valid:raw;
    const paired=[...use].sort((a,b)=>a.p.slug.localeCompare(b.p.slug));const r=paired.map(x=>x.ratio);
    result.set(category,{category,n:use.length,peer_slugs:paired.map(x=>x.p.slug),peer_ratios:paired.map(x=>round(x.ratio,6)),excluded_outliers:usedIqr?excluded.map(x=>x.p.slug).sort():[],excluded_related_slugs:(excludedRelated.get(category)??[]).sort(),median:quantile(r,.5),p10:quantile(r,.1),p25:quantile(r,.25),p75:quantile(r,.75),p90:quantile(r,.9),source_field:'snapshot.mcap_usd / snapshot.tvl_usd',note:`Exact category cohort. Requires positive TVL, mcap, gecko id and symbol; lexical derivative clues and renamed protocols are excluded. Shared gecko IDs are de-duplicated by first lexical slug. ${usedIqr?'Tukey 1.5×IQR outliers were removed.':'Outlier filtering was not applied because fewer than three observations survived; no peers are labeled excluded.'} Included slug/ratio pairs are shown. Economic independence among peers is unverified because the snapshot has no parent-token links. Ratios are circulating market-cap context, not FDV or enterprise value.`});
  }
  return result;
}
/** Leave-one-token-family-out audit of the category-median mcap/TVL proxy. */
export function diagnoseValuation(snapshot:Snapshot,enrichment?:Enrichment) {
  const extra=new Map((enrichment?.rows??[]).map(x=>[x.slug,x]));
  const eligible=snapshot.protocols.filter(p=>!!p.category&&!!p.gecko_id&&!!p.symbol&&p.mcap_usd!==null&&p.mcap_usd>0&&p.tvl_usd>0&&!relationshipClues(p,extra.get(p.slug)).length&&!(extra.get(p.slug)?.previous_names_reported.length));
  const sorted=[...eligible].sort((a,b)=>a.gecko_id!.localeCompare(b.gecko_id!)||a.slug.localeCompare(b.slug));
  const families=new Map<string,Protocol>();const duplicateSlugs:string[]=[];
  for(const p of sorted){if(families.has(p.gecko_id!))duplicateSlugs.push(p.slug);else families.set(p.gecko_id!,p);}
  const rows=[...families.values()].map(p=>({slug:p.slug,gecko_id:p.gecko_id!,category:p.category!,tvl_usd:p.tvl_usd,mcap_usd:p.mcap_usd!,ratio:p.mcap_usd!/p.tvl_usd})).sort((a,b)=>a.slug.localeCompare(b.slug));
  const median=(xs:number[])=>{if(!xs.length)return null;const s=[...xs].sort((a,b)=>a-b),m=(s.length-1)/2;return (s[Math.floor(m)]!+s[Math.ceil(m)]!)/2;};
  const trainingPairs=(xs:typeof rows)=>{if(!xs.length)return xs;const ratios=xs.map(x=>x.ratio),q1=quantile(ratios,.25)!,q3=quantile(ratios,.75)!,lo=q1-1.5*(q3-q1),hi=q3+1.5*(q3-q1),kept=xs.filter(x=>x.ratio>=lo&&x.ratio<=hi);return kept.length>=3?kept:xs;};
  const evaluations=[] as {slug:string;gecko_id:string;category:string;tvl_usd:number;actual_mcap_usd:number;actual_ratio:number;category_prediction_usd:number;category_ratio:number;category_peer_count:number;category_peer_pairs:{slug:string;gecko_id:string;ratio:number}[];global_prediction_usd:number;global_ratio:number;global_peer_count:number;global_peer_pairs:{slug:string;gecko_id:string;ratio:number}[]}[];
  for(const held of rows){
    const categoryRaw=rows.filter(x=>x.category===held.category&&x.gecko_id!==held.gecko_id),categoryPeers=trainingPairs(categoryRaw),globalPeers=rows.filter(x=>x.gecko_id!==held.gecko_id);
    if(categoryPeers.length<5||globalPeers.length<5)continue;
    const categoryRatio=median(categoryPeers.map(x=>x.ratio)),globalRatio=median(globalPeers.map(x=>x.ratio));if(categoryRatio===null||globalRatio===null)continue;
    evaluations.push({slug:held.slug,gecko_id:held.gecko_id,category:held.category,tvl_usd:held.tvl_usd,actual_mcap_usd:held.mcap_usd,actual_ratio:round(held.ratio,8),category_prediction_usd:Math.round(held.tvl_usd*categoryRatio),category_ratio:round(categoryRatio,8),category_peer_count:categoryPeers.length,category_peer_pairs:categoryPeers.map(x=>({slug:x.slug,gecko_id:x.gecko_id,ratio:round(x.ratio,8)})),global_prediction_usd:Math.round(held.tvl_usd*globalRatio),global_ratio:round(globalRatio,8),global_peer_count:globalPeers.length,global_peer_pairs:globalPeers.map(x=>({slug:x.slug,gecko_id:x.gecko_id,ratio:round(x.ratio,8)}))});
  }
  const score=(predicted:(x:typeof evaluations[number])=>number)=>{const errors=evaluations.map(x=>Math.abs(Math.log(predicted(x)/x.actual_mcap_usd)));const med=median(errors);return {n:evaluations.length,median_absolute_log_error:med===null?null:round(med,6),typical_multiplicative_error:med===null?null:round(Math.exp(med),4),coverage_of_unique_families:rows.length?round(evaluations.length/rows.length,4):0};};
  return {schema:'placid-relay/valuation-holdout-v1',snapshot_as_of:snapshot.as_of,actual_field:'snapshot.mcap_usd',predictand:'circulating market-cap proxy; not FDV, enterprise value, protocol valuation or user rewards',family_key:'snapshot.gecko_id; one canonical row per id (lexicographically first slug) to avoid duplicate token weighting',eligible_snapshot_records:eligible.length,unique_token_families:rows.length,deduplicated_slugs:duplicateSlugs.sort(),minimum_training_peers:5,common_heldout_families:evaluations.length,category_median:score(x=>x.category_prediction_usd),global_median_baseline_same_heldouts:score(x=>x.global_prediction_usd),method:'For each held-out token family, remove that gecko_id from all training data. Predict mcap as held-out snapshot TVL multiplied by the median category mcap/TVL ratio from remaining eligible token families. Apply the existing Tukey 1.5×IQR peer exclusion rule, falling back to raw peers if fewer than three survive. Compare on identical held-out families with a simple global median of all other eligible family ratios (no category matching, no outlier trimming).',limitations:['Snapshot market-cap and TVL records are cross-sectional and may not be independent, liquid, synchronized, or free of double-counting.','This diagnostic estimates held-out circulating market-cap ratios only; it does not validate token-launch timing or probability.','Eligibility requires category, gecko id, symbol, positive snapshot TVL/mcap and no available relationship or rename clue; exclusions reduce coverage.','Lexicographically first slug is the deterministic representative when one gecko id appears on multiple rows; associated TVL may not represent the entire token family.','The same historical snapshot is used for all folds; this is leave-one-family-out cross-sectional validation, not a temporal out-of-sample forecast.'],evaluations};
}
function valueScenarios(p: Protocol, days: number | null, peers: Candidate['comparable']) {
  const growth=p.change_7d===null?1:clamp(1+clamp(p.change_7d,-60,100)/100*.35,.7,1.35);
  // Missing dates are not imputed: they receive no maturity adjustment.
  const tenure=days===null?1:.85+Math.min(days,1095)/1095*.15;
  const peerSupported=peers.n>=5&&peers.median!==null&&peers.p10!==null&&peers.p90!==null;
  let multiples: {conservative:number;base:number;bull:number}, note: string, confidence: string;
  let ranges: Candidate['scenario_ranges'];
  if(peerSupported){
    const q05=quantile(peers.peer_ratios,.05)??peers.p10!, q25=peers.p25!, q75=peers.p75!, q95=quantile(peers.peer_ratios,.95)??peers.p90!;
    multiples={conservative:peers.p10!,base:peers.median!,bull:peers.p90!};
    ranges={conservative:[p.tvl_usd*q05*growth*tenure,p.tvl_usd*q25*growth*tenure],base:[p.tvl_usd*q25*growth*tenure,p.tvl_usd*q75*growth*tenure],bull:[p.tvl_usd*q75*growth*tenure,p.tvl_usd*q95*growth*tenure]};
    note=`Category-matched cohort of ${peers.n} snapshot token records, comparing mcap_usd / tvl_usd. Median anchors base; p10 and p90 anchor sensitivities. Peer pairs and exclusions are shown. Peer economic independence is unverified because the snapshot has no parent-token links. This is a circulating market-cap proxy, not FDV or enterprise value. The 7-day TVL move is a clamped single-observation sensitivity, not historical growth. Source listing age is ${days===null?'unknown and unadjusted':'observed and mildly adjusted'}.`;
    confidence=peers.n>=10?'Low · observed cohort; peer independence unverified':'Very low · small observed cohort';
  }else{
    multiples={conservative:.05,base:.20,bull:.50};
    ranges={conservative:[p.tvl_usd*.025*growth*tenure,p.tvl_usd*.10*growth*tenure],base:[p.tvl_usd*.10*growth*tenure,p.tvl_usd*.35*growth*tenure],bull:[p.tvl_usd*.25*growth*tenure,p.tvl_usd*1.0*growth*tenure]};
    note=`No category cohort of at least five usable token market-cap records. TVL-only multiples (0.05× / 0.20× / 0.50×) are explicit low-confidence sensitivities, not observed comps or a calibrated forecast. The 7-day TVL move is a clamped single-observation sensitivity, not historical growth. Source listing age is ${days===null?'unknown and unadjusted':'observed and mildly adjusted'}.`;
    confidence='Very low · uncalibrated TVL sensitivity';
  }
  const scenario=(multiple:number)=>Math.max(1,Math.round(p.tvl_usd*multiple*growth*tenure));
  const base=scenario(multiples.base);
  return {base, multiples, ranges:Object.fromEntries(Object.entries(ranges).map(([k,v])=>[k,v.map(x=>Math.max(1,Math.round(x)))])) as Candidate['scenario_ranges'], scenarios:{conservative:scenario(multiples.conservative),base,bull:scenario(multiples.bull)}, peerSupported, note, confidence};
}
function recordCompleteness(p:Protocol):number { let score=0;if(p.category!==null)score+=15;if(p.chains.length)score+=15;if(Number.isSafeInteger(p.tvl_usd))score+=25;if(p.change_7d!==null)score+=15;if(p.listed_at!==null)score+=15;if(p.gecko_id!==null||p.symbol!==null)score+=15;return score; }
function researchConfidence(primary:PrimaryRecord|null):number|null { return primary?.evidence_confidence??null; }
function unresolved(p: Protocol, ontologyStatus: Ontology, days: number | null): string[] {
  const questions=[
    'Does a native token exist outside the frozen snapshot, and is it independently traded?',
    'Is there a parent, wrapper, bridge, liquid-staking, restaking, or governance-token relationship?',
    'What verified official website, contract addresses, audit status, and terms apply?',
    'Are protocol revenue, active users, funding, and incentive programs available from primary sources?'
  ];
  if(ontologyStatus==='insufficient-evidence') questions.push('Can independent primary-source research establish token absence?');
  if(days===null) questions.push('When did reliable protocol operation begin? The tracking date is absent.');
  if(p.change_7d===null) questions.push('What is the historical TVL trend beyond the missing seven-day change?');
  return questions;
}
export function buildRadar(snapshot: Snapshot, enrichment?: Enrichment, primary?: PrimaryEvidence, siteAudit?:WatchlistAudit): RadarData {
  const maxTvl=Math.max(...snapshot.protocols.map(p=>p.tvl_usd),5_000_000), watch=new Set(snapshot.watchlist);
  const cohortMap=comparableCohorts(snapshot.protocols,enrichment);
  const enrichMap=new Map((enrichment?.rows??[]).map(x=>[x.slug,x]));const primaryMap=new Map((primary?.records??[]).map(x=>[x.slug,x]));
  const siteMap=new Map((siteAudit?.records??[]).map(x=>[x.slug,x]));
  const protocols=snapshot.protocols.map((p):Candidate=>{
    const extra=enrichMap.get(p.slug), primaryRecord=primaryMap.get(p.slug)??null,sourceReview=siteMap.get(p.slug)??null;
    const clues=relationshipClues(p,extra), o=ontology(p,clues,extra,primaryRecord), isWatch=watch.has(p.slug), days=age(snapshot.as_of,p.listed_at);
    const rConfidence=researchConfidence(primaryRecord), completeness=recordCompleteness(p), score=scoreComponents(p,days,rConfidence,maxTvl);
    const peers=cohortMap.get(p.category??'')??{category:p.category,n:0,peer_slugs:[],peer_ratios:[],excluded_outliers:[],excluded_related_slugs:[],median:null,p10:null,p25:null,p75:null,p90:null,source_field:'snapshot.mcap_usd / snapshot.tvl_usd',note:'No category-matched cohort was available.'};
    const valuation=valueScenarios(p,days,peers);
    const currentMeta=extra?.current_token_metadata_reported??{symbol:null,gecko_id:null,cmc_id:null};
    const relationshipReview=clues.length>0;
    const screenLead=p.gecko_id===null&&p.symbol===null&&p.mcap_usd===null&&!relationshipReview&&!currentMeta.symbol&&!currentMeta.gecko_id;
    const excludedPrimary=!!primaryRecord&&(/reference-only|excluded/.test(primaryRecord.opportunity_status));
    const candidate=screenLead&&!excludedPrimary;
    const plan=farmPlan(p,isWatch,extra,primaryRecord,candidate);
    const opportunityStatus=excludedPrimary?primaryRecord!.opportunity_status:candidate?'unverified-independent-lead-screen':isWatch?'watchlist-reference-or-needs-review':'not-an-independent-lead';
    const tokenFields=[p.gecko_id?`gecko_id=${p.gecko_id}`:null,p.symbol?`symbol=${p.symbol}`:null,p.mcap_usd!==null?`mcap_usd=${p.mcap_usd}`:null].filter(Boolean) as string[];
    const refs=[{name:'Sealed competition snapshot',uri:'https://api.llama.fi/protocols',as_of:snapshot.as_of,fields:['slug','name','category','chains','tvl_usd','change_7d','mcap_usd','listed_at','gecko_id','symbol']},...(extra?[{name:'DefiLlama current bulk directory (separate enrichment)',uri:enrichment!.source,as_of:enrichment!.retrieved_at,fields:['slug','url','description','category','chains','symbol','gecko_id','cmcId','previousNames','raw response sha256 '+enrichment!.raw_response_sha256]}]:[]),...(sourceReview?[{name:'Dated watchlist website fetch (directory-reported URL; domain unverified)',uri:sourceReview.final_url??sourceReview.source_reported_url??'unknown',as_of:sourceReview.retrieved_date,fields:[`HTTP ${sourceReview.fetch_status}`,`body SHA-256 ${sourceReview.body_sha256??'unavailable'}`]}]:[]),...(primaryRecord?.evidence.map(e=>({name:e.source_type,uri:e.url,as_of:primaryRecord.reviewed_at,fields:[e.claim]}))??[])];
    const missing=[...score.missing,...(p.change_7d===null?['Seven-day TVL movement']:[]),...(days===null?['Observed tracking tenure']:[]),...(p.chains.length?[]:['Recorded network breadth']),'Protocol-specific adoption','Protocol operating maturity','Revenue and fees','Funding','Ecosystem growth','Token-launch plausibility','Official contract verification','Independent trading verification','Parent-token relationships','FDV / token supply'];
    const actions=primaryRecord?.next_actions??[
      `Review source-reported URL (${extra?.official_url_reported??'unknown'}) against primary project documentation; directory URL is not authenticated.`,
      'Check official token documentation, explorer contracts, governance records, and market listings; record sources and date.',
      'Confirm whether this is independent of wrapped, bridged, staked, restaked, receipt, or parent-token assets before treating it as an opportunity.'
    ];
    return {
      ...p,token_class:o.tokenClass,token_label:o.label,ontology:o.status,ontology_basis:o.basis,relationship_clues:clues,
      candidate,watchlist:isWatch,opportunity_status:opportunityStatus,verification_status:primaryRecord?'Limited primary-source review · see evidence and unresolved questions':'Directory/snapshot only · not independently verified',verification_date:primaryRecord?.reviewed_at??null,
      evidence_quality:primaryRecord?primaryRecord.confidence:'No protocol-specific primary-source verification recorded',confidence:rConfidence,confidence_label:rConfidence===null?'Not researched':rConfidence>=80?'Strong for cited claim':rConfidence>=60?'Partial source review':'Limited source review',
      evidence_coverage:completeness,record_completeness:completeness,research_confidence:rConfidence,confidence_adjustment:score.adjustment,age_days:days,pois:score.pois,pois_raw:score.raw,
      official_url_reported:extra?.official_url_reported??null,official_domain_verified:primaryRecord?.official_domain_verified??null,url_evidence:extra?.url_evidence??'No current directory URL supplied',description_reported:extra?.description_reported??null,current_category_reported:extra?.current_category_reported??null,current_chains_reported:extra?.current_chains_reported??[],current_token_metadata_reported:currentMeta,parent_protocol_reported:extra?.parent_protocol.value??null,parent_protocol_status:extra?.parent_protocol.status??'not researched',previous_names_reported:extra?.previous_names_reported??[],primary_evidence:primaryRecord,source_review:sourceReview,
      components:score.components,weighted:score.weighted,adjusted_contributions:score.adjustedContributions,available_weight:score.availableWeight,
      missing:[...new Set([...missing,...(!primaryRecord?['Protocol-specific primary research']:[]),...(extra?.parent_protocol.value?[]:['Parent protocol relationship (not supplied by bulk source)'])])],unresolved:[...new Set([...(primaryRecord?.unresolved??[]),...unresolved(p,o.status,days)])],next_actions:actions,
      source_references:refs,value_usd:valuation.base,value_label:'Estimated circulating market-cap proxy',
      value_confidence:valuation.confidence,value_method:valuation.note,value_multiple:valuation.multiples.base,
      scenarios:valuation.scenarios,scenario_ranges:valuation.ranges,comparable:peers,
      farm_steps:plan.steps.map(s=>`${s.title}. ${s.text} Cost: ${s.cost}. Time: ${s.minutes[0]}–${s.minutes[1]} min. Risk: ${s.risk}.`),farm_plan:plan
    };
  });
  const board=protocols.filter(p=>p.candidate||p.watchlist).sort((a,b)=>b.value_usd-a.value_usd||b.pois-a.pois||a.slug.localeCompare(b.slug));
  const counts=(status:Ontology)=>protocols.filter(p=>p.ontology===status).length;
  const watchPrimary=(primary?.records??[]).filter(p=>watch.has(p.slug)).length;
  const summary={total:protocols.length,candidates:protocols.filter(p=>p.candidate).length,board_rows:board.length,watchlist:protocols.filter(p=>p.watchlist).length,watchlist_covered:snapshot.watchlist.filter(slug=>board.some(p=>p.slug===slug)).length,
    verified_tokenless:counts('verified-tokenless'),native_traded_verified:counts('native-traded'),wrapped_bridged_clues:counts('wrapped-bridged'),liquid_staking_clues:counts('liquid-staking'),governance_verified:counts('governance'),uncertain:counts('uncertain'),insufficient_evidence:counts('insufficient-evidence'),
    token_recorded:protocols.filter(p=>p.gecko_id!==null||p.symbol!==null||p.mcap_usd!==null).length,
    independent_leads:protocols.filter(p=>p.candidate).length,non_leads:protocols.length-protocols.filter(p=>p.candidate).length,existing_asset_exclusions:protocols.filter(p=>/existing-token|excluded-existing/.test(p.opportunity_status)).length,high_confidence_leads:protocols.filter(p=>p.candidate&&p.confidence!==null&&p.confidence>=80).length,watchlist_reference_rows:board.filter(p=>p.watchlist&&!p.candidate).length,researched_primary_records:protocols.filter(p=>p.primary_evidence).length,avg_pois:round(protocols.filter(p=>p.candidate).reduce((s,p)=>s+p.pois,0)/Math.max(1,protocols.filter(p=>p.candidate).length),1),};
  return {as_of:snapshot.as_of,source:snapshot.source,floor_usd:snapshot.floor_usd,watchlist_size:snapshot.watchlist.length,research:{enrichment_retrieved_at:enrichment?.retrieved_at??null,enrichment_sha256:enrichment?.raw_response_sha256??null,enrichment_matched:enrichment?.matched_records??0,enrichment_unmatched:enrichment?.unmatched_slugs??[],primary_review_date:primary?.retrieved_date??null,primary_reviewed_records:primary?.records.length??0,watchlist_primary_reviewed_records:watchPrimary,watchlist_page_fetches:siteAudit?.records.length??0,watchlist_page_successes:siteAudit?.records.filter(r=>typeof r.fetch_status==='number'&&r.fetch_status>=200&&r.fetch_status<400).length??0,watchlist_page_blocked:siteAudit?.records.filter(r=>typeof r.fetch_status==='number'&&r.fetch_status>=400).length??0,watchlist_page_usable:siteAudit?.records.filter(r=>r.content_status==='usable').length??0,watchlist_page_script_shell:siteAudit?.records.filter(r=>r.content_status==='script-shell').length??0,watchlist_page_empty:siteAudit?.records.filter(r=>r.content_status==='empty').length??0,watchlist_page_content_blocked:siteAudit?.records.filter(r=>r.content_status==='blocked').length??0,watchlist_page_errors:siteAudit?.records.filter(r=>r.content_status==='error').length??0},protocols,board,comparable_cohorts:Object.fromEntries(cohortMap),watchlist_research:siteAudit?.records??[],summary,model:{name:'Placid Opportunity Intelligence Score (POIS)',version:'3.0',weights:POIS_WEIGHTS,
    valuation:'Category-matched sensitivity uses median and quantiles of observed snapshot market-cap-to-TVL ratios where at least five usable token-record peers exist. It is a circulating market-cap proxy, not FDV. Sparse cohorts use explicit low-confidence TVL-only sensitivity multiples. A single seven-day movement and observed tracking tenure are disclosed sensitivity factors; unknown tracking age is not imputed.',
    confidence:'Evidence confidence rates only the documented primary-source claim(s); it is null when protocol-specific primary research has not been recorded. Record-field completeness is a separate metric. Neither measures launch probability.',
    missing:'This is an evidence-limited proxy model, not a full launch prediction. POIS components are normalized snapshot TVL scale (40%), source listing tenure (20%; a data-provider tracking proxy, not protocol age), one seven-day TVL movement observation (20%; not historical growth or stability), and number of recorded chains (20%; not users). Requested ecosystem relevance, adoption, operating maturity, revenue, funding, ecosystem growth, token-launch plausibility and protocol-specific token confidence stay outside the opportunity component and unavailable where unsourced. Available weights are renormalized and raw score is shown. Dated primary-source confidence is separate and applied once as an evidence adjustment: 0.75 + 0.25 × confidence/100; unknown confidence uses the explicitly conservative 0.75 floor, so unresearched evidence does not receive a higher adjustment than weak verified evidence. This rates claim support, not launch probability.'}};
}
export function boardIssue(rows: Candidate[], snapshot: Snapshot): string | null {
  if(rows.length<100)return `Only ${rows.length} ranked board rows; expected at least 100.`;
  const protocols=new Set(snapshot.protocols.map(p=>p.slug)),seen=new Set<string>();
  for(let i=0;i<rows.length;i++){
    const p=rows[i]!;
    if(!protocols.has(p.slug))return `Unknown snapshot slug ${p.slug}.`;
    if(seen.has(p.slug))return `Duplicate slug ${p.slug}.`;seen.add(p.slug);
    if(!Number.isSafeInteger(p.value_usd)||p.value_usd<=0||p.value_usd>100_000_000_000_000)return `Invalid value for ${p.slug}.`;
    if(p.farm_steps.length<3||p.farm_steps.length>12||p.farm_steps.some(s=>s.trim().length<20||s.trim().length>600))return `Invalid farm steps for ${p.slug}.`;
    if(i>0&&rows[i-1]!.value_usd<p.value_usd)return 'Rows are not descending by implied value.';
  }
  for(const slug of snapshot.watchlist)if(!seen.has(slug))return `Watchlist slug ${slug} is missing.`;
  if(rows.filter(p=>p.candidate).length<100)return `Only ${rows.filter(p=>p.candidate).length} independent research-screen leads; board still requires at least 100 rows.`;
  return null;
}
export function safeScript(data: RadarData): string {
  // Store shared category cohorts once and board membership as slugs; the browser hydrates these references.
  const cohorts=data.comparable_cohorts;
  const packed={...data,board:data.board.map(p=>p.slug),protocols:data.protocols.map(p=>({...p,comparable:{...p.comparable,peer_slugs:[],peer_ratios:[],excluded_outliers:[],excluded_related_slugs:[]}}))};
  return `window.PLACID_DATA=${JSON.stringify(packed).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')};window.PLACID_DATA.comparable_cohorts=${JSON.stringify(cohorts).replace(/</g,'\\u003c')};\n`;
}
