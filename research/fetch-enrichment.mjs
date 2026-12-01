#!/usr/bin/env node
// Build-time pull of the current public DefiLlama bulk directory. Never used at dashboard runtime.
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const endpoint = 'https://api.llama.fi/protocols';
const response = await fetch(endpoint, { headers: { 'accept': 'application/json' } });
if (!response.ok) throw new Error(`DefiLlama returned HTTP ${response.status}`);
const bytes = Buffer.from(await response.arrayBuffer());
const all = JSON.parse(bytes.toString('utf8'));
if (!Array.isArray(all)) throw new Error('DefiLlama bulk response is not an array');
const snapshot = JSON.parse(await (await import('node:fs/promises')).readFile(new URL('../input/snapshot.json', import.meta.url), 'utf8'));
const bySlug = new Map(all.filter(x => typeof x?.slug === 'string').map(x => [x.slug, x]));
const rows = snapshot.protocols.map(p => {
  const x = bySlug.get(p.slug);
  if (!x) return { slug: p.slug, source_record: 'not-found', official_url_reported: null, description_reported: null, current_category_reported: null, current_chains_reported: null, current_token_metadata_reported: { symbol: null, gecko_id: null, cmc_id: null }, previous_names_reported: [], parent_protocol: { value: null, status: 'not supplied by bulk endpoint' } };
  return {
    slug: p.slug,
    source_record: 'matched',
    official_url_reported: typeof x.url === 'string' ? x.url : null,
    url_evidence: 'DefiLlama bulk directory field only; not independently authenticated as official',
    description_reported: typeof x.description === 'string' ? x.description : null,
    current_category_reported: typeof x.category === 'string' ? x.category : null,
    current_chains_reported: Array.isArray(x.chains) ? x.chains.filter(v => typeof v === 'string') : [],
    current_token_metadata_reported: { symbol: typeof x.symbol === 'string' && x.symbol !== '-' ? x.symbol : null, gecko_id: typeof x.gecko_id === 'string' ? x.gecko_id : null, cmc_id: x.cmcId == null ? null : String(x.cmcId) },
    previous_names_reported: Array.isArray(x.previousNames) ? x.previousNames.filter(v => typeof v === 'string') : [],
    parent_protocol: { value: null, status: 'not supplied by bulk endpoint' }
  };
});
const doc = {
  schema: 'placid-relay/defillama-enrichment-v1',
  source: endpoint,
  retrieved_at: new Date().toISOString(),
  raw_response_sha256: createHash('sha256').update(bytes).digest('hex'),
  raw_response_bytes: bytes.length,
  source_records: all.length,
  snapshot_records: snapshot.protocols.length,
  matched_records: rows.filter(x => x.source_record === 'matched').length,
  unmatched_slugs: rows.filter(x => x.source_record !== 'matched').map(x => x.slug),
  fields_used: ['slug', 'url', 'description', 'category', 'chains', 'symbol', 'gecko_id', 'cmcId', 'previousNames'],
  excluded_source_fields: ['tvl', 'mcap', 'change_1h', 'change_1d', 'change_7d', 'chainTvls', 'tokenBreakdowns'],
  temporal_note: 'Current directory metadata is a separate enrichment layer and does not replace or update any metric, identifier, category, chain, or date in the sealed competition snapshot.',
  rows
};
writeFileSync(new URL('./defillama-enrichment.json', import.meta.url), JSON.stringify(doc, null, 2) + '\n');
process.stdout.write(`Saved ${doc.matched_records}/${doc.snapshot_records} joined records; missing: ${doc.unmatched_slugs.join(', ') || 'none'}; SHA-256 ${doc.raw_response_sha256}\n`);
