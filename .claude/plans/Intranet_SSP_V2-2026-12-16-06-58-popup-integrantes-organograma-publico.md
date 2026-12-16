# Plano: Pop-up de integrantes ao clicar num cartão do Organograma público

## Objetivo

Na página pública do Organograma (`organograma.html`), ao clicar num cartão que tenha membros
cadastrados (`organograma_membros`), abrir um painel flutuante (desktop) / bottom sheet (mobile)
mostrando os integrantes daquele cartão: nome, cargo na SSP, cargo externo, ramal e e-mail, com
busca quando houver mais de 5 integrantes. Cartões sem membros continuam exatamente como hoje.

## Contexto

- Entidade `organograma_membros` já existe (`RN-ORGANOGRAMA-037`/`038`/`042`), hoje só consumida nas
  telas administrativas (`#organograma-membros-view`, `#organograma-membros-lista-view` em
  `painel.js`). Campos: `id`, `organograma_item_id`, `membro_pai_id`, `nome`, `cargo_ssp`,
  `cargo_externo`, `ramal`, `email`. **Sem campo de foto** — avatar será sempre iniciais.
- `RN-ORGANOGRAMA-037` já registrava como pendência: "exibição pública: ainda avaliando o formato".
  Este plano resolve essa pendência.
- **Decisão confirmada com o usuário nesta sessão** (`AskUserQuestion`, pois a mudança contraria o
  texto já `confirmada` de RN-037):
  1. Escopo: **só a página pública** (não mexe na pré-visualização do painel nem nas telas
     administrativas de membros).
  2. `GET /api/organograma-membros` passa a ser **público** (sem `requirePermission`), com todos os
     campos (nome, cargo SSP, cargo externo, ramal, e-mail) — usuário optou por liberar tudo "pois é
     um protótipo". `POST`/`PUT`/`DELETE` continuam exigindo a permissão `organograma` (gestão
     continua restrita ao painel administrativo).
- Spec detalhada fornecida pelo usuário (colada) usa termos de um stack genérico (React,
  `SectorMembersModal`, Lucide) que não se aplica a este projeto (HTML/CSS/JS nativo, sem build).
  Adaptado 1:1 em conceito, só trocando a tecnologia de implementação.
- Reaproveitar o máximo de padrão visual já existente: `.organograma-membro-avatar` (iniciais),
  ícones de contato já usados em `painel.js` (`ORGANOGRAMA_MEMBRO_ICONS.email`/`ramal`),
  `.organograma-list-search` (campo de busca com ícone de lupa), `.org-node-tooltip` (balão de
  tooltip), paleta institucional já usada no `.site-header`/`.auth-brand-panel`
  (`--navy`/`--blue-2`/`--gold`) para o cabeçalho do painel.
- Membros de um cartão não terão a árvore de hierarquia (`membro_pai_id`) replicada aqui — mesma
  decisão já tomada para a tela "Lista" (`RN-ORGANOGRAMA-043`): lista simples, ordenada
  alfabeticamente por nome, sem diagrama de cascata (o pedido do usuário explicitamente pede "não
  estabelecer hierarquia automaticamente com base em cargo/posto").

## Arquivos envolvidos

- `assets/js/mock-backend.js` — tornar `GET /api/organograma-membros` público.
- `assets/js/organograma.js` — fetch de membros, contagem por cartão, indicador no cartão, painel
  (abrir/fechar/trocar seleção/busca/cópia), acessibilidade.
- `organograma.html` — esqueleto estático do painel (cabeçalho/corpo/rodapé).
- `assets/css/styles.css` — estilos do painel (desktop lateral + bottom sheet mobile), indicador no
  cartão, novas variações de card de membro para este contexto.
- `docs/REGRAS-DE-NEGOCIO.md` — nova regra `RN-ORGANOGRAMA-045`, resolvendo a pendência de
  `RN-ORGANOGRAMA-037`.
- `docs/Progresso.md` — nova entrada.

## Etapas

1. **Backend**: remover `requirePermission(db,'organograma')` do `GET /api/organograma-membros`;
   atualizar o comentário acima do endpoint; manter `POST`/`PUT`/`DELETE` protegidos.
2. **Carregamento**: incluir `fetch('/api/organograma-membros')` no `Promise.all` de
   `organograma.js`; montar um `Map` cartão→membros (ordenados por nome, `localeCompare` pt-BR).
3. **Indicador no cartão** (`organogramaNodeHtml`): quando o cartão tem ao menos 1 membro, acrescenta
   selo com ícone de pessoas + contagem, `cursor:pointer`, `tabindex="0"`/`role="button"`,
   complementa o texto do `.org-node-tooltip` já existente com "Clique para visualizar os
   integrantes do setor", e marca `data-organograma-membros-item` para o listener de clique.
   Sem membros: nenhuma mudança visual ou de comportamento.
4. **Painel** (HTML estático + render JS): cabeçalho (ícone + "UNIDADE ORGANIZACIONAL" + sigla +
   descrição + contagem + botão fechar), corpo rolável com cartões de integrante (avatar iniciais,
   cargo externo acima do nome, nome, cargo SSP abaixo, contato com ramal/e-mail + botão copiar +
   confirmação), campo de busca só quando > 5 membros, rodapé fixo ("Diretório institucional" +
   botão "Fechar"). Estados: vazio ("Nenhum integrante encontrado" na busca sem resultado).
5. **Interação**: abrir ao clicar/Enter num cartão com membros; clicar em outro cartão com membros
   atualiza o painel sem fechar; ESC e os dois botões fecham; cartão selecionado ganha destaque
   (`.is-selected`) enquanto o painel está aberto, removido ao trocar/fechar; foco retorna ao
   cartão ao fechar; `prefers-reduced-movement` respeitado na transição de entrada.
6. **Responsivo**: painel lateral direito no desktop (`440–520px`, altura ~85vh, só o corpo rola);
   bottom sheet no mobile (rolagem vertical, sem rolagem horizontal).
7. **Verificação manual via Playwright**: cartão com membros abre o painel com dados reais (ex.
   "CGI", já semeado por `RN-ORGANOGRAMA-042`); cartão sem membros não abre nada; troca de cartão
   atualiza sem fechar; ESC fecha; cópia de ramal/e-mail funciona; busca filtra; zero erros de
   console; zoom/posição do organograma preservados ao abrir/fechar.
8. **Documentação**: nova regra `confirmada` `RN-ORGANOGRAMA-045` em `docs/REGRAS-DE-NEGOCIO.md`
   (resolve a pendência de RN-037, inclui a decisão de tornar o `GET` público com todos os campos, a
   pedido explícito do usuário, "pois é um protótipo"); entrada em `docs/Progresso.md`.

## Sincronização de documentação

| Documento                | Previsto      | Motivo                                                        |
| ------------------------ | ------------- | -------------------------------------------------------------- |
| `docs/REGRAS-DE-NEGOCIO.md` | atualizado | Nova regra `RN-ORGANOGRAMA-045`, resolve pendência de RN-037   |
| `docs/ARQUITETURA.md`    | sem alteração | Nenhuma mudança de camada/módulo/padrão arquitetural            |
| `docs/Organograma.md`    | sem alteração | Fluxo mock-backend/localStorage não muda, só permissão de leitura |
| `docs/Infraestrutura.md` | n/a           | Projeto sem Docker/deploy                                        |
| `docs/API.md`            | atualizado    | `GET /api/organograma-membros` deixa de exigir autenticação      |
| `docs/DESIGN-SYSTEM.md`  | atualizado    | Novo componente de painel/pop-up reutilizável                    |
| `docs/Auth.md`           | atualizado    | Endpoint que antes exigia permissão passa a ser público          |
| `docs/RAG.md`            | n/a           | Não aplicável a este projeto                                     |
| `docs/Progresso.md`      | atualizado    | Esta entrada                                                      |
| `docs/Memoria.md`        | sem alteração | Nenhum aprendizado novo de ambiente                               |
| `docs/Harness.md`        | n/a           | Não aplicável a este projeto                                      |

## Validação

- [ ] Validator aprovou (autovalidação nesta sessão, sem subagente — mesmo padrão já usado nas
      tarefas anteriores desta sessão).
- [ ] Tester aprovou (Playwright, cenários do passo 7).
- [ ] Security Specialist aprovou (dado pessoal exposto publicamente é decisão explícita do usuário,
      documentada; checar que nenhum outro dado além dos 5 campos combinados vaza, e que
      `POST`/`PUT`/`DELETE` continuam exigindo permissão).
- [ ] Tabela de sincronização preenchida com o estado real e conferida contra o diff.
- [ ] `docs/Progresso.md` atualizado.

## Riscos e decisões pendentes

- Exposição pública de nome/e-mail/ramal de pessoas reais já cadastradas (`RN-ORGANOGRAMA-042`) —
  risco aceito explicitamente pelo usuário para este protótipo; sinalizar no resumo final como ponto
  de atenção caso o protótipo evolua para produção real.
- Nenhuma outra decisão pendente.
