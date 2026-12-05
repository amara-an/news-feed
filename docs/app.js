const isKO = document.documentElement.lang === 'ko';
let endpoint = '../data/' + (isKO ? 'ko' : 'en') + '.json';
const L = isKO ? {
  title:'학술 피드',count:'번역 기사',empty:'아직 게시된 번역 기사가 없습니다.',
  updated:'마지막 갱신',all:'전체'
} : {
  title:'Academic Feed',count:'English articles',empty:'No articles yet.',
  updated:'Last update',all:'All'
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => (
  {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateKST = s => new Date(s).toLocaleDateString(isKO?'ko-KR':'en-CA',{
  timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'
});
let articles = [], selected = L.all;
const el = id => document.getElementById(id);
function render() {
  const sources = [L.all,...new Set(articles.map(a=>a.source))];
  el('filters').innerHTML = sources.map(s =>
    '<button class="'+(selected === s ? 'active':'')+'" data-source="'+esc(s)+'">'+esc(s)+'</button>').join('');
  el('filters').querySelectorAll('button').forEach(b => b.onclick = () => {selected=b.dataset.source;render();});
  const filtered = articles.filter(a => selected === L.all || a.source === selected);
  let last='',html='';
  for(const a of filtered) {
    const day = dateKST(a.published_at);
    if(day !== last) {html+='<div class="day">'+esc(day)+'</div>';last=day;}
    let url='#';try{const u=new URL(a.url);if(['https:','http:'].includes(u.protocol))url=u.toString();}catch{}
    html+='<article class="card"><div class="meta">'+esc(a.category)+' · '+esc(a.source)+' · '+esc(day)+'</div>'+
      '<div class="title"><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+
      esc(isKO ? (a.title_ko ?? a.title) : a.title)+'</a></div>'+
      '<div class="summary">'+esc(isKO ? (a.summary_ko ?? a.summary) : a.summary)+'</div></article>';
  }
  el('feed').innerHTML = html || '<p class="empty">'+L.empty+'</p>';
  for (const summary of el('feed').querySelectorAll('.summary')) {
    summary.style.whiteSpace = 'pre-wrap';
    summary.style.overflowWrap = 'anywhere';
    summary.style.display = '-webkit-box';
    summary.style.webkitBoxOrient = 'vertical';
    summary.style.webkitLineClamp = '3';
    summary.style.overflow = 'hidden';
    if (summary.scrollHeight <= summary.clientHeight + 1) {
      summary.style.display = 'block';
      summary.style.webkitLineClamp = '';
      summary.style.overflow = '';
      continue;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = isKO ? '초록 펼치기 ▾' : 'Expand abstract ▾';
    button.setAttribute('aria-expanded', 'false');
    button.style.cssText = 'display:block;margin:8px auto 0;padding:6px 14px;cursor:pointer;font:inherit;';
    summary.after(button);
    button.onclick = () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      summary.style.display = expanded ? '-webkit-box' : 'block';
      summary.style.webkitLineClamp = expanded ? '3' : '';
      summary.style.overflow = expanded ? 'hidden' : '';
      button.setAttribute('aria-expanded', String(!expanded));
      button.textContent = expanded ? (isKO ? '초록 펼치기 ▾' : 'Expand abstract ▾') : (isKO ? '초록 접기 ▴' : 'Collapse abstract ▴');
    };
  }
}
async function load() {
  try {
    if(isKO){
      const manifest=await fetch('../data/ko-index.json',{cache:'no-store'});
      if(!manifest.ok)throw new Error('Archive index HTTP '+manifest.status);
      const {files}=await manifest.json();
      const requested=new URLSearchParams(location.search).get('file');
      const file=files.includes(requested)?requested:files[0];
      endpoint='../data/'+file;
      const nav=document.createElement('nav');
      nav.setAttribute('aria-label','한국어 피드 보관 파일');
      files.forEach((name,i)=>{const a=document.createElement('a');a.href='?file='+encodeURIComponent(name);a.textContent=' '+(i+1)+'번 파일 ';if(name===file)a.setAttribute('aria-current','page');nav.append(a);});
      el('filters').before(nav);
    }
    const response=await fetch(endpoint,{cache:'no-store'});
    if(!response.ok)throw new Error('HTTP '+response.status);
    const data=await response.json();
    articles=(data.articles||[]).slice().sort((a,b)=>b.published_at.localeCompare(a.published_at));
    const confirmation = !isKO && /^\d{4}-\d{2}-\d{2}$/.test(data.translation_confirmed_on ?? '')
      ? data.translation_confirmed_on + ' 번역 확인' : '';
    if (confirmation && articles.length === 0) {
      el('status').textContent = confirmation;
      el('filters').replaceChildren();
      el('feed').replaceChildren();
      return;
    }
    el('status').textContent=(confirmation ? confirmation + ' · ' : '')+articles.length+' '+L.count+' · '+L.updated+': '+(data.updated_at?new Date(data.updated_at).toLocaleString(isKO?'ko-KR':'en-GB',{timeZone:'Asia/Seoul'}):'-')+' · 30 days';
    render();
  } catch(e) {el('status').textContent='Error: '+e.message;}
}
load();
