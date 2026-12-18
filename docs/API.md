# API (simulada, client-side)

Atualizado em: 12/12/2026.

Não existe servidor real. As rotas abaixo são atendidas por `assets/js/mock-backend.js`, que
intercepta `window.fetch` para qualquer caminho iniciado por `/api/` e responde com dados de
`localStorage`. Mantido com o mesmo contrato (rota, método, payload, código HTTP) do antigo
backend Python, para que o frontend (`main.js`, `admin.js`, `painel.js`, `avisos.js`,
`organograma.js`, `theme.js`) não precisasse ser reescrito.

## Autenticação

- `POST /api/login` — `{cpf, password}` → `200 {user}` ou `401 {error}`.
- `POST /api/logout` → `200 {message}`.
- `GET /api/session` → `200 {user}` ou `401 {error}`.
- `user` agora inclui `permissions` (`null` quando `role==='master'`) e `effective_permissions` —
  objeto `{identity,menu,notices,quick_access,organograma,approvals,audit_logs}` com um booleano
  por funcionalidade (sem granularidade de ação), já resolvido para a UI decidir o que mostrar.
  Para `role==='master'` ambos vêm com tudo `true`.

## Público

- `GET /api/health` → `200 {status, application}`.
- `GET /api/theme` → `200 {profile}` (perfil visual ativo).
- `GET /api/site-settings` → `200 {settings:{carousel_enabled, notices_page_blocked, organograma_page_blocked}}`.
- `GET /api/menu` → `200 {items}` (somente ativos se não autenticado).
- `GET /api/quick-access` → `200 {items}` (acessos rápidos do cabeçalho; somente ativos se não autenticado).
- `GET /api/footer-settings` → `200 {settings}` (endereço, contato e redes sociais do rodapé; público, sem autenticação).
- `GET /api/notices` → `200 {notices}` (somente ativos se não autenticado; inclui `banner_resolved`).
- `GET /api/organograma` → `200 {items}` — todos os cartões (`{id, sigla, descricao, link, color,
  layout, parent_id, display_order, created_at}`), sem filtro de autenticação (mesmo padrão de
  `/api/menu`). `color` é um hex da paleta fixa `ORGANOGRAMA_COLORS` (15 valores). `layout` é
  `"arvore"` ou `"lateral"` (ver `RN-ORGANOGRAMA-018`). Consumida tanto pelo painel quanto pela
  página pública (`organograma.html`, `RN-ORGANOGRAMA-001`).
- `GET /api/organograma-quadros` → `200 {items}` — quadros complementares "Autarquia"/"Fundos"/
  "Grupos" (`{id, categoria, sigla, descricao, lei, display_order, created_at}`), fora da árvore
  principal (`RN-ORGANOGRAMA-022`). Mesmo padrão de leitura pública sem autenticação de
  `/api/organograma`. Somente leitura — sem `POST`/`PUT`/`DELETE` ainda (conteúdo só editável
  alterando o seed em `assets/js/mock-backend.js`).
- `GET /api/organograma-membros` → `200 {items}` — integrantes vinculados a um cartão do Organograma
  (`{id, organograma_item_id, membro_pai_id, nome, cargo_ssp, cargo_externo, ramal, email,
  display_order, created_at}`). Público desde `RN-ORGANOGRAMA-045` (pop-up de integrantes na página
  pública do Organograma) — decisão explícita do usuário ("tornar público, pois é um protótipo"),
  mesmo padrão de leitura sem autenticação de `/api/organograma`. `POST`/`PUT`/`DELETE
  /api/organograma-membros/<id>` continuam exigindo a permissão `organograma` (gestão restrita ao
  painel administrativo, `RN-ORGANOGRAMA-037`/`038`). `display_order` (novo, `RN-ORGANOGRAMA-042`)
  define a ordem entre irmãos (mesmo `organograma_item_id` + mesmo `membro_pai_id`) — atribuído
  automaticamente no `POST`/`PUT` (fim do grupo) e reordenável via `PUT
  /api/organograma-membros/reorder` (requer `organograma`), que recebe `{organograma_item_id,
  membro_pai_id, ids}` e devolve `409` se a lista de `ids` não bater exatamente com os irmãos atuais
  (mesmo padrão de `PUT /api/organograma/reorder`). `POST /api/organograma-membros` → `201 {message,
  id}` (campo `id` novo, `RN-ORGANOGRAMA-050`) — o cliente precisa do id recém-criado para, na mesma
  operação, marcar outros membros já existentes como subordinados dele (`membro_pai_id` deles passa a
  apontar para esse id), aditivo e compatível com qualquer client que já ignorasse campos extras do
  corpo da resposta.
- `GET /api/resolucoes` → `200 {items}` — resoluções publicadas (`{id, numero, assunto, publicacao,
  descricao, pdfs?, numeroContinuo?, conjunta?}`), sem filtro de autenticação. `numeroContinuo` e
  `conjunta` (sigla da secretaria coautora) só aparecem nas resoluções de numeração contínua, a
  partir de 2027 (`RN-RESOLUCONV-009`). Somente leitura — sem `POST`/`PUT`/`DELETE`: conteúdo
  cadastrado em outro sistema (`RN-RESOLUCONV-001`/`RN-RESOLUCONV-008`), só editável alterando o
  seed `DEMO_RESOLUCOES` em `assets/js/mock-backend.js` (que, diferente das demais coleções, não
  passa por `seedDb`/`localStorage`). Consumida por `resolucoes.html`.
- `GET /api/convenios` → `200 {items, tiposAjuste}` — convênios firmados (`{id, numero, objeto,
  tipo, interessado, municipio, assinatura, publicacao, inicio, encerramento, descricao, pdfs?}`) e
  a lista fixa de 31 "tipos de ajuste" usada no filtro. `interessado` é o nome da contraparte do
  convênio (prefeitura, universidade, instituição etc.). Mesmo padrão de só-leitura de
  `/api/resolucoes`.
- `POST /api/access-requests` — `{name, cpf, email, unit}` → `201 {message}` ou `400 {error}`.

## Administrativo (requer sessão)

- `GET /api/users`, `GET /api/requests` — exclusivo Master.
- `GET /api/profiles` — requer permissão `identity` (Master sempre tem).
- `GET /api/change-control` — qualquer autenticado. `GET /api/pending-changes` — requer permissão
  `approvals` (Master sempre tem; delegável).
- `POST/PUT/DELETE /api/users/<id>` — exclusivo Master. Payload aceita `role` (`"master"` ou
  qualquer outro valor vira `"custom"`) e `permissions` (objeto
  `{identity,menu,notices,quick_access,approvals,audit_logs}`, só quando `role!=="master"`).
- `PUT /api/users/<id>` com **apenas** `{active}` (sem `name`) — toggle leve de ativar/inativar,
  mesmo padrão do status de menu/avisos; rejeita com `409` se for a última conta Master ativa
  (`assertNotLastActiveMaster`). A UI chama esta variante a partir da lista; o formulário completo
  de edição não envia mais `active`.
- `POST/PUT/DELETE /api/profiles/<id>` — requer permissão `identity`; fica pendente de validação
  quando `change_control.locked=true` e o solicitante não é Master (perfis visuais sempre ficam em
  fila para não-Master, RN-PERFIL-009).
- `POST/PUT/DELETE /api/menu/<id>`, `PUT /api/menu/reorder` — requer permissão `menu`; mesma regra
  de fila acima.
- `POST/PUT/DELETE /api/quick-access/<id>`, `PUT /api/quick-access/reorder` — requer permissão
  `quick_access`; mesma regra de fila acima; limite de 5 itens.
- `POST/PUT/DELETE /api/notices/<id>`, `PUT /api/notices/reorder`,
  `PUT /api/notices/bulk-status`, `PUT /api/notices/bulk-carousel` — requer permissão `notices`;
  mesma regra de fila acima.
- `POST/PUT/DELETE /api/organograma/<id>`, `PUT /api/organograma/reorder` — requer permissão
  `organograma`. **Não entra na fila de validação** mesmo com `change_control.locked=true`
  (diferente de menu/avisos/acessos rápidos — pendência registrada para revisão futura). `POST`/
  `PUT` exigem sigla ou descrição não vazia; `link`, se enviado, passa pela mesma validação de URL
  do menu (`safeUrl`); `color`, se enviado, precisa ser um dos 15 valores de `ORGANOGRAMA_COLORS` —
  ausente ou inválido cai para a cor neutra, nunca rejeita o cadastro; `layout` diferente de
  `"lateral"` (incluindo ausente/inválido) cai para `"arvore"`, nunca rejeita o cadastro; `parent_id`
  deve apontar para um cartão existente e não pode criar um laço (um cartão não pode virar pai de si
  mesmo nem de um
  de seus próprios descendentes — `400` nos dois casos). `descricao` não vazia precisa ser única
  entre todos os cartões (comparação sem diferenciar maiúsculas/minúsculas, excluindo o próprio
  cartão no `PUT`) — `409 {error}` em caso de duplicidade; cartões com `descricao` vazia nunca
  colidem entre si. `PUT /api/organograma/reorder` recebe
  `{parent_id, ids}` e reordena só os irmãos
  daquele `parent_id` (grupo), não a lista inteira. `DELETE` remove o cartão **e toda a sua
  descendência** (exclusão em cascata), sem exigir que a lista de filhos esteja vazia antes.
- `PUT /api/change-control`, `PUT /api/site-settings`, `PUT /api/footer-settings` — exclusivo Master, sem fila de validação.
- `PUT /api/pending-changes/<id>` — `{decision: "approved"|"rejected"}` — requer permissão
  `approvals` (Master sempre tem; delegável); rejeita com `409` se o solicitante da alteração for o
  próprio usuário que está tentando aprovar/recusar (sem autoaprovação).
- `PUT /api/requests/<id>` — `{status: "approved"|"rejected"}` — exclusivo Master.
- `GET /api/audit-logs?user_id=&area=&action=&date_from=&date_to=` — requer permissão
  `audit_logs` (Master sempre tem; delegável a um Administrador). Retorna
  `{logs: [{id, timestamp, user_id, user_name, role, area, action, entity, entity_id, detail,
  result, method, path, status, message}]}`, mais recentes primeiro. `detail` é uma frase breve e
  legível em PT (nunca inclui senha/hash); `method`/`path`/`status`/`message` são os campos
  técnicos brutos da chamada, usados só no pop-up de detalhes da UI. Sem `PUT`/`DELETE` — registro
  imutável pela API.

## Limitações do mock

- Sem persistência compartilhada: cada navegador tem sua própria cópia dos dados.
- `banner_resolved` depende do manifesto estático `BANNER_FILES` em `mock-backend.js` — não há
  listagem dinâmica de diretório, pois não existe servidor.
- Sem rate limiting, sem TLS, sem proteção real de sessão — ver `docs/Auth.md`.
