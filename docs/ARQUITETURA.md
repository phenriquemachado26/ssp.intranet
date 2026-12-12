# Arquitetura

Atualizado em: 12/12/2026.

## Estado atual

Aplicação multipágina em HTML5, CSS3 e JavaScript nativo, **100% estática, sem servidor e sem
banco de dados real**. Hospedada no GitHub Pages. Toda a persistência (usuários, perfis, menu,
avisos, fila de validação) é simulada no navegador por `assets/js/mock-backend.js`, que intercepta
`window.fetch('/api/...')` e guarda os dados em `localStorage` — por navegador/aba, sem
compartilhamento entre visitantes. Veja `docs/API.md` para o contrato simulado e `docs/Auth.md`
para o modelo de sessão e suas limitações de segurança.

## Páginas

- `index.html`: portal público, acessos institucionais e informações de contato.
- `admin.html`: autenticação e criação de solicitação de acesso.
- `painel.html`: visão geral e módulo Cadastro de Usuários.
- `avisos.html`: lista pública de todos os avisos ativos.
- `organograma.html`: organograma institucional público, árvore de cartões em pílula com selo de
  ícone e conectores SVG, em largura inteira, recolhida por padrão com expandir/recolher em cascata
  (`assets/js/organograma.js`, `RN-ORGANOGRAMA-023`) — desenho próprio, não mais o mesmo da
  pré-visualização do painel (`#organograma-view`); os dados vêm da mesma `GET /api/organograma`.
- `resolucoes.html`: página pública **só-leitura** de resoluções/convênios firmados
  (`RN-RESOLUCONV-001`), sem tela de gestão correspondente no painel — conteúdo cadastrado em outro
  sistema, consumido via `GET /api/resolucoes`/`GET /api/convenios` (`assets/js/resolucoes.js`).
  Construída a partir de um protótipo fornecido pelo usuário (réplica do site institucional da SSP),
  restilizada com os componentes/cores da Intranet em vez do CSS do protótipo-fonte.

## Persistência e segurança

- `localStorage["sspIntranetDb"]`: usuários, solicitações, perfis visuais, `change_control`,
  `pending_changes`, `menu_items`, `notices`, `organograma_items`, `organograma_quadros` — mesmo
  modelo de dados do antigo SQLite, agora em JSON. **Exceção:** `DEMO_RESOLUCOES`/`DEMO_CONVENIOS`
  (`resolucoes.html`) são constantes fixas do próprio `mock-backend.js`, fora deste `localStorage` —
  não há gestão/edição possível para esse conteúdo (ver `RN-RESOLUCONV-008`).
- `localStorage["sspIntranetSession"]`: sessão ativa (token conceitual embutido no próprio objeto,
  já que não há servidor para emitir cookie), expira em oito horas.
- Tanto a reordenação por arraste quanto a edição manual da ordem de um item (menu e avisos)
  impedem posições duplicadas — checagem replicada em todos os pontos de escrita, inclusive na
  aprovação de alterações pendentes (equivalente aos antigos índices únicos do SQLite).
- `change_control.carousel_enabled` / `notices_page_blocked`: mesmas regras de antes.
- Senhas: PBKDF2-HMAC-SHA256 (Web Crypto `crypto.subtle`), salt individual, 210 mil iterações —
  mantido por fidelidade ao desenho original, mas **sem valor de segurança real**: qualquer
  visitante tem acesso total ao código-fonte e aos dados no próprio navegador.
- A API simulada nunca devolve hashes de senha nas respostas.
- Logomarca de perfil visual: enviada por upload (`<input type="file">` + `FileReader`), guardada
  como data URL dentro do próprio registro do perfil em `localStorage` (limite de ~300 KB por
  imagem, validado tanto no navegador quanto em `profileValues`). `window.sspResolveImageSrc`
  resolve o valor correto tanto para perfis com logo enviada (data URL) quanto para perfis
  semeados com arquivo estático (ex.: `logo-ssp.svg`).
- `quick_access`: entidade própria para os acessos rápidos do cabeçalho público (título, URL,
  `active`, `display_order`), independente de `menu_items`. Mesmas regras de ordenação única e
  fila de validação das demais entidades administrativas; limite de 5 itens.
- `footer_settings`: objeto único (não é lista) com endereço, telefone, e-mail de suporte,
  "desenvolvido por" e URLs de redes sociais (Facebook/Instagram/YouTube/WhatsApp), exibidos no
  rodapé público. Exclusivo do Administrador Master — sem fila de validação, ao contrário das
  demais entidades administrativas, porque não há papel de Administrador do Site envolvido aqui.
- Resolução de banner (`resolveBanner`) usa um manifesto estático de nomes de arquivo
  (`BANNER_FILES` em `mock-backend.js`), já que não existe mais servidor para listar o diretório
  `images_banner/` dinamicamente — precisa ser atualizado manualmente a cada novo arquivo.
- Perfis e Permissões (ver `docs/REGRAS-DE-NEGOCIO.md` → T-05/`RN-PERM-005`): **não é uma entidade
  própria** — cada administrador não-Master tem seu campo `users.permissions`, um booleano por
  funcionalidade (`identity`/`menu`/`notices`/`quick_access`/`organograma`/`approvals`/`audit_logs`, sem
  granularidade de ação). `role:'master'` não usa `permissions` (acesso total fixo, resolvido em
  `fullPermissions()`). `effectivePermissions(user)` resolve as permissões efetivas de um usuário;
  `requirePermission(db, area)` é o portão central usado nos endpoints que dependem de permissão —
  substitui a antiga checagem binária `role !== 'site'`. Só `Cadastro de Usuários` continua
  exigindo `requireMaster()` de forma fixa (não é configurável via toggle), por decisão de
  segurança (evita escalonamento de privilégio); `approvals` (Validações Pendentes) **pode** ser
  delegado, com trava de autoaprovação (`row.requested_by === session.id` rejeitada com `409`).
- `audit_logs`: registro imutável de auditoria (login/logout, mutações administrativas, negações de
  permissão), alimentado por um wrapper central em `handleApi()` — não há `db.audit_logs.push`
  espalhado pelos handlers de rota. Sem endpoint de escrita exposto pela API simulada; mantém só as
  últimas 2000 entradas (limite de protótipo em `localStorage`). Chamadas `GET` não são logadas.
  `describeAudit()` gera o campo `detail` (frase legível em PT, só a partir de nome/título do
  payload — nunca senha/hash); os campos técnicos brutos (`method`, `path`, `status`, `message`)
  ficam separados, usados pelo pop-up de detalhes da UI (`#audit-detail-dialog`).
- `assertNotLastActiveMaster(db, userId)`: trava genérica que bloqueia excluir, desativar ou
  rebaixar a última conta de Administrador Master ativa — substitui a antiga checagem fixa por CPF
  (`MASTER_PRINCIPAL_CPF`, removida).

Reiniciar o navegador não apaga os dados (ficam em `localStorage`); o botão "Restaurar dados de
demonstração" em `admin.html` limpa tudo e reaplica a semente inicial.

## Próxima arquitetura recomendada (quando sair de protótipo)

- Backend real (serverless ou dedicado) com banco gerenciado mínimo (ex.: Postgres/Neon free tier,
  como no PortalCGI) ou um KV leve (ex.: Upstash Redis), conforme a necessidade de persistência
  compartilhada entre usuários.
- Hashing de senha com Argon2id no servidor (PBKDF2 client-side não deve ser tratado como controle
  de acesso real).
- Sessões com token revogável emitido e validado no servidor, com TLS.
- Banco de dados relacional com restrições únicas para CPF e e-mail.
- Registro imutável de quem aprovou, recusou ou alterou cada acesso.
- Variáveis de ambiente para configurações e dados de contato.

## Convenções

- Arquivos e URLs em minúsculas, sem espaços.
- Um arquivo JavaScript por contexto de página.
- Tokens visuais centralizados em `:root` no CSS.
- Conteúdo, estilos, scripts, imagens e documentação em diretórios próprios.
- Alterações de regra de negócio e design devem acompanhar a atualização da documentação no mesmo conjunto de mudanças.

## Histórico

- 12/12/2026: nova página pública `resolucoes.html` (Resoluções/ Convênios, `RN-RESOLUCONV-001`),
  a partir de um protótipo fornecido pelo usuário — só-leitura, sem gestão no painel (conteúdo
  cadastrado em outro sistema). Dois endpoints novos e só-leitura (`GET /api/resolucoes`,
  `GET /api/convenios`), com seed fixo fora de `localStorage`. `resolucoes.html`,
  `assets/js/resolucoes.js`, `assets/js/mock-backend.js`.
- 12/12/2026: página pública do organograma (`organograma.html`) ganhou desenho e conectores
  próprios (cartão-pílula, selo de ícone, SVG), recolhida por padrão com expandir/recolher em
  cascata — deixou de reaproveitar o layout CSS da pré-visualização do painel
  (`#organograma-view`). `organograma_items` foi substituído por completo pela estrutura
  institucional real da SSP-SP (87 cartões), com nova entidade `organograma_quadros` (Autarquia/
  Fundos/Grupos, fora da árvore) e novo endpoint `GET /api/organograma-quadros`. Ver
  `docs/REGRAS-DE-NEGOCIO.md` (`RN-ORGANOGRAMA-021..023`) e `docs/API.md`.
- 11/12/2026: `organograma.html` deixou de ser espaço reservado — passou a renderizar o organograma
  institucional completo (árvore de cartões em largura inteira, reaproveitando o layout CSS da
  pré-visualização do painel), com `assets/js/organograma.js` reescrito para buscar
  `GET /api/organograma` e montar a árvore no cliente. `organograma_items` ganhou o campo `color`
  (paleta fixa de 15 cores). Ver `docs/REGRAS-DE-NEGOCIO.md` (`RN-ORGANOGRAMA-001`, `013..017`) e
  `docs/API.md`.
- 11/12/2026: CRUD completo do organograma no painel (`organograma_items`, nova entidade em
  árvore/floresta via `parent_id`), com arrastar-e-soltar por nível e pré-visualização em caixas
  conectadas. Ver `docs/REGRAS-DE-NEGOCIO.md` (`RN-ORGANOGRAMA-003..009`) e `docs/API.md`. A página
  pública (`organograma.html`) continua sem conteúdo real.
- 11/12/2026: nova página `organograma.html` (espaço reservado, sem conteúdo real ainda) e novo
  controle de bloqueio `change_control.organograma_page_blocked`, no mesmo padrão de
  `notices_page_blocked`. Ver `docs/REGRAS-DE-NEGOCIO.md` (`RN-ORGANOGRAMA-001..003`) e `docs/API.md`.
- 17/11/2026: duas correções de bug: (1) os 4 administradores extras de demonstração
  (`DEMO_EXTRA_ADMINS`) só eram inseridos em `seedDb()` (banco novo), nunca em `reconcileSeed()`
  (banco já existente) — navegadores que já tinham migrado para a v23 nunca ganhavam os novos
  administradores mockados, inclusive os inativos. `SEED_VERSION` 23→24, com inserção idempotente
  (por CPF) também em `reconcileSeed`. (2) `.action-icon-btn` usava `color:var(--blue-2)`, variável
  sobrescrita dinamicamente pelo perfil visual ativo (`theme.js`); o perfil "Governo Tarcísio" —
  ativo por padrão (`RN-PERFIL-011`) — tem `color_secondary:'#FFFFFF'`, tornando o ícone branco
  sobre fundo branco (invisível). Trocado para `var(--secondary-on-light)`, variável já existente
  no projeto especificamente para garantir contraste mínimo contra fundo claro
  (`themeVisibleOn(color_secondary, '#FFFFFF')` em `theme.js`); estado de hover deixou de usar
  `color:white` sobre fundo colorido (mesmo risco de invisibilidade) e passou a usar um realce
  neutro fixo. **Pendência identificada, não corrigida nesta tarefa**: `.action-btn` (botões
  "Editar"/"Excluir" em todo o painel) usa o mesmo `var(--blue-2)` bruto e está sujeito ao mesmo
  problema sob o perfil padrão — ver `docs/Memoria.md`.
- 17/11/2026: removida a entidade `access_profiles` e o campo `users.profile_id`; permissões
  passaram a viver em `users.permissions` (booleano por funcionalidade, 6 áreas, sem `access_profiles`
  nem `users` entre elas). Endpoints `/api/access-profiles*` removidos. Novo endpoint leve
  `PUT /api/users/<id>` com `{active}` (mesmo padrão de status de menu/avisos) para o toggle
  ativar/inativar da lista, separado do formulário completo de edição. `assertNotLastActiveMaster`
  também é chamado ao rebaixar/desativar via este novo endpoint. `PUT /api/pending-changes/<id>`
  trocou `requireMaster()` por `requirePermission(db,'approvals')` + trava de autoaprovação. Menu
  lateral e tela "Perfis e Permissões" removidos; a UI de permissões agora vive dentro do cadastro
  de usuário (`#user-permissions-dialog`, `painel.html`/`painel.js`).
- 17/11/2026: `buildDemoAuditLogs()` semeia 10 registros de demonstração em `audit_logs`
  (`SEED_VERSION` 22→23, com migração automática para quem já tinha a entidade vazia), para a tela
  de Logs de Auditoria não aparecer vazia na primeira visita.
- 17/11/2026: Logs de Auditoria ganhou `describeAudit()` (detalhe legível em vez de trace técnico
  cru) e campos técnicos estruturados separados (`method`/`path`/`status`/`message`), exibidos em
  um novo pop-up por linha (`#audit-detail-dialog`). Menu lateral do painel reorganizado em 3 grupos
  (Geral/Conteúdo/Administração), sem mudança de contrato de API ou de regra de negócio.
- 17/11/2026: três funcionalidades novas na área administrativa (detalhes de regra em
  `docs/REGRAS-DE-NEGOCIO.md` → Histórico, 17/11/2026): renomeação "Cabeçalho e Rodapé" →
  "Identidade Visual" (só rótulo); novo módulo **Perfis e Permissões** (`access_profiles`,
  `users.profile_id`, `requirePermission()`, migração não destrutiva `SEED_VERSION` 21→22,
  substituindo o antigo papel fixo único "Administrador do Site"); trava de último Master
  generalizada (`assertNotLastActiveMaster`, substitui `MASTER_PRINCIPAL_CPF`); novo módulo **Logs
  de Auditoria** (`audit_logs`, somente leitura, wrapper central em `handleApi()`). Implementado em
  `assets/js/mock-backend.js`, `painel.html`, `assets/js/painel.js`, `assets/css/styles.css`.
- 13/11/2026: dois ajustes de validação em `assets/js/mock-backend.js`, decididos com o usuário
  durante a revisão de `docs/REGRAS-DE-NEGOCIO.md`: (1) `DELETE /api/users/<id>` passou a proteger
  também o cadastro "Administrador Master" principal da demonstração (`MASTER_PRINCIPAL_CPF`,
  checado por CPF) contra exclusão por qualquer administrador, além da proteção já existente contra
  auto-exclusão; (2) o branch `delete` de perfil visual em `applyPendingChange` deixou de
  ignorar silenciosamente uma aprovação que violaria perfil ativo/Paleta Padrão/quantidade mínima —
  agora lança erro, fazendo a aprovação falhar com a mesma mensagem genérica das demais entidades e
  mantendo a solicitação pendente.
- 11/11/2026: removido o backend Python (`app.py`) e o SQLite (`data/intranet.db`); toda a
  persistência passou a ser simulada em `localStorage` via `assets/js/mock-backend.js`. Projeto
  publicado como protótipo estático no GitHub Pages, sem banco de dados real.
- 11/11/2026: logomarca de perfil visual passou a ser upload de imagem (data URL em
  `localStorage`, até 300 KB) em vez de nome de arquivo estático; título da página fixado em
  "Intranet SSP" para todos os perfis.
- 11/11/2026: adicionado o campo `locked` em `header_profiles` (perfil protegido: sem edição nem
  exclusão por ninguém) e semeados 2 perfis extras (`Período Eleitoral`, protegido; `Governo
  Tarcísio`, não protegido), com logos embutidas como data URL diretamente em
  `assets/js/mock-backend.js` a partir de `assets/images/BrasaoEstadoSP.png` e
  `assets/images/GovTarcisio.png`. Perfil ativo por padrão no seed passou a ser `Governo Tarcísio`.
- 11/11/2026: nova entidade `quick_access` (acessos rápidos do cabeçalho, até 5, com
  ocultar/exibir); os 4 links antes fixos no HTML de `index.html` viraram renderização dinâmica
  via `GET /api/quick-access`, inseridos em `#quick-access-anchor` por `assets/js/main.js`.
- 11/11/2026: tela "Gestão do Cabeçalho" renomeada para "Cabeçalho e Rodapé"; nova entidade
  singleton `footer_settings` (endereço, contato, redes sociais), exclusiva do Master, renderizada
  no rodapé público por `assets/js/theme.js` (`window.applySspFooter`).
- 11/11/2026: dados de demonstração do rodapé atualizados (endereço/telefone/horário de
  atendimento da sede da SSP-SP, fornecidos como mock); reconciliação ganhou lógica de "upgrade"
  para quem já tinha o placeholder antigo sem perder customizações reais do Master.
- 11/11/2026: acessos rápidos passaram a usar os links externos reais dos órgãos (abrindo em
  nova aba); mesma lógica de "upgrade" aplicada a quem ainda tinha as âncoras internas antigas.
  Corrigidos dois bugs de responsividade mobile (sidebar do painel presa aberta por sobreposição
  de z-index; nav de `avisos.html` sobrepondo o título por herdar `position:absolute` do
  breakpoint), encontrados com Playwright + Chromium headless.
- 11/11/2026: `menu_items` ("Instituições e serviços") ganhou `DEFAULT_MENU_ITEMS` com 15 itens
  extras de demonstração (sistemas internos reais da SSP-SP); link de "Polícia Civil" nos
  acessos rápidos simplificado. SEED_VERSION 7->8.
- 11/11/2026: os 4 acessos institucionais removidos de `menu_items` (seguem só em `quick_access`),
  SEED_VERSION 8->9. Rodapé: Facebook/Instagram/YouTube semeados com perfis oficiais reais,
  SEED_VERSION 9->10. Corrigido bug de contraste (borda de campo em foco usando `--blue-2` cru em
  vez de `--secondary-on-light`) que ficava invisível com perfis de cor secundária clara.
- 11/11/2026: campo de upload de logomarca (perfis visuais) redesenhado como área de
  arrastar-e-soltar (`setupImageDropzone`, reaproveitada também pelo banner de avisos). Banner de
  aviso passou de campo de texto (nome-base) para upload de imagem (até 800 KB, `validateBannerFile`
  + `MAX_BANNER_DATA_URL_LENGTH`); `resolveBanner` agora retorna a própria data URL sem passar pelo
  manifesto estático quando o valor já é uma imagem enviada. Semeados 4 avisos de demonstração
  (`DEMO_NOTICES`) com banner por nome-base, já ativos e no carrossel. SEED_VERSION 10->11.
- 11/11/2026: botões de Hospitalidades e São Paulo por Todas ganharam `button_url` específico
  (antes usavam o mesmo link genérico de todos os avisos); reconciliação ganhou upgrade por valor
  antigo conhecido, igual ao já usado para o link de Polícia Civil. SEED_VERSION 11->12.
- 11/11/2026: descrições de Arrecadação/São Paulo por Todas ampliadas, botão removido de
  Arrecadação, ordem de `DEMO_NOTICES` invertida (São Paulo por Todas primeiro). Reconciliação
  ganhou upgrade de descrição (por texto antigo conhecido), upgrade de botão por par
  nome+URL (em vez de só URL) e reordenação condicional — só reordena se os 4 títulos ainda
  estiverem exatamente na sequência antiga, preservando qualquer reordenação manual do Master.
  Loop de "adicionar item semeado faltante" passou de inserir-no-topo-e-empurrar para anexar no
  fim, evitando inversão de ordem ao adicionar múltiplos itens de uma vez. SEED_VERSION 12->13.
- 11/11/2026: novo aviso de demonstração "Consulta ao Conselho de Usuários" semeado como primeiro
  da ordem (`images_banner/banner_ConselhoUsuarios.png`), para também aparecer no pop-up de
  destaque da página inicial. Reaproveitada a reordenação condicional já existente (reassinala
  `display_order` de todos os avisos pela ordem atual de `DEMO_NOTICES` quando os 4 avisos
  originais ainda estão intocados) para posicioná-lo em primeiro sem precisar de lógica nova de
  "inserir no topo" na reconciliação. SEED_VERSION 13->14.
- 11/11/2026: nova função `applyElectoralCascade(db, profile, wasElectoralActive)` chamada tanto
  no `PUT /api/profiles/<id>` (ação `activate`) quanto em `applyPendingChange` (mesma ação, via
  fila de aprovação): ao ativar o perfil `Período Eleitoral`, força
  `change_control.notices_page_blocked=true`, `change_control.carousel_enabled=false` e
  `active=false`/`active_carousel=false` em todos os avisos; ao sair dele (ativar qualquer outro
  perfil), restaura só as duas flags globais (`notices_page_blocked=false`,
  `carousel_enabled=true`), sem mexer nas flags individuais dos avisos — mesmo padrão já usado em
  `PUT /api/change-control` para o bloqueio geral de alterações. `DELETE /api/profiles/<id>` (e o
  branch `delete` de `applyPendingChange`) ganharam checagem de quantidade mínima
  (`db.header_profiles.length <= 2` bloqueia a exclusão), redundante na prática com a proteção já
  existente da Paleta Padrão, mas mantida como regra genérica e explícita.
- 11/11/2026: rodapé reestruturado — `#footer-address-line`/`#footer-hours-line` agora têm um
  `<span class="footer-info-text">` interno (o texto é escrito ali, não mais direto no elemento
  com `hidden`, para não apagar o ícone ao lado); e-mail e telefone viraram
  `#footer-email-item`/`#footer-phone-item` (wrappers com ícone + link, visibilidade controlada no
  wrapper) dentro de um único `.footer-contact-line`, colocando-os na mesma linha. `developed_by`
  teve o texto padrão alterado para "CGI - Coordenadoria de Gestão da Informação", com upgrade de
  reconciliação para quem ainda tinha o texto genérico anterior. SEED_VERSION 14->15.
- 11/11/2026: organização de arquivos de imagem. Criada `assets/images/social/` com 8 logomarcas
  de redes sociais fornecidas pelo usuário (Facebook/Instagram/WhatsApp/YouTube, temas claro e
  escuro, 512px) — **ainda não usadas por nenhum código**; o rodapé público continua exibindo os
  ícones-letra gerados em `theme.js` (`SOCIAL_NETWORKS`) até que uma tarefa futura troque por essas
  imagens. Removidos `docs/logo/BrasaoEstadoSP.png` e `docs/logo/GovTarcisio.png` (duplicatas
  binárias exatas dos arquivos já existentes em `assets/images/`, confirmado por hash). Removidos
  de `images_banner/` e do manifesto `BANNER_FILES`: `Teste.png`, `MuralhaPaulista.png` e
  `banner_periodoeleitoral.png` — herdados do protótipo Python original, sem vínculo com nenhum
  aviso ou perfil semeado nesta versão estática.
- 11/11/2026: corrigido `applyElectoralCascade` — ao sair do perfil `Período Eleitoral`, além de
  restaurar `change_control.notices_page_blocked=false`/`carousel_enabled=true`, agora também
  reativa todos os avisos em massa (`active=true`, `active_carousel=true`), a pedido do usuário.
  Substitui o comportamento anterior (flags individuais preservadas, exigindo reativação manual).
- 11/11/2026: nova função `queueProfileChange(db, session, action, entityId, payload)` substitui
  `queueIfRequired` nos 3 pontos de escrita de perfis (POST/PUT/DELETE `/api/profiles`): enfileira
  SEMPRE para Administrador do Site (ignora `change_control.locked`), diferente de todas as outras
  entidades administrativas. Mensagens de retorno (202) customizadas por ação, orientando contato
  com um Master. Validação de payload (`profileValues`, limite de 5, nome duplicado) movida para
  ANTES do enfileiramento nos endpoints de criação/edição, para rejeitar dados inválidos
  imediatamente em vez de só falhar na aprovação; `applyPendingChange` ganhou a mesma checagem de
  nome duplicado nos branches `create`/`update` de perfil, que não existia antes.
- 11/11/2026: `applySspFooter()` passou a buscar também `/api/theme` (além de `/api/footer-settings`)
  para calcular a luminância da cor primária do perfil ativo (`themeLum`, já existente no arquivo)
  e escolher a variante `tema-claro`/`tema-escuro` de cada logomarca em `assets/images/social/`.
  `SOCIAL_NETWORKS` trocou a 3ª coluna de letra (`f`/`I`/`Y`/`W`) para slug de arquivo
  (`facebook`/`instagram`/`youtube`/`whatsapp`); o `<a>` do rodapé agora contém um `<img>` em vez
  de texto puro.
- 11/11/2026: adicionado `<link id="site-favicon" rel="icon">` ao `<head>` das 4 páginas
  (index/avisos/admin/painel); `applySspTheme()` em `theme.js` passou a atualizar seu `href`/`type`
  junto com a logomarca do cabeçalho, reaproveitando `window.sspResolveImageSrc` (já usado para a
  logo) e um novo helper `faviconType(src)` (deduz o MIME a partir do prefixo `data:...` ou da
  extensão do arquivo estático).
- 11/11/2026: `#approvals-badge` (classe `.side-badge`) adicionado ao item de menu "Validações
  pendentes" em `painel.html`; populado em `render()` (`assets/js/painel.js`) reaproveitando
  `pendingChanges.length`, já calculado ali como `changePending`. `hidden` quando zero.
- 11/11/2026: `theme.js` ganhou `isNearBlack(hex)` (todas as 3 componentes RGB ≤16) e
  `faviconOnBlackBacking(src)` (desenha a logo resolvida sobre um canvas 64x64 com fundo preto,
  "contain" com ~12% de margem, exporta via `canvas.toDataURL('image/png')`). `applySspTheme()`
  usa essa composição quando `color_primary` do perfil ativo é preto/quase-preto; caso contrário
  mantém o comportamento anterior (favicon = logo resolvida direto, com `faviconType` deduzindo o
  MIME). Fallback silencioso para a logo original se o canvas falhar (ex.: tainted canvas).
- 11/11/2026: novo aviso de demonstração "Agência SP" semeado como último da ordem
  (`images_banner/ssp-agenciaSP.png`). Nenhum campo/flag novo foi criado para "ativo só no
  carrossel": a arquitetura já reaproveita a regra existente de `homeNotices = notices.slice(0,5)`
  em `assets/js/main.js` — por ficar na 6ª posição, o item sai da home mas continua elegível para
  `setupCarousel(notices, ...)`, que opera sobre a lista completa de avisos ativos, não só os
  cinco primeiros. SEED_VERSION 15->16.
- 11/11/2026: revertido `isNearBlack`/`faviconOnBlackBacking` (commit anterior de composição de
  favicon com fundo preto) via `git revert` — usuário não gostou do resultado. `applySspTheme()`
  volta a atribuir a logo resolvida direto ao favicon (`favicon.href=resolvedLogo`), sem canvas.
- 11/11/2026: novo aviso "Hospitalidade-banner" (carrossel-only) semeado como último da ordem,
  mesmo mecanismo do Agência SP (reaproveita o corte de "5 primeiros" em `main.js`, sem flag nova).
  `seedDb()`'s mapeamento de notices passou a respeitar `item.active_carousel` por item quando
  definido (antes sempre forçava `true`), para permitir um item semeado já nascer com o carrossel
  desligado (o aviso original de Hospitalidade). Reconciliação ganhou upgrade dedicado: desliga
  `active_carousel` do aviso original de Hospitalidade se ainda estiver no valor padrão (`true`),
  sem tocar em customização real do Master. SEED_VERSION 16->17.
- 11/11/2026: descrição do aviso "Consulta ao Conselho de Usuários" passou a usar `\n`/`\n\n` para
  parágrafos e itens de lista; `.notice-description{white-space:pre-line}` (já existente em
  `styles.css`, usado pelo mesmo mecanismo em qualquer aviso) já renderiza essas quebras como
  linhas reais — nenhuma mudança de CSS ou de renderização (`main.js`/`avisos.js`) foi necessária.
  SEED_VERSION 17->18.
- 11/11/2026: consolidação de banners após o usuário substituir arquivos diretamente no disco.
  Reconciliação ganhou upgrade para atualizar `banner_file` de quem ainda aponta para os arquivos
  antigos removidos (`banner_ConselhoUsuarios`, `Hospitalidades`) para os novos arquivos largos, e
  um upgrade específico que remove o aviso duplicado "Hospitalidade no Serviço Público — Registre
  no SP-Agendas" (da versão anterior) só se ainda estiver com o banner intocado, restaurando
  `active_carousel=true` no aviso original. BANNER_FILES atualizado para refletir só os arquivos
  que de fato existem em `images_banner/` hoje. SEED_VERSION 18->19.
