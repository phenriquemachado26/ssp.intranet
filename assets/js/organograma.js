const escapeOrg=value=>{const el=document.createElement('div');el.textContent=value??'';return el.innerHTML.replace(/"/g,'&quot;').replace(/'/g,'&#39;')};
const normalizeOrgSearch=value=>String(value||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();

const ORGANOGRAMA_ICONS={
  building:'M2 8l10-5 10 5v2H2zM5 10v8m5-8v8m4-8v8m5-8v8M3 18h18M2 21h20M12 6.5v.1',
  office:'M3 21h18M5 21V3h10v18M15 9h5v12M9 7h2M9 11h2M9 15h2',
  link:'M16 9a7 7 0 1 0 -14 0a7 7 0 1 0 14 0M2 9h14M9 2c-4 0 -4 14 0 14M9 2c4 0 4 14 0 14M13 13l9 4l-4 1l2 4l-2 1l-2-4l-3 2z',
  plus:'M5 12h14M12 5v14',
  minus:'M5 12h14',
  // RN-ORGANOGRAMA-045 (pop-up de integrantes): ícones novos para o painel de integrantes do
  // cartão — mesmo padrão de traçado único em `d`, estilo stroke, já usado pelos ícones acima.
  users:'M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M15 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  person:'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
  shield:'M12 2l7 3v6c0 5-3 9-7 11-4-2-7-6-7-11V5z',
  mail:'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 2v.01L12 13 4 6.01V6h16zM4 18V8.24l7.4 6.3a1 1 0 0 0 1.2 0L20 8.24V18H4z',
  phone:'M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1-9.4 0-17-7.6-17-17 0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.2.2 2.4.6 3.6.1.4 0 .8-.2 1L6.6 10.8z',
  close:'M6 6l12 12M18 6L6 18',
  copy:'M9 9h10v10H9zM5 15H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1',
  check:'M4 12l5 5L20 7',
};
const organogramaIconSvg=key=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${ORGANOGRAMA_ICONS[key]}"/></svg>`;

let organogramaItems=[];
const organogramaPublicOpen=new Set();
let organogramaSearchActive=false;
// Navegação entre resultados da busca (setas ‹ ›, RN-ORGANOGRAMA-017): lista de cartões
// correspondentes ao termo atual, na mesma ordem usada para destacar/rolar ("first"), e o índice do
// resultado atualmente em foco — null enquanto não há nenhum resultado.
let organogramaSearchMatches=[];
let organogramaSearchActiveIndex=null;
let organogramaSearchLastTerm=null;
// RN-ORGANOGRAMA (a pedido do usuário): toda busca nova começa com a árvore inteira expandida
// (`forceOpen`), mas clicar em "Recolher" durante uma busca deve recolher de verdade — não só
// ficar sem efeito porque a busca força tudo aberto. Esta flag é a chave: quando `true`, os ramos
// continuam sendo forçados abertos pela busca (comportamento de hoje); quando `false` (usuário
// clicou em "Recolher"), os ramos voltam a obedecer `organogramaPublicOpen`/`organogramaQuadrosOpen`
// normalmente, e clicar num resultado da busca reabre só o caminho até ele antes de rolar a tela.
let organogramaSearchExpandOverride=true;
// Conteúdo mostrado na lista de resultados abaixo do campo de busca, paralelo a
// `organogramaSearchMatches` (mesmo índice) — `{icon,primary,secondary}`: nome do integrante que
// bateu com o termo (+ nome do cartão como legenda, para não perder o "onde está localizado") ou,
// quando o termo bateu no próprio cartão, só o nome completo dele (RN-ORGANOGRAMA-017).
let organogramaSearchMatchEntries=[];
// Janela de 5 resultados exibida por vez na lista (a pedido do usuário — "não precisa exibir
// todos, mostre uns 5"); desliza um a um conforme as setas avançam/recuam, sempre mantendo o
// resultado em foco visível. O contador "N de M" continua mostrando o total, não o tamanho da janela.
const ORGANOGRAMA_SEARCH_RESULTS_WINDOW_SIZE=5;
let organogramaSearchWindowStart=0;
// RN-ORGANOGRAMA-045: integrantes cadastrados por cartão (`organograma_membros`), agrupados por
// `organograma_item_id` e ordenados alfabeticamente por nome — alimenta o selo de contagem nos
// cartões e o corpo do painel de integrantes.
let orgMembrosByItem=new Map();
let orgMembersActiveItemId=null;
let orgMembersActiveCard=null;
let orgMembersSearchTerm='';

function organogramaChildren(parentId){const pid=parentId==null?null:parentId;return organogramaItems.filter(i=>(i.parent_id??null)===pid).sort((a,b)=>a.display_order-b.display_order)}

function organogramaCollapseDescendants(id){
  organogramaPublicOpen.delete(id);
  organogramaChildren(id).forEach(child=>organogramaCollapseDescendants(child.id));
}

function organogramaBranchIdsWithChildren(){
  return organogramaItems.filter(i=>organogramaChildren(i.id).length>0).map(i=>i.id);
}

// Deriva accent/ink/light de um único tom salvo no cartão (RN-ORGANOGRAMA-013: cor livre por cartão).
function organogramaNodeTheme(color){
  const light=color||'#E0E0E0';
  const accent=`color-mix(in srgb, ${light} 55%, #1a1a1a 45%)`;
  const ink=`color-mix(in srgb, ${light} 30%, #0b1420 70%)`;
  return {light,accent,ink};
}

function organogramaNodeHtml(item,isOpen){
  const theme=organogramaNodeTheme(item.color);
  const icon=item.parent_id==null?'building':'office';
  const label=[item.sigla,item.descricao].filter(Boolean).join(' — ');
  const sigla=item.sigla?escapeOrg(item.sigla):escapeOrg(item.descricao||'—');
  const descricao=(item.sigla&&item.descricao)?`<span class="org-desc">${escapeOrg(item.descricao)}</span>`:'';
  // Busca do cartão passa a casar também pelo nome dos integrantes cadastrados (a pedido do
  // usuário: "incluir também a busca por nome do membro cadastrado"), além de sigla/descrição —
  // só no cartão-raiz do integrante (não propaga para cartões-pai/filho).
  const membrosNomesArr=(orgMembrosByItem.get(item.id)||[]).map(m=>m.nome);
  const membrosNomes=membrosNomesArr.join(' ');
  const searchKey=escapeOrg(normalizeOrgSearch([item.sigla,item.descricao,membrosNomes].filter(Boolean).join(' ')));
  // Nome completo do cartão e nomes "crus" (não normalizados) dos integrantes, usados só para
  // montar a lista de resultados abaixo do campo de busca (RN-ORGANOGRAMA-017) — não para o match
  // em si, que continua usando `data-organograma-search` acima.
  const membrosRawAttr=membrosNomesArr.length?` data-organograma-membros-raw="${escapeOrg(membrosNomesArr.join('||'))}"`:'';
  const go=item.link?`<a class="org-go" target="_blank" rel="noopener noreferrer" href="${escapeOrg(item.link)}" aria-label="Abrir página de ${escapeOrg(label)} em nova aba">${organogramaIconSvg('link')}</a>`:'';
  const toggle=organogramaChildren(item.id).length?`<button type="button" class="org-toggle" data-organograma-toggle="${item.id}" aria-expanded="${isOpen}" aria-controls="organograma-children-${item.id}" aria-label="${isOpen?'Recolher':'Expandir'} ${escapeOrg(label)}"><span>${organogramaIconSvg(isOpen?'minus':'plus')}</span></button>`:'';
  const style=`--org-light:${theme.light};--org-accent:${theme.accent};--org-ink:${theme.ink}`;
  // RN-ORGANOGRAMA-045: cartão com ao menos 1 integrante cadastrado (`organograma_membros`) fica
  // clicável/focável (abre o painel de integrantes) — cartão sem integrante nenhum não muda em
  // nada. Sem selo de contagem visível no cartão (a pedido do usuário). O tooltip do cartão (abaixo)
  // não ganha texto extra sobre isso (a pedido do usuário: "não exibir o texto Clique para
  // visualizar os integrantes do setor").
  const membrosCount=(orgMembrosByItem.get(item.id)||[]).length;
  const hasMembers=membrosCount>0;
  const membersAttrs=hasMembers?` data-organograma-membros-item="${item.id}" tabindex="0" role="button" aria-label="Ver integrantes de ${escapeOrg(label)}"`:'';
  // RN-ORGANOGRAMA-040: tooltip nativo do navegador (`title`) trocado por um balão próprio, no mesmo
  // padrão visual já usado pelo tooltip do ícone de informação (`.organograma-info-tooltip`).
  return `<div class="org-node${hasMembers?' has-members':''}" data-organograma-search="${searchKey}" data-organograma-label="${escapeOrg(label)}" data-organograma-item-id="${item.id}"${membrosRawAttr} data-org-ink="${escapeOrg(theme.ink)}" style="${style}"${membersAttrs}><span class="org-badge">${organogramaIconSvg(icon)}</span><div><strong>${sigla}</strong>${descricao}</div>${go}${toggle}<span class="org-node-tooltip" role="tooltip">${escapeOrg(label)}</span></div>`;
}

// RN-ORGANOGRAMA-018/019: cartão "lateral" sem filhos próprios sai da fileira/empilhado padrão e,
// junto dos outros cartões "lateral" do mesmo pai, forma uma lista vertical alternando lado
// esquerdo/direito, ligada por um tronco central em CSS puro (`.org-lateral-public`) — mesma regra
// já aplicada na pré-visualização do painel (`.org-lateral-preview`), agora também na página
// pública, a pedido do usuário.
function organogramaBranchHtml(item,forceOpen){
  const children=organogramaChildren(item.id);
  const hasChildren=children.length>0;
  const isOpen=hasChildren&&(forceOpen||organogramaPublicOpen.has(item.id));
  const node=organogramaNodeHtml(item,isOpen);
  if(!hasChildren) return node;
  const lateralChildren=children.filter(c=>c.layout==='lateral'&&!organogramaChildren(c.id).length);
  const treeChildren=children.filter(c=>!lateralChildren.includes(c));
  const treeHtml=treeChildren.length?`<div class="org-children-row">${treeChildren.map(child=>`<div class="org-branch">${organogramaBranchHtml(child,forceOpen)}</div>`).join('')}</div>`:'';
  // RN-ORGANOGRAMA-044 (15/12/2026, a pedido do usuário — "precisava que o visual fosse de zig zag,
  // uma escada"): o lado ainda alterna a cada item (`i%2===0`), mas a posição vertical de cada um não
  // vem mais do HTML/CSS — é calculada em JS por `layoutOrganogramaLateralRows` (ver
  // `drawOrganogramaLines`), um degrau por cartão em vez de um patamar para cada par.
  const lateralHtml=lateralChildren.length?`<div class="org-lateral-public">${lateralChildren.map((child,i)=>{const isLeft=i%2===0;return `<div class="org-lateral-public-row ${isLeft?'side-left':'side-right'}"><div class="org-branch">${organogramaBranchHtml(child,forceOpen)}</div></div>`}).join('')}</div>`:'';
  const childrenHtml=`<div class="org-children${lateralChildren.length?' has-lateral':''}" id="organograma-children-${item.id}" data-organograma-group="${item.id}"${isOpen?'':' hidden'}>${lateralHtml}${treeHtml}</div>`;
  return node+childrenHtml;
}

function organogramaIconElement(){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.id='organograma-lines';
  svg.setAttribute('aria-hidden','true');
  return svg;
}

// RN-ORGANOGRAMA-044 (15/12/2026, a pedido do usuário — visual de "escada"/zigue-zague, mantendo a
// mesma distância de hoje entre cartões do mesmo lado): posiciona cada linha de `.org-lateral-public`
// via JS (`position:absolute` no CSS), em vez de uma trilha de grid de altura fixa — o passo de cada
// cartão para o próximo é metade da própria altura (variável conforme o texto) mais metade do
// espaçamento padrão (`GAP`), então dois cartões do MESMO lado (2 passos) ficam separados por
// ~altura+GAP, igual ao espaçamento de antes desta mudança; cartões de lados opostos (1 passo) ficam
// mais próximos, sobrepondo-se parcialmente na vertical — inofensivo, já que estão em colunas
// diferentes — criando o efeito de degraus.
function layoutOrganogramaLateralRows(wrap){
  if(!wrap) return;
  const GAP=16;
  let top=0;
  Array.from(wrap.children).forEach(row=>{
    row.style.top=`${top}px`;
    top+=row.offsetHeight/2+GAP/2;
  });
  const last=wrap.lastElementChild;
  wrap.style.height=last?`${parseFloat(last.style.top)+last.offsetHeight}px`:'0px';
}

function drawOrganogramaLines(wrap){
  const canvas=wrap.querySelector('.org-tree-canvas');
  if(!canvas) return;
  let svg=canvas.querySelector('#organograma-lines');
  if(!svg){svg=organogramaIconElement();canvas.appendChild(svg)}
  const origin=canvas.getBoundingClientRect();
  let markup='';
  canvas.querySelectorAll('.org-branch').forEach(branch=>{
    const card=branch.querySelector(':scope>.org-node');
    const group=branch.querySelector(':scope>.org-children');
    if(!card||!group||group.hidden) return;
    const from=card.getBoundingClientRect();
    const x=from.left+from.width/2-origin.left;
    let y=from.bottom-origin.top+14;
    const color=card.dataset.orgInk;
    const line=d=>{markup+=`<path stroke="${color}" opacity=".68" fill="none" d="${d}"/>`};
    const arrow=(a,b,angle)=>{markup+=`<path transform="translate(${a} ${b}) rotate(${angle})" d="M-5 -9 L0 0 L5 -9 L0 -7 Z" fill="${color}" stroke="${color}" stroke-width="1.2"/>`};
    // RN-ORGANOGRAMA-028: lista lateral agora ganha seta no mesmo padrão visual do restante do
    // organograma (antes era só um tronco/talo em CSS, sem seta); o tronco principal desce a partir
    // do cartão pai, passa por cada cartão lateral (na ordem de exibição) e só depois continua até a
    // fileira em árvore, se houver.
    const lateralWrap=group.querySelector(':scope>.org-lateral-public');
    const afterLateral=!!lateralWrap;
    if(lateralWrap){
      // RN-ORGANOGRAMA-044: cada cartão lateral tem sua própria posição vertical (um item por
      // "degrau", não mais um par esquerda/direita na mesma altura) — o tronco central desce em
      // degraus, bifurcando para um único lado a cada cartão (visual de escada/zigue-zague), não
      // mais para os dois lados ao mesmo tempo num mesmo ponto.
      layoutOrganogramaLateralRows(lateralWrap);
      const startY=y;
      const rows=Array.from(lateralWrap.children);
      let cursorY=startY,lastBottom=null;
      rows.forEach(rowEl=>{
        const node=rowEl.querySelector(':scope>.org-branch>.org-node');
        if(!node) return;
        const box=node.getBoundingClientRect();
        const isLeft=rowEl.classList.contains('side-left');
        const cy=box.top-origin.top+box.height/2;
        const branchY=cy-10;
        line(`M${x} ${cursorY} V${branchY}`);
        const bend=isLeft?-10:10;
        const tip=isLeft?box.right-origin.left+16:box.left-origin.left-16;
        line(`M${x} ${branchY} q0 10 ${bend} 10 H${isLeft?tip+5:tip-5}`);
        arrow(tip,cy,isLeft?90:-90);
        cursorY=branchY;
        lastBottom=box.bottom-origin.top+10;
      });
      if(lastBottom!=null){
        // Fecha o tronco até a borda inferior do último degrau antes de prosseguir — sem este
        // trecho, a seção seguinte (fileira em árvore ou coluna empilhada) recomeçaria sem nenhum
        // traço ligando as duas, criando um vão visível.
        line(`M${x} ${cursorY} V${lastBottom}`);
        y=lastBottom;
      }
    }
    // Fallback para `group` cobre árvores sem a divisão árvore/lateral (quadros complementares,
    // `organogramaQuadroBranchHtml`), cujos filhos continuam diretos de `.org-children`.
    const rowEl=group.querySelector(':scope>.org-children-row')||group;
    const branchEls=Array.from(rowEl.children).filter(el=>el.classList.contains('org-branch'));
    if(!branchEls.length) return;
    const stacked=getComputedStyle(rowEl).flexDirection==='column';
    const targets=branchEls.map(b=>b.querySelector(':scope>.org-node').getBoundingClientRect());
    if(stacked){
      const rail=targets[0].left-origin.left-26;
      // Diferente do caso não-empilhado (`split`), aqui a curva seguinte consome 9px fixos
      // (`bend-9`) — um afastamento menor que 9 (como o `+6` usado na transição lateral→árvore
      // horizontal) faz o trecho "V${bend-9}" desenhar para trás, deixando a linha visivelmente
      // quebrada; por isso este afastamento não encolhe depois de uma lista lateral.
      const bend=y+14;
      const last=targets.at(-1);
      const end=last.top-origin.top+last.height/2;
      line(`M${x} ${y} V${bend-9} q0 9 -9 9 H${rail+12} q-12 0 -12 12 V${end-8}`);
      targets.forEach(box=>{
        const cy=box.top-origin.top+box.height/2,tip=box.left-origin.left-8;
        line(`M${rail} ${cy-8} q0 8 8 8 H${tip-5}`);
        arrow(tip,cy,-90);
      });
    }else{
      const split=y+(afterLateral?6:20);
      line(`M${x} ${y} V${split}`);
      targets.forEach(box=>{
        const cx=box.left-origin.left+box.width/2,tip=box.top-origin.top-5;
        const r=Math.sign(cx-x)*Math.min(14,Math.abs(cx-x));
        line(`M${x} ${split} H${cx-r} Q${cx} ${split} ${cx} ${split+14} V${tip-6}`);
        arrow(cx,tip,0);
      });
    }
  });
  svg.innerHTML=markup;
}

// RN-ORGANOGRAMA-036 (15/12/2026, a pedido do usuário): reintroduz um botão global, agora
// alternando entre "Expandir" (nada aberto) e "Recolher" (algum ramo aberto) — nunca os dois
// ao mesmo tempo. Revoga, só nesse ponto, a parte de `RN-ORGANOGRAMA-023` que tinha removido o
// botão global de expandir (12/12/2026, por a árvore real ter 87 cartões); mantém o mesmo botão
// único alinhado ao campo de busca, só muda o texto/ação conforme o estado. Largura fixa
// (`.organograma-collapse-all`) para o botão não mudar de tamanho ao trocar de texto (16/12/2026).
function updateOrganogramaCollapseAllButton(){
  const btn=document.querySelector('#organograma-collapse-all');
  const hint=document.querySelector('#organograma-hint');
  const ids=organogramaBranchIdsWithChildren();
  if(!btn) return;
  // Durante uma busca, a árvore já começa toda expandida (`organogramaSearchExpandOverride`,
  // RN-ORGANOGRAMA — a pedido do usuário: "se eu clicar em recolher, deve recolher o
  // organograma"); o botão passa a controlar essa flag em vez de `organogramaPublicOpen`, senão
  // "Recolher" não tinha efeito nenhum (a busca forçava tudo aberto de qualquer jeito).
  const hasOpen=organogramaSearchActive?organogramaSearchExpandOverride:organogramaPublicOpen.size>0;
  btn.hidden=!ids.length;
  btn.textContent=hasOpen?'Recolher':'Expandir';
  btn.setAttribute('aria-label',hasOpen?'Recolher toda a árvore do organograma':'Expandir toda a árvore do organograma');
  btn.onclick=()=>{
    if(organogramaSearchActive){
      organogramaSearchExpandOverride=!organogramaSearchExpandOverride;
      if(!organogramaSearchExpandOverride){organogramaPublicOpen.clear();organogramaQuadrosOpen.clear();}
      renderOrganogramaTree();renderOrganogramaQuadros();
      return;
    }
    if(hasOpen) organogramaPublicOpen.clear();
    else ids.forEach(id=>organogramaPublicOpen.add(id));
    renderOrganogramaTree();
  };
  if(hint) hint.hidden=organogramaSearchActive||!ids.length;
  if(hint&&!hint.hidden){
    hint.textContent=hasOpen?'Use os botões + e − para expandir ou recolher as unidades.':'Clique no cartão principal para ver as unidades vinculadas.';
  }
}

function bindOrganogramaToggles(wrap){
  wrap.querySelectorAll('[data-organograma-toggle]').forEach(btn=>{
    btn.onclick=()=>{
      const id=+btn.dataset.organogramaToggle;
      if(organogramaPublicOpen.has(id)) organogramaCollapseDescendants(id);
      else organogramaPublicOpen.add(id);
      renderOrganogramaTree();
    };
  });
}

// RN-ORGANOGRAMA-045: pop-up de integrantes do cartão, só na página pública do Organograma.
// Agrupamento por cartão, respeitando a hierarquia em cascata já cadastrada entre membros
// (`membro_pai_id`, `RN-ORGANOGRAMA-038`) — pai aparece antes dos próprios filhos, em ordem de
// profundidade (a pedido do usuário), com empate alfabético entre irmãos do mesmo nível.
function orgMembersSortHierarchical(list){
  const ids=new Set(list.map(m=>m.id));
  // Pai referenciando um id fora deste mesmo cartão não deveria acontecer (RN-ORGANOGRAMA-038
  // restringe o vínculo ao mesmo cartão), mas, por segurança, um membro assim vira raiz em vez de
  // desaparecer silenciosamente da lista.
  const byParent=new Map();
  list.forEach(m=>{
    const pid=(m.membro_pai_id!=null&&ids.has(m.membro_pai_id))?m.membro_pai_id:null;
    if(!byParent.has(pid)) byParent.set(pid,[]);
    byParent.get(pid).push(m);
  });
  // Ordem manual (`display_order`, definida no cadastro administrativo) tem prioridade; só quando
  // nenhum dos dois irmãos tem o campo (dado antigo, anterior a este campo existir) cai para ordem
  // alfabética, para nunca exibir a lista em ordem arbitrária de cadastro.
  byParent.forEach(arr=>arr.sort((a,b)=>(a.display_order||0)-(b.display_order||0)||a.nome.localeCompare(b.nome,'pt-BR')));
  const result=[];
  (function walk(parentId,depth){
    (byParent.get(parentId)||[]).forEach(m=>{
      result.push(Object.assign({},m,{_depth:depth}));
      walk(m.id,depth+1);
    });
  })(null,0);
  return result;
}
function buildOrgMembrosByItem(list){
  const map=new Map();
  (list||[]).forEach(m=>{
    if(!map.has(m.organograma_item_id)) map.set(m.organograma_item_id,[]);
    map.get(m.organograma_item_id).push(m);
  });
  map.forEach((arr,itemId)=>map.set(itemId,orgMembersSortHierarchical(arr)));
  return map;
}
function orgMemberMatchesSearch(m,term){
  const norm=normalizeOrgSearch(term);
  return [m.nome,m.cargo_ssp,m.cargo_externo,m.ramal,m.email].some(v=>v&&normalizeOrgSearch(v).includes(norm));
}
function orgMemberContactItemHtml(kind,m){
  const icon=kind==='ramal'?'phone':'mail';
  const label=kind==='ramal'?'Ramal':'E-mail institucional';
  const value=kind==='ramal'?m.ramal:m.email;
  if(!value){
    return `<div class="org-member-contact-item is-empty"><span class="org-member-contact-icon">${organogramaIconSvg(icon)}</span><div><small>${label}</small><strong>Não informado</strong></div></div>`;
  }
  const valueHtml=kind==='ramal'?`<strong>${escapeOrg(value)}</strong>`:`<a href="mailto:${escapeOrg(value)}">${escapeOrg(value)}</a>`;
  // Ramal não tem botão de copiar (a pedido do usuário) — só e-mail.
  const copyBtn=kind==='email'?`<button type="button" class="org-member-copy" data-org-member-copy="${kind}:${m.id}" title="Copiar e-mail" aria-label="Copiar e-mail">${organogramaIconSvg('copy')}</button>`:'';
  return `<div class="org-member-contact-item"><span class="org-member-contact-icon">${organogramaIconSvg(icon)}</span><div><small>${label}</small>${valueHtml}</div>${copyBtn}</div>`;
}
function orgMemberCardHtml(m){
  const cargoExterno=m.cargo_externo
    ?`<span class="org-member-cargo-externo">${organogramaIconSvg('shield')}<span>${escapeOrg(m.cargo_externo)}</span></span>`
    :`<span class="org-member-cargo-externo is-empty">${organogramaIconSvg('shield')}<span>Não informado</span></span>`;
  // Ordem já respeita a hierarquia (`_depth`, ver `orgMembersSortHierarchical`: pai antes dos
  // próprios filhos) — só a ordem, sem diferenciar o cartão visualmente por nível (a pedido do
  // usuário: "os cartões podem ser padronizados, tamanho cor"), por isso `_depth` não entra no HTML.
  return `<div class="org-member-card">
    <span class="org-member-avatar">${organogramaIconSvg('person')}</span>
    <div class="org-member-info">
      ${cargoExterno}
      <strong class="org-member-nome">${escapeOrg(m.nome)}</strong>
      <span class="org-member-cargo-ssp">${escapeOrg(m.cargo_ssp||'Não informado')}</span>
      <div class="org-member-contact">${orgMemberContactItemHtml('ramal',m)}${orgMemberContactItemHtml('email',m)}</div>
    </div>
  </div>`;
}
function orgMembersHeaderHtml(item){
  const sigla=item.sigla?escapeOrg(item.sigla):escapeOrg(item.descricao||'—');
  const descricaoHtml=(item.sigla&&item.descricao)?`<span class="org-members-descricao">${escapeOrg(item.descricao)}</span>`:'';
  const icon=item.parent_id==null?'building':'office';
  return `<div class="org-members-header">
    <span class="org-members-header-icon">${organogramaIconSvg(icon)}</span>
    <div class="org-members-header-text">
      <small>UNIDADE ORGANIZACIONAL</small>
      <strong>${sigla}</strong>
      ${descricaoHtml}
    </div>
    <button type="button" id="org-members-close" class="org-members-close" aria-label="Fechar painel de integrantes">${organogramaIconSvg('close')}</button>
  </div>`;
}
// Resultados (título + lista) ficam num container próprio (`#org-members-results`), separado do
// campo de busca: a busca reage a cada tecla digitada (sem debounce), e se o `innerHTML` do campo
// fosse reconstruído a cada tecla, o `<input>` seria recriado e perderia o próprio listener de
// `oninput` logo após o primeiro caractere, parando de filtrar. Só `#org-members-results` é
// recalculado a cada tecla; o campo de busca em si nunca é tocado depois de aberto.
function orgMembersResultsHtml(list,term){
  const filtered=term?list.filter(m=>orgMemberMatchesSearch(m,term)):list;
  const hasSearch=list.length>5;
  const resultLine=(hasSearch&&term)?`<p class="org-members-result-count">${filtered.length} ${filtered.length===1?'resultado encontrado':'resultados encontrados'}</p>`:'';
  const cardsHtml=filtered.length?filtered.map(orgMemberCardHtml).join(''):'<p class="org-members-empty">Nenhum integrante encontrado.</p>';
  return `<p class="org-members-team-title">Equipe do setor <span>(${list.length})</span></p>${resultLine}<div class="org-members-list">${cardsHtml}</div>`;
}
function orgMembersBodyHtml(list,term){
  const hasSearch=list.length>5;
  const searchHtml=hasSearch?`<div class="organograma-list-search org-members-search-row"><input id="org-members-search" type="text" placeholder="Pesquisar integrante…" autocomplete="off" value="${escapeOrg(term)}"></div>`:'';
  return `${searchHtml}<div id="org-members-results">${orgMembersResultsHtml(list,term)}</div>`;
}
function bindOrgMembersCopyButtons(panel){
  panel.querySelectorAll('[data-org-member-copy]').forEach(btn=>{
    btn.onclick=()=>{
      const [kind,id]=btn.dataset.orgMemberCopy.split(':');
      const list=orgMembrosByItem.get(orgMembersActiveItemId)||[];
      const m=list.find(x=>String(x.id)===id);
      const value=m&&(kind==='ramal'?m.ramal:m.email);
      if(!value||!navigator.clipboard) return;
      navigator.clipboard.writeText(value).then(()=>{
        btn.innerHTML=organogramaIconSvg('check');
        btn.classList.add('is-copied');
        setTimeout(()=>{btn.innerHTML=organogramaIconSvg('copy');btn.classList.remove('is-copied')},1500);
      }).catch(()=>{});
    };
  });
}
function bindOrgMembersPanelEvents(){
  const panel=document.querySelector('#org-members-panel');
  panel.querySelector('#org-members-close').onclick=()=>closeOrgMembersPanel(true);
  panel.querySelector('#org-members-close-footer').onclick=()=>closeOrgMembersPanel(true);
  const searchInput=panel.querySelector('#org-members-search');
  if(searchInput){
    searchInput.oninput=e=>{
      orgMembersSearchTerm=e.target.value;
      const list=orgMembrosByItem.get(orgMembersActiveItemId)||[];
      panel.querySelector('#org-members-results').innerHTML=orgMembersResultsHtml(list,orgMembersSearchTerm);
      bindOrgMembersCopyButtons(panel);
    };
  }
  bindOrgMembersCopyButtons(panel);
}
function renderOrgMembersPanel(){
  const panel=document.querySelector('#org-members-panel');
  if(!panel||orgMembersActiveItemId==null) return;
  const item=organogramaItems.find(i=>i.id===orgMembersActiveItemId);
  const list=orgMembrosByItem.get(orgMembersActiveItemId)||[];
  if(!item||!list.length){closeOrgMembersPanel();return}
  panel.innerHTML=`${orgMembersHeaderHtml(item)}<div class="org-members-body" id="org-members-body">${orgMembersBodyHtml(list,orgMembersSearchTerm)}</div><div class="org-members-footer"><span>Diretório institucional</span><button type="button" id="org-members-close-footer" class="org-members-footer-close">Fechar</button></div>`;
  bindOrgMembersPanelEvents();
}
function openOrgMembersPanel(itemId,card){
  const list=orgMembrosByItem.get(itemId);
  if(!list||!list.length) return;
  if(orgMembersActiveCard&&orgMembersActiveCard!==card) orgMembersActiveCard.classList.remove('is-members-active');
  orgMembersActiveItemId=itemId;
  orgMembersActiveCard=card;
  orgMembersSearchTerm='';
  card.classList.add('is-members-active');
  const panel=document.querySelector('#org-members-panel');
  panel.hidden=false;
  panel.setAttribute('aria-hidden','false');
  renderOrgMembersPanel();
  requestAnimationFrame(()=>panel.classList.add('is-open'));
}
function closeOrgMembersPanel(returnFocus){
  const panel=document.querySelector('#org-members-panel');
  if(!panel||panel.hidden) return;
  panel.classList.remove('is-open');
  const activeCard=orgMembersActiveCard;
  orgMembersActiveItemId=null;
  orgMembersActiveCard=null;
  if(activeCard){
    activeCard.classList.remove('is-members-active');
    if(returnFocus) activeCard.focus();
  }
  setTimeout(()=>{if(!panel.classList.contains('is-open')){panel.hidden=true;panel.setAttribute('aria-hidden','true')}},200);
}
function bindOrgMembersCardClicks(wrap){
  wrap.querySelectorAll('.org-node.has-members').forEach(card=>{
    const itemId=+card.dataset.organogramaMembrosItem;
    const activate=e=>{
      if(e.target.closest('.org-toggle,.org-go')) return;
      e.stopPropagation();
      openOrgMembersPanel(itemId,card);
    };
    card.addEventListener('click',activate);
    card.addEventListener('keydown',e=>{
      if((e.key==='Enter'||e.key===' ')&&!e.target.closest('.org-toggle,.org-go')){
        e.preventDefault();
        openOrgMembersPanel(itemId,card);
      }
    });
  });
  // Se o painel já está aberto, o re-render acabou de trocar o elemento do DOM: reaplica o destaque
  // no cartão novo (mesmo cartão lógico) em vez de perder a referência ou fechar o painel à toa.
  if(orgMembersActiveItemId!=null){
    const current=wrap.querySelector(`.org-node[data-organograma-membros-item="${orgMembersActiveItemId}"]`);
    if(current){orgMembersActiveCard=current;current.classList.add('is-members-active')}
  }
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&orgMembersActiveItemId!=null) closeOrgMembersPanel(true)});

let organogramaResizeObserver=null;
let organogramaInitialCenterDone=false;
function renderOrganogramaTree(){
  const wrap=document.querySelector('#organograma-tree-wrap');
  const roots=organogramaChildren(null);
  if(!roots.length){
    wrap.innerHTML='<div class="empty-state">Nenhum cartão cadastrado ainda.</div>';
    updateOrganogramaCollapseAllButton();
    return;
  }
  const forceOpen=organogramaSearchActive&&organogramaSearchExpandOverride;
  wrap.innerHTML=`<div class="org-tree-canvas">${roots.map(item=>`<div class="org-branch">${organogramaBranchHtml(item,forceOpen)}</div>`).join('')}</div>`;
  bindOrganogramaToggles(wrap);
  bindOrgMembersCardClicks(wrap);
  updateOrganogramaCollapseAllButton();
  if(organogramaSearchActive) applyOrganogramaSearch(document.querySelector('#organograma-search').value,true);
  if(!organogramaResizeObserver){
    organogramaResizeObserver=new ResizeObserver(()=>drawOrganogramaLines(wrap));
    organogramaResizeObserver.observe(wrap);
    window.addEventListener('resize',()=>drawOrganogramaLines(wrap));
  }
  requestAnimationFrame(()=>{
    drawOrganogramaLines(wrap);
    if(!organogramaInitialCenterDone){
      organogramaInitialCenterDone=true;
      const rootCard=wrap.querySelector('.org-tree-canvas>.org-branch>.org-node');
      if(rootCard) rootCard.scrollIntoView({block:'center',inline:'center'});
    }
  });
}

function applyOrganogramaSearch(term,skipReopen){
  const wrap=document.querySelector('#organograma-tree-wrap');
  const quadrosWrap=document.querySelector('#organograma-quadros');
  const normalized=normalizeOrgSearch(term).trim();
  const wasActive=organogramaSearchActive;
  organogramaSearchActive=!!normalized;
  wrap.classList.toggle('is-searching',organogramaSearchActive);
  if(quadrosWrap) quadrosWrap.classList.toggle('is-searching',organogramaSearchActive);
  if(!skipReopen&&organogramaSearchActive!==wasActive){
    // Toda busca nova começa com a árvore inteira expandida, mesmo que o usuário tenha recolhido
    // numa busca anterior.
    if(organogramaSearchActive) organogramaSearchExpandOverride=true;
    renderOrganogramaTree();renderOrganogramaQuadros();
    if(!organogramaSearchActive){organogramaSearchMatches=[];organogramaSearchMatchEntries=[];organogramaSearchActiveIndex=null;organogramaSearchLastTerm=null;organogramaSearchWindowStart=0;renderOrganogramaSearchNav(false)}
    return;
  }
  const termChanged=normalized!==organogramaSearchLastTerm;
  organogramaSearchLastTerm=normalized;
  organogramaSearchMatches=[];
  organogramaSearchMatchEntries=[];
  document.querySelectorAll('#organograma-tree-wrap .org-node, #organograma-quadros .org-node').forEach(card=>{
    const match=organogramaSearchActive&&card.dataset.organogramaSearch&&card.dataset.organogramaSearch.includes(normalized);
    card.classList.toggle('is-match',match);
    if(match){
      organogramaSearchMatches.push(card);
      organogramaSearchMatchEntries.push(organogramaSearchResultEntry(card,normalized));
    }
  });
  // Troca de termo sempre volta para o primeiro resultado; recomputo com o MESMO termo (ex.:
  // redesenho por resize) mantém o resultado atual, só reencaixando o índice se a lista encolheu.
  if(termChanged||organogramaSearchActiveIndex==null){
    organogramaSearchActiveIndex=organogramaSearchMatches.length?0:null;
    organogramaSearchWindowStart=0;
  }else if(organogramaSearchActiveIndex>=organogramaSearchMatches.length){
    organogramaSearchActiveIndex=organogramaSearchMatches.length?organogramaSearchMatches.length-1:null;
  }
  organogramaSearchEnsureWindow();
  renderOrganogramaSearchNav(termChanged);
  requestAnimationFrame(()=>{
    drawOrganogramaLines(wrap);
    if(quadrosWrap) quadrosWrap.querySelectorAll('.organograma-quadro-tree').forEach(drawOrganogramaLines);
  });
  const hint=document.querySelector('#organograma-hint');
  if(hint) hint.hidden=organogramaSearchActive||!organogramaBranchIdsWithChildren().length;
}

// Monta o conteúdo de um item da lista de resultados: nome do integrante cadastrado que bateu com
// o termo, quando for o caso (confirmado com o usuário) — com o nome do cartão como legenda, para
// não perder a noção de "onde está localizado" (pedido original do usuário); senão, só o nome
// completo do cartão/local (RN-ORGANOGRAMA-017). Ícone diferencia os dois casos (pessoa/local).
function organogramaSearchResultEntry(card,normalizedTerm){
  const cardLabel=card.dataset.organogramaLabel||'';
  const raw=card.dataset.organogramaMembrosRaw||'';
  if(raw){
    const matchingNames=raw.split('||').filter(nome=>normalizeOrgSearch(nome).includes(normalizedTerm));
    if(matchingNames.length) return{icon:'person',primary:matchingNames.join(', '),secondary:cardLabel};
  }
  return{icon:'office',primary:cardLabel,secondary:''};
}

// Mantém a janela de 5 resultados sempre contendo o índice em foco, deslizando um a um (não
// pulando para uma nova janela de 5) conforme as setas avançam/recuam — a pedido do usuário.
function organogramaSearchEnsureWindow(){
  const total=organogramaSearchMatches.length;
  const size=ORGANOGRAMA_SEARCH_RESULTS_WINDOW_SIZE;
  if(total<=size){organogramaSearchWindowStart=0;return}
  if(organogramaSearchActiveIndex==null) return;
  if(organogramaSearchActiveIndex<organogramaSearchWindowStart) organogramaSearchWindowStart=organogramaSearchActiveIndex;
  else if(organogramaSearchActiveIndex>organogramaSearchWindowStart+size-1) organogramaSearchWindowStart=organogramaSearchActiveIndex-size+1;
  organogramaSearchWindowStart=Math.max(0,Math.min(organogramaSearchWindowStart,total-size));
}

// Lista de resultados abaixo do campo de busca, com o nome completo de cada local/integrante
// encontrado — só uma janela de até 5 por vez (a pedido do usuário), não a lista inteira; o
// contador "N de M" continua mostrando o total. Destaque suave (`.is-active`) no resultado em
// foco, clicar num item pula direto para ele (mesmo efeito das setas).
function renderOrganogramaSearchResultsList(){
  const wrap=document.querySelector('#organograma-search-results');
  if(!wrap) return;
  if(!organogramaSearchActive||!organogramaSearchMatches.length){
    wrap.hidden=true;
    wrap.innerHTML='';
    return;
  }
  wrap.hidden=false;
  const start=organogramaSearchWindowStart;
  const visible=organogramaSearchMatchEntries.slice(start,start+ORGANOGRAMA_SEARCH_RESULTS_WINDOW_SIZE);
  wrap.innerHTML=visible.map((entry,i)=>{
    const realIndex=start+i;
    const secondary=entry.secondary?`<span class="organograma-search-result-secondary">${escapeOrg(entry.secondary)}</span>`:'';
    return `<button type="button" class="organograma-search-result-item${realIndex===organogramaSearchActiveIndex?' is-active':''}" data-index="${realIndex}"><span class="organograma-search-result-icon">${organogramaIconSvg(entry.icon)}</span><span class="organograma-search-result-text"><span class="organograma-search-result-primary">${escapeOrg(entry.primary)}</span>${secondary}</span></button>`;
  }).join('');
}

// Atualiza o bloco de setas/contador e aplica o destaque extra (`.is-active-match`) no resultado em
// foco; `scrollToActive` rola a tela até ele (não rola de novo num simples redesenho sem mudança).
function renderOrganogramaSearchNav(scrollToActive){
  const nav=document.querySelector('#organograma-search-nav');
  const count=document.querySelector('#organograma-search-count');
  const prevBtn=document.querySelector('#organograma-search-prev');
  const nextBtn=document.querySelector('#organograma-search-next');
  document.querySelectorAll('.org-node.is-active-match').forEach(n=>n.classList.remove('is-active-match'));
  if(!organogramaSearchActive){nav.hidden=true;renderOrganogramaSearchResultsList();return}
  nav.hidden=false;
  const total=organogramaSearchMatches.length;
  count.textContent=total?`${organogramaSearchActiveIndex+1} de ${total}`:'0 de 0';
  prevBtn.disabled=nextBtn.disabled=total===0;
  if(total&&organogramaSearchActiveIndex!=null){
    const active=organogramaSearchMatches[organogramaSearchActiveIndex];
    active.classList.add('is-active-match');
    if(scrollToActive) active.scrollIntoView({behavior:'smooth',block:'center',inline:'center'});
  }
  renderOrganogramaSearchResultsList();
}

// Acha os cartões-pai (no mesmo conjunto — árvore principal ou quadro complementar) de um
// resultado de busca e os marca como abertos, para que um resultado dentro de um ramo recolhido
// (`organogramaSearchExpandOverride===false`, usuário clicou em "Recolher" durante a busca) fique
// visível antes de rolar a tela até ele — "clicar em algum resultado, abre e direciona para o
// local" (a pedido do usuário).
function organogramaExpandAncestorsForMatch(card){
  if(!card) return;
  const idAttr=card.dataset.organogramaItemId;
  if(idAttr==null) return;
  if(card.closest('#organograma-quadros')){
    let item=organogramaQuadrosItems.find(i=>i.id===idAttr);
    while(item&&item.parent_id!=null){
      organogramaQuadrosOpen.add(item.parent_id);
      item=organogramaQuadrosItems.find(i=>i.id===item.parent_id);
    }
  }else{
    let item=organogramaItems.find(i=>i.id===+idAttr);
    while(item&&item.parent_id!=null){
      organogramaPublicOpen.add(item.parent_id);
      item=organogramaItems.find(i=>i.id===item.parent_id);
    }
  }
}

// Ponto único de navegação entre resultados (setas ‹ › e clique na lista): troca o índice ativo,
// reabre o caminho até o cartão quando a árvore estiver recolhida e só então rola a tela.
function organogramaFocusSearchMatch(index){
  const total=organogramaSearchMatches.length;
  if(!total) return;
  organogramaSearchActiveIndex=((index%total)+total)%total;
  organogramaSearchEnsureWindow();
  if(!organogramaSearchExpandOverride){
    organogramaExpandAncestorsForMatch(organogramaSearchMatches[organogramaSearchActiveIndex]);
    renderOrganogramaTree();
    renderOrganogramaQuadros();
  }
  renderOrganogramaSearchNav(true);
}
document.querySelector('#organograma-search-prev').onclick=()=>organogramaFocusSearchMatch(organogramaSearchActiveIndex-1);
document.querySelector('#organograma-search-next').onclick=()=>organogramaFocusSearchMatch(organogramaSearchActiveIndex+1);
// Clicar num item da lista de resultados pula direto para ele (confirmado com o usuário).
document.querySelector('#organograma-search-results').addEventListener('click',e=>{
  const btn=e.target.closest('.organograma-search-result-item');
  if(!btn) return;
  const idx=Number(btn.dataset.index);
  if(Number.isNaN(idx)||idx<0||idx>=organogramaSearchMatches.length) return;
  organogramaFocusSearchMatch(idx);
});

document.querySelector('#organograma-info').onclick=e=>{
  e.stopPropagation();
  document.querySelector('#organograma-info').classList.toggle('is-open');
};
document.addEventListener('click',e=>{
  const btn=document.querySelector('#organograma-info');
  if(btn.classList.contains('is-open')&&!btn.contains(e.target)) btn.classList.remove('is-open');
});

document.querySelector('#organograma-search').oninput=e=>{document.querySelector('#organograma-search-clear').hidden=!e.target.value;applyOrganogramaSearch(e.target.value)};
document.querySelector('#organograma-search-clear').onclick=()=>{
  const input=document.querySelector('#organograma-search');
  input.value='';
  document.querySelector('#organograma-search-clear').hidden=true;
  applyOrganogramaSearch('');
  input.focus();
};

// Quadros complementares (Autarquia/Fundos/Grupos): mesma regra visual e de interação do
// organograma principal (cartão pílula, badge, clique expande/recolhe em cascata), só que em
// árvores próprias e independentes — a categoria (ex. "Fundos") é o cartão-raiz, e cada item
// vinculado (ex. "FUNDESP", "FISP") é um filho direto que aparece ao clicar na raiz.
let organogramaQuadrosItems=[];
const organogramaQuadrosOpen=new Set();
const ORGANOGRAMA_QUADRO_COLOR='#9FB3C8';

function organogramaQuadrosChildren(parentId){return organogramaQuadrosItems.filter(i=>i.parent_id===parentId).sort((a,b)=>a.display_order-b.display_order)}

function buildOrganogramaQuadrosItems(items,categorias){
  const result=[];
  categorias.slice().sort((a,b)=>a.display_order-b.display_order).forEach((categoria,ci)=>{
    const list=items.filter(i=>i.categoria_id===categoria.id).sort((a,b)=>a.display_order-b.display_order);
    if(!list.length) return;
    const catId='cat:'+categoria.id;
    result.push({id:catId,parent_id:null,sigla:null,descricao:categoria.nome,lei:null,link:null,color:ORGANOGRAMA_QUADRO_COLOR,display_order:ci});
    list.forEach(item=>{
      result.push({id:'item:'+item.id,parent_id:catId,sigla:item.sigla||null,descricao:item.descricao,lei:item.lei||null,link:item.link||null,color:ORGANOGRAMA_QUADRO_COLOR,display_order:item.display_order});
    });
  });
  return result;
}

function organogramaQuadroNodeHtml(item,isOpen){
  const theme=organogramaNodeTheme(item.color);
  const icon=item.parent_id===null?'building':'office';
  const label=[item.sigla,item.descricao].filter(Boolean).join(' — ');
  const sigla=item.sigla?escapeOrg(item.sigla):escapeOrg(item.descricao||'—');
  const descricaoHtml=(item.sigla&&item.descricao)?`<span class="org-desc">${escapeOrg(item.descricao)}</span>`:'';
  const leiHtml=item.lei?`<span class="org-desc org-lei">${escapeOrg(item.lei)}</span>`:'';
  const hasChildren=organogramaQuadrosChildren(item.id).length>0;
  const toggle=hasChildren?`<button type="button" class="org-toggle" data-organograma-quadro-toggle="${item.id}" aria-expanded="${isOpen}" aria-label="${isOpen?'Recolher':'Expandir'} ${escapeOrg(label)}"><span>${organogramaIconSvg(isOpen?'minus':'plus')}</span></button>`:'';
  const go=item.link?`<a class="org-go" target="_blank" rel="noopener noreferrer" href="${escapeOrg(item.link)}" aria-label="Abrir página de ${escapeOrg(label)} em nova aba">${organogramaIconSvg('link')}</a>`:'';
  const searchKey=escapeOrg(normalizeOrgSearch([item.sigla,item.descricao].filter(Boolean).join(' ')));
  const style=`--org-light:${theme.light};--org-accent:${theme.accent};--org-ink:${theme.ink}`;
  // RN-ORGANOGRAMA-040: mesmo balão de tooltip dos demais cartões (não mais `title` nativo), para que
  // os quadros complementares (Autarquia/Fundos/Grupos) sigam o mesmo padrão visual da árvore principal.
  return `<div class="org-node" data-organograma-search="${searchKey}" data-organograma-label="${escapeOrg(label)}" data-organograma-item-id="${item.id}" data-org-ink="${escapeOrg(theme.ink)}" style="${style}"><span class="org-badge">${organogramaIconSvg(icon)}</span><div><strong>${sigla}</strong>${descricaoHtml}${leiHtml}</div>${go}${toggle}<span class="org-node-tooltip" role="tooltip">${escapeOrg(label)}</span></div>`;
}

function organogramaQuadroBranchHtml(item,forceOpen){
  const children=organogramaQuadrosChildren(item.id);
  const hasChildren=children.length>0;
  const isOpen=hasChildren&&(forceOpen||organogramaQuadrosOpen.has(item.id));
  const node=organogramaQuadroNodeHtml(item,isOpen);
  const childrenHtml=hasChildren?`<div class="org-children"${isOpen?'':' hidden'}>${children.map(child=>`<div class="org-branch">${organogramaQuadroBranchHtml(child,forceOpen)}</div>`).join('')}</div>`:'';
  return node+childrenHtml;
}

function bindOrganogramaQuadroToggles(){
  document.querySelectorAll('#organograma-quadros [data-organograma-quadro-toggle]').forEach(btn=>{
    btn.onclick=()=>{
      const id=btn.dataset.organogramaQuadroToggle;
      if(organogramaQuadrosOpen.has(id)) organogramaQuadrosOpen.delete(id);
      else organogramaQuadrosOpen.add(id);
      renderOrganogramaQuadros();
    };
  });
}

let organogramaQuadrosResizeBound=false;
function renderOrganogramaQuadros(){
  const wrap=document.querySelector('#organograma-quadros');
  if(!wrap) return;
  const roots=organogramaQuadrosChildren(null);
  if(!roots.length){wrap.hidden=true;return}
  wrap.hidden=false;
  const forceOpen=organogramaSearchActive&&organogramaSearchExpandOverride;
  wrap.innerHTML=roots.map(item=>`<div class="organograma-quadro"><div class="organograma-quadro-tree"><div class="org-tree-canvas"><div class="org-branch">${organogramaQuadroBranchHtml(item,forceOpen)}</div></div></div></div>`).join('');
  bindOrganogramaQuadroToggles();
  const redraw=()=>wrap.querySelectorAll('.organograma-quadro-tree').forEach(drawOrganogramaLines);
  requestAnimationFrame(redraw);
  if(!organogramaQuadrosResizeBound){organogramaQuadrosResizeBound=true;window.addEventListener('resize',redraw)}
  if(organogramaSearchActive) applyOrganogramaSearch(document.querySelector('#organograma-search').value,true);
}

Promise.all([
  fetch('/api/site-settings',{cache:'no-store'}).then(r=>r.json()),
  fetch('/api/organograma',{cache:'no-store'}).then(r=>r.json()),
  fetch('/api/organograma-quadro-categorias',{cache:'no-store'}).then(r=>r.json()).catch(()=>({items:[]})),
  fetch('/api/organograma-quadros',{cache:'no-store'}).then(r=>r.json()).catch(()=>({items:[]})),
  fetch('/api/organograma-membros',{cache:'no-store'}).then(r=>r.json()).catch(()=>({items:[]})),
]).then(([config,data,categorias,quadros,membros])=>{
  if(config.settings.organograma_page_blocked){location.replace('index.html');return}
  organogramaItems=data.items;
  orgMembrosByItem=buildOrgMembrosByItem(membros.items||[]);
  renderOrganogramaTree();
  organogramaQuadrosItems=buildOrganogramaQuadrosItems(quadros.items||[],categorias.items||[]);
  renderOrganogramaQuadros();
}).catch(()=>{document.querySelector('#organograma-tree-wrap').innerHTML='<div class="empty-state">Não foi possível carregar o organograma.</div>'});
