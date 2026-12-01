import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { buildRadar, diagnoseValuation, parseSnapshot, boardIssue, type PrimaryRecord, type PrimaryEvidence } from '../lib/model.ts';

const raw=gunzipSync(readFileSync(new URL('../input/snapshot.json.gz',import.meta.url))).toString('utf8');
const snapshot=parseSnapshot(raw);
const enrichment=JSON.parse(gunzipSync(readFileSync(new URL('../research/defillama-enrichment.json.gz',import.meta.url))).toString('utf8'));
const primary=JSON.parse(gunzipSync(readFileSync(new URL('../research/primary-evidence.json.gz',import.meta.url))).toString('utf8')) as PrimaryEvidence;
const radar=buildRadar(snapshot,enrichment,primary);

test('preserves the complete sealed 758-record snapshot, 40 watchlist slugs, and missing-value sentinel',()=>{
  assert.equal(snapshot.protocols.length,758);assert.equal(snapshot.watchlist.length,40);
  const p=snapshot.protocols.find(x=>x.slug==='autofinance');assert.equal(p?.mcap_usd,null);assert.equal(p?.raw_mcap_usd,-1);
});

test('strict parser rejects malformed nullable metrics, dates, arrays, ids, slugs and watchlist membership',()=>{
  const original=JSON.parse(raw) as Record<string,any>;const row=original.protocols[0];
  const bad=[
    {...original,as_of:'2026-02-30'}, {...original,source:4}, {...original,floor_usd:0},
    {...original,protocols:[{...row,tvl_usd:'unknown'}]}, {...original,protocols:[{...row,change_7d:'2'}]},
    {...original,protocols:[{...row,mcap_usd:-2}]}, {...original,protocols:[{...row,chains:['Ethereum',4]}]},
    {...original,protocols:[{...row,chains:['Ethereum','Ethereum']}]}, {...original,protocols:[{...row,category:[]} ]},
    {...original,protocols:[{...row,listed_at:'2025-02-30'}]}, {...original,protocols:[{...row,slug:'../escape'}]},
    {...original,protocols:[row,row]}, {...original,watchlist:['does-not-exist']}, {...original,watchlist:[original.watchlist[0],original.watchlist[0]]}
  ];for(const item of bad)assert.throws(()=>parseSnapshot(JSON.stringify(item)));
});

test('joins the later directory enrichment without mutating snapshot metrics or losing unmatched rows',()=>{
  assert.equal(enrichment.snapshot_records,758);assert.equal(enrichment.rows.length,758);assert.equal(enrichment.matched_records,755);
  assert.deepEqual(enrichment.unmatched_slugs,['drakewell','marginfi-lst','project-0']);
  assert.match(enrichment.raw_response_sha256,/^[a-f0-9]{64}$/);assert.match(enrichment.retrieved_at,/^2026-12-01T/);
  assert.ok(enrichment.excluded_source_fields.includes('tvl'));assert.equal(radar.research.enrichment_sha256,enrichment.raw_response_sha256);
  assert.equal(radar.protocols.find(p=>p.slug==='bittensor-dtao')?.tvl_usd,snapshot.protocols.find(p=>p.slug==='bittensor-dtao')?.tvl_usd);
});

test('keeps a descending ranked board, includes all 40 mandatory references, and retains at least 100 lead screens',()=>{
  assert.equal(radar.protocols.length,758);assert.ok(radar.board.length>=100);assert.ok(radar.summary.candidates>=100);
  assert.equal(radar.summary.watchlist_covered,40);assert.equal(boardIssue(radar.board,snapshot),null);
  assert.deepEqual(radar.board.map(p=>p.slug).sort(),[...new Set(radar.board.map(p=>p.slug))].sort());
  assert.ok(radar.board.every((p,i)=>i===0||radar.board[i-1]!.value_usd>=p.value_usd));
  assert.ok(radar.board.every(p=>Number.isSafeInteger(p.value_usd)&&p.value_usd>0));
});

test('primary source research classifies native, governance, wrapper, staking and product relationships with scoped claims',()=>{
  assert.equal(radar.summary.verified_tokenless,0);
  const dtao=radar.protocols.find(p=>p.slug==='bittensor-dtao')!;assert.equal(dtao.ontology,'native-traded');assert.equal(dtao.candidate,false);assert.match(dtao.ontology_basis,/Alpha tokens/);
  const plume=radar.protocols.find(p=>p.slug==='plume-vaults')!;assert.equal(plume.ontology,'uncertain');assert.equal(plume.candidate,false);assert.match(plume.ontology_basis,/vault\/share tokens/);
  const usdd=radar.protocols.find(p=>p.slug==='usdd')!;assert.equal(usdd.ontology,'uncertain');assert.equal(usdd.candidate,false);assert.match(usdd.ontology_basis,/stablecoin/);
  const light=radar.protocols.find(p=>p.slug==='lightning-network')!;assert.equal(light.ontology,'insufficient-evidence');assert.equal(light.candidate,false);assert.match(light.ontology_basis,/does not establish a separate/);
  const lido=radar.protocols.find(p=>p.slug==='lido')!;assert.equal(lido.ontology,'governance');assert.equal(lido.candidate,false);assert.deepEqual(lido.primary_evidence?.related_assets?.map(a=>a.symbol),['LDO','stETH','wstETH']);
  const cbeth=radar.protocols.find(p=>p.slug==='coinbase-wrapped-staked-eth')!;assert.equal(cbeth.ontology,'liquid-staking');assert.equal(cbeth.candidate,false);assert.equal(cbeth.primary_evidence?.related_assets?.[0]?.underlying_asset,'ETH staked through Coinbase');
  const wbtc=radar.protocols.find(p=>p.slug==='wbtc')!;assert.equal(wbtc.ontology,'wrapped-bridged');assert.equal(wbtc.candidate,false);assert.match(wbtc.primary_evidence?.related_assets?.[0]?.claim??'',/does not independently prove reserves/);
  const mezo=radar.protocols.find(p=>p.slug==='mezo-earn')!;assert.equal(mezo.ontology,'native-traded');assert.equal(mezo.candidate,false);assert.match(mezo.opportunity_status,/excluded-existing/);assert.deepEqual(mezo.primary_evidence?.related_assets?.map(a=>a.symbol),['MEZO','veMEZO','veBTC','MUSD']);assert.match(mezo.primary_evidence?.unresolved.join(' ')??'',/Current MEZO market listings/);
  const bitlayer=radar.protocols.find(p=>p.slug==='bitlayer-ybtc-family')!;assert.equal(bitlayer.ontology,'wrapped-bridged');assert.equal(bitlayer.candidate,false);assert.match(bitlayer.opportunity_status,/excluded-existing/);assert.deepEqual(bitlayer.primary_evidence?.related_assets?.map(a=>a.symbol),['YBTC.B','YBTC','Bitlayer Native BTC']);assert.match(bitlayer.primary_evidence?.unresolved.join(' ')??'',/bridge notice/);assert.ok(bitlayer.farm_plan.steps.every(s=>!/bridge|deposit/i.test(s.text)));
  const curvance=radar.protocols.find(p=>p.slug==='curvance')!;assert.equal(curvance.ontology,'uncertain');assert.equal(curvance.candidate,false);assert.match(curvance.opportunity_status,/token-status-conflict/);assert.match(curvance.primary_evidence?.token_status??'',/22 Nov 2025/);assert.match(curvance.primary_evidence?.token_status??'',/current documentation calls CVE/);assert.equal(curvance.farm_plan.steps.some(s=>/wallet|connect|deposit/i.test(s.text)),false);
  const bitfi=radar.protocols.find(p=>p.slug==='bitfi-basis')!;assert.equal(bitfi.ontology,'native-traded');assert.equal(bitfi.candidate,false);assert.match(bitfi.opportunity_status,/excluded-existing/);assert.deepEqual(bitfi.primary_evidence?.related_assets?.map(a=>a.symbol),['BFI','bfUSD','hbfUSD / pbfUSD','bfBTC']);assert.match(bitfi.primary_evidence?.token_status??'',/20 Nov 2026/);assert.match(bitfi.primary_evidence?.unresolved.join(' ')??'',/predates the 20 Nov 2026/);assert.ok(bitfi.farm_plan.steps.every(s=>!/claim|connect wallet|deposit/i.test(s.text)));
  for(const p of [dtao,plume,usdd,light,lido,cbeth,wbtc,mezo,bitlayer,curvance,bitfi])assert.ok(p.source_references.some(r=>r.uri.startsWith('https://'))&&p.verification_date==='2026-12-01');
});

test('all seven ontology classes have evidence-gated handling; lexical clues alone remain uncertain',()=>{
  const base=snapshot.protocols[0]!;
  const synthetic=(slug:string,ontology:PrimaryRecord['ontology'],status:string):PrimaryRecord=>({slug,reviewed_at:'2026-12-01',token_status:'TEST FIXTURE ONLY: synthetic evidence, not a real protocol claim.',ontology,opportunity_status:status,confidence:'Synthetic test fixture',evidence_confidence:70,official_domain_verified:null,relationships:[],evidence:[{url:'fixture:synthetic-test-only',claim:'Synthetic class exercise.',source_type:'test fixture'}],unresolved:[],next_actions:['Test only']});
  const fixtureSnapshot={...snapshot,protocols:[{...base,slug:'fixture-governance',name:'Fixture governance test',category:null,chains:[],tvl_usd:10_000_000,change_7d:null,mcap_usd:null,listed_at:null,gecko_id:null,symbol:null},{...base,slug:'fixture-wrapped',name:'Fixture wrapped test',category:null,chains:[],tvl_usd:10_000_000,change_7d:null,mcap_usd:null,listed_at:null,gecko_id:null,symbol:null},{...base,slug:'fixture-lst',name:'Fixture LST test',category:null,chains:[],tvl_usd:10_000_000,change_7d:null,mcap_usd:null,listed_at:null,gecko_id:null,symbol:null}],watchlist:[]};
  const evidence:PrimaryEvidence={schema:'test-only',retrieved_date:'2026-12-01',temporal_note:'synthetic fixtures only',records:[synthetic('fixture-governance','governance','excluded-existing-governance-token'),synthetic('fixture-wrapped','wrapped-bridged','excluded-wrapped-asset'),synthetic('fixture-lst','liquid-staking','excluded-staking-derivative')]};
  const out=buildRadar(fixtureSnapshot,undefined,evidence).protocols;
  assert.equal(out.find(p=>p.slug==='fixture-governance')?.ontology,'governance');assert.equal(out.find(p=>p.slug==='fixture-wrapped')?.ontology,'wrapped-bridged');assert.equal(out.find(p=>p.slug==='fixture-lst')?.ontology,'liquid-staking');
  const lexical=buildRadar({...fixtureSnapshot,protocols:[{...fixtureSnapshot.protocols[0]!,slug:'fixture-cex',name:'Example CEX',category:'CEX'}]}).protocols[0]!;assert.equal(lexical.ontology,'uncertain');assert.equal(lexical.candidate,false);assert.match(lexical.ontology_basis,/not proof/);
});

test('POIS weights total 100, proxy inputs stay distinct, and missing requested dimensions remain unknown',()=>{
  assert.equal(Object.values(radar.model.weights).reduce((a,b)=>a+b,0),100);
  for(const p of radar.protocols){const sum=Object.values(p.adjusted_contributions).reduce<number>((a,b)=>a+(b??0),0);assert.ok(Math.abs(sum-p.pois)<0.2,`${p.slug}: ${sum} != ${p.pois}`);for(const k of ['Ecosystem and market relevance','User adoption and activity','Protocol maturity and longevity','Revenue and economic sustainability','Funding and strategic backing','Ecosystem growth potential','Token-launch plausibility'])assert.equal(p.components[k],null,`${p.slug}: ${k}`);assert.ok([60,80,100].includes(p.available_weight));assert.ok(!Object.hasOwn(p.components,'Primary evidence confidence'));}
  assert.ok(radar.protocols.filter(p=>!p.primary_evidence).every(p=>p.confidence===null&&p.confidence_adjustment===.75));
  assert.equal(radar.protocols.find(p=>p.slug==='lightning-network')?.confidence_adjustment,.9);
  assert.ok(radar.protocols.every(p=>p.record_completeness>0));
});

test('POIS responds to each observed input while unavailable facts remain null',()=>{
  const base=snapshot.protocols.find(p=>p.slug==='lightning-network')!;
  const anchor={...base,slug:'fixed-scale-anchor',name:'Anchor',tvl_usd:100_000_000,chains:['Ethereum'],listed_at:'2020-01-01',change_7d:0};
  const target={...base,slug:'pois-fixture',name:'Fixture',tvl_usd:10_000_000,chains:['Ethereum'],listed_at:'2024-01-01',change_7d:0};
  const score=(p:typeof target,ev?:PrimaryRecord)=>buildRadar({...snapshot,protocols:[p,anchor],watchlist:[]},undefined,ev?{schema:'fixture',retrieved_date:'2026-12-01',temporal_note:'test',records:[ev]}:undefined).protocols.find(x=>x.slug===p.slug)!;
  const original=score(target);assert.equal(original.components['Protocol maturity and longevity'],null);assert.equal(original.components['Revenue and economic sustainability'],null);
  assert.notEqual(score({...target,tvl_usd:20_000_000}).pois,original.pois);assert.notEqual(score({...target,listed_at:'2020-01-01'}).pois,original.pois);assert.notEqual(score({...target,change_7d:25}).pois,original.pois);assert.notEqual(score({...target,chains:['Ethereum','Base','Arbitrum']}).pois,original.pois);
  const evidence=(n:number):PrimaryRecord=>({slug:target.slug,reviewed_at:'2026-12-01',token_status:'test claim',ontology:'uncertain',opportunity_status:'review',confidence:'fixture',evidence_confidence:n,official_domain_verified:null,relationships:[],evidence:[],unresolved:[],next_actions:[]});
  assert.ok(score(target,evidence(80)).pois>score(target,evidence(20)).pois);
});

test('comparable peers retain slug-ratio associations under shuffled input; sparse cohorts disclose no false outliers',()=>{
  const a=radar.board.find(p=>p.comparable.n>=5)!;assert.equal(a.comparable.peer_slugs.length,a.comparable.peer_ratios.length);assert.match(a.comparable.source_field,/snapshot.mcap_usd \/ snapshot.tvl_usd/);assert.match(a.value_method,/circulating market-cap proxy/);
  const shuffled=buildRadar({...snapshot,protocols:[...snapshot.protocols].reverse()},enrichment,primary);
  const b=shuffled.board.find(p=>p.slug===a.slug)!;assert.deepEqual(a.comparable.peer_slugs,b.comparable.peer_slugs);assert.deepEqual(a.comparable.peer_ratios,b.comparable.peer_ratios);
  const two=snapshot.protocols.filter(p=>p.category&&p.gecko_id&&p.symbol&&p.tvl_usd>0&&p.mcap_usd&&p.mcap_usd>0).slice(0,2);if(two.length===2){const small=buildRadar({...snapshot,protocols:two,watchlist:[]});assert.ok(small.protocols.every(p=>p.comparable.excluded_outliers.length===0));}
  assert.ok(radar.protocols.every(p=>p.value_label.includes('market-cap proxy')));assert.ok(radar.protocols.every(p=>p.scenarios.conservative>0&&p.scenarios.base>0&&p.scenarios.bull>0));
});

test('valuation diagnostic holds out complete gecko-id families, deduplicates peers, and compares both methods on identical rows',()=>{
  const base=snapshot.protocols[0]!;const tokens=Array.from({length:7},(_,i)=>({...base,slug:`token-${i}`,name:`Token ${i}`,category:'Lending',chains:['Ethereum'],tvl_usd:10_000_000,mcap_usd:(i+1)*10_000_000,gecko_id:`gecko-${i}`,symbol:`T${i}`}));
  tokens.push({...tokens[3]!,slug:'zz-token-3-duplicate'});
  const fixture={...snapshot,protocols:tokens,watchlist:[]};const report=diagnoseValuation(fixture),reversed=diagnoseValuation({...fixture,protocols:[...tokens].reverse()});
  assert.deepEqual(report,reversed);assert.equal(report.eligible_snapshot_records,8);assert.equal(report.unique_token_families,7);assert.deepEqual(report.deduplicated_slugs,['zz-token-3-duplicate']);assert.equal(report.category_median.n,report.global_median_baseline_same_heldouts.n);assert.equal(report.category_median.n,7);
  for(const row of report.evaluations){assert.ok(row.category_peer_pairs.every(p=>p.gecko_id!==row.gecko_id));assert.ok(row.global_peer_pairs.every(p=>p.gecko_id!==row.gecko_id));assert.equal(row.category_peer_count,row.category_peer_pairs.length);assert.equal(row.global_peer_count,row.global_peer_pairs.length);assert.ok(row.category_peer_pairs.every(p=>Math.abs(p.ratio-tokens.find(x=>x.slug===p.slug)!.mcap_usd!/tokens.find(x=>x.slug===p.slug)!.tvl_usd)<1e-8));}
  assert.ok(report.category_median.median_absolute_log_error!==null&&report.category_median.typical_multiplicative_error!==null);assert.match(report.predictand,/not FDV/);assert.match(report.limitations.join(' '),/not a temporal out-of-sample/);
});

test('unknown listing age is not imputed and value ranges are sensitivities, not CIs',()=>{
  const p=radar.protocols.find(x=>x.listed_at===null)!;assert.equal(p.age_days,null);assert.match(p.value_method,/unknown and unadjusted/);assert.match(p.value_method,/sensitivity/);
});

test('category workflows keep Bitcoin infrastructure distinctions and excluded assets reference-only',()=>{
  const lookup=(slug:string)=>radar.protocols.find(p=>p.slug===slug)!;
  assert.match(lookup('steakhouse-financial').farm_plan.category_fit,/curator|allocator/);assert.match(lookup('veda').farm_plan.category_fit,/allocator/);
  assert.equal(lookup('tori-finance').farm_plan.category_fit,'derivatives');assert.equal(lookup('lightning-network').farm_plan.category_fit,'payments');
  for(const [slug,kind] of [['b14g','staking'],['bitlayer-ybtc-family','bitcoin-anchor'],['mezo-earn','governance-incentives'],['set-protocol','index'],['subfrost','bitcoin-issuer']] as const){const p=lookup(slug);assert.equal(p.farm_plan.category_fit,kind,slug);assert.ok(!p.farm_plan.steps.some(s=>/Lightning channel|payment channel opening/i.test(s.text)),slug);}
  const fixture=(category:string)=>buildRadar({...snapshot,protocols:[{...snapshot.protocols[0]!,category,slug:`fixture-${category.toLowerCase().replaceAll(' ','-')}`}],watchlist:[]}).protocols[0]!;
  assert.equal(fixture('Yield Trading').farm_plan.category_fit,'derivatives');assert.equal(fixture('Interest Rate Derivatives').farm_plan.category_fit,'derivatives');assert.equal(fixture('Stablecoin').farm_plan.category_fit,'stablecoin');assert.ok(lookup('usdd').farm_plan.steps.every(s=>/reference|research|do not/i.test(s.title+' '+s.text)));
  for(const p of radar.protocols){const plan=p.farm_plan;assert.equal(plan.total_minutes[0],plan.steps.reduce((n,s)=>n+s.minutes[0],0));assert.equal(plan.total_minutes[1],plan.steps.reduce((n,s)=>n+s.minutes[1],0));assert.equal(plan.time_estimate_type,'planning assumption');assert.ok(plan.steps.length>=3&&plan.steps.length<=12);assert.ok(plan.steps.every(s=>s.cost&&s.prerequisite&&s.risk));if(!p.candidate)assert.ok(plan.steps.every(s=>/reference|research|do not/i.test(s.title+' '+s.text)));}
});

test('all mandatory homepage fetches are dated accessibility evidence, not token audits',()=>{
  const audit=JSON.parse(gunzipSync(readFileSync(new URL('../research/watchlist-site-audit.json.gz',import.meta.url))).toString('utf8'));
  assert.equal(audit.records.length,40);assert.equal(audit.retrieved_date,'2026-12-01');assert.ok(audit.records.every((r:any)=>r.domain_authentication.includes('does not independently authenticate')));
  const joined=buildRadar(snapshot,enrichment,primary,audit);assert.equal(joined.research.watchlist_page_fetches,40);assert.equal(joined.research.watchlist_page_successes,38);assert.equal(joined.research.watchlist_page_blocked,2);assert.equal(joined.research.watchlist_primary_reviewed_records,6);assert.equal(joined.research.watchlist_page_usable+joined.research.watchlist_page_script_shell+joined.research.watchlist_page_empty+joined.research.watchlist_page_content_blocked+joined.research.watchlist_page_errors,40);assert.equal(audit.records.find((r:any)=>r.slug==='mezo-earn')?.content_status,'empty');assert.equal(audit.records.find((r:any)=>r.slug==='hive-protocol')?.content_status,'blocked');assert.equal(audit.records.find((r:any)=>r.slug==='ember')?.content_status,'script-shell');assert.equal(audit.records.find((r:any)=>r.slug==='steakhouse-financial')?.content_status,'usable');
  assert.ok(joined.protocols.filter(p=>p.watchlist).every(p=>p.source_review));
});

test('board and dashboard transforms are deterministic for the same frozen inputs',()=>{
  assert.equal(JSON.stringify(buildRadar(snapshot,enrichment,primary)),JSON.stringify(buildRadar(parseSnapshot(raw),enrichment,primary)));
});
