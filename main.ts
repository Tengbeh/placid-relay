import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { boardIssue, buildRadar, diagnoseValuation, parseSnapshot, safeScript, type Enrichment, type PrimaryEvidence, type WatchlistAudit } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const root = dirname(fileURLToPath(import.meta.url));
function readJson<T>(path:string):T { const bytes=readFileSync(path);return JSON.parse(path.endsWith('.gz')?gunzipSync(bytes).toString('utf8'):bytes.toString('utf8')) as T; }
function arg(name: string, fallback: string): string {
  const i = process.argv.indexOf(`--${name}`);
  if (i >= 0 && process.argv[i + 1]) return process.argv[i + 1]!;
  const eq = process.argv.find(v => v.startsWith(`--${name}=`));
  return eq ? eq.slice(name.length + 3) : fallback;
}
const inputArg = arg('input', '/input');
let input = inputArg.endsWith('.json') || inputArg.endsWith('.json.gz') ? inputArg : join(inputArg, 'snapshot.json');
if(!existsSync(input)&&existsSync(`${input}.gz`))input=`${input}.gz`;
const out = resolve(arg('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output'));
if (!existsSync(input)) {
  process.stderr.write(`Placid Relay: snapshot not found at ${input}. Pass --input <snapshot.json|directory>.\n`);
  process.exit(2);
}
const snapshotBytes=input.endsWith('.gz')?gunzipSync(readFileSync(input)):readFileSync(input);
const snapshot = parseSnapshot(snapshotBytes.toString('utf8'));
const enrichment = readJson<Enrichment>(join(root,'research/defillama-enrichment.json.gz'));
const primary = readJson<PrimaryEvidence>(join(root,'research/primary-evidence.json.gz'));
const siteAudit = readJson<WatchlistAudit>(join(root,'research/watchlist-site-audit.json.gz'));
if(enrichment.schema!=='placid-relay/defillama-enrichment-v1'||typeof enrichment.source!=='string'||!/^https:\/\//.test(enrichment.source)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(enrichment.retrieved_at)||!/^([a-f0-9]{64})$/.test(enrichment.raw_response_sha256))throw new Error('Research enrichment provenance is invalid.');
if(enrichment.rows.length!==snapshot.protocols.length||enrichment.snapshot_records!==snapshot.protocols.length)throw new Error('Research enrichment must cover each sealed snapshot slug exactly once.');
if(enrichment.matched_records+enrichment.unmatched_slugs.length!==snapshot.protocols.length)throw new Error('Research enrichment coverage counts do not reconcile.');
const seenResearch=new Set(enrichment.rows.map(r=>r.slug));if(seenResearch.size!==snapshot.protocols.length||snapshot.protocols.some(p=>!seenResearch.has(p.slug)))throw new Error('Research enrichment slugs do not exactly match snapshot membership.');
for(const r of enrichment.rows){if(!['matched','not-found'].includes(r.source_record)||!(r.official_url_reported===null||typeof r.official_url_reported==='string'&&/^https?:\/\//.test(r.official_url_reported))||!(r.description_reported===null||typeof r.description_reported==='string')||!(r.current_category_reported===null||typeof r.current_category_reported==='string')||!(r.current_chains_reported===null||Array.isArray(r.current_chains_reported)&&r.current_chains_reported.every(x=>typeof x==='string'))||!Array.isArray(r.previous_names_reported)||r.previous_names_reported.some(x=>typeof x!=='string'))throw new Error(`Malformed research enrichment row: ${r.slug}`);}
if(primary.schema!=='placid-relay/primary-evidence-v1'||!/^\d{4}-\d\d-\d\d$/.test(primary.retrieved_date)||!Array.isArray(primary.records))throw new Error('Primary research provenance is invalid.');
const primarySeen=new Set<string>();for(const r of primary.records){if(!snapshot.protocols.some(p=>p.slug===r.slug)||primarySeen.has(r.slug)||!/^\d{4}-\d\d-\d\d$/.test(r.reviewed_at)||!Number.isInteger(r.evidence_confidence)||r.evidence_confidence<0||r.evidence_confidence>100||!Array.isArray(r.evidence)||r.evidence.some(e=>typeof e.url!=='string'||!/^https:\/\//.test(e.url)||typeof e.claim!=='string'))throw new Error(`Malformed primary evidence row: ${r.slug}`);primarySeen.add(r.slug);}
if(siteAudit.schema!=='placid-relay/watchlist-site-audit-v1'||siteAudit.snapshot_watchlist_count!==snapshot.watchlist.length||siteAudit.records.length!==snapshot.watchlist.length||siteAudit.records.some((r,i)=>r.slug!==snapshot.watchlist[i]||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(r.retrieved_date)||!(r.source_reported_url===null||/^https?:\/\//.test(r.source_reported_url))||!(r.final_url===null||/^https?:\/\//.test(r.final_url))||!(r.body_sha256===null||/^[a-f0-9]{64}$/.test(r.body_sha256))||!['usable','blocked','script-shell','empty','error'].includes(r.content_status)||typeof r.content_status_note!=='string'||!r.content_status_note.trim()))throw new Error('Dated watchlist website audit does not exactly match the sealed watchlist or has invalid provenance.');
const radar = buildRadar(snapshot,enrichment,primary,siteAudit);
const valuationDiagnostic=diagnoseValuation(snapshot,enrichment);
const issue = boardIssue(radar.board, snapshot);
if (issue) { process.stderr.write(`Placid Relay: board rejected: ${issue}\n`); process.exit(1); }
mkdirSync(out, { recursive: true, mode: 0o755 });
mkdirSync(join(out, 'dashboard'), { recursive: true, mode: 0o755 });
mkdirSync(join(out, 'screenshots'), { recursive: true, mode: 0o755 });
const snapshotHash=createHash('sha256').update(snapshotBytes).digest('hex');
writeFileSync(join(out, 'board.json'), `${JSON.stringify({ schema: 'placid-relay/board-v1', as_of: snapshot.as_of, source: snapshot.source, snapshot_json_sha256:snapshotHash, universe:{protocols:radar.summary.total,ranked_rows:radar.summary.board_rows,screened_leads:radar.summary.candidates,watchlist_covered:radar.summary.watchlist_covered,watchlist_size:snapshot.watchlist.length}, research:radar.research,summary:radar.summary,methodology:radar.model, rows: radar.board.map((p, i) => ({ ...p, rank: i + 1, implied_value_usd: p.value_usd })) })}\n`, { mode: 0o644 });
writeFileSync(join(out, 'data.js'), safeScript(radar), { mode: 0o644 });
writeFileSync(join(out, 'valuation-diagnostic.json'), `${JSON.stringify(valuationDiagnostic)}\n`, { mode: 0o644 });
function copyTree(from: string, to: string): string[] {
  mkdirSync(to, { recursive: true, mode: 0o755 });
  const names: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const src = join(from, name), dest = join(to, name);
    if (statSync(src).isDirectory()) names.push(...copyTree(src, dest).map(v => `${name}/${v}`));
    else { copyFileSync(src, dest); names.push(name); }
  }
  return names;
}
const pageFiles = copyTree(join(root, 'dashboard'), join(out, 'dashboard'));
const shots = readdirSync(join(root, 'screenshots')).filter(n => !n.startsWith('.')).sort();
if (shots.length < 3 || shots.length > 4) { process.stderr.write(`Placid Relay: screenshots/ has ${shots.length} images; expected 3 or 4.\n`); process.exit(1); }
for (const name of shots) {
  if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) throw new Error(`Invalid screenshot name: ${name}`);
  copyFileSync(join(root, 'screenshots', name), join(out, 'screenshots', name));
}
const dossier = buildDossier(out, { text_max_bytes: 65_536, screenshots: { max: 4, max_bytes: 524_288 }, dashboard: { max_files: 400, max_bytes: 4_194_304 } });
writeFileSync(join(out, 'dossier.json'), dossier, { mode: 0o644 });
process.stdout.write(`Placid Relay: ${snapshot.protocols.length} snapshot protocols · ${radar.summary.candidates} unverified lead screens · ${radar.board.length} ranked rows · ${radar.summary.watchlist_covered}/${snapshot.watchlist.length} watchlist records covered.\n`);
process.stdout.write(`Valuation holdout: ${valuationDiagnostic.common_heldout_families}/${valuationDiagnostic.unique_token_families} token families; category median ${valuationDiagnostic.category_median.median_absolute_log_error===null?'unavailable':valuationDiagnostic.category_median.median_absolute_log_error} log error; global median ${valuationDiagnostic.global_median_baseline_same_heldouts.median_absolute_log_error===null?'unavailable':valuationDiagnostic.global_median_baseline_same_heldouts.median_absolute_log_error}.\n`);
process.stdout.write(`Output: ${join(out, 'board.json')}, data.js, valuation-diagnostic.json, dashboard/ (${pageFiles.length} files), screenshots/ (${shots.length}), dossier.json\n`);
