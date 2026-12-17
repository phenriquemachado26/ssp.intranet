const RESOLUCOES_PDF_BASE = 'assets/pdf/resolucoes-convenios/';

const escapeResolucoes = (value) => {
  const el = document.createElement('div');
  el.textContent = value ?? '';
  return el.innerHTML.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
};
const normalizeResolucoes = (value) => String(value || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase('pt-BR');
const dataLegivelResolucoes = (data) => data.split('-').reverse().join('/');

const ROTULOS_DATA_CONVENIO = { publicacao: 'Publicação', assinatura: 'Assinatura', inicio: 'Início da vigência', encerramento: 'Encerramento da vigência' };
const CAMPOS_DETALHE_CONVENIO = { assinatura: 'Data da assinatura', publicacao: 'Data da publicação', inicio: 'Início da vigência', encerramento: 'Encerramento da vigência', tipo: 'Tipo de ajuste', interessado: 'Interessado', municipio: 'Município' };
const MESES_RESOLUCOES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const ROTULOS_MES_RESOLUCOES = Object.fromEntries(MESES_RESOLUCOES.map((nome, index) => [String(index + 1).padStart(2, '0'), nome]));

const dataPorExtensoResolucoes = (data) => {
  const [ano, mes, dia] = data.split('-');
  return `${dia} de ${MESES_RESOLUCOES[Number(mes) - 1].toLowerCase()} de ${ano}`;
};
const tituloResolucaoHtml = (registro) => {
  if (!registro.numeroContinuo) return `Resolução SSP nº ${registro.numero}`;
  const data = dataPorExtensoResolucoes(registro.publicacao);
  return registro.conjunta
    ? `RESOLUÇÃO CONJUNTA ${registro.numero}-SSP/${registro.conjunta}, de ${data}`
    : `RESOLUÇÃO ${registro.numero}-SSP, de ${data}`;
};

function resolucoesResolverRotulo(mapa, textoDigitado) {
  const valor = (textoDigitado || '').trim();
  if (!valor) return null;
  const alvo = normalizeResolucoes(valor);
  const achado = Object.entries(mapa).find(([, rotulo]) => normalizeResolucoes(rotulo) === alvo);
  return achado ? achado[0] : null;
}
function resolucoesResolverValor(valoresValidos, textoDigitado) {
  const valor = (textoDigitado || '').trim();
  if (!valor) return '';
  const alvo = normalizeResolucoes(valor);
  return valoresValidos.find((candidato) => normalizeResolucoes(candidato) === alvo) || '';
}
function resolucoesValoresDeLista(lista) {
  return lista ? [...lista.options].map((opcao) => opcao.value) : [];
}

function buildResolucoesPanelMarkup(convenio, idSuffix) {
  const searchPlaceholder = convenio ? 'Buscar convênios...' : 'Busca de resoluções e resoluções conjuntas...';
  const searchLabel = convenio ? 'Buscar convênios por número, objeto ou município' : 'Buscar resoluções por número, assunto ou palavra-chave';
  const searchHint = convenio
    ? 'Você pode buscar por palavras-chave, como número do convênio, objeto do ajuste ou município.'
    : 'Você pode buscar por palavras-chave, como número da resolução, assunto ou trechos da descrição.';
  const anoLabel = convenio ? 'Ano' : 'Ano de publicação';
  const mesLabel = convenio ? 'Mês' : 'Mês de publicação';
  // Resoluções só têm o campo `publicacao`: ao contrário do protótipo-fonte, que mantém o mesmo
  // seletor de 4 datas em ambas as abas (e quebraria o filtro de Resoluções se outra opção fosse
  // escolhida, já que `registro.assinatura` etc. não existem nesse conjunto), aqui o seletor só
  // aparece na aba Convênios — ver `docs/Memoria.md`.
  const dataTipoField = convenio
    ? `<label class="resolucoes-filter-field resolucoes-data-tipo-field"><span>Filtrar período pela data de</span><input type="text" class="resolucoes-data-tipo" list="lista-data-${idSuffix}" autocomplete="off" placeholder="Escolha o tipo de data"><datalist id="lista-data-${idSuffix}"><option value="Publicação"></option><option value="Assinatura"></option><option value="Início da vigência"></option><option value="Encerramento da vigência"></option></datalist></label>`
    : '';
  const tipoField = convenio
    ? `<label class="resolucoes-filter-field"><span>Tipo de ajuste</span><input type="text" class="resolucoes-tipo" list="lista-tipo-${idSuffix}" autocomplete="off" placeholder="Todos os tipos"><datalist class="resolucoes-tipo-list" id="lista-tipo-${idSuffix}"></datalist></label>`
    : '';
  const interessadoField = convenio
    ? `<label class="resolucoes-filter-field"><span>Interessado</span><input type="text" class="resolucoes-interessado" list="lista-interessado-${idSuffix}" autocomplete="off" placeholder="Todos os interessados"><datalist class="resolucoes-interessado-list" id="lista-interessado-${idSuffix}"></datalist></label>`
    : '';
  const municipioField = convenio
    ? `<label class="resolucoes-filter-field"><span>Município</span><input type="text" class="resolucoes-municipio" list="lista-municipio-${idSuffix}" autocomplete="off" placeholder="Todos os municípios"><datalist class="resolucoes-municipio-list" id="lista-municipio-${idSuffix}"></datalist></label>`
    : '';
  return `
    <div class="resolucoes-search-bar">
      <label class="sr-only" for="resolucoes-termo-${idSuffix}">${searchLabel}</label>
      <input id="resolucoes-termo-${idSuffix}" type="search" class="resolucoes-termo" placeholder="${searchPlaceholder}" aria-describedby="resolucoes-hint-${idSuffix}" autocomplete="off">
      <button type="button" class="resolucoes-search-btn" aria-label="Buscar"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><line x1="21" y1="21" x2="16.65" y2="16.65" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
    </div>
    <p id="resolucoes-hint-${idSuffix}" class="resolucoes-search-hint">${searchHint}</p>
    <div class="resolucoes-filters">
      <h2>Filtros de consulta</h2>
      <div class="resolucoes-filter-fields${convenio ? ' is-agreement' : ''}">
        ${dataTipoField}
        <label class="resolucoes-filter-field"><span>${anoLabel}</span><input type="text" class="resolucoes-ano" list="lista-ano-${idSuffix}" autocomplete="off" placeholder="Todos os anos"><datalist class="resolucoes-ano-list" id="lista-ano-${idSuffix}"></datalist></label>
        <label class="resolucoes-filter-field"><span>${mesLabel}</span><input type="text" class="resolucoes-mes" list="lista-mes-${idSuffix}" autocomplete="off" placeholder="Todos os meses"><datalist class="resolucoes-mes-list" id="lista-mes-${idSuffix}"></datalist></label>
        ${tipoField}
        ${interessadoField}
        ${municipioField}
      </div>
      <div class="resolucoes-form-actions">
        <button type="button" class="button button-secondary resolucoes-limpar">Limpar filtros</button>
        <label class="resolucoes-page-size">Itens por página<select class="resolucoes-tamanho"><option value="10">10</option><option value="50">50</option><option value="100">100</option></select></label>
      </div>
    </div>
    <div class="resolucoes-results-heading"><h2>Resultados da consulta</h2><p class="resolucoes-result-count" role="status" aria-atomic="true"></p></div>
    <div class="resolucoes-results"></div>
    <div class="pagination-bar">
      <div></div>
      <div class="pagination-controls">
        <button type="button" class="action-icon-btn resolucoes-page-first" aria-label="Primeira página" title="Primeira página">«</button>
        <button type="button" class="action-icon-btn resolucoes-page-prev" aria-label="Página anterior" title="Página anterior">‹</button>
        <span class="resolucoes-page-info">Página 1 de 1</span>
        <button type="button" class="action-icon-btn resolucoes-page-next" aria-label="Próxima página" title="Próxima página">›</button>
        <button type="button" class="action-icon-btn resolucoes-page-last" aria-label="Última página" title="Última página">»</button>
      </div>
    </div>`;
}

function resolucoesCartaoHtml(registro, convenio) {
  const titulo = convenio ? `Convênio nº ${registro.numero}` : tituloResolucaoHtml(registro);
  const subtitulo = convenio ? registro.objeto : registro.assunto;
  const multiplo = !!(registro.pdfs && registro.pdfs.length > 1);
  const arquivoUnico = registro.pdfs?.[0]?.arquivo || `${registro.id}.pdf`;
  const pdfBtn = multiplo
    ? `<button type="button" class="button button-secondary resolucoes-pdf-link" data-multi="1" data-id="${escapeResolucoes(registro.id)}" aria-haspopup="dialog" aria-label="Abrir lista de PDFs: ${escapeResolucoes(titulo)}">Abrir PDF</button>`
    : `<a class="button button-secondary resolucoes-pdf-link" href="${RESOLUCOES_PDF_BASE}${encodeURIComponent(arquivoUnico)}" target="_blank" rel="noopener" aria-label="Abrir PDF de exemplo: ${escapeResolucoes(titulo)} (nova aba)">Abrir PDF</a>`;
  const detalhesConvenio = convenio
    ? `<dl class="resolucoes-record-details">${Object.entries(CAMPOS_DETALHE_CONVENIO).map(([campo, rotulo]) => {
        const valor = registro[campo];
        const conteudo = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? `<time datetime="${valor}">${dataLegivelResolucoes(valor)}</time>` : escapeResolucoes(valor);
        return `<div><dt>${rotulo}</dt><dd>${conteudo}</dd></div>`;
      }).join('')}</dl>`
    : '';
  const publicadoEm = (convenio || registro.numeroContinuo) ? '' : `<p class="resolucoes-published">Publicação em <time datetime="${registro.publicacao}">${dataLegivelResolucoes(registro.publicacao)}</time></p>`;
  const idSeguro = escapeResolucoes(registro.id);
  return `<article class="resolucoes-record" aria-labelledby="resolucoes-titulo-${idSeguro}">
    <div class="resolucoes-record-head">
      <div><h3 id="resolucoes-titulo-${idSeguro}">${escapeResolucoes(titulo)}</h3><p>${escapeResolucoes(subtitulo)}</p>${publicadoEm}</div>
      ${pdfBtn}
    </div>
    ${detalhesConvenio}
    <div class="resolucoes-description-wrap"><p class="resolucoes-description">${escapeResolucoes(registro.descricao)}</p><button type="button" class="text-button resolucoes-toggle-description" hidden aria-expanded="false">Ver mais</button></div>
  </article>`;
}

function ajustarDescricoesResolucoes(painel) {
  if (!painel) return;
  painel.querySelectorAll('.resolucoes-description-wrap').forEach((wrap) => {
    const paragrafo = wrap.querySelector('.resolucoes-description');
    const botao = wrap.querySelector('.resolucoes-toggle-description');
    paragrafo.classList.remove('expanded');
    botao.setAttribute('aria-expanded', 'false');
    botao.textContent = 'Ver mais';
    botao.hidden = paragrafo.scrollHeight <= paragrafo.clientHeight + 2;
  });
}

document.addEventListener('click', (evento) => {
  const botao = evento.target.closest('.resolucoes-toggle-description');
  if (!botao) return;
  const wrap = botao.closest('.resolucoes-description-wrap');
  const paragrafo = wrap.querySelector('.resolucoes-description');
  const expandir = botao.getAttribute('aria-expanded') !== 'true';
  document.querySelectorAll('.resolucoes-toggle-description[aria-expanded="true"]').forEach((outro) => {
    if (outro === botao) return;
    outro.setAttribute('aria-expanded', 'false');
    outro.textContent = 'Ver mais';
    outro.closest('.resolucoes-description-wrap').querySelector('.resolucoes-description').classList.remove('expanded');
  });
  botao.setAttribute('aria-expanded', String(expandir));
  botao.textContent = expandir ? 'Ver menos' : 'Ver mais';
  paragrafo.classList.toggle('expanded', expandir);
});

const resolucoesPdfDialog = document.querySelector('#resolucoes-pdf-dialog');
const resolucoesPdfDialogTitulo = resolucoesPdfDialog.querySelector('#resolucoes-pdf-dialog-titulo');
const resolucoesPdfDialogContagem = resolucoesPdfDialog.querySelector('.resolucoes-pdf-dialog-contagem');
const resolucoesPdfDialogLista = resolucoesPdfDialog.querySelector('.resolucoes-pdf-dialog-list');

function abrirListaPdfsResolucoes(titulo, pdfs) {
  resolucoesPdfDialogTitulo.textContent = titulo;
  resolucoesPdfDialogContagem.textContent = `${pdfs.length} arquivos disponíveis`;
  resolucoesPdfDialogLista.innerHTML = pdfs.map((pdf) => `<li><a class="resolucoes-pdf-dialog-link" href="${RESOLUCOES_PDF_BASE}${encodeURIComponent(pdf.arquivo)}" target="_blank" rel="noopener">${escapeResolucoes(pdf.nome)}</a></li>`).join('');
  resolucoesPdfDialog.showModal();
}
resolucoesPdfDialogLista.addEventListener('click', (evento) => {
  if (evento.target.closest('a')) resolucoesPdfDialog.close();
});
resolucoesPdfDialog.querySelector('.resolucoes-pdf-dialog-fechar').onclick = () => resolucoesPdfDialog.close();
resolucoesPdfDialog.addEventListener('click', (evento) => {
  if (evento.target === resolucoesPdfDialog) resolucoesPdfDialog.close();
});

function montarPainelResolucoes(painel, registros, convenio, tiposAjusteFixos) {
  const idSuffix = convenio ? 'convenios' : 'resolucoes';
  painel.innerHTML = buildResolucoesPanelMarkup(convenio, idSuffix);

  const termoInput = painel.querySelector('.resolucoes-termo');
  const searchBtn = painel.querySelector('.resolucoes-search-btn');
  const dataTipoInput = painel.querySelector('.resolucoes-data-tipo');
  const anoInput = painel.querySelector('.resolucoes-ano');
  const mesInput = painel.querySelector('.resolucoes-mes');
  const tipoInput = painel.querySelector('.resolucoes-tipo');
  const interessadoInput = painel.querySelector('.resolucoes-interessado');
  const municipioInput = painel.querySelector('.resolucoes-municipio');
  const tamanhoSelect = painel.querySelector('.resolucoes-tamanho');
  const limparBtn = painel.querySelector('.resolucoes-limpar');
  const resultsEl = painel.querySelector('.resolucoes-results');
  const countEl = painel.querySelector('.resolucoes-result-count');
  const pageInfoEl = painel.querySelector('.resolucoes-page-info');
  const firstBtn = painel.querySelector('.resolucoes-page-first');
  const prevBtn = painel.querySelector('.resolucoes-page-prev');
  const nextBtn = painel.querySelector('.resolucoes-page-next');
  const lastBtn = painel.querySelector('.resolucoes-page-last');
  const listaAno = painel.querySelector('.resolucoes-ano-list');
  const listaMes = painel.querySelector('.resolucoes-mes-list');
  const listaTipo = painel.querySelector('.resolucoes-tipo-list');
  const listaInteressado = painel.querySelector('.resolucoes-interessado-list');
  const listaMunicipio = painel.querySelector('.resolucoes-municipio-list');

  listaMes.innerHTML = MESES_RESOLUCOES.map((nome) => `<option value="${nome}"></option>`).join('');
  if (convenio) {
    listaTipo.innerHTML = tiposAjusteFixos.map((tipo) => `<option value="${escapeResolucoes(tipo)}"></option>`).join('');
    const interessados = [...new Set(registros.map((r) => r.interessado))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    listaInteressado.innerHTML = interessados.map((nome) => `<option value="${escapeResolucoes(nome)}"></option>`).join('');
    const municipios = [...new Set(registros.map((r) => r.municipio))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    listaMunicipio.innerHTML = municipios.map((nome) => `<option value="${escapeResolucoes(nome)}"></option>`).join('');
  }

  let encontrados = [];
  let pagina = 1;

  function campoData() {
    return convenio ? (resolucoesResolverRotulo(ROTULOS_DATA_CONVENIO, dataTipoInput.value) || 'publicacao') : 'publicacao';
  }

  function atualizarAnos() {
    const campo = campoData();
    const anoAnterior = anoInput.value;
    const anos = [...new Set(registros.map((r) => r[campo].slice(0, 4)))].sort().reverse();
    listaAno.innerHTML = anos.map((ano) => `<option value="${ano}"></option>`).join('');
    if (!anos.includes(anoAnterior)) anoInput.value = '';
  }

  function filtrar(filtros) {
    const termos = normalizeResolucoes(filtros.termo).trim().split(/\s+/).filter(Boolean);
    return registros.filter((registro) => {
      const [ano, mes] = registro[filtros.data].split('-');
      const partesTexto = Object.values(registro).filter((valor) => typeof valor === 'string');
      if (registro.assunto !== undefined) partesTexto.push(tituloResolucaoHtml(registro));
      if (registro.pdfs) partesTexto.push(...registro.pdfs.map((pdf) => pdf.nome));
      const texto = normalizeResolucoes(partesTexto.join(' '));
      const [numero, anoRegistro] = registro.numero.split('/');
      return termos.every((termo) => {
        if (/^\d+\/\d{4}$/.test(termo)) {
          const [numeroBusca, anoBusca] = termo.split('/');
          return Number(numeroBusca) === Number(numero) && anoBusca === anoRegistro;
        }
        return texto.includes(termo);
      })
        && (!filtros.ano || filtros.ano === ano)
        && (!filtros.mes || filtros.mes === mes)
        && (!filtros.tipo || filtros.tipo === registro.tipo)
        && (!filtros.interessado || filtros.interessado === registro.interessado)
        && (!filtros.municipio || filtros.municipio === registro.municipio);
    }).sort((a, b) => b[filtros.data].localeCompare(a[filtros.data]));
  }

  function buscar() {
    const campo = campoData();
    const filtros = {
      termo: termoInput.value,
      data: campo,
      ano: resolucoesResolverValor(resolucoesValoresDeLista(listaAno), anoInput.value),
      mes: resolucoesResolverRotulo(ROTULOS_MES_RESOLUCOES, mesInput.value) || '',
      tipo: convenio ? resolucoesResolverValor(tiposAjusteFixos, tipoInput.value) : '',
      interessado: convenio ? resolucoesResolverValor(resolucoesValoresDeLista(listaInteressado), interessadoInput.value) : '',
      municipio: convenio ? resolucoesResolverValor(resolucoesValoresDeLista(listaMunicipio), municipioInput.value) : '',
    };
    encontrados = filtrar(filtros);
    pagina = 1;
    renderizar();
  }

  function wireCardInteractions(pageItems) {
    resultsEl.querySelectorAll('.resolucoes-pdf-link[data-multi="1"]').forEach((botao) => {
      const registro = pageItems.find((item) => item.id === botao.getAttribute('data-id'));
      if (!registro) return;
      const titulo = convenio ? `Convênio nº ${registro.numero}` : tituloResolucaoHtml(registro);
      botao.onclick = () => abrirListaPdfsResolucoes(titulo, registro.pdfs);
    });
  }

  function renderizar() {
    const tamanho = Number(tamanhoSelect.value) || 10;
    const total = encontrados.length;
    const totalPaginas = Math.max(1, Math.ceil(total / tamanho));
    pagina = Math.min(Math.max(pagina, 1), totalPaginas);
    const inicio = (pagina - 1) * tamanho;
    const pageItems = encontrados.slice(inicio, inicio + tamanho);
    resultsEl.innerHTML = pageItems.length
      ? pageItems.map((registro) => resolucoesCartaoHtml(registro, convenio)).join('')
      : `<p class="empty-state">${registros.length ? 'Nenhum resultado encontrado. Revise os filtros ou limpe a busca.' : 'Nenhum registro disponível no momento.'}</p>`;
    wireCardInteractions(pageItems);
    ajustarDescricoesResolucoes(painel);
    countEl.textContent = total
      ? `Exibindo ${inicio + 1}–${Math.min(inicio + tamanho, total)} de ${total} resultado${total === 1 ? '' : 's'}`
      : '0 resultados';
    pageInfoEl.textContent = `Página ${pagina} de ${totalPaginas}`;
    firstBtn.disabled = prevBtn.disabled = pagina === 1;
    nextBtn.disabled = lastBtn.disabled = pagina === totalPaginas;
  }

  termoInput.addEventListener('input', buscar);
  searchBtn.addEventListener('click', buscar);
  [anoInput, mesInput, tipoInput, interessadoInput, municipioInput].filter(Boolean).forEach((input) => input.addEventListener('input', buscar));
  if (dataTipoInput) dataTipoInput.addEventListener('input', () => { atualizarAnos(); buscar(); });
  tamanhoSelect.addEventListener('change', () => { pagina = 1; renderizar(); });
  limparBtn.addEventListener('click', () => {
    termoInput.value = '';
    if (dataTipoInput) dataTipoInput.value = '';
    anoInput.value = '';
    mesInput.value = '';
    if (tipoInput) tipoInput.value = '';
    if (interessadoInput) interessadoInput.value = '';
    if (municipioInput) municipioInput.value = '';
    atualizarAnos();
    buscar();
  });
  firstBtn.addEventListener('click', () => { pagina = 1; renderizar(); });
  prevBtn.addEventListener('click', () => { pagina = Math.max(1, pagina - 1); renderizar(); });
  nextBtn.addEventListener('click', () => { pagina += 1; renderizar(); });
  lastBtn.addEventListener('click', () => { pagina = Infinity; renderizar(); });

  atualizarAnos();
  buscar();
}

const resolucoesAbas = [...document.querySelectorAll('#resolucoes-tabs [role="tab"]')];
const resolucoesPaineis = resolucoesAbas.map((aba) => document.getElementById(aba.getAttribute('aria-controls')));

function resolucoesSelecionarAba(indice) {
  resolucoesAbas.forEach((aba, atual) => {
    const selecionada = atual === indice;
    aba.setAttribute('aria-selected', String(selecionada));
    aba.tabIndex = selecionada ? 0 : -1;
    resolucoesPaineis[atual].hidden = !selecionada;
  });
  ajustarDescricoesResolucoes(resolucoesPaineis[indice]);
}
resolucoesAbas.forEach((aba, indice) => {
  aba.addEventListener('click', () => resolucoesSelecionarAba(indice));
  aba.addEventListener('keydown', (evento) => {
    const destinos = { ArrowLeft: (indice + resolucoesAbas.length - 1) % resolucoesAbas.length, ArrowRight: (indice + 1) % resolucoesAbas.length, Home: 0, End: resolucoesAbas.length - 1 };
    if (!Object.hasOwn(destinos, evento.key)) return;
    evento.preventDefault();
    resolucoesSelecionarAba(destinos[evento.key]);
    resolucoesAbas[destinos[evento.key]].focus();
  });
});

Promise.all([
  fetch('/api/resolucoes', { cache: 'no-store' }).then((r) => r.json()),
  fetch('/api/convenios', { cache: 'no-store' }).then((r) => r.json()),
]).then(([resolucoesData, conveniosData]) => {
  montarPainelResolucoes(document.querySelector('#painel-resolucoes'), resolucoesData.items, false, []);
  montarPainelResolucoes(document.querySelector('#painel-convenios'), conveniosData.items, true, conveniosData.tiposAjuste || []);
}).catch(() => {
  document.querySelector('#painel-resolucoes').innerHTML = '<p class="empty-state">Não foi possível carregar as resoluções.</p>';
  document.querySelector('#painel-convenios').innerHTML = '<p class="empty-state">Não foi possível carregar os convênios.</p>';
});
