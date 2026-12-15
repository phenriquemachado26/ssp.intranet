# Plano: Tela "Lista" de membros do Organograma (cross-cartão)

## Objetivo

Nova tela, acessível por um botão "Lista" ao lado de "Membros do Organograma", listando **todos**
os membros cadastrados (de todos os cartões), em ordem alfabética por nome, com busca (nome e
setor), filtros em cascata (opções calculadas a partir dos dados restantes), incluir/editar/excluir
inline e exportação (CSV).

## Contexto

`organogramaMembros` já é um array plano carregado por completo no front (`GET
/api/organograma-membros`, sem filtro por cartão — `assets/js/mock-backend.js:1809`). A tela atual
"Membros do Organograma" (`RN-ORGANOGRAMA-037`/`038`, mestre-detalhe por cartão) continua existindo
sem alteração; esta é uma tela **nova**, complementar, sem card pré-selecionado. O diálogo de
cadastro/edição (`#organograma-membro-dialog`) hoje depende de um cartão já selecionado na tela
mestre-detalhe (`organogramaMembroLocalId`, oculto no form) — nesta tela não há esse contexto, então
o diálogo ganha um campo visível "Cartão/Setor" **só quando aberto a partir da Lista** (flag
`organogramaMembroDialogFromList`), sem alterar o comportamento já `confirmado` da tela existente.
Backend já aceita trocar `organograma_item_id` no PUT (`assets/js/mock-backend.js:2165`) — nenhuma
mudança de API necessária.

## Arquivos envolvidos

- `painel.html` — botão "Lista", nova `<section id="organograma-membros-lista-view">`, campo
  "Cartão/Setor" no `organograma-membro-dialog`.
- `assets/js/painel.js` — render/filtro/busca/export da nova tela, ajuste de `openOrganogramaMembro`
  e do submit handler do form de membro.
- `assets/css/styles.css` — filtros em cascata, tabela da lista, botão de exportar.
- `docs/REGRAS-DE-NEGOCIO.md`, `docs/DESIGN-SYSTEM.md`, `docs/Progresso.md`.

## Etapas

1. HTML: botão `#organograma-membros-lista-open` em `.view-heading-actions` (Organograma); nova
   `<section id="organograma-membros-lista-view">` (busca, 3 selects de filtro — Setor/Cargo na
   SSP/Cargo externo —, botão Exportar, "+ Novo membro", tabela, paginação **não** necessária dado o
   volume baixo esperado); campo `#organograma-membro-setor-row` (oculto por padrão) no diálogo de
   membro, antes do campo Nome.
2. JS: `organogramaMembrosListaFiltered()` (busca + filtros, exclude-dimension para cascata),
   `renderOrganogramaMembrosLista()`, `populateOrganogramaMembroSetorOptions()` (datalist de todos os
   cartões, reaproveitando `organogramaQuadroLabel`), ajuste de `openOrganogramaMembro`/submit para
   exibir e resolver o campo Setor só quando `organogramaMembroDialogFromList===true`,
   `organogramaMembrosListaExport()` (CSV com BOM UTF-8, `;` como separador, nome de arquivo com
   data).
3. CSS: reaproveitar `.organograma-list-search` (busca), `.audit-filters` como base para a linha de
   filtros, `.table-wrap`/tabela padrão, `.action-btn` para Editar/Excluir (consistência com o resto
   do painel), novo botão "Exportar CSV" como `.button.button-secondary`.
4. Testar via Playwright (login Master): busca por nome, busca por setor, cada filtro cascata
   restringindo os demais, criar/editar/excluir a partir da Lista (incluindo troca de Setor),
   exportar e conferir conteúdo do CSV baixado, zero erros de console.
5. Documentação (ver tabela abaixo) + commit/push (instrução automática do usuário para este
   projeto).

## Sincronização de documentação

| Documento                | Previsto    | Motivo                                              |
| ------------------------ | ----------- | ---------------------------------------------------- |
| `docs/REGRAS-DE-NEGOCIO.md`  | atualizado  | nova tela/regra `E-ORGANOGRAMA-MEMBRO` (nova RN)   |
| `docs/ARQUITETURA.md`    | sem alteração | nenhuma camada/módulo/dependência nova (reaproveita endpoints existentes) |
| `docs/Organograma.md`    | sem alteração | diagrama de fluxo de módulos não muda               |
| `docs/Infraestrutura.md` | n/a         | sem Docker/deploy neste projeto                      |
| `docs/API.md`            | sem alteração | nenhum endpoint novo ou contrato alterado            |
| `docs/DESIGN-SYSTEM.md`  | atualizado  | novo padrão de filtro em cascata + export CSV        |
| `docs/Auth.md`           | sem alteração | mesma permissão `organograma` já existente           |
| `docs/RAG.md`            | n/a         | projeto sem corpus indexado                          |
| `docs/Progresso.md`      | atualizado  | sempre                                               |
| `docs/Memoria.md`        | sem alteração | nada não-óbvio a registrar previsto                  |
| `docs/Harness.md`        | n/a         | sessão única, sem harness multiagente                |

## Validação

- [ ] Validator aprovou (autovalidação, sessão única).
- [ ] Tester aprovou (Playwright).
- [ ] Security Specialist aprovou (autovalidação — permissão `organograma` reaplicada, nenhum dado
      novo exposto além do que já existe no array plano já carregado no front).
- [ ] Tabela de sincronização conferida contra o diff real.
- [ ] `docs/Progresso.md` atualizado.

## Riscos e decisões pendentes

- Formato de export: CSV (`;` separador, BOM UTF-8) — sem pedido explícito de XLSX/PDF; ajusto se o
  usuário pedir outro formato depois de ver o resultado.
- Campo "Cartão/Setor" no diálogo: decidido deixá-lo oculto na tela mestre-detalhe existente (sem
  mudar comportamento `confirmado`) e visível só a partir da Lista — risco baixo, reversível.
