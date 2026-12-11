# Plano: Página e menu "Organograma" (placeholder)

## Objetivo

Criar a página pública `organograma.html` (link no cabeçalho, depois de "Avisos"), o item
"Organograma" no menu CONTEÚDO do painel administrativo (com uma view placeholder, sem
configuração ainda) e o controle de bloqueio da página em Visão Geral — seguindo exatamente o
padrão já usado para Avisos. Sem definição de formato de organograma nesta tarefa.

## Contexto

Usuário pediu três coisas na mesma mensagem: (1) link público "Organograma" após "Avisos"; (2)
item de menu "Organograma" em Conteúdo no painel, só a página, configuração vem depois; (3) em
Visão Geral, controle para bloquear/desbloquear a página do organograma, igual aos já existentes
(ex.: bloqueio de avisos). Não foi pedido modelo de dados do organograma em si, nem inclusão na
cascata do Período Eleitoral.

## Arquivos envolvidos

- `organograma.html` (novo, espelha `avisos.html`)
- `assets/js/organograma.js` (novo, checa bloqueio e alterna link "Avisos")
- `index.html`, `assets/js/main.js` (link dinâmico após Avisos)
- `avisos.html`, `assets/js/avisos.js` (link dinâmico "Organograma")
- `painel.html` (sidebar + view + card de bloqueio em Visão Geral)
- `assets/js/painel.js` (renderControl + handler do novo toggle)
- `assets/js/mock-backend.js` (`change_control.organograma_page_blocked`, GET/PUT `/api/site-settings`)
- `docs/REGRAS-DE-NEGOCIO.md`, `docs/ARQUITETURA.md`, `docs/API.md`, `docs/Organograma.md`,
  `docs/Progresso.md`

## Etapas

1. `mock-backend.js`: adicionar `organograma_page_blocked` ao seed de `change_control`, ao GET e
   ao PUT `/api/site-settings` (mesmo padrão de `notices_page_blocked`).
2. `index.html` + `main.js`: novo `<a id="organograma-nav-link">` após o link de Avisos, oculto por
   padrão, alternado pela mesma chamada a `/api/site-settings`.
3. `avisos.html` + `avisos.js`: novo link "Organograma" no nav estático, oculto/exibido via
   `/api/site-settings` (já chamado nessa página para o próprio bloqueio).
4. Criar `organograma.html` (estrutura igual a `avisos.html`: cabeçalho, rodapé, scripts) com
   conteúdo placeholder ("em construção") e `assets/js/organograma.js`: redireciona para
   `index.html` se `organograma_page_blocked`; alterna o link "Avisos" do próprio cabeçalho.
5. `painel.html`: botão `data-view="organograma"` em CONTEÚDO; view `#organograma-view` com texto
   placeholder; card `#organograma-page-control-card` (master-only) em Visão Geral, igual ao de
   avisos.
6. `painel.js`: `renderControl()` e handler `onchange` para `#organograma-page-blocked`.
7. Atualizar documentação (ver tabela abaixo) e `docs/Progresso.md`.
8. Validar sintaticamente (`node --check` nos JS alterados) e revisar manualmente os fluxos.
9. Commit + push (`git push origin main`), conforme preferência já registrada do usuário.

## Sincronização de documentação

| Documento                | Previsto         | Motivo                                              |
| ------------------------- | ----------------- | ---------------------------------------------------- |
| `docs/REGRAS-DE-NEGOCIO.md` | atualizado      | Nova tela pública + nova tela de painel + novo controle de bloqueio |
| `docs/ARQUITETURA.md`      | atualizado        | Nova página na lista de "Páginas"                   |
| `docs/Organograma.md`      | atualizado        | Lista de páginas HTML do diagrama ganha `organograma` |
| `docs/Infraestrutura.md`   | sem alteração     | Nenhuma mudança de Docker/deploy                    |
| `docs/API.md`              | atualizado        | `/api/site-settings` ganha `organograma_page_blocked` |
| `docs/DESIGN-SYSTEM.md`    | sem alteração     | Reaproveita componentes existentes (control-card, empty-state) |
| `docs/Auth.md`             | sem alteração     | Nenhuma mudança de autenticação/sessão               |
| `docs/Progresso.md`        | atualizado        | sempre                                               |
| `docs/Memoria.md`          | sem alteração     | Nada não óbvio além do já registrado                |

## Validação

- [ ] `node --check` em todos os JS alterados.
- [ ] Fluxo manual: bloquear/desbloquear organograma em Visão Geral reflete no cabeçalho público e
      em acesso direto a `organograma.html`.
- [ ] Tabela de sincronização conferida contra o diff real.
- [ ] `docs/Progresso.md` atualizado.

## Riscos e decisões pendentes

- Nenhum. Formato/conteúdo real do organograma fica para uma tarefa futura, por pedido explícito do
  usuário.
