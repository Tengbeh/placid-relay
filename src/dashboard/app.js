/* Placid Relay static client. It consumes only the generated snapshot payload. */
(function () {
  'use strict';
  const DATA = window.PLACID_DATA;
  const $ = (id) => document.getElementById(id);
  if (!DATA || !Array.isArray(DATA.protocols) || !Array.isArray(DATA.board)) {
    document.body.textContent = 'Placid Relay could not read its offline dataset. Run node main.ts with the sealed snapshot to generate data.js.';
    return;
  }
  const STORAGE='placid-relay:v1', slugs=new Set(DATA.protocols.map(p=>p.slug));
  const plans=DATA.protocols.filter(p=>p.candidate), taskIds=new Set(plans.flatMap(p=>p.farm_plan.steps.map((x)=>`${p.slug}:${x.title}`)));
  const saved=readSaved();
  const state={page:'overview',query:'',token:[],chain:[],category:[],leadsOnly:false,minScore:0,maxScore:100,minTvl:0,minValue:0,minConfidence:0,risk:'all',access:'all',sort:'value',direction:'desc',pageIndex:0,favoritesOnly:false,farmQuery:'',farmRisk:'all',farmFavorites:false,...saved.preferences};
  const PAGE_SIZE=18;let farmLimit=24;
  const favorites=new Set(saved.favorites),completed=new Set(saved.completed),budgets=Object.assign(Object.create(null),saved.budgets),notes=Object.assign(Object.create(null),saved.notes);
  let note=saved.note,returnFocus=null;
  if(saved.invalid){const warning=el('div','storage-warning','Saved local settings were invalid or stale; unsupported entries were ignored.');warning.setAttribute('role','status');document.querySelector('.main').prepend(warning);}
  if (DATA.protocols.length && typeof DATA.protocols[0].comparable?.peer_slugs?.length === 'number' && DATA.protocols[0].comparable.peer_slugs.length === 0) {
    DATA.protocols.forEach(p=>{if(DATA.comparable_cohorts[p.category])p.comparable=DATA.comparable_cohorts[p.category];});
  }
  if (DATA.board.length && typeof DATA.board[0] === 'string') {
    const bySlug=new Map(DATA.protocols.map(p=>[p.slug,p])); DATA.board=DATA.board.map(slug=>bySlug.get(slug)).filter(Boolean);
  }
  const LEADS=()=>DATA.board.filter(p=>p.candidate);
  function readSaved(){const empty={favorites:[],completed:[],budgets:Object.create(null),notes:Object.create(null),note:'',preferences:{},invalid:false};try{const raw=localStorage.getItem(STORAGE);if(!raw)return empty;const x=JSON.parse(raw);if(!x||Object.getPrototypeOf(x)!==Object.prototype)return {...empty,invalid:true};const out={...empty};out.invalid=!Array.isArray(x.favorites)||!Array.isArray(x.completed)||!x.budgets||Object.getPrototypeOf(x.budgets)!==Object.prototype||!x.notes||Object.getPrototypeOf(x.notes)!==Object.prototype||typeof x.note!=='string'||x.note.length>5000;out.favorites=Array.isArray(x.favorites)?x.favorites.filter(v=>typeof v==='string'&&slugs.has(v)):[];out.completed=Array.isArray(x.completed)?x.completed.filter(v=>typeof v==='string'&&taskIds.has(v)):[];if(out.favorites.length!==(x.favorites||[]).length||out.completed.length!==(x.completed||[]).length)out.invalid=true;for(const [k,v] of Object.entries(x.budgets||{}))if(slugs.has(k)&&typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1_000_000)out.budgets[k]=v;else out.invalid=true;for(const [k,v] of Object.entries(x.notes||{}))if(slugs.has(k)&&typeof v==='string'&&v.length<=2000)out.notes[k]=v;else out.invalid=true;out.note=typeof x.note==='string'?x.note.slice(0,5000):'';if(x.preferences&&Object.getPrototypeOf(x.preferences)===Object.prototype){const p=x.preferences;out.preferences={query:typeof p.query==='string'?p.query.slice(0,100):'',token:Array.isArray(p.token)?p.token.filter(v=>['verified-tokenless','native-traded','wrapped-bridged','liquid-staking','governance','uncertain','insufficient-evidence'].includes(v)):[],chain:Array.isArray(p.chain)?p.chain.filter(v=>DATA.protocols.some(p=>p.chains.includes(v))):[],category:Array.isArray(p.category)?p.category.filter(v=>DATA.protocols.some(p=>p.category===v)):[],minScore:Number.isFinite(p.minScore)?Math.max(0,Math.min(100,p.minScore)):0,maxScore:Number.isFinite(p.maxScore)?Math.max(0,Math.min(100,p.maxScore)):100,minTvl:Number.isFinite(p.minTvl)?Math.max(0,p.minTvl):0,minValue:Number.isFinite(p.minValue)?Math.max(0,p.minValue):0,minConfidence:Number.isFinite(p.minConfidence)?Math.max(0,Math.min(100,p.minConfidence)):0,risk:['all','low','medium','high'].includes(p.risk)?p.risk:'all',access:['all','free','optional'].includes(p.access)?p.access:'all',sort:['value','pois','tvl','confidence','name'].includes(p.sort)?p.sort:'value',direction:p.direction==='asc'?'asc':'desc',favoritesOnly:p.favoritesOnly===true,leadsOnly:p.leadsOnly===true,farmRisk:['all','low','medium','high'].includes(p.farmRisk)?p.farmRisk:'all',farmFavorites:p.farmFavorites===true,farmQuery:typeof p.farmQuery==='string'?p.farmQuery.slice(0,100):''};}return out;}catch(_){return {...empty,invalid:true};}}
  function persist(){try{localStorage.setItem(STORAGE,JSON.stringify({favorites:[...favorites],completed:[...completed],budgets,notes,note,preferences:{query:state.query,token:state.token,chain:state.chain,category:state.category,leadsOnly:state.leadsOnly,minScore:state.minScore,maxScore:state.maxScore,minTvl:state.minTvl,minValue:state.minValue,minConfidence:state.minConfidence,risk:state.risk,access:state.access,sort:state.sort,direction:state.direction,favoritesOnly:state.favoritesOnly,farmRisk:state.farmRisk,farmFavorites:state.farmFavorites,farmQuery:state.farmQuery}}));}catch(_){}}
  function taskKey(p,item){return `${p.slug}:${item.title}`;}
  function el(tag, cls, text) { const x = document.createElement(tag); if (cls) x.className = cls; if (text !== undefined) x.textContent = String(text); return x; }
  function fmtUsd(n, compact) {
    if (!Number.isFinite(n)) return 'Unknown';
    if (compact !== false) {
      if (n >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T';
      if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
      if (n >= 1e6) return '$' + (n / 1e6).toFixed(n >= 1e8 ? 0 : 1) + 'M';
      if (n >= 1e3) return '$' + (n / 1e3).toFixed(0) + 'K';
    }
    return '$' + new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
  }
  function number(n) { return new Intl.NumberFormat('en-US').format(n); }
  function initials(name) { return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase(); }
  function tokenBadge(p) {
    const b = el('span', 'token-badge', p.token_label);
    if (p.ontology === 'native-traded' || p.ontology === 'governance') b.classList.add('recorded');
    else if (p.ontology === 'wrapped-bridged' || p.ontology === 'liquid-staking') b.classList.add('derivative');
    else if (p.ontology === 'uncertain') b.classList.add('review');
    else b.classList.add('unknown');
    return b;
  }
  function opportunityBadge(p){const text=p.candidate?'Unverified lead':p.primary_evidence?p.opportunity_status:'Reference / review';return el('span','opportunity-badge'+(p.candidate?' lead':''),text);}
  function confidenceNode(p) {
    const n = el('span', 'confidence ' + (p.confidence !== null&&p.confidence >= 70 ? 'high' : 'limited'), p.confidence===null?'No primary-source review':`${p.confidence_label} · ${p.confidence}%`);
    return n;
  }
  function favoriteButton(p) {
    const b = el('button', 'star-button' + (favorites.has(p.slug) ? ' selected' : ''), favorites.has(p.slug) ? '★' : '☆');
    b.type = 'button'; b.title = favorites.has(p.slug) ? 'Remove favorite' : 'Save favorite'; b.setAttribute('aria-label', b.title);
    b.addEventListener('click', (e) => { e.stopPropagation(); toggleFavorite(p.slug); }); return b;
  }
  function protocolCell(p) {
    const wrap = el('div', 'protocol-cell'); wrap.append(el('span', 'avatar', initials(p.name)));
    const txt = el('span'); txt.append(el('span', 'protocol-name', p.name), el('span', 'protocol-slug', p.slug)); wrap.append(txt); return wrap;
  }
  function setText(id, text) { const n = $(id); if (n) n.textContent = text; }
  function valuesForFilter() {
    let rows = DATA.protocols.filter(p => {
      if (state.query && !(p.name + ' ' + p.slug).toLowerCase().includes(state.query)) return false;
      if (state.favoritesOnly && !favorites.has(p.slug)) return false;
      if (state.token.length&&!state.token.includes(p.ontology)) return false;
      if(state.leadsOnly&&!p.candidate)return false;
      if(state.chain.length&&!state.chain.some(c=>p.chains.includes(c)))return false;
      if(state.category.length&&!state.category.includes(p.category||'Uncategorized'))return false;
      if (p.pois < state.minScore || p.pois > state.maxScore || p.tvl_usd < state.minTvl || (p.candidate&&p.value_usd < state.minValue) || (p.confidence??0) < state.minConfidence) return false;
      if (state.risk !== 'all' && p.farm_plan.risk !== state.risk) return false;
      if(state.access==='free'&&p.farm_plan.steps.some(x=>x.cost_kind==='optional'))return false;
      if(state.access==='optional'&&!p.farm_plan.steps.some(x=>x.cost_kind==='optional'))return false;
      return true;
    });
    const sorters = {
      value: (a, b) => (a.candidate?a.value_usd:null)==null?((b.candidate?b.value_usd:null)==null?0:1):((b.candidate?b.value_usd:null)==null?-1:(a.value_usd-b.value_usd)),
      pois: (a, b) => a.pois-b.pois,
      tvl: (a, b) => a.tvl_usd-b.tvl_usd,
      confidence: (a, b) => (a.confidence??-1)-(b.confidence??-1),
      name: (a, b) => a.name.localeCompare(b.name)
    };
    rows.sort((a,b)=>{const av=state.sort==='value'?(a.candidate?a.value_usd:null):state.sort==='confidence'?a.confidence:a[state.sort],bv=state.sort==='value'?(b.candidate?b.value_usd:null):state.sort==='confidence'?b.confidence:b[state.sort];if(av==null||bv==null){if(av==null&&bv!=null)return 1;if(bv==null&&av!=null)return -1;}let d=(sorters[state.sort]||sorters.value)(a,b);if(state.direction==='desc')d=-d;return d||a.slug.localeCompare(b.slug);});
    return rows;
  }
  function toggleFavorite(slug) { favorites.has(slug) ? favorites.delete(slug) : favorites.add(slug); persist(); updateFavoriteLabels(); renderRadar(); if (state.page === 'farming') renderFarming(); }
  function updateFavoriteLabels() { setText('favorite-count', String(favorites.size)); }
  function navigate(page) {
    state.page = page; document.querySelectorAll('.page').forEach(p => p.classList.toggle('active', p.id === `page-${page}`));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    const names = { overview: 'Overview', radar: 'Opportunity radar', farming: 'Participation planner', methodology: 'Methodology' };
    setText('crumb-current', names[page] || 'Overview'); window.scrollTo(0, 0);
    if (page === 'radar') renderRadar(); if (page === 'farming') renderFarming();
  }
  document.querySelectorAll('[data-page]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.page)));
  document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => navigate(b.dataset.goto)));

  function initHeader() {
    const s = DATA.summary;
    ['metric-total','metric-candidates','metric-excluded','metric-tokenless','metric-existing','metric-high-confidence','metric-uncertain'].forEach((id,i)=>setText(id,number([s.total,s.candidates,s.non_leads,s.verified_tokenless,s.existing_asset_exclusions,s.high_confidence_leads,s.uncertain][i])));
    setText('metric-score', String(s.avg_pois)); setText('metric-watch', `Verified tokenless: ${s.verified_tokenless} · watchlist ${s.watchlist_covered}/${DATA.watchlist_size}`);
    setText('nav-count', number(s.candidates)); setText('rail-date', DATA.as_of); setText('snapshot-date', DATA.as_of); setText('footer-date', DATA.as_of); setText('readout-date', DATA.as_of);
    const top = DATA.board.find(p=>p.candidate);
    if (top) {
      setText('featured-name', top.name); setText('featured-meta', `${top.chains.join(' / ')} · ${top.category || 'Uncategorized'} · TVL ${fmtUsd(top.tvl_usd)}`);
      setText('featured-value', fmtUsd(top.value_usd, false)); setText('featured-pois', `POIS ${top.pois.toFixed(1)}`); setText('featured-confidence', `Research ${top.confidence===null?'unknown':top.confidence+'%'}`);
      $('featured-open').addEventListener('click', () => openDetail(top.slug));
    }
    const high = LEADS().filter(p => p.pois >= 70).length;
    setText('readout-text', `${s.candidates} unverified leads pass the record screen; ${s.watchlist_covered}/${DATA.watchlist_size} watchlist rows remain on the ranked board. ${s.verified_tokenless} are independently verified tokenless. ${DATA.research?.watchlist_primary_reviewed_records??0} watchlist records have focused primary-source review; other records need research. ${high} leads score at least 70 POIS; opportunity does not imply launch odds.`);
    setText('provenance-copy', `This build reads ${s.total} sealed records as of ${DATA.as_of}. Current directory metadata was retrieved ${DATA.research?.enrichment_retrieved_at??'on an unknown date'} and never replaces snapshot metrics.`);
    setText('limitations-copy', `${s.uncertain} records carry token fields without independently verified native/trading status; ${s.wrapped_bridged_clues + s.liquid_staking_clues} carry a derivative clue. TVL can be temporarily inflated or double counted; a seven-day change is not historical growth; listing age is only the observed tracking start. Candidate status is a screen requiring external verification.`);
    setText('source-name', DATA.source); setText('source-date', DATA.as_of); setText('source-count', number(s.total)); setText('source-floor', `${DATA.watchlist_size} mandatory slugs`); setText('source-coverage', `${s.watchlist_covered} / ${DATA.watchlist_size}`);
    setText('source-fetches', `${DATA.research?.watchlist_page_fetches??0} homepage fetches · ${DATA.research?.watchlist_page_usable??0} usable text · ${DATA.research?.watchlist_page_script_shell??0} shell · ${DATA.research?.watchlist_page_empty??0} empty · ${DATA.research?.watchlist_page_content_blocked??0} blocked content`);
    setText('source-reviews', `${DATA.research?.watchlist_primary_reviewed_records??0} / ${DATA.watchlist_size} watchlist rows with focused primary-source review`);
    setText('about-date', DATA.research?.primary_review_date??'unknown'); setText('about-snapshot', DATA.as_of);
    setText('total-count', number(s.total)); setText('candidate-count', number(s.candidates)); setText('verified-count', number(s.verified_tokenless));
    setText('excluded-count', number(s.non_leads)); setText('average-pois', s.avg_pois.toFixed(1));
    updateFavoriteLabels();
  }

  function svgNode(tag, attrs, text) {
    const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(k => n.setAttribute(k, attrs[k])); if (text !== undefined) n.textContent = text; return n;
  }
  function drawScoreChart() {
    const data = LEADS(), bins = Array.from({ length: 10 }, (_, i) => ({ label: `${i * 10}–${i * 10 + 9}`, value: 0 }));
    data.forEach(p => bins[Math.min(9, Math.floor(p.pois / 10))].value++);
    const max = Math.max(1, ...bins.map(b => b.value)); const svg = svgNode('svg', { viewBox: '0 0 600 150', role: 'img', 'aria-label': 'Histogram of opportunity scores in ten point ranges' });
    const defs = svgNode('defs'); const grad = svgNode('linearGradient', { id: 'score-gradient', x1: '0', x2: '0', y1: '0', y2: '1' }); grad.append(svgNode('stop', { offset: '0%', 'stop-color': '#9b88f3' }), svgNode('stop', { offset: '100%', 'stop-color': '#477f98' })); defs.append(grad); svg.append(defs);
    [0, 1, 2].forEach(i => svg.append(svgNode('line', { x1: 34, x2: 590, y1: 20 + i * 43, y2: 20 + i * 43, stroke: '#263143', 'stroke-width': '1' })));
    bins.forEach((b, i) => {
      const x = 40 + i * 54, h = Math.max(1, (b.value / max) * 92), y = 116 - h;
      const rect = svgNode('rect', { x, y, width: 30, height: h, rx: 3, fill: 'url(#score-gradient)', opacity: '.92' }); rect.append(svgNode('title', {}, `${b.label} POIS: ${b.value} protocols`)); svg.append(rect);
      svg.append(svgNode('text', { x: x + 15, y: 137, fill: '#718097', 'font-size': '8', 'text-anchor': 'middle', 'font-family': 'monospace' }, b.label));
      if (b.value) svg.append(svgNode('text', { x: x + 15, y: y - 5, fill: '#a7b2c3', 'font-size': '8', 'text-anchor': 'middle', 'font-family': 'monospace' }, b.value));
    });
    const host = $('score-chart'); host.replaceChildren(svg);
  }
  function drawBars(hostId, counts, limit, colorClass) {
    const host = $(hostId); host.replaceChildren(); const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, limit); const max = Math.max(1, ...entries.map(e => e[1]));
    entries.forEach(([name, count]) => { const row = el('div', 'bar-row'); row.append(el('span', 'bar-name', name)); const track = el('span', 'bar-track'); const fill = el('i', 'bar-fill' + (colorClass ? ` ${colorClass}` : '')); fill.style.width = `${count / max * 100}%`; track.append(fill); row.append(track, el('span', 'bar-value', count)); host.append(row); });
  }
  function drawOverviewCharts() {
    drawScoreChart(); const cats = {}, chains = {};
    LEADS().forEach(p => { cats[p.category || 'Uncategorized'] = (cats[p.category || 'Uncategorized'] || 0) + 1; p.chains.forEach(c => { chains[c] = (chains[c] || 0) + 1; }); });
    drawBars('category-chart', cats, 6); drawBars('chain-chart', chains, 8, 'cyan');
    drawTvlChart(); drawScatter(); drawScenarioChart(); drawFarmingChart();
    const preview = $('preview-body'); preview.replaceChildren();
    LEADS().slice(0, 6).forEach((p, i) => {
      const tr = el('tr', 'clickable'); tr.tabIndex=0; tr.setAttribute('aria-label',`Open ${p.name} research detail`); tr.addEventListener('click', () => openDetail(p.slug)); tr.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetail(p.slug);}});
      const first = el('td'); first.append(protocolCell(p)); const chain = el('td', 'chain-label', p.chains.slice(0, 2).join(' / ') || 'Unknown');
      tr.append(el('td', 'rank-cell', `0${i + 1}`), first, chain, el('td', '', fmtUsd(p.tvl_usd)), el('td', 'numeric value-cell', fmtUsd(p.value_usd)), el('td', 'score-pill', p.pois.toFixed(1)), el('td', 'confidence', `${p.confidence===null?'Unknown':p.confidence+'%'} · source review`)); preview.append(tr);
    });
  }
  function drawTvlChart() {
    const bins=[0,0,0,0,0,0], labels=['<$10M','$10–50M','$50–250M','$250M–1B','$1–5B','>$5B'];
    LEADS().forEach(p=>{const v=p.tvl_usd, i=v<1e7?0:v<5e7?1:v<2.5e8?2:v<1e9?3:v<5e9?4:5;bins[i]++;});
    const max=Math.max(1,...bins),svg=svgNode('svg',{viewBox:'0 0 600 150',role:'img','aria-label':'Candidate TVL histogram'});
    [0,1,2].forEach(i=>svg.append(svgNode('line',{x1:38,x2:590,y1:20+i*43,y2:20+i*43,stroke:'#263143'})));
    bins.forEach((v,i)=>{const x=48+i*88,h=Math.max(1,v/max*90),y=116-h,r=svgNode('rect',{x,y,width:46,height:h,rx:3,fill:'#579db0'});r.append(svgNode('title',{},`${labels[i]}: ${v} protocols`));svg.append(r,svgNode('text',{x:x+23,y:137,fill:'#718097','font-size':8,'text-anchor':'middle','font-family':'monospace'},labels[i]));if(v)svg.append(svgNode('text',{x:x+23,y:y-5,fill:'#a7b2c3','font-size':8,'text-anchor':'middle'},v));});
    $('tvl-chart').replaceChildren(svg);
  }
  function drawScatter() {
    const svg=svgNode('svg',{viewBox:'0 0 600 150',role:'img','aria-label':'Scatterplot of POIS and primary-source review confidence'});
    [0,25,50,75,100].forEach(v=>{const x=45+v*5.2,y=119-v*1.05;svg.append(svgNode('line',{x1:x,x2:x,y1:15,y2:120,stroke:'#222e40','stroke-width':1}),svgNode('line',{x1:44,x2:565,y1:y,y2:y,stroke:'#1d2838','stroke-width':1}));});
    svg.append(svgNode('line',{x1:44,x2:565,y1:120,y2:120,stroke:'#536178'}),svgNode('line',{x1:44,x2:44,y1:15,y2:120,stroke:'#536178'}));
    LEADS().forEach(p=>{const known=p.confidence!==null,cx=45+p.pois*5.2,cy=known?120-p.confidence*1.05:119,dot=svgNode('circle',{cx,cy,r:3,fill:known?'#9f8cf2':'#718097',opacity:.74});dot.append(svgNode('title',{},`${p.name} · POIS ${p.pois} · ${known?'primary-source confidence '+p.confidence+'%':'source confidence unknown (shown on baseline)'}`));svg.append(dot);});
    svg.append(svgNode('text',{x:300,y:145,fill:'#78879b','font-size':8,'text-anchor':'middle'},'POIS opportunity score →'),svgNode('text',{x:11,y:68,fill:'#78879b','font-size':8,transform:'rotate(-90 11 68)','text-anchor':'middle'},'Source confidence (unknown at baseline)'));$('scatter-chart').replaceChildren(svg);
  }
  function drawScenarioChart() {
    const host=$('scenario-chart');host.replaceChildren();const rows=LEADS().slice(0,7),max=Math.max(1,...rows.map(p=>p.scenarios.bull));
    rows.forEach(p=>{const row=el('div','scenario-row'),name=el('div','scenario-name',p.name),bars=el('div','scenario-bars');[['c',p.scenarios.conservative,'#5f7085'],['b',p.scenarios.base,'#8271d6'],['↑',p.scenarios.bull,'#58a8b3']].forEach(([label,val,color])=>{const line=el('div','scenario-line'),tag=el('span','',label),track=el('span','bar-track'),fill=el('i','bar-fill');fill.style.width=`${Number(val)/max*100}%`;fill.style.background=String(color);track.append(fill);line.append(tag,track,el('small','',fmtUsd(Number(val))));bars.append(line);});row.append(name,bars);host.append(row);});
  }
  function drawFarmingChart() {
    const counts={};LEADS().forEach(p=>{const key=`${p.farm_plan.category_fit} · ${p.farm_plan.risk} risk`;counts[key]=(counts[key]||0)+1;});drawBars('farming-chart',counts,7,'cyan');
  }

  function fillFilterOptions() {
    const chains = [...new Set(DATA.protocols.flatMap(p => p.chains))].sort((a, b) => a.localeCompare(b));
    const categories = [...new Set(DATA.protocols.map(p => p.category || 'Uncategorized'))].sort((a, b) => a.localeCompare(b));
    const states=['verified-tokenless','native-traded','wrapped-bridged','liquid-staking','governance','uncertain','insufficient-evidence'];
    const add=(id,values,selected)=>{const host=$(id);host.replaceChildren();values.forEach(v=>{const label=el('label','filter-check'),box=document.createElement('input');box.type='checkbox';box.value=v;box.checked=selected.includes(v);label.append(box,document.createTextNode(v));host.append(label);});};
    add('token-filter',states,state.token);add('chain-filter',chains,state.chain);add('category-filter',categories,state.category);updateFilterSummaries();
  }
  function updateFilterSummaries(){[['token-summary',state.token,'All states'],['chain-summary',state.chain,'All chains'],['category-summary',state.category,'All categories']].forEach(([id,arr,empty])=>setText(id,arr.length?`${arr.length} selected`:empty));}
  function renderRadar() {
    const rows = valuesForFilter(), pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE)); state.pageIndex = Math.min(state.pageIndex, pages - 1);
    const start = state.pageIndex * PAGE_SIZE, visible = rows.slice(start, start + PAGE_SIZE), body = $('radar-body'); body.replaceChildren();
    visible.forEach((p) => {
      const tr = el('tr', 'clickable'); tr.tabIndex=0; tr.setAttribute('aria-label',`Open ${p.name} research detail`); tr.addEventListener('click', () => openDetail(p.slug)); tr.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openDetail(p.slug);}});
      const name = el('td'); name.append(protocolCell(p));
      const chain = el('td', 'chain-label', p.chains.slice(0, 2).join(' / ') + (p.chains.length > 2 ? ` +${p.chains.length - 2}` : ''));
      const category = el('td', '', p.category || 'Uncategorized');
      const tvl = el('td', 'numeric', fmtUsd(p.tvl_usd));
      const value = el('td', 'numeric value-cell', p.candidate ? fmtUsd(p.value_usd) : '—');
      const score = el('td', 'score-pill', p.pois.toFixed(1));
      const confidence = el('td'); confidence.append(confidenceNode(p));
      const status = el('td'); status.append(tokenBadge(p));
      const star = el('td'); star.append(favoriteButton(p));
      const opportunity=el('td');opportunity.append(opportunityBadge(p));
      tr.append(el('td', 'rank-cell', p.candidate ? String(DATA.board.findIndex(x => x.slug === p.slug) + 1).padStart(2, '0') : p.watchlist?'REF':'—'), name, chain, category, tvl, value, score, confidence, status, opportunity, star);
      body.append(tr);
    });
    $('empty-state').classList.toggle('hidden', rows.length > 0); body.classList.toggle('hidden', rows.length === 0);
    setText('result-count', number(rows.length)); setText('pagination-label', rows.length ? `${start + 1}–${Math.min(start + PAGE_SIZE, rows.length)} of ${number(rows.length)}` : '0 results');
    $('previous-page').disabled = state.pageIndex === 0; $('next-page').disabled = state.pageIndex >= pages - 1;
    $('previous-page').style.opacity = state.pageIndex === 0 ? '.4' : '1'; $('next-page').style.opacity = state.pageIndex >= pages - 1 ? '.4' : '1';
    setText('table-context', `${state.sort} · ${state.direction} · ${state.favoritesOnly?'favorites only':'all matching snapshot records'}`);
    renderFilterChips();
  }
  function renderFilterChips() {
    const host=$('active-filters');host.replaceChildren();const chips=[];
    if(state.query)chips.push(`Search · ${state.query}`);
    if(state.token.length)chips.push(`Class · ${state.token.join(', ')}`);
    if(state.chain.length)chips.push(`Chain · ${state.chain.join(' OR ')}`);
    if(state.category.length)chips.push(`Category · ${state.category.join(' OR ')}`);
    if(state.minScore)chips.push(`POIS ≥ ${state.minScore}`);
    if(state.maxScore<100)chips.push(`POIS ≤ ${state.maxScore}`);
    if(state.minConfidence)chips.push(`Source confidence ≥ ${state.minConfidence}%`);
    if(state.minTvl)chips.push(`TVL ≥ ${fmtUsd(state.minTvl)}`);
    if(state.minValue)chips.push(`Value ≥ ${fmtUsd(state.minValue)}`);
    if(state.risk!=='all')chips.push(`Risk · ${state.risk}`);
    if(state.access!=='all')chips.push(`Access · ${state.access}`);
    if(state.leadsOnly)chips.push('Independent lead screen');
    if(state.favoritesOnly)chips.push('Favorites only');
    if(!chips.length){host.classList.add('hidden');return;}host.classList.remove('hidden');host.append(el('span','filter-caption','ACTIVE FILTERS'));
    chips.forEach(x=>host.append(el('span','filter-chip',x)));
  }
  function bindFilters() {
    $('search').addEventListener('input', e => { state.query = e.target.value.trim().toLowerCase(); state.pageIndex = 0;persist(); renderRadar(); });
    const group=(id,key)=>$(id).addEventListener('change',()=>{state[key]=[...$(id).querySelectorAll('input:checked')].map(x=>x.value);updateFilterSummaries();state.pageIndex=0;persist();renderRadar();});
    group('token-filter','token');group('chain-filter','chain');group('category-filter','category');
    $('leads-only').checked=state.leadsOnly;$('leads-only').addEventListener('change',e=>{state.leadsOnly=e.target.checked;persist();renderRadar();});
    $('search').value=state.query;$('score-min').value=String(state.minScore);$('score-min-label').textContent=String(state.minScore);$('score-max').value=String(state.maxScore);$('score-max-label').textContent=String(state.maxScore);$('confidence-min').value=String(state.minConfidence);$('tvl-filter').value=String(state.minTvl);$('value-filter').value=String(state.minValue);$('risk-filter').value=state.risk;$('access-filter').value=state.access;$('sort-select').value=state.sort;$('sort-direction').textContent=state.direction==='desc'?'↓':'↑';$('favorites-only').classList.toggle('selected',state.favoritesOnly);
    $('score-min').addEventListener('input', e => { state.minScore = Number(e.target.value); if(state.minScore>state.maxScore){state.maxScore=state.minScore;$('score-max').value=String(state.maxScore);setText('score-max-label',String(state.maxScore));}setText('score-min-label', e.target.value); state.pageIndex = 0;persist(); renderRadar(); });
    $('score-max').addEventListener('input', e => {state.maxScore=Number(e.target.value);if(state.maxScore<state.minScore){state.minScore=state.maxScore;$('score-min').value=String(state.minScore);setText('score-min-label',String(state.minScore));}setText('score-max-label',e.target.value);state.pageIndex=0;persist();renderRadar();});
    $('confidence-min').addEventListener('change', e => { state.minConfidence = Number(e.target.value); state.pageIndex = 0;persist(); renderRadar(); });
    $('tvl-filter').addEventListener('change', e => { state.minTvl = Number(e.target.value); state.pageIndex = 0;persist(); renderRadar(); });
    $('value-filter').addEventListener('change', e => { state.minValue = Number(e.target.value); state.pageIndex = 0;persist(); renderRadar(); });
    $('risk-filter').addEventListener('change', e => { state.risk = e.target.value; state.pageIndex = 0;persist(); renderRadar(); });
    $('access-filter').addEventListener('change', e=>{state.access=e.target.value;persist();renderRadar();});
    $('sort-select').addEventListener('change', e => { state.sort = e.target.value; state.pageIndex = 0;persist(); renderRadar(); });
    $('sort-direction').addEventListener('click',()=>{state.direction=state.direction==='desc'?'asc':'desc';$('sort-direction').textContent=state.direction==='desc'?'↓':'↑';persist();renderRadar();});
    $('previous-page').addEventListener('click', () => { state.pageIndex = Math.max(0, state.pageIndex - 1); renderRadar(); });
    $('next-page').addEventListener('click', () => { state.pageIndex++; renderRadar(); });
    $('favorites-only').addEventListener('click', () => { state.favoritesOnly = !state.favoritesOnly; $('favorites-only').classList.toggle('selected', state.favoritesOnly);persist(); renderRadar(); });
    $('clear-filters').addEventListener('click', clearFilters); $('empty-clear').addEventListener('click', clearFilters);
    $('export-csv').addEventListener('click', () => downloadCsv(valuesForFilter()));
    $('export-json').addEventListener('click', () => downloadJson(valuesForFilter())); $('method-export').addEventListener('click', () => downloadJson(DATA.board.filter(p=>p.candidate)));
    document.addEventListener('keydown', e => {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); navigate('radar'); $('search').focus(); }
      if (e.key === 'Escape') closeDetail();
      if (e.key === 'Tab' && $('detail-drawer').classList.contains('open')) {
        const list=[...$('detail-drawer').querySelectorAll('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled);
        if(list.length){const first=list[0],last=list[list.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
      }
    });
  }
  function clearFilters() {
    state.query='';state.token=[];state.chain=[];state.category=[];state.leadsOnly=false;state.minScore=0;state.maxScore=100;state.minTvl=0;state.minValue=0;state.minConfidence=0;state.risk='all';state.access='all';state.pageIndex=0;state.favoritesOnly=false;
    $('search').value='';['token-filter','chain-filter','category-filter'].forEach(id=>$(id).querySelectorAll('input').forEach(x=>x.checked=false));$('leads-only').checked=false;updateFilterSummaries();$('score-min').value='0';$('score-min-label').textContent='0';$('score-max').value='100';$('score-max-label').textContent='100';$('tvl-filter').value='0';$('confidence-min').value='0';$('value-filter').value='0';$('risk-filter').value='all';$('access-filter').value='all';$('favorites-only').classList.remove('selected');persist();renderRadar();
  }
  function download(name, content, type) { const blob = new Blob([content], { type }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 500); }
  function downloadJson(rows) { download('placid-relay-filtered.json', JSON.stringify({ as_of: DATA.as_of, rows }, null, 2), 'application/json'); }
  function downloadCsv(rows) {
    const cols = ['rank','slug','name','token_label','ontology','opportunity_status','chains','category','tvl_usd','value_usd','pois','confidence','record_completeness','watchlist'];
    const q = x => {if(x==null)return '';if(typeof x==='number'&&Number.isFinite(x))return String(x);if(typeof x==='boolean')return String(x);let v=String(x);if(/^[=+@\-\t\r]/.test(v))v="'"+v;return `"${v.replace(/"/g,'""')}"`;};
    const csv = [cols.join(','), ...rows.map(p => cols.map(k => q(k === 'chains' ? p.chains.join('|') : k==='confidence'?p.confidence:k==='value_usd'&&!p.candidate?null:p[k])).join(','))].join('\r\n');
    download('placid-relay-filtered.csv', '\ufeff' + csv, 'text/csv;charset=utf-8');
  }

  function addText(parent, tag, cls, text) { const n = el(tag, cls, text); parent.append(n); return n; }
  function section(parent, title) { const s = el('section', 'drawer-section'); s.append(el('h3', '', title)); parent.append(s); return s; }
  function stat(parent, title, value) { const d = el('div', 'drawer-stat'); d.append(el('span', '', title), el('b', '', value)); parent.append(d); }
  function openDetail(slug) {
    const p = DATA.protocols.find(x => x.slug === slug); if (!p) return;
    returnFocus=document.activeElement;
    const host = $('detail-content'); host.replaceChildren();
    const head = el('div', 'drawer-head'); head.append(el('span', 'avatar', initials(p.name)));
    const title = el('div'); title.append(el('h2', '', p.name), el('div', 'slug', p.slug)); head.append(title, favoriteButton(p));
    const close = el('button', 'drawer-close', '×'); close.type = 'button'; close.setAttribute('aria-label', 'Close detail'); close.addEventListener('click', closeDetail); head.append(close); host.append(head);
    const stats = el('div', 'drawer-summary'); stat(stats, 'TVL · SEALED SNAPSHOT', fmtUsd(p.tvl_usd)); stat(stats, 'POIS', p.pois.toFixed(1)); stat(stats, 'PRIMARY-SOURCE CONFIDENCE', p.confidence===null?'Unknown':`${p.confidence}%`);stat(stats,'RECORD COMPLETENESS',`${p.record_completeness}%`); host.append(stats);
    const verify = section(host, 'TOKEN VERIFICATION'); const line = el('div', 'status-line'); line.append(tokenBadge(p), confidenceNode(p)); verify.append(line);
    addText(verify, 'p', '', p.ontology_basis);
    addText(verify, 'p', 'muted', `Verification: ${p.verification_status} · review date: ${p.verification_date??'unknown'} · claim confidence: ${p.evidence_quality}`);
    if (p.relationship_clues.length) addText(verify, 'p', 'muted', `Relationship clues (unverified): ${p.relationship_clues.join('; ')}`);
    addText(verify, 'p', 'muted', `Snapshot token fields: gecko_id ${p.gecko_id ?? 'unknown'} · symbol ${p.symbol ?? 'unknown'} · market cap ${p.mcap_usd===null?'unknown':fmtUsd(p.mcap_usd)} · opportunity status ${p.opportunity_status}`);
    if(p.primary_evidence){const ev=el('details','drawer-section extra-detail'),sum=el('summary','','DATED PRIMARY-SOURCE FINDINGS · '+p.primary_evidence.evidence.length+' cited sources · '+(p.primary_evidence.related_assets?.length??0)+' related assets');ev.append(sum);host.append(ev);addText(ev,'p','muted',p.primary_evidence.token_status);p.primary_evidence.evidence.forEach(item=>{addText(ev,'p','',`${item.source_type}: ${item.claim}`);addText(ev,'p','muted',item.url);});for(const asset of p.primary_evidence.related_assets??[])addText(ev,'p','',`${asset.symbol} · ${asset.relationship} · underlying ${asset.underlying_asset} · ${asset.claim}`);}
    if(p.source_review){const audit=el('details','drawer-section extra-detail'),sum=el('summary','','DATED WATCHLIST PAGE FETCH · NOT DOMAIN AUTHENTICATION');audit.append(sum);host.append(audit);addText(audit,'p','',`${p.source_review.retrieved_date} · HTTP ${p.source_review.fetch_status} · content ${p.source_review.content_status}: ${p.source_review.content_status_note}`);addText(audit,'p','muted',`Source-reported URL: ${p.source_review.source_reported_url??'none'} · final response URL: ${p.source_review.final_url??'none'} · body SHA-256 ${p.source_review.body_sha256??'unavailable'}`);addText(audit,'p','',`${p.source_review.page_title??'No page title'} · ${p.source_review.page_heading??'No first heading'}`);if(p.source_review.page_excerpt)addText(audit,'p','muted',p.source_review.page_excerpt);addText(audit,'p','muted',p.source_review.review_scope+' '+p.source_review.token_status_review);}
    const overview=el('details','drawer-section extra-detail'),ovSummary=el('summary','','Protocol and source metadata');overview.append(ovSummary);host.append(overview);addText(overview,'p','',`${p.category||'Category unknown'} · ${p.chains.join(', ')||'Chain unknown'}`);addText(overview,'p','muted',`7-day snapshot TVL change: ${p.change_7d===null?'unknown':`${p.change_7d>0?'+':''}${p.change_7d}%`} · Source listing date: ${p.listed_at||'unknown'} · Sealed mcap: ${p.mcap_usd===null?'unknown':fmtUsd(p.mcap_usd)}`);if(p.description_reported)addText(overview,'p','',`Current DefiLlama description · ${p.description_reported}`);addText(overview,'p','muted',`Later directory · category ${p.current_category_reported??'unknown'} · chains ${p.current_chains_reported.join(', ')||'unknown'}`);if(p.official_url_reported)addText(overview,'p','muted',`DefiLlama-reported URL (copyable; not authenticated by itself): ${p.official_url_reported}`);if(p.official_domain_verified)addText(overview,'p','muted',`Primary-source domain reviewed: ${p.official_domain_verified} · ${p.verification_date}`);addText(overview,'p','muted',`Current directory token metadata: symbol ${p.current_token_metadata_reported.symbol??'unknown'} · Gecko id ${p.current_token_metadata_reported.gecko_id??'unknown'} · previous names ${p.previous_names_reported.join(', ')||'none reported'} · parent protocol ${p.parent_protocol_reported??p.parent_protocol_status}`);
    const pois = section(host, `POIS BREAKDOWN · ${p.pois.toFixed(1)} / 100`);
    addText(pois, 'p', 'muted', `Observed weight coverage ${p.available_weight}/100. Raw ${p.pois_raw.toFixed(2)} × source-evidence adjustment ${p.confidence_adjustment.toFixed(3)} = ${p.pois.toFixed(1)}. Missing: ${p.missing.join(', ')}.`);
    Object.entries(p.components).filter(([,v])=>v!==null).forEach(([key,value])=>{const row=el('div','contribution');row.append(el('span','',key),el('b','',value.toFixed(1)),el('small','',`Raw normalized contribution ${p.weighted[key]} · adjusted ${p.adjusted_contributions[key]}`));pois.append(row);});
    const fullScore=el('details','extra-detail'),fsum=el('summary','','Inspect POIS proxies and unavailable dimensions');fullScore.append(fsum);Object.entries(p.components).forEach(([key,value])=>{const row=el('div','contribution');row.append(el('span','',key),el('b','',value===null?'Unknown':value.toFixed(1)),el('small','',value===null?'Unavailable · omitted':`Raw contribution ${p.weighted[key]} · adjusted ${p.adjusted_contributions[key]}`));fullScore.append(row);});pois.append(fullScore);
    const valuation = section(host, 'IMPLIED VALUE SCENARIOS');
    addText(valuation, 'p', 'muted', `${p.value_label}; not FDV, token price, or user reward. ${p.value_confidence}. Ranges are sensitivity bands, not statistical confidence intervals.`);
    const grid = el('div', 'scenario-grid'); [['Conservative', p.scenarios.conservative, p.scenario_ranges.conservative], ['Base case', p.scenarios.base, p.scenario_ranges.base], ['Bull case', p.scenarios.bull, p.scenario_ranges.bull]].forEach(([label, value, range]) => { const card = el('div', 'scenario'); card.append(el('span', '', label), el('b', '', fmtUsd(value)), el('small', '', `${fmtUsd(range[0])} — ${fmtUsd(range[1])}`)); grid.append(card); }); valuation.append(grid);
    addText(valuation,'p','muted',`Sample ${p.comparable.n} · ${p.comparable.category||'no matched category'} · mcap_usd / tvl_usd · scenario ranges are sensitivity bands, not confidence intervals.`);
    const comp=el('details','extra-detail'),cs=el('summary','','Comparable selection, paired ratios and assumptions');comp.append(cs);addText(comp,'p','',p.value_method);if(p.comparable.peer_slugs.length)addText(comp,'p','muted',`Peer slug/ratio pairs: ${p.comparable.peer_slugs.map((slug,i)=>`${slug} ${p.comparable.peer_ratios[i]}×`).join(', ')}`);addText(comp,'p','muted',`Cohort p10 ${p.comparable.p10===null?'unknown':p.comparable.p10.toFixed(4)}× · median ${p.comparable.median===null?'unknown':p.comparable.median.toFixed(4)}× · p90 ${p.comparable.p90===null?'unknown':p.comparable.p90.toFixed(4)}× · source ${p.comparable.source_field}`);if(p.comparable.excluded_outliers.length)addText(comp,'p','muted',`Excluded IQR outliers: ${p.comparable.excluded_outliers.join(', ')}`);if(p.comparable.excluded_related_slugs.length)addText(comp,'p','muted',`Excluded renamed source rows: ${p.comparable.excluded_related_slugs.join(', ')}`);valuation.append(comp);
    const farming = section(host, 'PARTICIPATION PLAN'); addText(farming, 'p', 'muted', `${p.farm_plan.total_minutes[0]}–${p.farm_plan.total_minutes[1]} min (planning assumption) · ${p.farm_plan.risk} risk · ${p.farm_plan.capital}. ${p.farm_plan.eligibility}`);
    p.farm_plan.steps.forEach((item,i)=>{const step=el('details','drawer-step'),summary=el('summary','',`${String(i+1).padStart(2,'0')} · ${item.title} · ${item.minutes[0]}–${item.minutes[1]} min · ${item.risk}`);step.append(summary);addText(step,'p','',item.text);addText(step,'small','',`Cost: ${item.cost} · prerequisite: ${item.prerequisite}`);farming.append(step);});
    const risks = section(host, 'UNRESOLVED QUESTIONS & RISKS');
    p.unresolved.forEach(q => addText(risks, 'p', '', `• ${q}`));
    const next=section(host,'RECOMMENDED NEXT ACTIONS'); p.next_actions.forEach((a,i)=>addText(next,'p','',`${i+1}. ${a}`));
    const local=section(host,'PRIVATE LOCAL NOTES');const noteBox=document.createElement('textarea');noteBox.rows=3;noteBox.maxLength=2000;noteBox.setAttribute('aria-label',`Private notes for ${p.name}`);noteBox.value=notes[p.slug]??'';noteBox.addEventListener('input',()=>{if(noteBox.value)notes[p.slug]=noteBox.value.slice(0,2000);else delete notes[p.slug];persist();});local.append(noteBox);
    const refs=section(host,'SOURCE REFERENCES · COPYABLE TEXT'); p.source_references.forEach(r=>{addText(refs,'p','',`${r.name} · ${r.as_of}`);addText(refs,'p','muted',r.uri);addText(refs,'p','muted','Fields: '+r.fields.join(', '));});
    const back = $('backdrop'); back.classList.remove('hidden'); const drawer = $('detail-drawer'); drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; close.focus();
  }
  function closeDetail() { $('detail-drawer').classList.remove('open'); $('detail-drawer').setAttribute('aria-hidden', 'true'); $('backdrop').classList.add('hidden'); document.body.style.overflow = ''; if(returnFocus&&returnFocus.focus)returnFocus.focus(); }
  $('backdrop').addEventListener('click', closeDetail);

  function renderFarming() {
    const host = $('farm-cards'); host.replaceChildren(); const q = state.farmQuery;
    const rows = LEADS().filter(p => (!q || (p.name + ' ' + p.slug).toLowerCase().includes(q)) && (state.farmRisk === 'all' || p.farm_plan.risk === state.farmRisk) && (!state.farmFavorites||favorites.has(p.slug)));
    rows.slice(0,farmLimit).forEach(p => {
      const card = el('article', 'farm-card'), head = el('div', 'farm-card-head'); head.append(el('span', 'avatar', initials(p.name)));
      const title = el('div'); title.append(el('h3', '', p.name), el('p', '', `${p.chains.slice(0, 3).join(' / ')} · POIS ${p.pois.toFixed(1)}`)); head.append(title, favoriteButton(p)); card.append(head);
      const meta = el('div', 'farm-card-meta'); meta.append(el('span', '', `${p.farm_plan.total_minutes[0]}–${p.farm_plan.total_minutes[1]} min`), el('span', '', `${p.farm_plan.risk} risk`), el('span', '', 'Unverified protocol link')); card.append(meta);
      const budget = el('label','budget-field'); budget.append(el('span','','Personal budget assumption · USD'));
      const budgetInput=document.createElement('input'); budgetInput.type='number'; budgetInput.min='0'; budgetInput.step='0.01'; budgetInput.placeholder='Not set'; budgetInput.value=budgets[p.slug]??'';
      budgetInput.addEventListener('input',()=>{const v=Number(budgetInput.value);if(budgetInput.value===''||!Number.isFinite(v)||v<0||v>1_000_000)delete budgets[p.slug];else budgets[p.slug]=v;persist();updateBudgetTotal();}); budget.append(budgetInput); card.append(budget);const personal=document.createElement('textarea');personal.rows=2;personal.maxLength=2000;personal.placeholder='Private protocol note…';personal.setAttribute('aria-label',`Private note for ${p.name}`);personal.value=notes[p.slug]??'';personal.addEventListener('input',()=>{if(personal.value)notes[p.slug]=personal.value.slice(0,2000);else delete notes[p.slug];persist();});card.append(personal);
      const list = el('div', 'task-list'); p.farm_plan.steps.forEach((item, i) => {
        const key = taskKey(p,item), label = el('label', 'task-item' + (completed.has(key) ? ' done' : ''));
        const check = document.createElement('input'); check.type = 'checkbox'; check.checked = completed.has(key); check.addEventListener('change', () => { check.checked ? completed.add(key) : completed.delete(key); if (check.checked) label.classList.add('done'); else label.classList.remove('done'); persist(); updateProgress(); });
        const copy=el('span'); copy.append(el('b','',''+item.title+` · ${item.minutes[0]}–${item.minutes[1]} min`),el('br'),document.createTextNode(item.text),el('br'),el('small','',`Cost: ${item.cost} · ${item.risk} risk`)); label.append(check,copy); list.append(label);
      }); card.append(list); host.append(card);
    });
    if (!rows.length) host.append(el('div', 'empty-state', 'No farming plans match this search.'));
    const more=$('farm-more');more.classList.toggle('hidden',rows.length<=farmLimit);more.textContent=`Load more plans · ${Math.min(farmLimit,rows.length)} of ${rows.length}`;
    updateProgress();
  }
  function updateBudgetTotal(){setText('budget-total',fmtUsd(Object.values(budgets).reduce((a,v)=>a+(Number.isFinite(v)?v:0),0)));}
  function updateProgress() {
    const all = LEADS().reduce((n,p)=>n+p.farm_plan.steps.length,0), done = [...completed].filter(key => taskIds.has(key)).length;
    setText('task-progress', `${done} / ${all}`); $('task-progress-bar').style.width = `${Math.min(100, done / Math.max(1, all) * 100)}%`;
  }
  $('farm-search').value=state.farmQuery; $('farm-risk').value=state.farmRisk; $('farm-favorites').checked=state.farmFavorites;
  $('farm-search').addEventListener('input', e => { state.farmQuery = e.target.value.toLowerCase().trim(); farmLimit=24;persist(); renderFarming(); });
  $('farm-risk').addEventListener('change', e => { state.farmRisk = e.target.value; farmLimit=24;persist(); renderFarming(); });
  $('farm-favorites').addEventListener('change',e=>{state.farmFavorites=e.target.checked;farmLimit=24;persist();renderFarming();});
  $('farm-more').addEventListener('click',()=>{farmLimit+=24;renderFarming();});
  $('personal-note').value = note; $('personal-note').addEventListener('input', e => { note = e.target.value.slice(0,5000);persist(); });

  function drawWeights() {
    const host = $('weight-list'); host.replaceChildren();
    Object.entries(DATA.model.weights).forEach(([name, value]) => { const row = el('div', 'weight-row'); row.append(el('span', '', name)); const track = el('span', 'bar-track'); const fill = el('i', 'bar-fill'); fill.style.width = `${Number(value) * 4}%`; track.append(fill); row.append(track, el('b', '', `${value}%`)); host.append(row); });
  }
  $('about-button').addEventListener('click', () => $('about-dialog').showModal()); $('about-close').addEventListener('click', () => $('about-dialog').close());
  fillFilterOptions(); initHeader(); drawOverviewCharts(); drawWeights(); bindFilters();
  $('search').addEventListener('keydown', e => { if (e.key === 'Enter') $('search').blur(); });
  $('personal-note').addEventListener('keydown', e => e.stopPropagation());
  renderRadar(); updateProgress();updateBudgetTotal();
})();
