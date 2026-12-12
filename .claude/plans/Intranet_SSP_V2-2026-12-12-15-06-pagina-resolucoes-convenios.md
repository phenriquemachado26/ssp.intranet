# Plano: Página pública "Resoluções/ Convênios" (somente consulta)

## Objetivo

Construir `resolucoes.html`, a página já referenciada pelo item de cabeçalho "Resoluções/
Convênios" (`RN-PORTAL-016`, hoje `a definir`), reproduzindo as mesmas informações do protótipo
fornecido pelo usuário (`file:///C:/Users/phmachado/Downloads/prototipo-resolucoes/`): abas
Resoluções/Convênios, campo de busca, filtros, tipos de ajuste, paginação — com o visual, os
botões e as cores da Intranet (perfil ativo via `/api/theme`), **sem nenhuma tela de gestão
administrativa**: o conteúdo é só consumido/exibido, pois é cadastrado em outro sistema (instrução
explícita do usuário).

## Contexto

- Protótipo lido na íntegra: `index.html` (markup/abas/filtros/paginação/`#pdf-dialog`), `app.js`
  (dados seed de `resolucoes`/`convenios`, lógica de filtro/busca/paginação, textos dinâmicos),
  `styles.css` (só como referência de layout/affordance, não para copiar visual).
- Padrão já confirmado em `docs/API.md` para conteúdo só-leitura sem CRUD:
  `GET /api/organograma-quadros` — "Somente leitura — sem `POST`/`PUT`/`DELETE` ainda (conteúdo só
  editável alterando o seed em `assets/js/mock-backend.js`)". Replicar o mesmo padrão para
  resoluções/convênios, sem flag de bloqueio administrável (não há admin para esta tela).
- Páginas públicas existentes (`avisos.html`, `organograma.html`) usam o mesmo cabeçalho/rodapé
  (`site-header`/`site-footer`) com só "Página inicial" + "Adm" no `main-nav` — `resolucoes.html`
  segue o mesmo esqueleto.
- `avisos.html`/`avisos.js` já têm paginação (`.pagination-bar`/`.pagination-controls`/
  `.action-icon-btn`, botões «/‹/›/» + seletor "Por página") e busca (`.notices-search`) reutilizáveis
  tal como estão.
- Divergência deliberada do protótipo original: o campo "Filtrar período pela data de" (seletor
  Publicação/Assinatura/Início da vigência/Encerramento da vigência) no protótipo é compartilhado
  pelas duas abas mesmo registros de Resolução só tendo o campo `publicacao` — selecionar qualquer
  outra opção na aba Resoluções quebraria o filtro (`registro[filtros.data]` viraria `undefined`).
  Tratado como bug do protótipo-fonte (`⚠ inferida`, não regra a copiar): a aba Resoluções não
  exibe esse seletor (usa sempre "Publicação"); a aba Convênios mantém as 4 opções.

## Arquivos envolvidos

- `resolucoes.html` (novo)
- `assets/js/resolucoes.js` (novo)
- `assets/js/mock-backend.js` (novos endpoints `GET /api/resolucoes`, `GET /api/convenios` + seed)
- `assets/css/styles.css` (novos componentes: abas, painel de filtros, cartão de resultado, diálogo
  de PDFs)
- `assets/pdf/resolucoes-convenios/*.pdf` (novo — cópia dos PDFs de exemplo do protótipo)
- `docs/REGRAS-DE-NEGOCIO.md` (`RN-PORTAL-016` → `confirmada`; nova família `RN-RESOLUCONV-xxx`)
- `docs/API.md`, `docs/ARQUITETURA.md`, `docs/DESIGN-SYSTEM.md`, `docs/Organograma.md`,
  `docs/Progresso.md`, `docs/Memoria.md`

## Etapas

1. Copiar os PDFs de exemplo do protótipo para `assets/pdf/resolucoes-convenios/` (dados sintéticos,
   sem informação real/sensível).
2. Adicionar ao `mock-backend.js`: seed de `DEMO_RESOLUCOES`/`DEMO_CONVENIOS` (campos equivalentes
   ao `app.js` do protótipo) e a lista fixa de 31 "tipos de ajuste"; endpoints
   `GET /api/resolucoes` e `GET /api/convenios`, sem rotas de escrita.
3. Criar `resolucoes.html` com cabeçalho/rodapé padrão, abas "Resoluções"/"Convênios firmados",
   busca, painel de filtros (ano/mês dinâmicos; tipo de ajuste e município só na aba Convênios),
   lista de resultados em cartão, paginação (reaproveitando `.pagination-bar` de Avisos) e diálogo
   de PDFs múltiplos.
4. Criar `assets/js/resolucoes.js`: busca os dois endpoints, monta filtros/busca/paginação
   replicando a lógica do `app.js` do protótipo (inclusive busca por "número/ano", ex. "024/2026"),
   aplicando o tema ativo via classes/tokens já existentes.
5. Estilizar em `styles.css` com os tokens do Design System (cores do perfil ativo, cartões
   `14px` de raio, botões `44px`).
6. Testar manualmente via Playwright: troca de abas, cada filtro isolado e combinado, busca textual
   e por número/ano, paginação completa, diálogo de PDF (um e múltiplos arquivos), estado vazio,
   responsividade mobile (sem rolagem horizontal), troca de perfil visual ativo.
7. Atualizar `RN-PORTAL-016` para `confirmada` e criar as regras detalhadas da nova tela
   (`RN-RESOLUCONV-001` em diante), com rastreabilidade de arquivo/teste.
8. Sincronizar documentação (tabela abaixo), registrar em `docs/Progresso.md` e `docs/Memoria.md`.
9. Remover scripts/screenshots temporários de teste e parar qualquer servidor local iniciado para
   verificação.
10. Commit + push automático ao final (conforme preferência já registrada do usuário).

## Sincronização de documentação

| Documento                | Previsto    | Motivo                                                        |
| ------------------------- | ----------- | --------------------------------------------------------------- |
| `docs/REGRAS-DE-NEGOCIO.md` | atualizado  | `RN-PORTAL-016` confirmada + nova família `RN-RESOLUCONV-xxx`   |
| `docs/ARQUITETURA.md`       | atualizado  | nova página/módulo público consumindo dados só-leitura           |
| `docs/Organograma.md`       | atualizado  | novo fluxo de tela/dado no diagrama de módulos                   |
| `docs/Infraestrutura.md`    | sem alteração | nada em Docker/deploy/ambiente muda                            |
| `docs/API.md`               | atualizado  | dois novos endpoints `GET /api/resolucoes` e `GET /api/convenios` |
| `docs/DESIGN-SYSTEM.md`     | atualizado  | novos componentes (abas, filtros, cartão de resultado, diálogo) |
| `docs/Auth.md`              | sem alteração | endpoints públicos, sem exigência de sessão                     |
| `docs/RAG.md`               | n/a         | projeto sem corpus indexado                                     |
| `docs/Progresso.md`         | atualizado  | sempre                                                           |
| `docs/Memoria.md`           | atualizado  | decisão de divergir do protótipo no seletor de data (bug-fonte) |
| `docs/Harness.md`           | n/a         | sem harness multiagente configurado neste repositório            |

## Validação

- [ ] Validator aprovou (auto-revisão nesta sessão, sem harness multiagente).
- [ ] Tester aprovou (Playwright manual).
- [ ] Security Specialist aprovou (sem XSS: escapar textos dinâmicos ao montar HTML; sem endpoints
      de escrita; sem dado sensível real nos PDFs/seed).
- [ ] Tabela de sincronização preenchida com o estado real e conferida contra o diff.
- [ ] `docs/Progresso.md` atualizado.

## Riscos e decisões pendentes

- Nome final do arquivo (`resolucoes.html`) já está referenciado em `index.html`
  (`#resolucoes-nav-link`) — mantido, sem necessidade de alteração.
- Divergência do seletor de data na aba Resoluções (ver "Contexto") — decisão tomada nesta sessão
  para evitar replicar um bug, documentada em `docs/Memoria.md`.
