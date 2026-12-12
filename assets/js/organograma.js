const escapeOrg=value=>{const el=document.createElement('div');el.textContent=value??'';return el.innerHTML.replace(/"/g,'&quot;').replace(/'/g,'&#39;')};
const normalizeOrgSearch=value=>String(value||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();

let organogramaItems=[];
function organogramaChildren(parentId){const pid=parentId==null?null:parentId;return organogramaItems.filter(i=>(i.parent_id??null)===pid).sort((a,b)=>a.display_order-b.display_order)}

function organogramaCardHtml(item){
  const sigla=item.sigla?`<strong class="org-card-sigla">${escapeOrg(item.sigla)}</strong>`:'';
  const descricao=item.descricao?`<span class="org-card-descricao">${escapeOrg(item.descricao)}</span>`:'';
  const tooltip=[item.sigla,item.descricao].filter(Boolean).join(' — ');
  const searchKey=escapeOrg(normalizeOrgSearch([item.sigla,item.descricao].filter(Boolean).join(' ')));
  const style=`background:${escapeOrg(item.color||'#E0E0E0')}`;
  const tag=item.link?'a':'div';
  const linkAttrs=item.link?` href="${escapeOrg(item.link)}" target="_blank" rel="noopener noreferrer"`:'';
  return `<${tag} class="org-card" data-organograma-search="${searchKey}" style="${style}" title="${escapeOrg(tooltip)}"${linkAttrs}>${sigla}${descricao}</${tag}>`;
}

function organogramaChildrenWrapHtml(parentId){
  const children=organogramaChildren(parentId);
  if(!children.length) return '';
  const lateral=[],tree=[];
  children.forEach(item=>{(item.layout==='lateral'&&!organogramaChildren(item.id).length?lateral:tree).push(item)});
  const lateralHtml=lateral.length?`<div class="org-lateral">${lateral.map((item,i)=>`<div class="org-lateral-row ${i%2===0?'side-left':'side-right'}">${organogramaCardHtml(item)}</div>`).join('')}</div>`:'';
  const treeHtml=tree.length?`<ul class="org-tree">${tree.map(item=>`<li>${organogramaCardHtml(item)}${organogramaChildrenWrapHtml(item.id)}</li>`).join('')}</ul>`:'';
  return `<div class="org-children-wrap">${lateralHtml}${treeHtml}</div>`;
}

function renderOrganogramaTree(){
  const wrap=document.querySelector('#organograma-tree-wrap');
  const roots=organogramaChildren(null);
  const html=roots.length?`<ul class="org-tree">${roots.map(item=>`<li>${organogramaCardHtml(item)}${organogramaChildrenWrapHtml(item.id)}</li>`).join('')}</ul>`:'';
  wrap.innerHTML=html||'<div class="empty-state">Nenhum cartão cadastrado ainda.</div>';
  const rootCard=wrap.querySelector(':scope>.org-tree>li>.org-card');
  if(rootCard) requestAnimationFrame(()=>rootCard.scrollIntoView({block:'center',inline:'center'}));
}

function applyOrganogramaSearch(term){
  const wrap=document.querySelector('#organograma-tree-wrap');
  const normalized=normalizeOrgSearch(term).trim();
  wrap.classList.toggle('is-searching',!!normalized);
  let first=null;
  wrap.querySelectorAll('.org-card').forEach(card=>{
    const match=!!normalized&&card.dataset.organogramaSearch.includes(normalized);
    card.classList.toggle('is-match',match);
    if(match&&!first) first=card;
  });
  if(first) first.scrollIntoView({behavior:'smooth',block:'center',inline:'center'});
}

document.querySelector('#organograma-search').oninput=e=>applyOrganogramaSearch(e.target.value);

Promise.all([
  fetch('/api/site-settings',{cache:'no-store'}).then(r=>r.json()),
  fetch('/api/organograma',{cache:'no-store'}).then(r=>r.json()),
]).then(([config,data])=>{
  document.querySelector('#notices-nav-link').hidden=!!config.settings.notices_page_blocked;
  if(config.settings.organograma_page_blocked){location.replace('index.html');return}
  organogramaItems=data.items;
  renderOrganogramaTree();
}).catch(()=>{document.querySelector('#organograma-tree-wrap').innerHTML='<div class="empty-state">Não foi possível carregar o organograma.</div>'});
