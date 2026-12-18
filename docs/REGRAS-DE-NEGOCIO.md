# Regras de Negócio — Intranet SSP (protótipo)

Atualizado em: 13/11/2026. Reescrita completa, organizada por tela e por entidade, a partir da
leitura integral do código-fonte atual (`assets/js/mock-backend.js`, `main.js`, `avisos.js`,
`theme.js`, `admin.js`, `painel.js`, `index.html`, `avisos.html`, `admin.html`, `painel.html`).

> Protótipo 100% estático, sem servidor nem banco de dados real: todas as regras abaixo são
> simuladas no navegador (`assets/js/mock-backend.js`) e persistidas em `localStorage`, por
> navegador/aba — sem compartilhamento entre visitantes. Ver `docs/Auth.md` e `docs/ARQUITETURA.md`.

## Como ler este documento

- Cada regra tem um ID estável `RN-<DOMÍNIO>-NNN` e um status entre parênteses:
  `confirmada` (já validada pelo usuário, em uso), `⚠ inferida` (extraída só do código, ainda sem
  confirmação explícita do usuário — pode ser bug, não regra), `a definir` ou `revogada`.
- Telas usam `T-NN`; entidades de dados (tabelas do `localStorage["sspIntranetDb"]`) usam `E-NOME`.
- Este documento descreve o **comportamento real implementado hoje**, não um desenho ideal. Onde o
  comportamento divergia do que um documento anterior já havia descrito, a divergência foi
  resolvida com o usuário e registrada no "Histórico", em vez de silenciada.

## Mapa de telas e entidades

| Tela   | Nome                                   | Arquivo(s)                              |
| ------ | --------------------------------------- | ---------------------------------------- |
| `T-01` | Portal público                          | `index.html`, `assets/js/main.js`       |
| `T-02` | Página de avisos                        | `avisos.html`, `assets/js/avisos.js`    |
| `T-03` | Login e solicitação de acesso           | `admin.html`, `assets/js/admin.js`      |
| `T-04` | Painel — Visão Geral                    | `painel.html` (`#overview-view`)        |
| `T-05` | Painel — Cadastro de Usuários           | `painel.html` (`#users-view`)           |
| `T-06` | Painel — Identidade Visual (ex-"Cabeçalho e Rodapé") | `painel.html` (`#headers-view`)         |
| `T-07` | Painel — Cadastro Menu                  | `painel.html` (`#menu-view`)            |
| `T-08` | Painel — Cadastro de Avisos             | `painel.html` (`#notices-view`)         |
| `T-09` | Painel — Validações pendentes           | `painel.html` (`#approvals-view`)       |
| `T-10` | ~~Painel — Perfis e Permissões~~ (revogada, mesclada em T-05) | — |
| `T-11` | Painel — Logs de Auditoria              | `painel.html` (`#audit-view`)           |
| `T-12` | Portal — Organograma                    | `organograma.html`, `assets/js/organograma.js` |
| `T-13` | Painel — Organograma                    | `painel.html` (`#organograma-view`)     |
| `T-14` | Portal — Resoluções/ Convênios          | `resolucoes.html`, `assets/js/resolucoes.js` |

| Entidade        | Nome                         | Tabela em `localStorage["sspIntranetDb"]` |
| ---------------- | ----------------------------- | -------------------------------------------- |
| `E-USUARIO`      | Administrador (inclui permissões próprias, campo `permissions`) | `users`      |
| `E-SOLICITACAO`  | Solicitação de acesso        | `access_requests`                            |
| `E-PERFIL`       | Perfil visual                 | `header_profiles`                            |
| ~~`E-PERFILACESSO`~~ | revogada (17/11/2026) — era perfil de acesso nomeado/reutilizável; ver `RN-PERM-005` | — |
| `E-ACESSO`       | Acesso rápido                 | `quick_access`                               |
| `E-MENU`         | Item de menu                  | `menu_items`                                 |
| `E-AVISO`        | Aviso                         | `notices`                                    |
| `E-RODAPE`       | Configurações do rodapé (singleton) | `footer_settings`                      |
| `E-CONTROLE`     | Controle de alterações (singleton)  | `change_control`                       |
| `E-PENDENCIA`    | Alteração pendente            | `pending_changes`                            |
| `E-LOG`          | Registro de auditoria (somente leitura) | `audit_logs`                       |
| `E-ORGANOGRAMA`  | Cartão do organograma (árvore via `parent_id`) | `organograma_items`              |
| `E-ORGANOGRAMA-MEMBRO` | Pessoa vinculada a um cartão do organograma | `organograma_membros`      |

## Perfis administrativos

- **RN-PERM-001** `revogada` (17/11/2026): Existem dois perfis de administrador: **Administrador
  Master** (`role: "master"`) e **Administrador do Site** (`role: "site"`). Não há outros papéis.
  **Motivo da revogação**: substituída por `RN-PERM-005`.
- **RN-PERM-002** `confirmada`: Administrador Master tem acesso completo e fixo: cadastra
  administradores e define suas permissões, concede ou retira o papel de Master (`RN-USR-004`),
  gerencia Cadastro de Usuários, e gerencia perfis visuais/rodapé/acessos rápidos/menu/avisos
  diretamente (sem fila).
- **RN-PERM-003** `revogada` (17/11/2026): O perfil de acesso semeado "Administrador do Site"
  replica o antigo papel fixo... **Motivo da revogação**: Perfis e Permissões deixou de ser uma
  entidade nomeada/reutilizável (ver `RN-PERM-005`); os dois administradores de demonstração
  (Rafael, Juliana) continuam semeados com as mesmas permissões de antes, só que gravadas
  diretamente no próprio usuário, sem um perfil nomeado intermediário.
- **RN-PERM-004** `confirmada`: Toda ação administrativa de um Administrador não-Master sobre
  perfis visuais, itens de menu, acessos rápidos e avisos passa pelas regras de fila descritas em
  **T-09**, desde que suas permissões concedam a funcionalidade necessária (`RN-PERM-009`); um
  Administrador não-Master nunca aplica essas mudanças diretamente no site público.
- **RN-PERM-005** `confirmada`: Cada Administrador não-Master tem suas próprias permissões,
  configuradas individualmente no cadastro (**T-05**, não mais um perfil nomeado e reutilizável).
  São 7 funcionalidades, cada uma com um único toggle (liberado ou não, sem granularidade de ação):
  Identidade Visual, Cadastro Menu, Cadastro de Avisos, Acessos Rápidos, Organograma, Validações
  Pendentes e Logs de Auditoria.
- **RN-PERM-006** `confirmada`: **Cadastro de Usuários** continua de uso **exclusivo do
  Administrador Master no backend**, de forma fixa — não é uma funcionalidade configurável via
  toggle (é a própria tela onde as permissões são definidas). Isso evita que um Administrador
  ganhe o poder de criar/promover outros Masters ou alterar as permissões de qualquer um,
  incluindo as próprias (escalonamento de privilégio).
- **RN-PERM-007** `confirmada`: Somente o Administrador Master pode conceder ou retirar o papel de
  Master de um usuário (`RN-USR-004`) e cadastrar/editar/ativar/inativar administradores (**T-05**).
  **Validações Pendentes** pode ser delegada a um Administrador através do toggle correspondente
  (diferente da decisão anterior deste projeto, que mantinha essa área sempre fixa no Master —
  revisto nesta tarefa a pedido do usuário); um Administrador delegado não pode, porém, aprovar ou
  recusar uma alteração que ele mesmo solicitou (`RN-BLOQ-013`).
- **RN-PERM-008** `revogada` (17/11/2026): O perfil de acesso semeado "Administrador do Site" não
  pode ser excluído... **Motivo da revogação**: não existe mais perfil de acesso como entidade.
- **RN-PERM-009** `confirmada`: A permissão de funcionalidade do Administrador é checada **antes**
  das regras de fila (`RN-BLOQ-003`, `RN-PERFIL-009`): sem a funcionalidade liberada, a ação é
  rejeitada (`403`) e nem chega a entrar na fila de validação do Master.

## T-01 — Portal Público (`index.html`)

### Cabeçalho e navegação

- **RN-PORTAL-001** `confirmada`: Na página inicial (`index.html`), o cabeçalho exibe marca
  (logomarca + "Intranet SSP"), menu responsivo (`menu-toggle`) e, no nav (`#main-nav`), nesta
  **ordem** (ajustada em 12/12/2026, a pedido do usuário): botão "Organograma" (oculto quando a
  página de organograma está bloqueada — ver `RN-ORGANOGRAMA-002`), botão "Resoluções/ Convênios"
  (`RN-PORTAL-016`, sempre visível, sem flag de bloqueio ainda), acessos rápidos
  (`#quick-access-anchor`), botão "Avisos" (oculto quando a página de avisos está bloqueada — ver
  `RN-BLOQ-006`) e o link "Adm" para `admin.html`. **Nas páginas de Avisos e Organograma**, desde
  12/12/2026 (a pedido do usuário), o cabeçalho (nav estática, `open-static`) não faz mais referência
  cruzada à outra página de conteúdo — mostra só "Página inicial" e "Adm". Ou seja: `organograma.html`
  não exibe mais link para Avisos, e `avisos.html` não exibe mais link para Organograma (cada uma só
  linka de volta para `index.html`, que continua sendo o hub com os dois links).
- **RN-PORTAL-002** `E-ACESSO` `confirmada`: Os acessos rápidos são carregados de `GET
  /api/quick-access` e inseridos antes do botão "Avisos". Links internos (`#` ou `/`) abrem na
  mesma aba; demais URLs abrem em nova aba (`target="_blank" rel="noopener noreferrer"`).
- **RN-PORTAL-003** `confirmada`: "Instituições e serviços" inicia recolhida; um clique expande o
  conteúdo e rola suavemente até a seção.
- **RN-PORTAL-004** `E-MENU` `confirmada`: Os itens de "Instituições e serviços" vêm de `GET
  /api/menu` (somente itens ativos para quem não está autenticado) e são renderizados como cartões
  que **sempre** abrem em nova aba, independentemente do destino da URL.

### Carrossel de imagens

- **RN-PORTAL-005** `E-AVISO` `confirmada`: O carrossel só é exibido quando
  `change_control.carousel_enabled = true` **e** existe ao menos um aviso ativo (`active`),
  marcado para carrossel (`active_carousel`) e com banner resolvido. Sem slides elegíveis, o
  carrossel permanece oculto mesmo com a configuração geral em "Sim".
- **RN-PORTAL-006** `confirmada`: O carrossel ocupa toda a largura da página; quando visível, a
  área institucional superior reduz de altura (classe `carousel-enabled` no `body`). Possui
  setas anterior/próximo e indicadores (dots); com apenas 1 slide, setas e dots ficam ocultos;
  com 2 ou mais, avança automaticamente a cada 6 segundos.

### Avisos na página inicial

- **RN-PORTAL-007** `E-AVISO` `confirmada`: Até 5 avisos ativos (ordenados por `display_order`) são
  exibidos como cartões ("destaque") na home. O 6º aviso ativo em diante não aparece como cartão na
  home, mas continua elegível para o carrossel (que considera todos os avisos ativos com
  `active_carousel` e banner, não só os 5 primeiros) e para a listagem completa em `avisos.html`.
- **RN-PORTAL-008** `confirmada`: Sem nenhum aviso ativo, a seção inteira de avisos da home fica
  oculta (`hidden`).
- **RN-PORTAL-009** `confirmada`: Textos longos de aviso mostram "Ver mais"/"Ver menos" (calculado
  comparando a altura do texto renderizado); ao expandir um cartão, qualquer outro cartão expandido
  na mesma página é recolhido automaticamente. O botão de link (quando houver) fica à esquerda; o
  controle de expansão, à direita.
- **RN-PORTAL-010** `confirmada`: Quebras de linha digitadas na descrição (`\n`) são preservadas
  visualmente como linhas/parágrafos distintos (`white-space: pre-line` em `.notice-description`).

### Pop-up de destaque

- **RN-PORTAL-011** `E-AVISO` `confirmada`: A cada carregamento da home, abre um pop-up modal
  (`#highlight-dialog`) com o **primeiro** aviso, na ordem de `display_order`, que possua banner
  resolvido, entre os avisos retornados por `GET /api/notices` (que já filtra só ativos para quem
  não está autenticado). Avisos sem banner são ignorados nessa escolha; sem nenhum aviso com
  banner, o pop-up não aparece. Fecha por botão dedicado.

### Rodapé público

- **RN-PORTAL-012** `E-RODAPE` `confirmada`: O rodapé é exibido em todas as páginas públicas
  (`index.html`, `avisos.html`) com: marca + nome da intranet; linha de endereço (só aparece se ao
  menos um campo de endereço estiver preenchido); e-mail e telefone lado a lado na mesma linha
  (cada um some individualmente se vazio); horário de atendimento; ícones de redes sociais (ocultos
  individualmente quando a URL está vazia); texto "Desenvolvido por".
- **RN-PORTAL-013** `confirmada`: O ícone de cada rede social é a logomarca real
  (`assets/images/social/<rede>-tema-<claro|escuro>-512.png`), escolhida automaticamente pelo
  contraste da cor primária do perfil visual ativo (fundo escuro → variante "tema-escuro"; fundo
  claro → "tema-claro").
- **RN-PORTAL-015** `E-RODAPE` `E-PERFIL` `confirmada`: Enquanto o perfil visual "Período Eleitoral"
  está ativo, os ícones de redes sociais do rodapé ficam completamente ocultos (bloco
  `#footer-social` com `hidden=true`), independente de haver URL cadastrada para cada rede. Ao
  ativar qualquer outro perfil, os ícones voltam a ser exibidos normalmente, seguindo a regra
  individual de ocultação por URL vazia (RN-PORTAL-012).

### Perfil visual aplicado (tema)

- **RN-PORTAL-014** `E-PERFIL` `confirmada`: O perfil visual ativo (`GET /api/theme`) define, em
  toda página pública e administrativa: cores primária/secundária/detalhe (com variações de hover e
  contraste calculadas em tempo real), fonte (se diferente de "Padrão institucional"), logomarca
  (todo elemento marcado `data-theme-logo` ou cujo `src` termine em `logo-ssp.svg`), o texto da
  marca (título fixo "Intranet SSP") e o favicon — a mesma imagem da logomarca, com tipo MIME
  deduzido do prefixo `data:` (upload) ou da extensão do arquivo estático.
- **RN-PORTAL-016** `confirmada`: O cabeçalho da página inicial tem um item "Resoluções/ Convênios"
  (`#resolucoes-nav-link`), posicionado logo após "Organograma" (ver ordem em `RN-PORTAL-001`),
  apontando para `resolucoes.html` (ver `T-14`). Criada em 12/12/2026 a partir de um protótipo
  fornecido pelo usuário (réplica do site institucional da SSP); **sem CRUD/gestão no painel** —
  conteúdo cadastrado em outro sistema, a Intranet só consome e exibe (instrução explícita do
  usuário). Sem flag de bloqueio (`*_page_blocked`): como não há tela de gestão para esta página,
  não haveria onde alternar tal flag.

## T-02 — Página de Avisos (`avisos.html`)

- **RN-AVISO-001** `confirmada`: Lista todos os avisos ativos (`GET /api/notices`), cada um com
  banner (se houver), título, descrição completa e "Ver mais"/"Ver menos" (mesma lógica de
  expansão única do T-01, incluindo o caso de aviso sem banner mas com texto longo).
- **RN-AVISO-002** `E-CONTROLE` `confirmada`: A verificação de bloqueio é **inteiramente
  client-side**: a página carrega normalmente e, assim que o JavaScript consulta `GET
  /api/site-settings`, redireciona para `index.html` se `notices_page_blocked = true`. **Não há
  valor de controle de acesso real** — sem servidor para recusar a entrega do HTML com um 403 real;
  quem desabilitar JavaScript ou inspecionar a resposta simulada ainda vê a página. Ver `docs/Auth.md`.
- **RN-AVISO-003** `confirmada`: Sem nenhum aviso ativo, exibe o estado vazio "Nenhum aviso ativo no
  momento."
- **RN-AVISO-017** `confirmada`: A lista é paginada no cliente (sobre o resultado já filtrado por
  ativo): 10, 20, 50 ou 100 avisos por página (seletor, padrão 10), com navegação primeira/
  anterior/próxima/última (`«`/`‹`/`›`/`»`) e indicador "Página X de Y" — mesmo padrão de
  `RN-AUDIT-009` e `RN-AVISO-016`. Diferente do painel administrativo (`RN-AVISO-016`), aqui a
  página padrão ao carregar é a **primeira** (ordem de exibição curada, ex.: Conselho de Usuários
  primeiro), não a última — decisão do usuário, por ser tela de leitura pública. Trocar o tamanho
  de página ou navegar rola a lista de volta para o topo (`#all-notices`).
- **RN-AVISO-018** `confirmada`: Campo de busca acima da lista, filtra em tempo real (a cada
  tecla digitada, sem botão de confirmar) por título ou descrição do aviso, aplicado sobre a
  lista já carregada (sem nova chamada a `GET /api/notices`). Busca é *case-insensitive* e ignora
  acentuação (normaliza para NFD e remove os diacríticos antes de comparar) — ex.: buscar
  "agencia sp" encontra "Agência SP". Reseta a paginação para a primeira página a cada mudança no
  termo buscado. Lista vazia pela busca mostra "Nenhum aviso encontrado para a busca.", distinto
  do estado vazio de `RN-AVISO-003` (sem nenhum aviso ativo cadastrado).

## T-12 — Portal: Organograma (`organograma.html`)

- **RN-ORGANOGRAMA-001** `confirmada`: A página exibe o organograma institucional
  (`GET /api/organograma`), num título/descrição estruturados no topo ("Organograma" / subtítulo,
  sem olho editorial acima do título) seguidos da árvore de cartões propriamente dita. Revoga o
  texto de espaço reservado original ("O organograma institucional ainda está sendo preparado...").
  A partir de `RN-ORGANOGRAMA-023`, a árvore nasce **recolhida** (só o cartão-raiz visível) em vez
  de inteira — ver aquela regra para o comportamento de expandir/recolher. **Desde 12/12/2026**, o
  subtítulo fixo abaixo do título ("Estrutura organizacional da Secretaria de Segurança Pública.")
  deixa de ficar sempre visível na tela — o texto passa a aparecer só sob demanda, num tooltip
  anexado a um ícone de informação (`#organograma-info`), exibido tanto ao passar o mouse
  (`:hover`/`:focus-visible`) quanto ao clicar (toggle, para dispositivos sem mouse) — clicar fora do
  ícone fecha o tooltip se estiver aberto por clique. A pedido do usuário, o ícone fica **do lado
  direito** da palavra "Organograma" (não à frente dela), pequeno e deslocado para cima
  (`position:relative;top:-0.7em`), próximo à parte superior da última letra da palavra — como uma
  marca de nota/rodapé, não alinhado ao meio da linha do título.
- **RN-ORGANOGRAMA-002** `E-CONTROLE` `confirmada`: Mesmo padrão de `RN-AVISO-002`: a verificação
  de bloqueio é inteiramente client-side — a página consulta `GET /api/site-settings` e redireciona
  para `index.html` se `organograma_page_blocked = true`. Sem valor de controle de acesso real (ver
  `docs/Auth.md`).
- **RN-ORGANOGRAMA-014** `confirmada`: A área da árvore ocupa a **largura inteira da página** (sem o
  limite de largura central usado nas demais páginas públicas), com margens laterais bem reduzidas —
  decisão explícita do usuário por se tratar de um organograma extenso. Só o bloco de título/busca no
  topo mantém largura centralizada e limitada, por legibilidade. A árvore tem rolagem horizontal e
  vertical próprias (`#organograma-tree-wrap`) quando maior que a área visível — relevante sobretudo
  ao expandir vários ramos de uma árvore de 87 cartões, que fica mais larga que a tela. Desde
  `RN-ORGANOGRAMA-023`, o visual deixou de ser o mesmo da pré-visualização do painel
  (`RN-ORGANOGRAMA-009`) — são dois desenhos independentes. **Desde 12/12/2026**, a rolagem
  horizontal **intencional** continua restrita à própria árvore (`#organograma-tree-wrap`) — a
  **página em si** (`main.organograma-page`) ganhou `overflow-x:hidden` como rede de segurança, a
  pedido do usuário ("no mobile, evitar ao máximo a criação de barra de rolagem horizontal"), contra
  qualquer elemento posicionado (`position:absolute`/`fixed`) que extrapole a largura da tela e force
  rolagem horizontal da página inteira — não afeta a rolagem própria da árvore, que é um contêiner
  aninhado com seu próprio `overflow-x:auto`.
- **RN-ORGANOGRAMA-015** `confirmada`: Cada cartão da página pública tem **tamanho padronizado**
  (largura e altura fixas, cartão em formato de pílula desde `RN-ORGANOGRAMA-023`), independente do
  tamanho do texto, e mostra **sigla e descrição juntos** (quando ambas existirem) — diferente da
  pré-visualização do painel, que mostra só o ID em cascata (`RN-ORGANOGRAMA-009`). Texto que não
  couber no espaço fixo é cortado visualmente (reticências), mas o texto completo continua
  disponível ao passar o mouse — desde `RN-ORGANOGRAMA-040`, num tooltip próprio (`.org-node-tooltip`),
  não mais no tooltip nativo do navegador (`title`). Cada cartão também mostra um **selo circular com
  ícone** à esquerda (ver `RN-ORGANOGRAMA-023`).
- **RN-ORGANOGRAMA-016** `confirmada`: Cartão com `link` preenchido mostra um **botão circular
  separado** ("ir", ícone de globo com cursor, a pedido do usuário em 12/12/2026 — antes um ícone de
  seta saindo de caixa) que abre a URL numa **nova aba**
  (`target="_blank" rel="noopener noreferrer"`); o cartão em si nunca é um `<a>` (desde
  `RN-ORGANOGRAMA-023` o cartão inteiro também pode ter um botão de expandir/recolher sobreposto,
  então clicar nele não pode navegar). Cartão sem link não mostra o botão circular. O cartão-raiz
  "SSP" (Secretaria da Segurança Pública) tem como link oficial `https://www.ssp.sp.gov.br/`
  (preenchido em 12/12/2026). O cartão "Ouvidoria da Polícia do Estado de São Paulo" tem como link
  oficial `https://www.ssp.sp.gov.br/ouvidoria/` (preenchido em 12/12/2026, a pedido do usuário). Em
  qualquer cartão que tenha **link e filhos ao mesmo tempo** (ex.: o próprio cartão-raiz "SSP"), o
  botão circular de link (`.org-go`) precisa de `z-index` maior que o botão de expandir/recolher
  (`.org-toggle`, que cobre o cartão inteiro via `inset:0`) — sem isso, o toggle (posicionado depois
  no HTML) fica por cima na pilha de pintura e intercepta o clique destinado ao ícone de link, mesmo
  o ícone aparecendo visualmente clicável.
- **RN-ORGANOGRAMA-017** `confirmada`: Um campo de busca no topo da página filtra em tempo real por
  sigla ou descrição (normalizado, ignora acento e caixa, mesmo padrão de `RN-AVISO-018`). Não
  esconde os cartões que não combinam com a busca (removeria estrutura da árvore) — em vez disso,
  **destaca** visualmente o(s) cartão(ões) correspondente(s) (contorno de destaque) e esmaece os
  demais enquanto houver termo digitado, rolando a tela até o primeiro resultado. Desde
  `RN-ORGANOGRAMA-023` (árvore recolhida por padrão), toda busca nova **força a árvore inteira a
  aparecer expandida** temporariamente — senão um cartão em ramo fechado nunca apareceria na busca.
  Campo vazio volta ao estado de expandir/recolher que o usuário tinha antes de buscar. Desde
  12/12/2026,
  o campo mostra um botão "×" dentro dele (só quando há texto digitado) para limpar a busca com um
  clique — equivalente a apagar o texto manualmente, aciona a mesma lógica de campo vazio. Desde
  12/12/2026 (ajuste adicional, a pedido do usuário), a busca também alcança os cartões da seção
  **Quadros complementares** (`#organograma-quadros`, árvores próprias por categoria,
  `RN-ORGANOGRAMA-026`/`035`): um termo que combine com sigla/descrição de um item (ou com o nome da
  categoria) força a árvore daquele quadro a expandir temporariamente, destaca o cartão e redesenha
  os conectores daquele quadro, pela mesma lógica de "não desmontar a estrutura" já usada na árvore
  principal. Quando há resultado em ambas as seções, a rolagem vai para o primeiro cartão em ordem
  de aparição na página (árvore principal antes dos quadros).
  - **"Recolher" durante uma busca ativa agora recolhe de verdade** (17/12/2026, a pedido do
    usuário — "se eu clicar em recolher, deve recolher o organograma, aí se eu clicar em algum
    resultado, abre e direciona para o local"; ajusta também `RN-ORGANOGRAMA-036`). Antes, o botão
    global "Recolher"/"Expandir" não tinha efeito nenhum durante uma busca, porque a busca já forçava
    a árvore inteira aberta independentemente do estado desse botão. Agora o botão controla
    diretamente esse "forçar aberto" (`organogramaSearchExpandOverride`): clicar em "Recolher" com a
    busca ativa fecha a árvore inteira (volta a obedecer o estado normal de expandir/recolher, só a
    raiz visível) e o botão passa a mostrar "Expandir"; clicar de novo força tudo aberto outra vez.
    **Clicar num resultado da busca (seta ‹ ›, ou item da lista abaixo do campo) com a árvore
    recolhida reabre só o caminho (cartões-pai) até aquele resultado**, antes de rolar a tela até
    ele — os demais ramos permanecem fechados. Toda busca **nova** (campo vazio → texto digitado)
    volta a forçar a árvore inteira aberta, mesmo que o usuário tivesse clicado em "Recolher" numa
    busca anterior; editar o termo de uma busca já em andamento preserva a escolha
    aberto/recolhido feita com o botão. `assets/js/organograma.js`
    (`organogramaSearchExpandOverride`, `updateOrganogramaCollapseAllButton`,
    `organogramaExpandAncestorsForMatch`, `organogramaFocusSearchMatch`).
  - **Busca também pelo nome de um integrante cadastrado** (16/12/2026, a pedido do usuário — "no
    campo de busca hoje busca por sigla e por descrição, incluir também a busca por nome do membro
    cadastrado"): `organogramaNodeHtml` (árvore principal) passa a incluir o nome de cada integrante
    vinculado (`orgMembrosByItem`, `RN-ORGANOGRAMA-045`) no `data-organograma-search` do próprio
    cartão — só do cartão onde o integrante está cadastrado, não propaga para pai/filho na
    hierarquia de cartões. **Não** se aplica à seção "Quadros complementares" (quadros não têm
    integrantes vinculados neste modelo). Placeholder do campo atualizado para "Buscar por sigla,
    descrição ou integrante…".
  - **Navegação entre resultados com setas e contador** (16/12/2026, a pedido do usuário — "no campo
    busca, conforme eu for pesquisando e for encontrando em algum local ou em vários, crie uma forma
    de mostrar onde esta localizado... preciso de sujestões"; escopo e estilo confirmados pelo
    usuário via pergunta de esclarecimento: **só na página pública** — não se aplica aos campos de
    busca do painel administrativo — com **setas de navegação + contador "N de M"**, no estilo
    "localizar" de navegador). Um bloco `#organograma-search-nav` (oculto quando a busca está
    inativa) aparece ao lado do campo de busca com um botão "anterior", um contador de texto
    ("N de M" ou "0 de 0" sem resultados) e um botão "próximo". Os cartões correspondentes ao termo
    (`organogramaSearchMatches`, varrendo `#organograma-tree-wrap` e `#organograma-quadros` em ordem
    de aparição no DOM) recebem a classe `.is-match` (já existente); o cartão **atualmente focado**
    (`organogramaSearchActiveIndex`) recebe adicionalmente `.is-active-match` (contorno dourado +
    halo), para diferenciá-lo visualmente dos demais resultados. Os botões "anterior"/"próximo"
    avançam o índice ativo de forma circular (do último volta ao primeiro e vice-versa) e rolam a
    tela até o cartão focado. Trocar o termo de busca reinicia o índice para o primeiro resultado
    (rolando até ele); um novo rerender com o **mesmo** termo (ex.: redesenho por resize) preserva o
    índice ativo e **não** rola a tela novamente — só os cliques explícitos nas setas, ou a troca de
    termo, disparam rolagem. Limpar a busca (botão "×" ou apagar o texto) oculta o bloco de navegação
    e zera o estado. Botões ficam desabilitados quando não há resultados (`0 de 0`).
  - **Lista de resultados abaixo do campo de busca** (16/12/2026, a pedido do usuário — "abaixo do
    campo de busca, é possivel ir listando os nomes completos que foram encontrados e destacando
    suavemente, conforme formos seguindo com as setas"; decisões confirmadas via pergunta de
    esclarecimento). Um bloco `#organograma-search-results` aparece abaixo da linha do campo de
    busca (dentro do mesmo balão flutuante `.organograma-search-row`, que passa a ter duas linhas:
    campo+setas+"Recolher" em cima, lista de resultados embaixo), um botão por resultado, na mesma
    ordem de `organogramaSearchMatches`. **Texto de cada item**: se o termo bateu no nome de um
    integrante cadastrado naquele cartão, mostra o(s) nome(s) do(s) integrante(s) que bateram
    (confirmado com o usuário — não o nome do cartão); senão, mostra o nome completo do cartão
    (sigla — descrição). O resultado **em foco** (`organogramaSearchActiveIndex`) ganha destaque
    suave (`.is-active`, fundo `--gold-light`), mais discreto que o contorno dourado do cartão em si
    na árvore — diferente o bastante para não confundir com o destaque forte de `.is-active-match`.
    **Clicar num item da lista pula direto para aquele resultado** (confirmado com o usuário — mesmo
    efeito de usar as setas até chegar nele), sem precisar navegar um a um. Lista oculta por completo
    quando a busca está inativa ou sem resultados.
    - **Janela de até 5 itens, desliza um a um** (ajuste no mesmo dia, a pedido do usuário — "não
      precisa na tela exibir todos, mostre uns 5... e na seta, se for seguindo, ai sim iremos
      passando um a um, até ir em todos"): a lista mostra no máximo 5 resultados por vez
      (`ORGANOGRAMA_SEARCH_RESULTS_WINDOW_SIZE`), não a lista inteira — o **contador "N de M"
      continua mostrando o total**, não o tamanho da janela. Digitar um novo termo sempre reabre a
      janela nos 5 primeiros resultados. Navegar com as setas **desliza a janela um resultado por
      vez** (`organogramaSearchEnsureWindow`), só quando o resultado em foco sai da janela atual —
      nunca pula direto para uma nova janela de 5; ao dar a volta completa (do último resultado de
      volta ao primeiro, ou vice-versa), a janela acompanha, mostrando os 5 primeiros ou os 5
      últimos conforme o caso. Clicar num item da lista nunca exige deslizar a janela, já que só
      itens já visíveis são clicáveis.
    - **Visual modernizado, seguindo o padrão do site** (16/12/2026, a pedido do usuário — "a ideia
      do campo busca, esta correto, preciso que melhore a exibição da informações, deixe mais
      moderno seguindo padrão do site"): cada item da lista ganha um ícone circular (pessoa, quando
      o item é um integrante; local/prédio, quando é o próprio cartão — mesmos ícones
      `organogramaIconSvg('person'/'office')` já usados no pop-up de integrantes), com o texto em
      duas linhas quando aplicável — nome em destaque e, **como legenda, o nome do cartão onde está
      localizado** (reforça o propósito original da busca: "mostrar onde esta localizado"). O
      resultado em foco ganha uma barra de acento à esquerda (`border-left`) na cor de destaque do
      perfil visual ativo (`var(--gold)`, mesma variável que colore o contorno `.is-active-match`
      do cartão na árvore — consistente com o restante do site, que já reaproveita essa cor por
      tema). Contador "N de M" vira um selo arredondado (mesma linguagem visual do selo de
      contagem de integrantes dos cartões, `.org-members-badge`: fundo `var(--blue-2)`, texto
      `var(--on-secondary)`, sombra leve). Campo de busca e botões (setas, "Recolher", itens da
      lista) ganham transições suaves de cor/fundo e o campo ganha um anel de foco visível
      (`var(--secondary-on-light)`, garantidamente legível sobre fundo claro em qualquer perfil
      visual — ao contrário de `var(--blue-2)` puro, que em pelo menos um perfil ativo
      ("Governo Tarcísio") é branco e ficaria invisível sobre o próprio campo branco).
    - **Correção: linha nunca quebra, mesmo com contador de 2 dígitos** (16/12/2026, a pedido do
      usuário — "esses campos e botões, devem sempre estar alinhados horizontalmente... quando
      chego em 10 de 10, o botão expandir tudo desce, porque o campo de busca aumenta"). Bug real:
      `.organograma-search-row-top` usava `flex-wrap:wrap` e o contador (`#organograma-search-count`)
      tinha só `min-width`, então ao passar de "1 de 10" (7 caracteres) para "10 de 10" (8
      caracteres) a linha toda ficava larga o bastante para estourar o `max-width` do balão
      flutuante e quebrar para a linha de baixo, empurrando o botão "Expandir"/"Recolher" para
      baixo do campo de busca. **Corrigido**: `flex-wrap:nowrap` (nunca quebra), contador com
      **largura fixa** (`width:68px`, cabe até "99 de 99" sem mudar de tamanho), campo de busca
      como único elemento flexível (`flex:1`, `min-width` reduzido de 160px para 110px, para ter
      mais folga antes de qualquer aperto) — setas/contador/botão têm `flex:none` e nunca mudam de
      tamanho, garantindo que os três fiquem sempre alinhados na mesma linha, independente da
      quantidade de resultados.
- **RN-ORGANOGRAMA-034** `confirmada`: Ajusta `RN-ORGANOGRAMA-017`/`023`. A pedido do usuário
  (12/12/2026), o campo de busca e o botão "Recolher" (`.organograma-search-row`) deixam de ficar
  centralizados sob o título "Organograma" e passam a **flutuar fixos no canto superior esquerdo da
  tela** (`position:fixed`, abaixo do cabeçalho `sticky` de 80px), permanecendo visíveis mesmo quando
  a busca rola a página até o cartão encontrado (`RN-ORGANOGRAMA-017`). Em telas estreitas
  (`max-width:620px`), a caixa flutuante sobe para `top:82px`/`left:10px` e o título "Organograma"
  ganha `padding-top` extra para não ficar coberto pela caixa. Confirmado por `RN-ORGANOGRAMA-017`:
  o campo já buscava por sigla **e** descrição desde a criação da regra — pedido do usuário de
  "buscar também pela descrição" não exigiu mudança de código, só confirmação.
- **RN-ORGANOGRAMA-018** `confirmada`: Todo cartão tem um **modo de exibição** (`layout`: `arvore` ou
  `lateral`), escolhido no cadastro/edição no painel por uma **flag deslizante**
  ("Árvore"/"Lateral", mesmo componente `.yes-no-switch` usado em outras partes do painel — ex.:
  permissões de administrador); desmarcada (padrão) = `arvore`, marcada = `lateral`. O modo
  `lateral` só tem efeito em cartões **sem filhos** — se um cartão marcado `lateral` ganhar um filho
  depois, ele volta a ser tratado como `arvore` na renderização. `POST`/`PUT` validam o valor
  (`lateral` ou cai para `arvore`, nunca rejeita o cadastro). Entre `RN-ORGANOGRAMA-023` e
  `RN-ORGANOGRAMA-027`, este campo chegou a ter efeito só na **pré-visualização do painel**
  (`RN-ORGANOGRAMA-009`/`RN-ORGANOGRAMA-019`) — o redesenho da página pública em cartão-pílula não
  distinguia `arvore`/`lateral` ali. Desde `RN-ORGANOGRAMA-027` (12/12/2026), a página pública
  também respeita o campo, com a mesma regra de `RN-ORGANOGRAMA-019`.
- **RN-ORGANOGRAMA-020** `confirmada`: Ao abrir a página, a árvore já carrega **centralizada no
  cartão-raiz** (o único cartão sem `parent_id` — "SSP", Secretaria da Segurança Pública), tanto na
  rolagem horizontal própria da árvore (`RN-ORGANOGRAMA-014`) quanto na rolagem vertical da página —
  sem precisar o usuário rolar manualmente até encontrá-lo. Dispara **uma única vez**, na primeira
  renderização da árvore após o carregamento da página — expandir/recolher cartões depois (clique
  num `+`/`−`, `RN-ORGANOGRAMA-023`) não rola a tela de volta ao cartão-raiz; só a busca
  (`RN-ORGANOGRAMA-017`) rola a tela de novo, até o primeiro resultado.
- **RN-ORGANOGRAMA-019** `confirmada`: Na **pré-visualização do painel** (`RN-ORGANOGRAMA-009`),
  dentro de um mesmo grupo de irmãos, os cartões `arvore` continuam na fileira horizontal padrão; os
  cartões `lateral` saem dessa fileira e formam uma **lista vertical abaixo do pai**, um cartão por
  linha, **alternando automaticamente** de lado (esquerda/direita) conforme a ordem entre eles — o
  primeiro cartão `lateral` do grupo fica à esquerda, o segundo à direita, o terceiro à esquerda, e
  assim por diante; não há escolha manual de lado. Cada linha se liga a um tronco vertical central
  comum, que continua a partir do cartão-pai; se o mesmo pai também tiver cartões `arvore`, a árvore
  horizontal continua abaixo da lista lateral, no mesmo tronco. Entre `RN-ORGANOGRAMA-023` e
  `RN-ORGANOGRAMA-027`, aplicado **só na pré-visualização do painel** — a página pública não
  distinguia `arvore`/`lateral`. A regra em si (quais cartões saem da fileira, alternância de lado,
  tronco central) continua a mesma; só a implementação visual mudou com `RN-ORGANOGRAMA-025`
  (cartão em pílula em vez da caixa `.org-box`, nova classe `.org-lateral-preview` em vez de
  `.org-lateral`) — o redesenho da pré-visualização havia derrubado esse comportamento por descuido
  (cartões `lateral` passaram a aparecer na fileira normal, igual aos `arvore`); corrigido no mesmo
  dia (12/12/2026), a pedido do usuário, sem reabrir esta RN. Desde `RN-ORGANOGRAMA-027`, a mesma
  regra também vale para a página pública.
- **RN-ORGANOGRAMA-021** `confirmada`: Revoga `RN-ORGANOGRAMA-011`. A transcrição provisória da
  imagem original (85 cartões, `⚠ inferida`) foi **substituída por completo** pela estrutura
  institucional real da SSP-SP fornecida pelo usuário em 12/12/2026 (texto + JSON estruturado,
  "87 cartões, 6 níveis, 15 unidades diretamente ligadas à SSP") — `DEMO_ORGANOGRAMA_SEED` em
  `assets/js/mock-backend.js`. Sigla usada **só** quando informada pelo usuário na transcrição; os
  demais cartões ficam sem sigla (exibidos pelo nome completo) — nenhuma sigla ou link foi inventada
  (não repete o backfill de sigla/renomeação que `RN-ORGANOGRAMA-011` descrevia para a estrutura
  antiga; esse backfill foi removido por não fazer mais sentido com a estrutura nova). Raiz usa sigla
  "SSP". `⚠ inferida` (pendência explícita do próprio usuário, não extraída do código): o vínculo
  entre "Diretoria de Gestão de Informações e Projetos" (`1.15.04`) e o par de coordenadorias listado
  logo abaixo dela veio de uma interrupção de linha na imagem original — inferido pela posição e por
  um traço horizontal comum, não por uma linha de conexão explícita; aguarda confirmação do usuário
  antes de ser tratado como dado confiável. Troca de estrutura disparada por
  `ORGANOGRAMA_STRUCTURE_VERSION` (1→2): banco já semeado com a estrutura antiga tem os cartões do
  Organograma **substituídos por completo** na próxima carga (substituição integral pedida pelo
  usuário, não um merge campo a campo — cartões que o visitante tivesse criado manualmente fora
  dessa estrutura são perdidos; aceitável neste protótipo sem persistência compartilhada entre
  visitantes, ver `CLAUDE.md`); `SEED_VERSION` 32→33.
- **RN-ORGANOGRAMA-032** `confirmada`: Ajusta `RN-ORGANOGRAMA-021` (cartões que ficaram "sem sigla"
  na transcrição original agora têm sigla confirmada pelo usuário, 12/12/2026): "Diretoria de Gestão
  de Informações e Projetos" ganha sigla **"DGIP"**, "Coordenadoria de Gestão da Informação" ganha
  sigla **"CGI"**, "Diretoria de Consolidação de Dados Estatísticos" ganha sigla **"DCDE"** — a
  descrição completa de todos permanece exatamente como estava (o pedido do usuário para este
  último grafou "Estatístico" no singular; mantida a forma já transcrita, "Estatísticos" no plural,
  por entender como typo e não pedido explícito de alterar a descrição). Aplicado no seed
  (`DEMO_ORGANOGRAMA_SEED`) e via upgrade (`ORGANOGRAMA_SIGLA_UPGRADES`) para bancos já semeados,
  preenchendo só quando a sigla ainda está vazia (não sobrescreve edição manual do usuário). Não
  resolve a pendência `⚠ inferida` de `RN-ORGANOGRAMA-021` sobre o vínculo hierárquico entre
  DGIP/CGI e a coordenadoria vizinha — é só a sigla que ficou confirmada aqui.
- **RN-ORGANOGRAMA-022** `confirmada`: Três categorias de unidade — **Autarquia**, **Fundos**,
  **Grupos** — não têm subordinação indicada na imagem oficial do organograma e por isso **não
  entram na árvore principal** (nem como cartão-raiz adicional, nem com cartão intermediário
  inventado). Ficam numa nova entidade separada, `organograma_quadros` (campos: `id`, `categoria`,
  `sigla`, `descricao`, `lei`, `display_order`), exibida na página pública como **três quadros
  informativos** abaixo da árvore (`#organograma-quadros`): Autarquia (Caixa Beneficente da Polícia
  Militar — Lei 452/74), Fundos (FUNDESP — Lei 17219/2019; FISP — Lei 10328/1999) e Grupos (GSPOFP;
  GSTD-TIC). Leitura pública via `GET /api/organograma-quadros`, sem exigência de permissão (mesmo
  padrão de `GET /api/organograma`). Revoga parcialmente a parte de `RN-ORGANOGRAMA-011` que
  descrevia essas três categorias como removidas sem substituto — agora têm este quadro à parte.
  Pendência de CRUD resolvida por `RN-ORGANOGRAMA-033`.
- **RN-ORGANOGRAMA-033** `confirmada`: Ajusta `RN-ORGANOGRAMA-022` (resolve a pendência de "sem CRUD
  no painel"). A pedido do usuário (12/12/2026), o painel ganha um cadastro dedicado para
  `organograma_quadros` (Autarquia/Fundos/Grupos), na tela Organograma, abaixo da lista principal
  (`#organograma-quadros-admin`) — cada quadro tem um cabeçalho e um botão "+ Novo cartão" (`POST
  /api/organograma-quadros`). Cada item tem sigla (opcional), descrição (obrigatória) e lei
  (opcional), editável (`PUT /api/organograma-quadros/:id`) e excluível (`DELETE
  /api/organograma-quadros/:id`, com confirmação via `confirmAction`), reaproveitando a mesma
  permissão `organograma` (sem permissão nova). Reordenação **só dentro de um mesmo quadro**
  (arrastar/soltar, mesmo padrão do Organograma principal), via `PUT
  /api/organograma-quadros/reorder`. Entra no log de auditoria pelo fallback genérico de descrição
  (`AUDIT_AREA_BY_RESOURCE['organograma-quadros']='organograma'`), sem entrar na fila de validação do
  Master (mesma regra do Organograma principal — essa entidade nunca participou da fila). **Revogada
  parcialmente por `RN-ORGANOGRAMA-035`**: a frase "as 3 categorias são fixas, não é possível criar
  uma quarta pelo painel" deixou de valer — o próprio quadro (categoria) passou a ser criável,
  editável e excluível.
- **RN-ORGANOGRAMA-035** `confirmada`: Ajusta `RN-ORGANOGRAMA-033` (revoga a restrição de categorias
  fixas). A pedido do usuário (12/12/2026), o próprio **quadro complementar** (antes só "Autarquia",
  "Fundos", "Grupos", fixos) passa a ser uma entidade com CRUD completo no painel
  (`organograma_quadro_categorias`: `id`, `nome`, `display_order`), não só os cartões dentro dele.
  Botão "+ Novo quadro" no cabeçalho da seção (`POST /api/organograma-quadro-categorias`, nome
  obrigatório e único, sem distinguir maiúscula/minúscula); cada quadro ganha "Editar quadro" (`PUT
  /api/organograma-quadro-categorias/:id`, só renomeia) e "Excluir quadro" (`DELETE
  /api/organograma-quadro-categorias/:id`) no próprio cabeçalho. **Excluir um quadro exclui em
  cascata todos os cartões cadastrados nele** (mesma política já usada para excluir um cartão do
  Organograma principal com filhos, `RN-ORGANOGRAMA-008`) — o aviso de confirmação informa
  explicitamente quantos cartões serão perdidos antes de excluir. Os cartões (`organograma_quadros`)
  passam a referenciar o quadro por `categoria_id` (número) em vez do texto fixo `categoria`
  (migração automática para bancos já semeados, ver `docs/Memoria.md`). Página pública
  (`organograma.html`) passa a buscar a lista de quadros via `GET /api/organograma-quadro-categorias`
  (leitura pública, sem permissão) em vez de uma lista fixa no código — um quadro recém-criado sem
  nenhum cartão ainda não aparece na página pública (mesma regra de "sem itens, sem quadro visível"
  de `RN-ORGANOGRAMA-022`), mas já aparece no painel para receber o primeiro cartão. Desde
  12/12/2026, cada cartão (`organograma_quadros`) também segue o mesmo padrão **sigla, descrição e
  link** do organograma principal (`RN-ORGANOGRAMA-016`): campo `link` opcional, mesma validação de
  URL segura (`safeUrl`: deve começar com `#`, `/`, `http://` ou `https://`), badge "🔗" na lista do
  painel e botão circular de link (ícone de globo com cursor) na página pública quando preenchido.
  O cartão "Caixa Beneficente da Polícia Militar" (Autarquia) ganhou o link oficial
  `https://www.cbpm.sp.gov.br/cbpm` a pedido do usuário (preenchido no seed e via upgrade para
  bancos já existentes, mesmo mecanismo do link da SSP — preenche só quando o campo ainda está
  vazio, não sobrescreve edição manual).
- **RN-ORGANOGRAMA-026** `confirmada`: Revoga a parte de `RN-ORGANOGRAMA-022` que descrevia os três
  quadros complementares como lista simples (`<ul><li>`). A pedido do usuário (12/12/2026), cada
  quadro passa a usar o **mesmo visual e a mesma regra de interação do organograma público**
  (`RN-ORGANOGRAMA-023`): a categoria (ex.: "Fundos") é um cartão-raiz em pílula, recolhido por
  padrão; clicar no seu botão `+` expande os itens vinculados como filhos diretos (ex.: "Fundos"
  expande "FUNDESP" e "FISP"; "Autarquia" expande "Caixa Beneficente da Polícia Militar"); clicar de
  novo recolhe. Cada item filho mostra sigla (quando houver) + descrição + lei (quando houver, em
  itálico), sem repetir texto (mesma regra de `RN-ORGANOGRAMA-023`). Os três quadros continuam
  **fora da árvore principal** — cada um é uma mini-árvore independente, sem conexão entre
  categorias, lado a lado num grid responsivo (`#organograma-quadros`), com os próprios conectores
  SVG. Diferente da árvore principal, os filhos diretos de cada categoria **sempre empilham
  verticalmente** (um abaixo do outro, nunca lado a lado) em vez de alternar entre linha horizontal
  e empilhado por profundidade — como cada quadro é só um cartão-raiz com um único nível de filhos
  dentro de uma coluna estreita do grid, empilhar evita rolagem horizontal mesmo com vários itens na
  categoria (ajuste de 12/12/2026, depois de "Fundos"/"Grupos" criarem rolagem horizontal dentro do
  próprio quadro).
- **RN-ORGANOGRAMA-027** `confirmada`: Revoga a parte de `RN-ORGANOGRAMA-018`/`RN-ORGANOGRAMA-019`
  que restringia o modo de exibição `arvore`/`lateral` só à pré-visualização do painel. A pedido do
  usuário (12/12/2026, depois de testar um cartão real marcado `lateral` — "Secretaria Executiva" —
  e notar que a página pública não refletia o cadastro), a **página pública também passa a aplicar
  a mesma regra de `RN-ORGANOGRAMA-019`**: dentro de um grupo de irmãos, cartões `lateral` sem
  filhos próprios saem da fileira/empilhado padrão (`.org-children-row`) e formam uma lista vertical
  alternando lado esquerdo/direito (`.org-lateral-public`/`.org-lateral-public-row`), ligada a um
  tronco central que continua a partir do mesmo eixo do cartão-pai — mesma técnica já usada na
  pré-visualização (`.org-lateral-preview`, `RN-ORGANOGRAMA-025`), com classes próprias para a
  página pública. O desenhador de conectores em SVG (`drawOrganogramaLines`) só mira os ramos
  dentro de `.org-children-row`, mais a lista lateral (desde `RN-ORGANOGRAMA-028`, que deu seta ao
  tronco da lista lateral, e `RN-ORGANOGRAMA-039`, que reestruturou esse tronco em dois). Em telas
  estreitas (`max-width:720px`), a lista lateral deixa de alternar lado e empilha em coluna única,
  mesmo comportamento de degradação já aplicado à fileira `arvore`. Os 7 cartões do seed real já
  marcados `lateral` (filhos diretos da SSP: "Secretaria Executiva", "Unidade de Gestão da
  Integridade", "Assessoria Técnica de Gabinete", "Assessoria de Inteligência", "Assessoria de
  Direitos Humanos", "Assessoria de Relações Internacionais", "CICC") passam a aparecer assim também
  para quem visita o site, sem precisar de migração de dados (o campo `layout` já existia salvo).
- **RN-ORGANOGRAMA-028** `confirmada`: Ajusta `RN-ORGANOGRAMA-019`/`RN-ORGANOGRAMA-027` em três
  pontos, a pedido do usuário (12/12/2026):
  1. **Todos os 11 filhos diretos da Secretaria** (cascata `1.1` a `1.11`: "Secretaria Executiva",
     "Ouvidoria da Secretaria da Segurança Pública", "Ouvidoria da Polícia do Estado de São Paulo",
     "Unidade de Gestão da Integridade", "Assessoria Técnica de Gabinete", "Assessoria de
     Inteligência", "Assessoria de Estudo e Pesquisa em Segurança Pública", "Assessoria de Direitos
     Humanos", "Assessoria de Relações Internacionais", "CICC", "CIISP-SP") passam a nascer `lateral`
     no seed — antes só 7 desses 11 ficavam `lateral` (bug de digitação em
     `ORGANOGRAMA_LATERAL_SEED_DESCRICOES`, em `assets/js/mock-backend.js`: 4 strings do allowlist
     não batiam ao caractere com a `descricao` real do seed — preposição errada, plural errado —
     então o `.has()` falhava silenciosamente e o cartão ficava `arvore` por engano; corrigido
     copiando as strings verbatim do seed). Reaplicado **sem** subir `SEED_VERSION`, pois o valor já
     era reaplicado a cada carga (ver `RN-ORGANOGRAMA-018`).
  2. **A lista lateral ganha seta**, no mesmo padrão visual do restante do organograma — antes a
     ligação era só um tronco/talo em CSS puro (`::before`/`::after`, sem seta), descrito em
     `RN-ORGANOGRAMA-019`/`027`. Agora o próprio desenhador de conectores em SVG
     (`drawOrganogramaLines`/`organogramaPreviewDrawLines`) desenha o tronco e, para cada cartão
     `lateral` (na ordem de exibição), uma curva + seta entrando pela lateral do cartão (esquerda ou
     direita, conforme o lado alternado já definido por `RN-ORGANOGRAMA-019`); o tronco então
     continua até a fileira `arvore`, se houver. As regras CSS `::before`/`::after` que desenhavam o
     tronco/talo foram removidas (redundantes); o layout em grid que posiciona os cartões
     esquerda/direita foi mantido — o SVG só mede a posição final renderizada.
  3. **Cartões `lateral` passam a aparecer acima da fileira/empilhado `arvore`** do mesmo pai, não
     abaixo — "irmãos mais velhos" que respeitam a ordem de exibição entre si. Muda só a ordem de
     empilhamento vertical dentro do grupo (`.org-children`, que já empilha os dois blocos via
     `flex-direction:column` desde `RN-ORGANOGRAMA-019`); não muda a regra de quais cartões entram na
     lista lateral nem a alternância de lado.
  Aplica-se às duas superfícies afetadas por `RN-ORGANOGRAMA-027` (página pública e pré-visualização
  do painel), nos mesmos arquivos (`assets/js/organograma.js`, `assets/js/painel.js`,
  `assets/css/styles.css`). Durante a correção, também foi encontrado e corrigido um bug **anterior
  a este pedido, introduzido pelo próprio redesenho de `RN-ORGANOGRAMA-025`**: o desenhador de linhas
  não enxergava mais nenhum cartão em árvore (sem ser `lateral`) porque os filhos em árvore passaram
  a ficar sempre dentro de um wrapper `.org-children-row` (não mais filhos diretos de
  `.org-children`), e o desenhador só olhava dentro desse wrapper quando o grupo tinha a classe
  `has-lateral` — ou seja, nenhum conector de árvore era desenhado para nenhum ramo sem filhos
  `lateral`. Corrigido generalizando a busca do alvo para sempre `:scope>.org-children-row`. Também
  corrigido, só na pré-visualização do painel (que usa `zoom:.72` no canvas via
  `RN-ORGANOGRAMA-025`), um zoom duplicado nas coordenadas dos conectores: como as coordenadas vêm de
  `getBoundingClientRect()` (já em pixel pós-zoom) e o SVG é descendente do mesmo elemento com
  `zoom:.72`, o navegador aplicava o fator de zoom **de novo** ao desenhar o SVG, desalinhando as
  linhas (erro cumulativo, maior quanto mais distante da raiz). Corrigido envolvendo todo o `markup`
  num `<g transform="scale(1/zoom)">` antes de atribuí-lo ao SVG, cancelando o zoom duplicado. Ver
  lição equivalente em `docs/Memoria.md`.
- **RN-ORGANOGRAMA-023** `confirmada`: Redesenho completo do visual e da interação da árvore pública,
  a partir de um modelo de referência fornecido pelo usuário (pasta `modelo/`, 12/12/2026) —
  `assets/js/organograma.js`, `assets/css/styles.css`. Revoga a parte de `RN-ORGANOGRAMA-001`/
  `RN-ORGANOGRAMA-009` que descrevia a página pública como sempre mostrando a árvore inteira, sem
  expandir/recolher.
  - **Cartão**: pílula branca com borda de destaque colorida à esquerda (`::before` com
    `clip-path`), um **selo circular com ícone** (prédio para o cartão-raiz, escritório para os
    demais — heurística simples, ajustável), sigla + descrição, e um botão circular de link
    separado quando houver `link` (`RN-ORGANOGRAMA-016`). As três cores do cartão (acento, selo,
    texto do selo) são **derivadas por `color-mix()`** a partir da única cor livre já salva no
    cartão (`color`, `RN-ORGANOGRAMA-013`) — não é uma cor por profundidade/nível, preserva a regra
    de cor livre por cartão. **Nunca repete o mesmo texto duas vezes**: quando o cartão não tem
    sigla, a linha de descrição (`.org-desc`) não é exibida — o nome completo aparece só uma vez, em
    destaque, no lugar da sigla (corrige duplicação observada em cartões sem sigla, 12/12/2026).
  - **Recolhido por padrão**: todo cartão com filhos nasce **fechado**; clicar no botão flutuante
    `+`/`−` (preso à borda inferior do cartão) expande só os filhos diretos daquele cartão; clicar
    de novo **recolhe e esquece a expansão de todos os descendentes** — reabrir mostra de novo só os
    filhos diretos, mesmo que antes de fechar alguns netos estivessem abertos.
  - **Botão global único, alternando entre "Expandir tudo" e "Recolher"** (`RN-ORGANOGRAMA-036`
    ajusta este item, 15/12/2026): alinhado horizontalmente ao campo de busca (mesma linha, à
    direita dele); some só quando não há nenhum cartão com filhos na árvore (nada para
    expandir/recolher). Mostra **"Expandir tudo"** quando nenhum ramo está aberto (clicar abre todos
    os cartões com filhos, em qualquer profundidade) e **"Recolher"** quando algum ramo está aberto
    (clicar fecha a árvore inteira de uma vez, voltando ao estado inicial, só a raiz visível) — nunca
    os dois rótulos/ações ao mesmo tempo. Uma dica de texto abaixo da árvore muda conforme o estado
    ("Clique no cartão principal para ver as unidades vinculadas." quando tudo recolhido; "Use os
    botões + e − para expandir ou recolher as unidades." quando algo está aberto); escondida durante
    uma busca ativa.
  - **Conectores**: linhas curvas desenhadas num `<svg>` sobreposto (`#organograma-lines`),
    recalculadas a cada expandir/recolher/redimensionar (`ResizeObserver` + evento `resize`), com
    seta na ponta — não é mais o conector de CSS-table (`::before`/`::after`) usado antes e ainda
    usado na pré-visualização do painel (`RN-ORGANOGRAMA-009`). Dois modos: linha horizontal (filhos
    lado a lado, até o 2º nível de aninhamento) e empilhado/trilho vertical (3º nível de
    aninhamento em diante, ou tela estreita) — evita que a árvore fique absurdamente larga em ramos
    com muitos níveis.
  - Continua reaproveitando `organogramaItems`/`organogramaChildren()` (dados reais da API, não os
    dados fictícios do modelo de referência).
- **RN-ORGANOGRAMA-036** `confirmada` (15/12/2026, a pedido do usuário): Reintroduz um botão global
  de expandir, revogando **só essa parte** de `RN-ORGANOGRAMA-023` (que tinha removido o botão
  global em 12/12/2026, por a árvore real ter 87 cartões e "expandir tudo" deixar a árvore muito
  larga) — decisão explícita do usuário de trazê-lo de volta, ciente dessa mesma limitação de
  largura. Em vez de dois botões (o antigo par "Expandir tudo"/"Recolher tudo", revogado por
  completo e nunca restaurado literalmente), passa a ser **um único botão alternando rótulo e ação**,
  no mesmo lugar onde já existia o "Recolher" (`.organograma-search-row`, ao lado do campo de busca):
  "Expandir tudo" quando nenhum ramo está aberto (abre todos os cartões com filhos, em qualquer
  profundidade, de uma vez); "Recolher" quando algum ramo está aberto (fecha tudo, volta ao estado
  inicial). Nunca os dois ao mesmo tempo. Some só quando a árvore não tem nenhum cartão com filhos
  (nada para expandir/recolher) — mesma condição de visibilidade de antes, só que agora cobre também
  o estado "tudo fechado" (antes o botão só aparecia com algo já aberto). `assets/js/organograma.js`
  (`updateOrganogramaCollapseAllButton`), `organograma.html`.
  - **Texto encurtado para "Expandir" + largura fixa** (16/12/2026, a pedido do usuário — "altere o
    texto de Expadir tudo, para expandir e mantenha o botão no tamnha padrão, tanto para expandir
    quanto para recolher"): rótulo "Expandir tudo" vira só "Expandir" (estado "Recolher" não muda).
    `.organograma-collapse-all` ganha **largura fixa** (`width:100px`, antes dimensionada pelo
    `padding`+texto) para o botão não mudar de tamanho ao alternar entre os dois rótulos — mesmo
    motivo do ajuste de alinhamento da linha de busca, abaixo.

## T-14 — Página de Resoluções/ Convênios (`resolucoes.html`)

- **RN-RESOLUCONV-001** `confirmada`: Página pública **somente leitura**, sem tela de gestão no
  painel administrativo — resoluções e convênios são cadastrados em outro sistema; a Intranet
  apenas consome (`GET /api/resolucoes`, `GET /api/convenios`, sem autenticação) e exibe. Construída
  a partir de um protótipo fornecido pelo usuário (réplica do site institucional da SSP,
  `prototipo-resolucoes`), reproduzindo as mesmas informações (filtros, busca, tipos de ajuste,
  paginação), mas com o visual/componentes da Intranet (cabeçalho/rodapé padrão, cores do perfil
  ativo via `RN-PORTAL-014`, classes `.button`/`.action-icon-btn`/`.pagination-bar` já usadas em
  Avisos/Organograma) em vez do CSS próprio do protótipo-fonte.
- **RN-RESOLUCONV-002** `confirmada`: Duas abas (`role="tab"`, navegação por `ArrowLeft`/
  `ArrowRight`/`Home`/`End`, ativação imediata ao mover o foco): "Resoluções" e "Convênios
  diversos" (renomeada de "Convênios firmados" em 17/12/2026, a pedido do usuário, espelhando o
  protótipo-fonte atualizado), cada uma com seu próprio campo de busca, filtros, lista de
  resultados e paginação independentes (`assets/js/resolucoes.js`, função
  `montarPainelResolucoes`). Título da página (`<h1>`) e texto introdutório também trocaram
  "firmados" por "diversos" (`resolucoes.html`).
- **RN-RESOLUCONV-003** `confirmada`: Busca por palavra-chave (sem acento/caixa, normalizada),
  dividida em termos (todos devem casar — "E" lógico); um termo no formato `NNN/AAAA` casa pelo
  número+ano exato do registro (`numero`), ignorando os demais campos de texto para aquele termo.
  Campo de busca da aba Resoluções com placeholder "Busca de resoluções e resoluções
  conjuntas...". A partir de 17/12/2026 (a pedido do usuário, espelhando versão mais nova do
  protótipo-fonte), a busca textual cobre **qualquer campo de texto do cadastro** — todo valor
  string do registro (inclusive `interessado` e `id`), mais o título renderizado da resolução e os
  nomes dos PDFs anexados — em vez de uma lista fixa de campos. Revoga a limitação anterior desta
  regra, que excluía deliberadamente `interessado` por fidelidade ao protótipo-fonte antigo.
  - Para resoluções de numeração contínua (`numeroContinuo: true`, `RN-RESOLUCONV-009`), cujo
    `numero` não tem a forma `NNN/AAAA` (ex.: `"01"`), uma busca como `01/2027` **não encontra** o
    registro — o filtro de número+ano só reconhece o formato antigo. Comportamento herdado
    literalmente do protótipo-fonte (confirmado por teste), não uma lacuna desta implementação.
- **RN-RESOLUCONV-004** `confirmada`: Filtros — Ano e Mês (dinâmicos, construídos a partir dos
  dados reais retornados pela API, não uma lista fixa); na aba Convênios, adicionalmente: "Filtrar
  período pela data de" (Publicação/Assinatura/Início da vigência/Encerramento da vigência — ao
  trocar, o filtro de Ano/Mês passa a considerar a data escolhida; campo em branco por padrão, com
  texto de apoio "Escolha o tipo de data", desde 17/12/2026 — antes vinha preenchido com
  "Publicação"; o filtro continua caindo em `publicacao` quando vazio), "Tipo de ajuste" (lista
  fixa de 31 valores, idêntica ao protótipo-fonte), "Interessado" (novo em 17/12/2026, dinâmico, a
  pedido do usuário — nomes únicos presentes nos dados, ordenados por `localeCompare('pt-BR')`,
  posicionado entre "Tipo de ajuste" e "Município", espelhando a ordem do protótipo-fonte) e
  "Município" (dinâmico, município únicos presentes nos dados, ordenados por
  `localeCompare('pt-BR')`). "Limpar filtros" restaura todos os campos (a data escolhida volta a
  ficar em branco, não mais para "Publicação") e refaz a busca.
  - **Divergência deliberada do protótipo-fonte** (`⚠ inferida` tratada como bug, não regra): no
    protótipo, o seletor "Filtrar período pela data de" é compartilhado pelas duas abas mesmo as
    Resoluções só tendo o campo `publicacao` — escolher qualquer outra opção ali quebraria o filtro
    (campo de data inexistente no registro). Nesta implementação o seletor **só existe na aba
    Convênios**; a aba Resoluções sempre filtra por "Publicação". Ver `docs/Memoria.md`.
- **RN-RESOLUCONV-005** `confirmada`: Paginação com itens por página (10/50/100), navegação
  primeira/anterior/status/próxima/última (reaproveita `.pagination-bar`/`.action-icon-btn` de
  Avisos) e contagem de resultados ("Exibindo X–Y de Z resultados"). Sem resultados: mensagem
  "Nenhum resultado encontrado. Revise os filtros ou limpe a busca." quando há dados mas o filtro
  zera a lista; "Nenhum registro disponível no momento." quando a API não retorna nenhum registro.
- **RN-RESOLUCONV-006** `confirmada`: Cada resultado é um cartão (`.resolucoes-record`) com título,
  assunto/objeto, data de publicação (Resoluções de numeração antiga, ver `RN-RESOLUCONV-009`) ou
  uma lista de 7 campos (Data da assinatura/publicação, Início/Encerramento da vigência, Tipo de
  ajuste, Interessado, Município — Convênios) e descrição com "Ver mais"/"Ver menos" (clamp de
  2 linhas; botão só aparece se o texto realmente transbordar o clamp), mesma lógica de expandir-um-
  por-vez já usada em Avisos (`RN-PORTAL-009`). Título: "Convênio nº NNN/AAAA" nos convênios;
  resoluções seguem `RN-RESOLUCONV-009` (formato varia conforme `numeroContinuo`).
- **RN-RESOLUCONV-007** `confirmada`: Botão "Abrir PDF" — registro com um único arquivo: link direto
  (`<a target="_blank">`) para `assets/pdf/resolucoes-convenios/<arquivo>.pdf`; registro com mais de
  um arquivo: botão que abre um diálogo (`#resolucoes-pdf-dialog`) listando todos os arquivos (nome +
  link, cada um em nova aba, fechando o diálogo ao clicar). PDFs são arquivos de demonstração
  (~2 KB cada, mesmo conteúdo sintético do protótipo-fonte), copiados para `assets/pdf/
  resolucoes-convenios/`.
- **RN-RESOLUCONV-008** `confirmada`: Dados de demonstração (`DEMO_RESOLUCOES`/`DEMO_CONVENIOS` em
  `assets/js/mock-backend.js`) transcritos do protótipo-fonte — mesmos números, datas, textos,
  campos e lista fixa de "tipo de ajuste". Diferente das demais coleções do mock-backend, **não
  fazem parte de `seedDb`/`localStorage`** (sem `SEED_VERSION`/`reconcileSeed`): como não há
  gestão/edição possível, os endpoints devolvem sempre as mesmas constantes, independente do que o
  navegador tiver salvo. Atualizados em 12/12/2026 a partir de uma versão mais nova do protótipo-
  fonte (pasta `dist`), que acrescentou o campo `interessado` aos convênios e duas novas formas de
  resolução (ver `RN-RESOLUCONV-009`) — `index.html`/`styles.css`/`portal.css` do protótipo-fonte
  permaneceram idênticos, só `app.js` mudou.
- **RN-RESOLUCONV-009** `confirmada`: Resoluções têm dois esquemas de numeração, distinguidos pelo
  campo `numeroContinuo`:
  - **Numeração antiga** (`numeroContinuo` ausente/falso, registros de 2022–2026): `numero` no
    formato `NNN/AAAA`; título "Resolução SSP nº NNN/AAAA"; cartão exibe a linha "Publicação em
    DD/MM/AAAA" separada, abaixo do assunto.
  - **Numeração contínua** (`numeroContinuo: true`, registros a partir de 2027): `numero` é só um
    número sequencial sem ano (ex.: `"01"`); sem a linha "Publicação em ..." separada — a data entra
    por extenso no próprio título. Duas variantes de título:
    - Resolução comum: `RESOLUÇÃO NN-SSP, de DD de mês de AAAA` (ex.: "RESOLUÇÃO 01-SSP, de 01 de
      janeiro de 2027").
    - **Resolução conjunta** (campo adicional `conjunta`, sigla da secretaria coautora — SEDUC, SFP,
      SES, SJC nos dados de demonstração): `RESOLUÇÃO CONJUNTA NN-SSP/SIGLA, de DD de mês de AAAA`.
  - Função `tituloResolucaoHtml`/`dataPorExtensoResolucoes` em `assets/js/resolucoes.js` (porte de
    `tituloResolucao`/`dataPorExtenso` do protótipo-fonte).

## T-03 — Login e Solicitação de Acesso (`admin.html`)

### Autenticação

- **RN-LOGIN-001** `confirmada`: O login (`POST /api/login`) busca um usuário **ativo** cujo CPF
  bata com o informado e valida a senha com PBKDF2-HMAC-SHA256 (salt próprio, 210 mil iterações,
  Web Crypto API). CPF/senha inválidos ou usuário inativo retornam sempre a mesma mensagem genérica
  "CPF ou senha inválidos." (sem indicar qual campo errou).
- **RN-LOGIN-002** `confirmada`: Sessão válida por 8 horas, salva em
  `localStorage["sspIntranetSession"]` como `{ id, name, cpf, email, role, active, created_at,
  expires }`. Sem cookie `HttpOnly` real (não há servidor para emiti-lo). Ver `docs/Auth.md`.
- **RN-LOGIN-003** `confirmada`: Login bem-sucedido redireciona para `painel.html`. Qualquer chamada
  autenticada que receba `401` do mock redireciona de volta para `admin.html` (sessão expirada).
- **RN-LOGIN-004** `confirmada`: O campo CPF oferece um seletor com as contas de demonstração
  (`window.sspDemoAccounts()`); escolher uma preenche CPF e senha automaticamente. Exposição
  intencional da senha em texto puro, documentada em `docs/Auth.md` — sem valor de segurança real.
- **RN-LOGIN-005** `confirmada`: Botão "Restaurar dados de demonstração" apaga todo o
  `localStorage` do navegador e recarrega a página, resemeando os dados iniciais. Usa o `confirm()`
  nativo do navegador (não o diálogo estilizado `#confirm-dialog` usado no restante do protótipo).

### Solicitação de acesso (`E-SOLICITACAO`)

- **RN-SOLIC-001** `confirmada`: O solicitante informa nome, CPF, e-mail institucional e
  unidade/setor; todos obrigatórios (`POST /api/access-requests`), sem validação de formato de CPF
  ou e-mail além da obrigatoriedade (ver "Restrições conhecidas").
- **RN-SOLIC-002** `confirmada`: A solicitação é criada com status `pending`. Não há limite de
  solicitações por CPF nem checagem de duplicidade na criação.
- **RN-SOLIC-003** `confirmada`: Somente um Administrador Master pode aprovar (`approved`) ou
  recusar (`rejected`) uma solicitação (`PUT /api/requests/<id>`, `requireMaster()`).
- **RN-SOLIC-004** `E-USUARIO` `confirmada`: Ao aprovar, se ainda não existir um usuário com aquele
  CPF, o sistema cria um usuário **ativo** com perfil `Administrador do Site` e uma senha temporária
  aleatória (18 caracteres hexadecimais), devolvida uma única vez na mensagem de sucesso para o
  Master repassar ao solicitante. Se já existir um usuário com aquele CPF, a solicitação só muda de
  status — nenhum usuário duplicado é criado nem senha é gerada.
- **RN-SOLIC-005** `confirmada`: A promoção de um Administrador do Site para Master não acontece
  automaticamente pela aprovação da solicitação; exige uma ação explícita e posterior de edição do
  usuário por um Master (ver `RN-USR-004`).

## T-04 — Painel: Visão Geral

- **RN-OVERVIEW-001** `confirmada`: Mostra nome, perfil (Master/Administrador do Site) e iniciais
  do administrador logado.
- **RN-OVERVIEW-002** `confirmada`: Indicadores "Usuários cadastrados" e "Solicitações pendentes"
  ficam como "Restrito" para Administrador do Site (ele não tem acesso a `GET /api/users` nem `GET
  /api/requests`); no primeiro login da sessão, recebe um aviso informando que o Cadastro de
  Usuários permanece restrito ao Master.
- **RN-OVERVIEW-003** `confirmada`: Indicadores de conteúdo (itens de menu, avisos cadastrados e
  ativos, perfis visuais e limite de 5, tema ativo com suas 3 cores, situação de publicação —
  direta ou com validação — e total de alterações pendentes) são visíveis para **ambos** os
  perfis, lidos diretamente do `localStorage` via as rotas GET públicas/autenticadas.
- **RN-OVERVIEW-004** `E-CONTROLE` `confirmada`: Quatro controles exclusivos do Master, cada um
  apresentado como seletor "Não/Sim" com confirmação antes de aplicar (cancelar restaura o estado
  anterior): "Exigir validação do Master" (ver **T-09**), "Exibir carrossel", "Bloquear página de
  avisos" e "Bloquear página de organograma" (`RN-ORGANOGRAMA-002`). Os quatro são independentes
  entre si (`RN-BLOQ-014`); "Exibir carrossel" e "Bloquear página de avisos" também podem ser
  alterados automaticamente pela cascata do Período Eleitoral (ver `RN-BLOQ-012`), mas continuam
  editáveis manualmente pelo Master a qualquer momento. "Bloquear página de organograma" não faz
  parte dessa cascata.
- **RN-OVERVIEW-005** `confirmada`: Ao marcar "Sim" em "Exigir validação do Master", um pop-up
  mostra apenas a regra principal ("Todas as alterações feitas por Administradores do Site
  precisarão da validação de um Administrador Master.") seguida de "Deseja continuar?" — as demais
  consequências de fato ocorrem (ver `RN-BLOQ-008`), só não são mais detalhadas no texto do pop-up.

## T-05 — Painel: Cadastro de Usuários (`E-USUARIO`, `E-SOLICITACAO`)

Exclusivo do Administrador Master — item oculto no menu lateral e view inacessível para
Administrador do Site.

### Cadastro e edição

- **RN-USR-001** `confirmada`: Somente Master pode usar "Novo administrador" (`POST /api/users`,
  `requireMaster()`).
- **RN-USR-002** `confirmada`: Nome, CPF, e-mail institucional, tipo de acesso e senha temporária
  são obrigatórios na criação; a senha deve ter ao menos 8 caracteres.
- **RN-USR-003** `confirmada`: CPF e e-mail devem ser únicos entre os administradores cadastrados
  **no mock daquele navegador** (checado tanto na criação quanto na edição, excluindo o próprio
  registro) — sem equivalente real entre navegadores/visitantes diferentes, já que não há banco
  compartilhado.
- **RN-USR-004** `confirmada`: Master pode editar nome, CPF, e-mail, tipo de acesso (Administrador
  Master ou Administrador — é assim que a promoção/rebaixamento de Master acontece, ver
  `RN-SOLIC-005`) e senha (campo de senha em branco na edição mantém a senha atual). O status
  ativo/inativo **não** faz parte deste formulário — é alterado pela flag deslizante da lista
  (`RN-USR-009`), não pelo cadastro completo.
- **RN-USR-005** `confirmada`: Um administrador **não pode excluir a própria conta**
  (`DELETE /api/users/<id>` rejeita com 409 quando `id === session.id`) — endpoint mantido na API
  para uso avançado, mas não é mais chamado pela interface (ver `RN-USR-009`).
- **RN-USR-005b** `revogada` (17/11/2026): O cadastro "Administrador Master" principal da
  demonstração (CPF `000.000.000-00`) não pode ser excluído por ninguém, nem mesmo por outro Master
  logado — checagem por CPF (`MASTER_PRINCIPAL_CPF`), independente do `id` do registro. **Motivo da
  revogação**: generalizada por `RN-USR-007`, que protege qualquer conta Master (não só a de
  demonstração) quando for a última ativa, e cobre também desativação e rebaixamento de papel, não
  só exclusão.
- **RN-USR-007** `confirmada`: Não é possível **excluir, desativar ou rebaixar** (remover o papel
  de Master) a **última conta de Administrador Master ativa** do sistema — a ação é rejeitada com
  `409`, qualquer que seja o Master autenticado executando-a. Uma conta Master inativa, ou quando
  existe outro Master ativo, não é protegida por esta regra.
- **RN-USR-008** `confirmada`: Ao escolher "Tipo de acesso" = **Administrador** no cadastro, um
  pop-up é exibido com um toggle (flag deslizante) por funcionalidade — Identidade Visual, Cadastro
  Menu, Cadastro de Avisos, Acessos Rápidos, Organograma, Validações Pendentes, Logs de Auditoria
  (`RN-PERM-005`).
  Ao escolher **Administrador Master**, nada precisa ser configurado — acesso total e fixo
  (`RN-PERM-002`). O pop-up pode ser reaberto a qualquer momento pelo botão "Configurar permissões",
  inclusive ao editar um administrador já cadastrado.
- **RN-USR-009** `confirmada`: A lista de administradores é dividida em duas abas, **Ativos** e
  **Inativos** (mais a aba "Solicitações", inalterada). Cada linha tem uma flag deslizante que
  ativa/inativa o administrador diretamente (`PUT /api/users/<id>` só com `{active}`), sem precisar
  abrir o formulário de edição — substitui o antigo botão "Excluir" nesta tela. Um administrador não
  pode inativar a própria conta (flag desabilitada na própria linha); a trava de último Master ativo
  (`RN-USR-007`) se aplica independentemente de quem estiver executando a ação.
- **RN-USR-010** `confirmada`: A coluna "Acesso" da lista mostra "Administrador Master" ou a
  contagem de funcionalidades liberadas (ex.: "3 de 6 funcionalidades liberadas") para um
  Administrador — não há mais nome de perfil, já que permissões não são mais um perfil nomeado.

### Aba Solicitações

- **RN-USR-006** `confirmada`: Lista todas as solicitações de acesso (`E-SOLICITACAO`), mais
  recentes primeiro, com contador de pendentes na aba. Ver regras completas em **T-03** →
  "Solicitação de acesso".

## T-06 — Painel: Identidade Visual (ex-"Cabeçalho e Rodapé")

### Perfis visuais (`E-PERFIL`)

- **RN-PERFIL-001** `confirmada`: No máximo 5 perfis visuais podem existir simultaneamente.
- **RN-PERFIL-002** `confirmada`: Apenas um perfil pode estar em uso (`active = true`) por vez.
- **RN-PERFIL-003** `confirmada`: Cada perfil contém nome, logomarca, 3 cores
  (primária/secundária/detalhe, hexadecimais `#RRGGBB`) e fonte (uma de 8 opções fixas, incluindo
  "Padrão institucional"). O título da página é fixo ("Intranet SSP") em todos os perfis, somente
  leitura no formulário, para preservar a identidade institucional.
- **RN-PERFIL-004** `confirmada`: A logomarca é enviada por upload de imagem (PNG, JPG, SVG, WebP
  ou AVIF, até ~300 KB já em base64) e fica salva como *data URL* somente no navegador de quem a
  cadastrou; perfis semeados (Paleta Padrão, Período Eleitoral, Governo Tarcísio) continuam
  referenciando arquivos estáticos (`logo-ssp.svg` ou imagem embutida como *data URL* no próprio
  `mock-backend.js`).
- **RN-PERFIL-005** `confirmada`: O perfil ativo é aplicado à marca, cabeçalho, rodapé, detalhes do
  site e favicon (ver `RN-PORTAL-014`).
- **RN-PERFIL-006** `confirmada`: A `Paleta Padrão` é criada automaticamente no seed e nunca pode
  ser excluída (checagem por nome).
- **RN-PERFIL-007** `confirmada`: Um perfil em uso não pode ser excluído; é preciso ativar outro
  primeiro.
- **RN-PERFIL-008** `confirmada`: Perfis podem ser criados, editados, ativados e excluídos pelo
  Master, com aplicação imediata.
- **RN-PERFIL-009** `confirmada`: **Regra própria, independente do bloqueio geral**: toda
  criação/edição/exclusão/ativação de perfil feita por um Administrador do Site entra **sempre** na
  fila de aprovação do Master, mesmo com "Exigir validação do Master" desligado — diferente de
  todas as outras entidades administrativas, cuja fila só existe com o bloqueio geral ativo. Ao
  confirmar a ação, o Administrador do Site recebe uma mensagem orientando a contatar um Master para
  solicitar a aprovação; a mudança só vale no site depois que um Master aprovar.
- **RN-PERFIL-010** `confirmada`: Um perfil pode ser marcado como **protegido** (`locked: true`):
  não pode ser editado nem excluído por ninguém, nem mesmo pelo Master (continua podendo ser
  ativado normalmente por qualquer administrador autenticado, sujeito à regra de fila acima). O
  perfil `Período Eleitoral` é semeado como protegido; os demais (inclusive Paleta Padrão e Governo
  Tarcísio) podem ser editados/excluídos normalmente pelo Master, respeitada a quantidade mínima.
- **RN-PERFIL-011** `confirmada`: Ao semear os dados de demonstração (primeira visita ou "Restaurar
  dados de demonstração"), o perfil ativo por padrão é `Governo Tarcísio`, não a Paleta Padrão.
- **RN-PERFIL-012** `confirmada`: **Quantidade mínima de perfis**: uma exclusão é rejeitada se o
  total de perfis já estiver em 2 ou menos. Como o `Período Eleitoral` é protegido e nunca pode ser
  excluído, e a Paleta Padrão também não, essa checagem garante na prática "além do Período
  Eleitoral, ao menos mais um perfil cadastrado".
- **RN-PERFIL-013** `confirmada`: **Cascata do Período Eleitoral**: ao ativar esse perfil,
  automaticamente (a) a página de avisos é bloqueada; (b) o pop-up de destaque deixa de aparecer
  (consequência de (d)); (c) o carrossel é desativado; (d) todos os avisos são inativados
  (`active = false`) e removidos do carrossel (`active_carousel = false`) individualmente. Nenhum
  aviso, destaque ou carrossel fica visível ao público enquanto esse perfil estiver ativo. Ao sair
  dele (ativar qualquer outro perfil), a página de avisos, o carrossel e os avisos da home voltam a
  ser exibidos **automaticamente**: todos os avisos são reativados em massa (`active` e
  `active_carousel` voltam a `true`) e as duas flags globais (`notices_page_blocked`,
  `carousel_enabled`) são restauradas. A partir daí, cada aviso volta a poder ser
  ativado/desativado individualmente pelo Master, como em qualquer outro momento. Esta cascata roda
  tanto na ativação direta quanto na aprovação de uma ativação de perfil enfileirada.
- **RN-PERFIL-014** `confirmada`: Quando um Master aprova (`decision: "approved"`) uma alteração
  pendente de **exclusão de perfil** que, no momento da aprovação, deixaria de respeitar alguma das
  invariantes acima (perfil ativo, Paleta Padrão, quantidade mínima), a aprovação **falha** com o
  mesmo erro genérico usado para as demais entidades ("A alteração não pode mais ser aplicada;
  atualize a fila e verifique ordens ou dados duplicados.") e a solicitação **permanece pendente**
  — mesmo comportamento de uma exclusão direta que violaria essas invariantes, em vez de um
  sucesso silencioso sem efeito real.

### Acessos Rápidos (`E-ACESSO`)

- **RN-ACESSO-001** `confirmada`: No máximo 5 acessos rápidos podem existir, exibidos no cabeçalho
  público antes do botão "Avisos". Cada um tem título, URL e ordem de exibição (preenchimento do
  campo de ordem no formulário de **criação**: ver `RN-ACESSO-009`).
- **RN-ACESSO-002** `confirmada`: Master e Administrador do Site podem incluir, editar, excluir e
  reordenar (arrastar e soltar) os acessos rápidos.
- **RN-ACESSO-003** `confirmada`: Cada acesso rápido pode ser **ocultado** do cabeçalho público sem
  ser excluído (flag `active`, alternada por um botão dedicado "Exibir/Ocultar" — não há campo de
  status no formulário de edição).
- **RN-ACESSO-004** `confirmada`: URLs aceitas seguem a mesma regra do Cadastro Menu: devem começar
  com `https://`, `http://`, `/` ou `#`.
- **RN-ACESSO-005** `confirmada`: Não pode haver dois acessos rápidos com a mesma ordem de exibição
  (checado em memória a cada escrita, inclusive na aprovação de alterações pendentes).
- **RN-ACESSO-006** `E-CONTROLE` `confirmada`: Com "Exigir validação do Master" ativo, mudanças
  feitas por um Administrador do Site entram na fila de validação (regra padrão — diferente da
  regra sempre-em-fila dos perfis visuais).
- **RN-ACESSO-007** `confirmada`: Entidade própria (`quick_access`), independente do Cadastro
  Menu/"Instituições e serviços": editar um não afeta o outro.
- **RN-ACESSO-008** `confirmada`: Os 4 acessos rápidos semeados apontam para os sites oficiais reais
  (Polícia Civil, Polícia Militar, Polícia Científica, Conseg) e abrem em nova aba; URLs internas
  (`#`) continuam abrindo na mesma aba.
- **RN-ACESSO-009** `confirmada` (15/12/2026, a pedido do usuário): O campo "Ordem de exibição" some
  do pop-up de **criação** de um novo acesso rápido — já existia a reordenação por arrastar
  (`RN-ACESSO-002`), tornando o preenchimento manual da ordem na criação redundante e fonte de erro
  409 evitável ("Já existe um acesso rápido nesta ordem"). Um novo acesso entra automaticamente na
  **menor posição livre entre 1 e 5** (preenche a lacuna de um item excluído no meio da lista, ex.:
  excluir o 3º de 5 deixa as ordens 1,2,4,5 livres em "3" — não seria coberto por só somar 1 à
  quantidade atual de cartões, que colidiria com a ordem 5 já ocupada). O campo continua existindo e
  obrigatório no pop-up de **edição** de um acesso já cadastrado (permite saltar direto para uma
  posição específica, além de arrastar). Nenhuma mudança no backend (`POST /api/quick-access` seguiu
  recebendo e validando `display_order` normalmente, inclusive a checagem de duplicidade de
  `RN-ACESSO-005` — só deixou de depender do preenchimento manual do campo, que passou a ser sempre
  calculado no cliente antes do envio). Testado via Playwright: campo oculto/não obrigatório e
  prefill correto ao criar; campo visível/obrigatório com o valor atual ao editar; criação após
  excluir o item do meio da lista preenchendo a lacuna sem erro de ordem duplicada. `painel.html`,
  `assets/js/painel.js`.

### Rodapé (`E-RODAPE`)

- **RN-RODAPE-001** `confirmada`: Exclusivo do Administrador Master — Administrador do Site não
  acessa nem altera estas configurações; sem fila de validação, a alteração é sempre direta e
  imediata (`requireMaster()` em `PUT /api/footer-settings`, sem passar por `queueIfRequired`).
- **RN-RODAPE-002** `confirmada`: Campos de endereço (logradouro, número, bairro, cidade, estado,
  CEP) são todos opcionais; a linha de endereço só aparece no rodapé público quando pelo menos um
  campo estiver preenchido.
- **RN-RODAPE-003** `confirmada`: Campos de contato: telefone, e-mail de suporte, horário de
  atendimento e "Desenvolvido por" — todos texto livre, exceto o e-mail.
- **RN-RODAPE-004** `confirmada`: E-mail de suporte é validado no formato `usuario@dominio`
  (`EMAIL_FORMAT`); é o único campo de texto do rodapé com validação de formato.
- **RN-RODAPE-005** `confirmada`: Redes sociais (Facebook, Instagram, YouTube, WhatsApp), cada uma
  com um campo de URL opcional. URL vazia oculta o ícone daquela rede no rodapé público; URL
  informada deve começar com `http://` ou `https://`.
- **RN-RODAPE-006** `confirmada`: Facebook, Instagram e YouTube já vêm semeados com os perfis
  oficiais reais da SSP-SP; WhatsApp permanece vazio/oculto até ser definido.
- **RN-RODAPE-007** `confirmada`: "Desenvolvido por" vem semeado com "CGI - Coordenadoria de Gestão
  da Informação".

## T-07 — Painel: Cadastro Menu (`E-MENU`)

- **RN-MENU-001** `confirmada`: Administradores Master e do Site podem acessar a funcionalidade.
- **RN-MENU-002** `confirmada`: Cada item possui título, URL e ordem de exibição; a descrição é
  opcional.
- **RN-MENU-003** `confirmada`: É possível incluir, editar, excluir e alterar a ordem numérica dos
  itens; a tabela também permite arrastar e soltar para reordenar (após confirmação, as posições
  são renumeradas sequencialmente).
- **RN-MENU-004** `confirmada`: Não podem existir dois itens com a mesma ordem de exibição —
  checado em memória pelo mock a cada escrita (criação, edição e aprovação de pendência); **não há
  mais SQLite nem índice único de banco** desde a migração para protótipo estático (ver
  `docs/ARQUITETURA.md`).
- **RN-MENU-005** `confirmada`: URLs aceitas devem iniciar com `https://`, `http://`, `/` ou `#`.
- **RN-MENU-006** `confirmada`: Cada item de menu também possui uma flag de status (`active`),
  alternável individualmente por um botão dedicado "Ativar/Inativar" na tabela — não há essa opção
  no formulário de criação/edição. Todo item novo é criado **ativo** por padrão. A home (`GET
  /api/menu`, para visitante não autenticado) só lista itens ativos; administradores autenticados
  veem todos, ativos e inativos.
- **RN-MENU-007** `confirmada`: Na página inicial, "Instituições e serviços" permanece recolhido e
  só exibe os itens após um clique (ver `RN-PORTAL-003`).
- **RN-MENU-008** `confirmada`: Todos os cartões de "Instituições e serviços" abrem em nova aba,
  independentemente do destino.
- **RN-MENU-009** `E-CONTROLE` `confirmada`: Com o bloqueio ativo, alterações feitas por
  Administradores do Site entram na fila de validação do Master.
- **RN-MENU-010** `confirmada`: São semeados 17 sistemas internos reais da SSP-SP como demonstração
  (Lista Ramais, Infocrim, Expedição de Documentos, RH, FISP, Placas Reservadas, SICON, Consulta
  Jurídica, CLC, Protocolo, Infoseg, RDO, WIKI, Informativos, Sala de Reuniões, Resoluções SSP,
  Almoxarifado), cada um com URL e breve descrição. Os 4 acessos institucionais
  (Polícia Civil/Militar/Científica/Conseg) **não fazem parte** deste menu — existem apenas em
  Acessos Rápidos (`E-ACESSO`).

## T-08 — Painel: Cadastro de Avisos (`E-AVISO`)

- **RN-AVISO-004** `confirmada`: Master e Administrador do Site podem incluir, editar, excluir e
  ordenar avisos por arraste.
- **RN-AVISO-005** `confirmada`: Avisos podem ser ativados ou inativados individualmente, por
  seleção múltipla ou por seleção de todos (checkbox por linha + "selecionar todos", com contador
  de selecionados). O mesmo vale para a participação no carrossel.
- **RN-AVISO-006** `E-CONTROLE` `confirmada`: Alterações de status em lote feitas por
  Administradores do Site seguem o fluxo de validação quando o bloqueio estiver ativo (mesma regra
  padrão de fila usada para criação/edição/exclusão/reordenação).
- **RN-AVISO-007** `confirmada`: Título e descrição são obrigatórios; a descrição aceita texto
  longo, com quebras de linha preservadas na exibição pública (`RN-PORTAL-010`).
- **RN-AVISO-008** `confirmada`: Banner é enviado por upload de imagem (PNG, JPG, WebP, GIF, SVG ou
  AVIF, até ~800 KB já em base64), mesmo padrão de arrastar-e-soltar da logomarca dos perfis; fica
  salvo somente no navegador de quem o cadastrou. Avisos semeados com banner por nome-base (arquivo
  já existente em `images_banner/`, listado no manifesto `BANNER_FILES`) continuam funcionando
  normalmente — o sistema resolve os dois casos (`resolveBanner`).
- **RN-AVISO-009** `confirmada`: Nome e URL do botão são opcionais, mas a URL torna-se obrigatória
  quando houver nome de botão.
- **RN-AVISO-010** `confirmada`: As flags `active` e `active_carousel` controlam, respectivamente,
  se o aviso está ativo e se participa da área de banners/carrossel; ambas ficam disponíveis
  diretamente no formulário de criação/edição (diferente de Menu e Acessos Rápidos, cujo status só
  é alternado por botão dedicado).
- **RN-AVISO-011** `confirmada`: Não pode haver dois avisos com a mesma ordem de exibição
  (checado em memória, inclusive na aprovação de pendências).
- **RN-AVISO-012** `E-CONTROLE` `revogada` (07/12/2026): Ao ativar o bloqueio geral de alterações, o
  mock desativava `active` e `active_carousel` de **todos** os avisos, ocultando-os imediatamente.
  Ao desativar o bloqueio, as flags não eram alteradas. **Motivo da revogação**: mesma de
  `RN-BLOQ-008` — ativar/desativar o bloqueio não deve mais alterar avisos. Ver `RN-BLOQ-014`.
- **RN-AVISO-013** `confirmada`: São semeados 6 avisos de demonstração, nesta ordem: Consulta ao
  Conselho de Usuários (primeiro — também o escolhido para o pop-up de destaque), São Paulo por
  Todas, Programa Casa Paulista, O que é uma Hospitalidade no Serviço Público, Campanha de
  Arrecadação de Prendas e Agência SP (por último). Todos com banner; todos ativos e no carrossel.
  Com 6 avisos ativos, o Agência SP fica de fora dos "5 primeiros" da home (`RN-PORTAL-007`), mas
  continua no carrossel e na listagem completa de `avisos.html`.
- **RN-AVISO-014** `confirmada`: Os banners do Conselho de Usuários e de Hospitalidade usam imagens
  largas (2560×397), formato pensado para o carrossel.
- **RN-AVISO-015** `confirmada`: Além dos 6 avisos de demonstração de `RN-AVISO-013`, são semeados
  30 avisos de teste ("Aviso de Teste 01" a "Aviso de Teste 30"), todos usando o banner
  `teste-banner` (imagem com o texto "TEST", enviada pelo usuário). Todos ficam ativos (`active`),
  mas **fora do carrossel** (`active_carousel: false`); a cada 3 avisos (3, 6, 9... 30) um botão
  aponta para a própria Intranet (`https://phenriquemachado26.github.io/ssp.intranet/index.html`),
  os demais ficam sem botão. Navegadores com banco de uma versão anterior a esta regra recebem os
  30 avisos e, se já os tinham com o carrossel ligado (versão com o bug corrigido por esta mesma
  regra), têm o carrossel desligado numa migração automática única.
- **RN-AVISO-016** `confirmada`: A tabela de avisos do painel é paginada no cliente (sobre a lista
  já ordenada por `display_order`): 10, 20, 50, 100 ou **Todos** avisos por página (seletor, padrão
  10), com navegação primeira/anterior/próxima/última página (`«`/`‹`/`›`/`»`) e indicador "Página X
  de Y" — mesmo padrão de `RN-AUDIT-009`, com um seletor a mais, exclusivo deste painel (não
  existe em `RN-AVISO-017`, a paginação da página pública): "Todos", que vira a lista inteira numa
  única página e desabilita os 4 botões de navegação. Diferença proposital: ao carregar a tela ou
  após qualquer ação
  (criar, editar, excluir, ativar/inativar, reordenar), a paginação sempre volta para a **última**
  página (os avisos mais recentes pela ordem de exibição), em vez da primeira; trocar o tamanho de
  página também recalcula para a última página do novo tamanho. Arrastar para reordenar dentro de
  uma página só reordena os avisos visíveis nela; os avisos das demais páginas mantêm a posição
  relativa (a chamada a `PUT /api/notices/reorder` sempre envia a lista completa de ids,
  reconstruída a partir da ordem atual mais o trecho reordenado da página — a API exige o conjunto
  inteiro, ver `RN-AVISO-011`).

## T-13 — Painel: Organograma (`painel.html` → `#organograma-view`, `E-ORGANOGRAMA`)

- **RN-ORGANOGRAMA-003** `confirmada`: Item "Organograma" no menu CONTEÚDO, visível a qualquer
  administrador autenticado (mesmo padrão de "Cadastro de Menu" e "Cadastro de Avisos" — sem
  `data-permission` nem `data-master-only` no item nem na view). Mutação (criar/editar/excluir/
  reordenar) exige a funcionalidade "Organograma" liberada (`RN-PERM-005`) — Administrador Master
  sempre tem; Administrador do Site só com a permissão concedida (padrão **liberado** para
  administradores novos, mesmo grupo de Identidade Visual/Menu/Avisos/Acessos Rápidos).
  Diferente de Menu e Avisos, Organograma **não participa** da fila "Exigir validação do Master"
  (`RN-BLOQ-003`) nesta primeira versão — toda alteração é aplicada imediatamente, mesmo com o
  bloqueio geral ativo e mesmo por um Administrador do Site. Pendência registrada para revisão
  futura, já que o próprio formato do organograma ainda estava em definição.
- **RN-ORGANOGRAMA-004** `E-ORGANOGRAMA` `confirmada`: Cada cartão tem sigla, descrição e link,
  todos editáveis por um formulário único (criar e editar reaproveitam o mesmo pop-up). Sigla e
  descrição são opcionais individualmente, mas **ao menos uma das duas é obrigatória**; link é
  sempre opcional e, quando preenchido, precisa começar por `https://`, `http://`, `/` ou `#`
  (mesma validação de URL do Menu/Acessos Rápidos, `safeUrl`). No formulário, o campo `descricao`
  tem rótulo visível **"Nome completo"** (ex.: "Secretaria da Segurança Pública"), mais claro que o
  nome técnico do dado — mensagem de validação correspondente: "Informe ao menos a sigla ou o nome
  completo."
- **RN-ORGANOGRAMA-046** `confirmada` (17/12/2026, a pedido do usuário): Ao digitar o "Nome
  completo" (`descricao`) no pop-up de criar/editar cartão, uma lista flutuante abaixo do campo
  mostra em tempo real os nomes de cartões **já cadastrados** que contenham o texto digitado
  (até 6, com a sigla do cartão como legenda quando houver) — clicar num item preenche o campo com
  aquele nome, para o administrador perceber e reaproveitar um cartão existente em vez de duplicá-lo.
  Cadastro de um nome completo **duplicado é bloqueado**, tanto no cliente (antes de chamar a API)
  quanto no servidor (`POST`/`PUT` `/api/organograma`, HTTP 409): "Já existe um cartão cadastrado
  com este nome completo." A comparação ignora maiúsculas/minúsculas e espaços nas pontas, mas **não
  avalia sigla nem hierarquia** (nomes repetidos em cartões-pai diferentes também são bloqueados) e
  **não se aplica a cartões sem nome completo** (só sigla) — dois cartões com `descricao` vazia não
  colidem entre si. Confirmado pelo usuário: mesmo que o nome tenha sido digitado inteiramente em
  maiúsculas, a grafia exibida no cartão/lista continua a já existente hoje — a comparação é só para
  detectar duplicidade, nunca normaliza ou reescreve o texto armazenado. `painel.html`
  (`#organograma-descricao-suggestions`), `assets/js/painel.js`, `assets/js/mock-backend.js`,
  `assets/css/styles.css` (`.organograma-descricao-suggestions`).
- **RN-ORGANOGRAMA-047** `confirmada` (17/12/2026, correção de bug reportada pelo usuário — "o botão
  voltar para organograma, o efeito hover, esta claro, fazendo com que não seja visto ao passar o
  mouse"): o botão "← Voltar para Organograma" (`.view-back-link`, telas "Membros do Organograma" e
  "Lista de Membros do Organograma") tinha seu `hover` pintado com `var(--blue-2)` — variável setada
  em `theme.js` direto para a cor secundária crua do perfil visual ativo, sem nenhuma garantia de
  contraste contra o fundo claro da página (`--paper`/branco). Com um perfil cuja cor secundária seja
  clara, o texto do hover ficava praticamente invisível sobre o fundo. Trocado para
  `var(--secondary-on-light)` — mesma variável (`themeVisibleOn`, `theme.js`) já usada por outros
  componentes do Organograma (ex.: borda de foco da busca pública) para garantir contraste mínimo
  contra fundo claro, caindo para uma cor de texto segura quando a cor secundária do perfil não tiver
  contraste suficiente. `assets/css/styles.css` (`.view-back-link:hover`).
- **RN-ORGANOGRAMA-005** `confirmada`: O pop-up de criar/editar é dividido em duas seções rotuladas
  ("Identificação", "Hierarquia", `.dialog-section-label`); dentro de "Identificação", sigla e cor
  do cartão ficam lado a lado na mesma linha, no topo (`.organograma-top-row`) — sigla num campo
  estreito (coluna de ~110px) à esquerda, cor do cartão (`RN-ORGANOGRAMA-013`) à direita, ambos
  alinhados no mesmo topo. Layout pensado para o pop-up inteiro caber na tela **sem rolagem
  vertical nem horizontal** em alturas de janela comuns (testado sem rolar a ~720px de altura útil);
  o `<dialog>` mantém `max-height:90vh` com rolagem vertical só como rede de segurança para janelas
  muito baixas, e `overflow-x:hidden` sempre, para nunca exibir barra horizontal. Só fecha pelos
  botões "Salvar cartão" ou "Cancelar" — sem "×", sem clique fora (nenhum pop-up deste painel fecha
  ao clicar fora, já é o padrão de todos) e sem tecla Esc (bloqueada especificamente neste pop-up
  via `event.preventDefault()` no evento `cancel` do `<dialog>`). "Salvar cartão" aplica a alteração
  direto, sem uma segunda confirmação "tem certeza?" (diferente do padrão de Menu/Avisos/Acessos
  Rápidos, que têm um pop-up de confirmação extra depois de "Salvar") — decisão explícita do
  usuário para este fluxo. O `<dialog>` sempre reabre com a rolagem interna no topo
  (`scrollTop = 0` após `showModal()`), independente de ter sido rolado para baixo numa edição
  anterior do mesmo elemento.
- **RN-ORGANOGRAMA-006** `E-ORGANOGRAMA` `confirmada`: Organograma é uma **floresta** (vários
  cartões-raiz sem pai são permitidos, não só uma árvore única). Ao criar ou editar um cartão, o
  campo "Cartão superior" (seção "Hierarquia" do pop-up) — um campo de texto com busca (`<input
  list>`/`<datalist>`, não um `<select>` tradicional) — permite tanto digitar para localizar
  (filtra pelo ID em cascata, sigla ou nome, já que todos compõem o texto de cada sugestão) quanto
  abrir a lista completa; deixar vazio equivale a "Nenhum (cartão raiz)". A lista de sugestões segue
  a **ordem do ID em cascata** (`RN-ORGANOGRAMA-012`), em profundidade — ex.: `1.0`, `1.1`,
  `1.1.1`, `1.1.1.2`, `1.2`, `2.0`, `2.1`, `2.1.2`... — nunca a ordem bruta de criação/API. A lista
  exclui, na edição, o próprio cartão e todos os seus descendentes, para não permitir um laço.
  Texto digitado que não corresponda exatamente a nenhuma sugestão é rejeitado no envio do
  formulário (mensagem "Cartão superior não encontrado...", pedindo para escolher um item da lista
  ou deixar vazio) — o servidor valida o mesmo laço de novo, não confiando só na lista filtrada do
  cliente. Visualmente, cartões-raiz irmãos (ex.: `1.0` e `2.0`) nunca ficam colados um no outro, nem
  recolhidos nem expandidos — `.org-tree-canvas>.org-branch` tem a mesma folga lateral (`10px`) que
  já existia entre irmãos dentro de um mesmo grupo de filhos (`.org-children>.org-branch`). Corrigido
  em 15/12/2026 (bug pré-existente: cartões-raiz nasciam sem nenhuma folga entre si, ficando colados
  quando recolhidos — reproduzido via Playwright injetando um segundo cartão-raiz e medindo `0px` de
  distância antes da correção, `20px` depois). `assets/css/styles.css`.
- **RN-ORGANOGRAMA-007** `confirmada`: A ordem entre cartões **irmãos** (mesmo pai) é controlada
  por arrastar-e-soltar na lista do painel, por grupo de irmãos — mesmo padrão visual/`drag-handle`
  do Cadastro de Menu/Avisos, mas aplicado independentemente a cada nível da árvore (arrastar só
  reordena dentro do mesmo grupo de irmãos, nunca muda o pai). Como a lista é renderizada de forma
  aninhada (os filhos de um cartão aparecem sempre logo abaixo dele), mover um cartão na lista move
  junto, visualmente, toda a sua descendência — sem ação adicional. Mudar o **pai** de um cartão só
  acontece editando-o e escolhendo outro valor em "Vincular a" (nunca arrastando entre grupos). O
  cartão sendo arrastado é destacado (fundo e barras de borda na cor de destaque do perfil visual
  ativo), mesmo destaque já usado por Cadastro de Menu/Avisos ao arrastar uma linha.
- **RN-ORGANOGRAMA-008** `confirmada`: Excluir um cartão que possui outros cartões vinculados a ele
  (filhos, netos etc.) exclui **toda a descendência em cascata**, na mesma ação — o pop-up de
  confirmação informa quantos cartões vinculados serão excluídos junto antes de aplicar. Não há
  opção de "promover" os filhos para o avô nem de bloquear a exclusão enquanto houver filhos
  (decisão explícita do usuário).
- **RN-ORGANOGRAMA-009** `revogada` (12/12/2026, substituída por `RN-ORGANOGRAMA-025`: a
  pré-visualização deixou de ser caixas com ID + conectores de CSS-table e passou a reaproveitar o
  desenho em pílula do organograma público): Abaixo do botão "+ Novo cartão", uma área de
  pré-visualização mostra a montagem do organograma num layout **horizontal, de cima para baixo**
  (igual ao padrão de organograma institucional tradicional, inclusive o enviado pelo usuário como
  referência): cada cartão-pai fica centralizado acima da linha de seus filhos, ligado a eles por
  linhas retas, e irmãos aparecem lado a lado na mesma linha horizontal. **Expansível por clique**,
  mesmo mecanismo e mesmo estado de expandir/recolher da lista do painel (`RN-ORGANOGRAMA-010`,
  `organogramaCollapsed` compartilhado entre os dois): ao abrir a tela, a área mostra **só o(s)
  cartão(ões)-raiz**, centralizado(s) na área visível (`scrollIntoView` após renderizar, sem
  animação); clicar numa caixa com filhos (cursor de clique, marca ▸/▾ ao lado do ID, `role="button"`
  navegável por teclado) expande ou recolhe só os filhos diretos daquela caixa, em cascata — clicar
  num filho recém-exibido expande os netos, e assim sucessivamente; clicar de novo recolhe. Como
  consequência, a área **não precisa mais de altura própria grande nem de rolagem horizontal
  constante** para a árvore completa semeada (`RN-ORGANOGRAMA-021`, 87 cartões) — só fica larga
  quando o próprio usuário expande ramos o bastante para isso. Cada caixa contém **apenas o ID em
  cascata** do cartão, mais a marca ▸/▾ quando tem filhos (ver `RN-ORGANOGRAMA-012`); passar o mouse
  sobre a caixa mostra sigla e descrição juntos (quando ambas existirem) e a dica "(clique para
  expandir/recolher)" quando aplicável, via tooltip nativo do navegador. Representação apenas
  ilustrativa da hierarquia (zoom e proporções não são exatos). Desde `RN-ORGANOGRAMA-023`, a página
  pública tem desenho e conectores próprios, diferentes desta pré-visualização (cartão em pílula,
  selo com ícone, conectores SVG curvos) — mas também recolhida por padrão, com a mesma ideia de
  expandir/recolher em cascata (ver `RN-ORGANOGRAMA-023`).
- **RN-ORGANOGRAMA-010** `revogada` (12/12/2026, substituída por `RN-ORGANOGRAMA-024`: lista e
  pré-visualização deixam de compartilhar o estado de expandir/recolher, a pedido do usuário): Na
  lista do painel, todo cartão com filhos tem um botão de expandir/recolher (▸/▾) à esquerda da alça
  de arrastar, que mostra ou esconde o bloco de filhos abaixo dele. Por padrão, ao abrir a tela,
  **todo cartão com filhos começa recolhido** — evita que uma árvore grande apareça inteira de uma
  vez. O estado de expandido/recolhido (`organogramaCollapsed`) vive só em memória (não é salvo no
  `localStorage`): some ao recarregar a página. É **compartilhado com a pré-visualização**
  (`RN-ORGANOGRAMA-009`) — expandir ou recolher um cartão em um dos dois lugares reflete
  imediatamente no outro, por representarem a mesma árvore. Um cartão criado depois do primeiro
  carregamento da tela nasce expandido (só entra no controle de recolhido quando o usuário clica
  para recolhê-lo, em qualquer um dos dois lugares).
- **RN-ORGANOGRAMA-024** `confirmada`: Revoga a parte de `RN-ORGANOGRAMA-010` que descrevia o estado
  de expandir/recolher da lista como compartilhado com a pré-visualização. A pedido do usuário
  (12/12/2026), lista (`organogramaListCollapsed`) e pré-visualização (`organogramaPreviewCollapsed`,
  ver `RN-ORGANOGRAMA-025`) passam a ter **estados de expandir/recolher independentes** — expandir
  ou recolher um cartão num dos dois lugares não afeta mais o outro. O restante do comportamento de
  `RN-ORGANOGRAMA-010` continua valendo para a lista: botão ▸/▾ à esquerda da alça de arrastar, todo
  cartão com filhos nasce recolhido ao abrir a tela, estado só em memória (não salvo no
  `localStorage`), cartão criado depois do carregamento nasce expandido.
- **RN-ORGANOGRAMA-025** `confirmada`: Revoga a parte de `RN-ORGANOGRAMA-009` que descrevia a
  pré-visualização como caixas simples mostrando só o ID em cascata, com conectores de CSS-table, e
  a parte de `RN-ORGANOGRAMA-012`/`RN-ORGANOGRAMA-013` que descreviam a caixa com o ID sozinho e a
  cor como fundo plano. A pedido do usuário (12/12/2026), a pré-visualização passa a usar o **mesmo
  visual de cartão em pílula do organograma público** (`RN-ORGANOGRAMA-023`): selo circular com
  ícone, sigla + descrição (quando houver as duas; só descrição quando não houver sigla — nunca
  repete o mesmo texto duas vezes), borda de destaque e conectores em SVG curvos, com as mesmas três
  cores derivadas de `color-mix()` a partir da cor do cartão. Para a pré-visualização não ocupar o
  painel inteiro, todo o desenho é exibido em **tamanho reduzido** (`zoom: .72` em
  `.organograma-preview-tree .org-tree-canvas`, escala a árvore inteira — cartões, selos e linhas —
  mantendo as proporções). Mesmo mecanismo de expandir/recolher do organograma público: todo cartão
  com filhos nasce recolhido, botão `+`/`−` por cartão, recolher esquece a expansão dos
  descendentes — só que com estado próprio (`organogramaPreviewCollapsed`, `RN-ORGANOGRAMA-024`),
  independente da lista.
- **RN-ORGANOGRAMA-029** `confirmada`: A lista de cadastro do painel (não a pré-visualização) tem,
  entre a pré-visualização e a lista, um **campo de busca** (`#organograma-list-search`) que filtra
  **conforme o usuário digita**, por sigla ou nome (igual normalização sem acento/maiúscula de
  `RN-ORGANOGRAMA-017`, página pública). Mesma técnica de "não desmontar a estrutura": a lista
  **não remove** os cartões que não combinam (a estrutura em árvore, com arrastar/soltar para
  reordenar, quebraria), em vez disso destaca o(s) cartão(ões) correspondente(s)
  (`.organograma-row.is-match`) e esmaece os demais (`.organograma-list.is-searching
  .organograma-row:not(.is-match)`); com a busca ativa, todo ramo recolhido é temporariamente
  **expandido** (sem alterar o estado de expandir/recolher que o usuário tinha escolhido
  manualmente, `RN-ORGANOGRAMA-024`), senão um cartão dentro de um ramo fechado nunca apareceria.
  Campo vazio volta ao estado de expandir/recolher anterior à busca. Cada linha da lista também
  ganha, **antes do botão "Editar"**, uma etiqueta somente leitura com o modo de exibição do cartão
  (`.organograma-layout-badge`: "Árvore" ou "Lateral", `RN-ORGANOGRAMA-018`) — não é editável ali,
  só facilita identificar o modo atual antes de decidir abrir a edição.
- **RN-ORGANOGRAMA-030** `confirmada`: Revoga a parte de `RN-ORGANOGRAMA-013` que descrevia a lista
  de cores e a legenda como painéis que **expandem inline** dentro do próprio pop-up de
  cadastro/edição do Organograma. A pedido do usuário (12/12/2026), os dois passam a abrir como
  **pop-up próprio** (`<dialog>` empilhado por cima do pop-up de edição, mesmo padrão já usado por
  "Permissões de acesso" no cadastro de administradores — `user-permissions-dialog`): clicar no "?"
  da legenda abre `organograma-color-legend-dialog` (lista de palavra-chave → cor, só leitura);
  clicar no controle de cor atual abre `organograma-color-picker-dialog` (grade de círculos
  clicáveis); escolher uma cor fecha o pop-up do seletor automaticamente e atualiza o controle no
  pop-up de edição, que continua aberto por baixo. Motivo: o pop-up de cadastro já é um formulário
  longo — os dois painéis inline (11 linhas de legenda, 15 amostras de cor) aumentavam o scroll
  dele sem necessidade.
- **RN-ORGANOGRAMA-031** `confirmada`: Ajusta `RN-ORGANOGRAMA-013`/`023`/`028`. A pedido do usuário
  (12/12/2026): (1) **Tamanho do cartão padronizado**: `.org-node` passa de `min-height` para
  `height` fixa (88px), e tanto a sigla (ou nome completo, quando não há sigla) quanto a descrição
  ganham `-webkit-line-clamp:2` (antes só a descrição era limitada a 3 linhas; a sigla/nome
  completo não tinha limite, deixando cartões com nome longo — ex.: "CIISP-SP" — visivelmente mais
  altos que os demais). Texto cortado continua disponível no `title` do cartão (hover). (2)
  **Hierarquia visual entre sigla e descrição**: quando há sigla, ela aparece em destaque
  (`font-weight:800`, cor de tinta do cartão) e a descrição abaixo fica visivelmente mais sutil
  (cor `--muted`, fonte menor) — antes a descrição usava quase a mesma cor escura da sigla. Quando
  não há sigla, só a descrição aparece (sem repetir texto, regra já existente desde
  `RN-ORGANOGRAMA-023`), assumindo o peso visual da sigla (mesmo `<strong>`). Fontes gerais
  reduzidas (sigla 13.5px→13px, descrição 10.5px→10px) para caber melhor no cartão de altura fixa.
  (3) **Mais espaço entre o tronco central e os cartões da lista lateral**: a coluna central do
  grid (`--org-lateral-gap`, antes fixa em `28px`) aumenta para `72px` (passou primeiro para `56px`,
  mas um novo relato do usuário — captura de tela do cartão "CIISP-SP" — mostrou que a folga de 8px
  entre a ponta da seta e a borda do cartão, embora tecnicamente correta, era visualmente pequena
  demais; o afastamento da ponta foi dobrado para `16px`), e a curva/seta do conector SVG
  (`drawOrganogramaLines`/`organogramaPreviewDrawLines`) é recalculada para caber dentro da nova
  folga sem encostar no cartão — a versão anterior (`RN-ORGANOGRAMA-028`) tinha um erro de
  aritmética que fazia a curva **ultrapassar** o ponto de chegada da seta antes mesmo do trecho
  reto começar, resultando em cartões como "Secretaria Executiva"/"Ouvidoria..." com a seta quase
  encostada no tronco, e os cartões "CICC"/"CIISP-SP" com a linha sobrepondo a borda (ver lição em
  `docs/Memoria.md`). (4) **Conectores dos quadros complementares restaurados**: Autarquia, Fundos
  e Grupos tinham ficado **sem nenhuma linha** ligando a categoria aos itens, desde
  `RN-ORGANOGRAMA-028` — regressão não percebida na época porque só os cartões com lista lateral
  foram testados; a generalização do alvo do conector para `:scope>.org-children-row` não
  encontrava esse elemento nos quadros (`organogramaQuadroBranchHtml` nunca usou esse wrapper, já
  que quadros não têm a divisão árvore/lateral). Corrigido com um *fallback* (`||group`) que usa o
  próprio grupo de filhos quando não há `.org-children-row` — cobre os quadros sem alterar o
  comportamento da árvore principal. (5) **Transição da lista lateral para a fileira em árvore do
  mesmo pai**: quando o último cartão lateral é seguido por filhos `arvore` do mesmo pai (ex.: "1.0"
  → 11 filhos lateral + 4 filhos árvore, último lateral é "CIISP-SP"), a linha horizontal que liga o
  tronco aos cartões em árvore começava a ser calculada só 10px abaixo do **centro vertical** do
  último cartão lateral, sem reservar a metade de baixo da altura do cartão — como o cartão tem
  altura fixa de 88px (ver item 1 acima), a linha nascia **14px dentro do próprio cartão**,
  visualmente cortando/sobrepondo sua metade inferior (reportado pelo usuário com captura de tela:
  "último filho do item 1.0, cadastrado como lateral, está sobrepondo a linha dos demais filhos,
  cadastrados como árvore"). Corrigido usando a borda inferior real do cartão
  (`box.bottom-origin.top+10`) em vez do centro vertical, em `drawOrganogramaLines` e
  `organogramaPreviewDrawLines`. (6) **Orçamento da curva na mesma transição lateral→árvore
  ajustado**: a correção do item (5) resolveu a sobreposição, mas o usuário relatou em seguida que a
  seta para os filhos em árvore (1.12-1.15) passou a parecer "curta, ou quebrada" — a folga fixa de
  60px em CSS (`.org-children,.org-children-row{padding-top:60px}`) entre a lista lateral e a
  fileira em árvore seguinte precisa acomodar tanto a margem para sair do cartão (item 5, nova) quanto
  o afastamento fixo que a curva usava antes de começar a dobrar (`+20`/`+14`, pensado para a conta
  antiga, baseada no centro do cartão) — as duas margens juntas não cabiam mais no mesmo espaço de
  60px, sobrando só ~25px para curva+linha+seta (contra ~44-54px necessários). Corrigido com uma nova
  flag `afterLateral` (verdadeira só nesta transição específica, lista lateral → fileira em árvore
  do mesmo pai) que reduz esse afastamento pré-curva para `+6` (em vez de `+20` sem empilhamento, ou
  `+14` empilhado), devolvendo um orçamento de ~39px — confirmado por inspeção direta das
  coordenadas do `<path>` antes/depois e por captura de tela mostrando setas de comprimento normal
  nos 4 cartões em árvore seguintes. `assets/js/organograma.js`, `assets/js/painel.js`. (7) **Tronco
  da lista lateral contínuo entre cartões**: o usuário reportou (12/12/2026, nova captura de tela)
  que todos os cartões marcados como `lateral` tinham "um espaço" nas linhas entre eles. Causa: o
  traço vertical central (tronco) que liga cartões laterais consecutivos era redesenhado a cada
  fileira com um novo comando SVG "moveto" partindo da borda inferior do cartão **anterior**
  (`box.bottom-origin.top+10`, usado pelo item 5 acima para a transição final lateral→árvore), em
  vez de continuar exatamente do ponto de ramificação (`cy-10`) onde o segmento anterior do tronco
  havia parado — como o tronco fica no espaço vazio entre as colunas alternadas (nunca atrás de um
  cartão), esse intervalo ficava **visivelmente em branco**, e não oculto. Corrigido fazendo cada
  fileira iniciar seu traço exatamente onde a fileira anterior parou (`cy-10` da fileira anterior),
  mantendo separado o cálculo do ponto de chegada da transição final lateral→árvore (item 5), que
  continua usando a borda inferior do **último** cartão lateral. Confirmado por inspeção direta das
  coordenadas do `<path>` (fim de um segmento = início exato do próximo) e por captura de tela
  mostrando o tronco como uma linha reta e contínua. Distância entre os cartões não muda — só o
  traço do tronco deixou de ter lacuna. `assets/js/organograma.js`, `assets/js/painel.js`. (8)
  **Lacuna na transição lista lateral → seção seguinte (fileira em árvore ou coluna empilhada)**: o
  usuário reportou (12/12/2026) que a linha que distribui os cartões "Chefia de Gabinete",
  "Subsecretaria de Gestão Corporativa", "Diretoria dos Conselhos..." e "Subsecretaria de
  Políticas..." não estava ligada à linha que vem da SSP, e que o mesmo acontecia com a linha que
  chega a "DCDE" (vinda de "Subsecretaria de Políticas e Planejamento Estratégico"). Causa: depois do
  laço que desenha a lista lateral (item 7 acima), o código reatribui `y=lastBottom` (borda inferior
  do último cartão lateral) **sem antes desenhar o trecho que liga esse ponto ao último ponto de
  ramificação desenhado** (`cy-10` do último cartão lateral) — resultado: um vão real e visível no
  tronco, sempre que um cartão com lista lateral também tem uma seção seguinte (fileira em árvore ou
  coluna empilhada), reproduzido tanto no cartão-raiz "SSP" quanto em "Subsecretaria de Políticas e
  Planejamento Estratégico". Corrigido desenhando esse trecho (`M${x} ${y} V${lastBottom}`) antes da
  reatribuição. Na mesma correção, também ajustado um erro de sinal na coluna empilhada
  (`organograma_children` aninhado 3 níveis, ex.: DCDE/DGIP): a fórmula do afastamento pré-curva
  (`bend`) encolhia para `+6` depois de uma lista lateral (mesmo ajuste do item 6), mas a curva
  seguinte subtrai 9px fixos (`bend-9`) — com `+6`, o resultado ficava **negativo em relação ao
  ponto de partida**, fazendo o traço desenhar 3px **para trás** em vez de descer; corrigido mantendo
  o afastamento fixo em `+14` nesse caso específico (a coluna empilhada — `.org-children` aninhado 3
  níveis, ex.: DCDE/DGIP — tem seu próprio `padding` CSS, não compartilha o orçamento apertado da
  fileira em árvore que motivou o encolhimento original). Confirmado por inspeção direta das
  coordenadas do `<path>` (os dois vãos fechados,
  sem mais segmentos "soltos") e por captura de tela da árvore completa expandida.
  `assets/js/organograma.js`, `assets/js/painel.js`.
- **RN-ORGANOGRAMA-011** `revogada` (12/12/2026, substituída por `RN-ORGANOGRAMA-021`/
  `RN-ORGANOGRAMA-022`: estrutura real de 87 cartões fornecida pelo usuário, que também devolveu
  Autarquia/Fundos/Grupos como quadros à parte) `E-ORGANOGRAMA`: Banco semeado com a estrutura institucional
  da SSP-SP (85 cartões, todos sob a raiz única "Secretaria da Segurança Pública"), a partir de uma
  imagem de organograma fornecida pelo usuário. Como a transcrição da imagem para texto foi manual
  (sem fonte em texto puro), nomes, siglas e vínculos de hierarquia **aguardam conferência do
  usuário** antes de poder ser tratados como dado confiável — podem conter erro de leitura. Ver
  pendência detalhada em `docs/Progresso.md` (entrada de 11/12/2026). Semeado apenas quando o
  Organograma está vazio (não sobrescreve cartões que o usuário já tenha criado/editado
  manualmente); `SEED_VERSION` 26→27. Os cartões-raiz de categoria "Autarquia"/"Fundos"/"Grupos",
  presentes na imagem original à parte da Secretaria (8 cartões ao todo, contando filhos), foram
  **removidos** do seed a pedido do usuário (`SEED_VERSION` 27→28, com upgrade que também remove
  esses cartões de bancos já semeados antes dessa mudança). O usuário já **confirmou** explicitamente
  a sigla de dois cartões, que deixam de ser transcrição pendente: "Diretoria de Gestão de Informações
  Policiais" → `DGIP` (`1.15.4`) e "Coordenadoria de Gestão da Informação" → `CGI` (`1.15.4.2`), com
  upgrade de backfill para bancos já semeados (`SEED_VERSION` 28→29). O restante da árvore continua
  `⚠ inferida`. A pedido do usuário, os 11 primeiros filhos diretos da Secretaria (1.1 a 1.11 —
  Ouvidoria da SSP, Secretaria Executiva, Unidade de Gestão da Integridade, Ouvidoria de Polícia do
  Estado de São Paulo, Assessoria de Inteligência, Assessoria Técnica de Gabinete, Assessoria de
  Direitos Humanos, Assessoria de Estudos e Pesquisa em Segurança Pública, CICC, Assessoria de
  Relações Internacionais e CISP-SP — todos sem filhos) nascem com modo de exibição `lateral`
  (`RN-ORGANOGRAMA-018`) em vez de `arvore`, com upgrade que reaplica o mesmo valor em bancos já
  semeados, mesmo que já tivessem `layout` definido (`SEED_VERSION` 30→31). Depois, a pedido do
  usuário, os 2 primeiros filhos da Subsecretaria de Políticas e Planejamento Estratégico (1.15.1
  "Assessoria Adjunta da Subsecretaria de Políticas e Planejamento Estratégico" e 1.15.2 "Divisão
  de Apoio Administrativo") entraram no mesmo tratamento `lateral` (`SEED_VERSION` 31→32); e o
  cartão `1.15.4` (sigla `DGIP`) foi **renomeado** de "Diretoria de Gestão de Informações
  Policiais" para "Diretoria de Gestão de Informações Projetos" — a sigla continua válida para o
  novo nome —, com upgrade que renomeia bancos já semeados com o texto antigo (mesmo
  `SEED_VERSION` 32). Depois, a pedido do usuário (15/12/2026), os cartões 1.15.1 e 1.15.2 **voltam
  ao modo `arvore`** — revogando, só para esses dois cartões, o tratamento `lateral` aplicado acima —,
  mantendo os 11 primeiros filhos da Secretaria (1.1-1.11) em `lateral`; `SEED_VERSION` 35→36, com
  upgrade que força `arvore` nesses dois cartões em bancos já semeados (mesma técnica de reaplicação
  incondicional usada para marcá-los `lateral`, já que é uma troca de conteúdo explícita, não
  preenchimento de campo vazio).
- **RN-ORGANOGRAMA-012** `confirmada`: Todo cartão tem um **ID em cascata** (ex.: `1.0`, `1.1`,
  `1.1.1`, `2.0`) calculado a partir da posição atual na árvore — nunca salvo no cartão, sempre
  recalculado a cada exibição a partir de `parent_id`/ordem entre irmãos, então reordenar ou mudar o
  "Cartão superior" de um cartão atualiza o ID de todo mundo afetado automaticamente, sem risco de
  ficar desatualizado. Regra de formação: cada cartão-raiz vira `N.0` (`N` = posição entre as
  raízes, 1-based); qualquer outro cartão encadeia a posição entre irmãos ao ID "base" do pai
  (removendo o sufixo `.0` quando o pai é raiz) — ex.: 1º filho do cartão raiz `1.0` é `1.1`; 1º
  filho deste é `1.1.1`. O ID aparece: (1) na lista de cartões cadastrados do painel, ao lado da
  alça de arrastar; (2) no campo "Cartão superior" do pop-up de criar/editar, antes do nome de cada
  cartão candidato a pai; (3) sozinho, sem sigla nem descrição, dentro de cada caixa da
  pré-visualização (`RN-ORGANOGRAMA-009`) — criado para a pré-visualização continuar legível mesmo
  com a árvore completa semeada (`RN-ORGANOGRAMA-021`, 87 cartões) e expandida por completo. Desde
  `RN-ORGANOGRAMA-025`, o cartão da pré-visualização passou a mostrar sigla/descrição (como o
  organograma público), então o ID em cascata some dali; continua aparecendo nos outros dois lugares
  (lista do painel e campo "Cartão superior").
- **RN-ORGANOGRAMA-013** `confirmada`: Todo cartão tem uma **cor** (`color`), escolhida no momento do
  cadastro/edição no painel, a partir de uma paleta **fixa de 15 cores suaves/pastel** (não é um
  seletor de cor livre) — garante contraste suficiente para texto preto em qualquer uma delas. No
  pop-up de criar/editar, a cor é uma **lista expansível** (`#organograma-color-toggle`): um
  controle fechado por padrão, do tamanho de um campo normal, mostrando um círculo com a cor atual
  mais o nome dela (ex.: "Cinza") e uma seta — clicar nele expande, logo abaixo, a lista de círculos
  clicáveis (um por cor da paleta); o círculo da cor atualmente selecionada fica com borda destacada
  e um "✓". Escolher uma cor na lista expandida **recolhe a lista de novo** automaticamente,
  atualizando o círculo/nome do controle fechado — fica aberta só enquanto o usuário está decidindo.
  Cartão novo nasce com a cor neutra (cinza) pré-selecionada até o usuário escolher outra. O backend
  valida `color` contra a
  paleta no `POST`/`PUT` — valor ausente ou fora da lista cai para a cor neutra, nunca rejeita o
  cadastro por causa da cor. A cor aparece: (1) na caixa da pré-visualização do painel, como fundo
  (substituindo o fundo neutro padrão); (2) nos cartões da página pública do organograma — desde
  `RN-ORGANOGRAMA-023`, não mais como fundo plano, e sim como as três cores (`color-mix()`) do
  cartão em pílula (acento, selo, texto do selo) — e, desde `RN-ORGANOGRAMA-025`, também nos cartões
  da pré-visualização do painel, que passou a usar o mesmo desenho em pílula. Para os cartões do seed de demonstração, a cor é
  atribuída automaticamente por uma classificação do início da descrição/cargo (ex.: toda
  "Diretoria..." recebe a mesma cor azul, toda "Divisão..." a mesma cor amarela, todo
  "Serviço"/"Serviços..." a mesma cor marrom, toda "Ouvidoria..." a mesma cor lilás, todo "Centro
  Integrado..." a mesma cor ciano etc.), reproduzindo a legenda de referência fornecida pelo
  usuário; cartões sem categoria reconhecida recebem a cor neutra. Bancos já semeados antes dessa
  mudança recebem a cor por upgrade (mesma classificação), sem sobrescrever cartão que o usuário já
  tenha editado manualmente com uma cor diferente (`SEED_VERSION` 28→29). No pop-up de criar/editar,
  um ícone "?" ao lado do rótulo "Cor do cartão" abre/fecha um painel com a legenda completa
  palavra-chave → cor (a mesma classificação usada no seed, acima), só como referência — não altera
  nem força a cor escolhida pelo usuário. Desde `RN-ORGANOGRAMA-030`, tanto a lista de cores quanto
  a legenda deixam de expandir **inline** dentro do próprio pop-up de cadastro/edição e passam a
  abrir como um **pop-up próprio**, empilhado por cima.
- **RN-ORGANOGRAMA-037** `E-ORGANOGRAMA-MEMBRO` `confirmada` (15/12/2026, a pedido do usuário): Nova
  tela "Membros do Organograma" (botão `#organograma-membros-open`, ao lado de "+ Novo cartão" no
  cabeçalho da view, `.view-heading-actions`), para cadastrar pessoas vinculadas a um cartão do
  organograma — diretório interno independente do próprio cartão (sigla/descrição continuam sendo a
  unidade/órgão; o membro é quem ocupa um cargo dentro dela).
  - **Campos**: Nome completo (obrigatório), Cargo/Função na SSP (obrigatório), Cargo/Função em
    outra instituição (opcional — ex.: "Major PM"), Ramal (opcional), E-mail corporativo (opcional,
    mesmo formato de `EMAIL_FORMAT` já usado nos demais e-mails do sistema). Cadastro exige **ao
    menos** nome + Cargo/Função na SSP, igual ao pedido original do usuário.
  - **Tela própria, não pop-up, para a escolha do local** (ajuste de 15/12/2026, a pedido do
    usuário — a versão original abria um `<dialog>` para essa etapa): clicar em "Membros do
    Organograma" navega para a view `#organograma-membros-view` (mesmo mecanismo de
    `showView`/sidebar das demais telas do painel, com um link "← Voltar para Organograma" no topo
    e o item "Organograma" do menu lateral mantido em destaque, por ser uma extensão dela), em vez
    de abrir um pop-up. Layout mestre-detalhe: à esquerda, **lista completa e sempre visível** de
    todos os cartões, em ordem de cascata (`organogramaCodeMap` só define a ordem de exibição — o ID
    em cascata **não aparece** no texto da lista, a pedido do usuário, 15/12/2026: mostra só
    `sigla — descrição`, mesmo texto de `organogramaQuadroLabel`, já usado nos quadros
    complementares), com um campo de busca que filtra a lista **conforme o usuário digita** (sem
    acento/caixa, mesmo `normalizeOrgListSearch` da busca do organograma) e uma contagem de membros
    já cadastrados ao lado de cada cartão que já tem algum. O campo de busca usa a mesma aparência
    de campo de busca já padronizada no restante do site (`.organograma-list-search`: campo branco
    com ícone de lupa à esquerda, borda e `border-radius` padrão — mesma classe do campo de busca da
    lista de cartões do Organograma e da busca pública de Avisos/Organograma), em vez de um `<input
    type="search">` sem estilo próprio. Clicar num cartão da lista o seleciona
    (`.is-selected`) e exibe, à direita, a lista de membros daquele cartão em **árvore recolhível**
    (Cargo/Função na SSP em destaque, Nome + Cargo/Função externo, Contato = e-mail · ramal, Ações —
    ver vínculo em cascata entre membros e a árvore recolhível em `RN-ORGANOGRAMA-038`) com "+ Novo
    membro" no cabeçalho — essa lista **é** a "breve visualização" pedida pelo usuário (mostra o
    Cargo/Função na SSP em destaque, por cartão selecionado; não é um diagrama visual com conectores
    como a árvore pública/preview dos cartões, decisão confirmada com o usuário em favor da opção
    mais simples). Sem cartão selecionado, a área
    de detalhe mostra um estado vazio convidando a escolher um cartão na lista; reabrir a tela sempre
    volta a esse estado vazio (escolha nova a cada entrada, sem seleção perdida de sessão anterior
    "grudando" sem contexto). Só o pop-up de **cadastro/edição de um membro** (formulário curto)
    continua sendo um `<dialog>` empilhado por cima, no mesmo padrão dos demais formulários do
    Organograma — a mudança pedida pelo usuário foi só na etapa de escolher o local, não no
    formulário em si.
  - **Busca da lista de cartões também pelo nome de um integrante** (16/12/2026, a pedido do
    usuário — "no campo de busca hoje busca por sigla e por descrição, incluir também a busca por
    nome do membro cadastrado"): o campo de busca da lista "locais" (à esquerda) passa a casar
    também com o nome de qualquer integrante já cadastrado naquele cartão, além de sigla/descrição —
    assim o administrador encontra o cartão certo digitando o nome de uma pessoa, sem precisar saber
    a sigla do setor dela de cor. Placeholder atualizado para "Buscar por sigla, descrição ou nome
    de um integrante...".
  - **Exclusão em cascata**: excluir um cartão do organograma (o próprio ou qualquer descendente,
    `RN-ORGANOGRAMA-006`) também exclui os membros vinculados a ele — nunca fica um membro órfão
    apontando para um cartão inexistente. O texto de confirmação de exclusão de cartão
    (`bindOrganogramaActions`) passa a informar também quantos membros serão excluídos junto, quando
    houver algum.
  - **Permissão**: usa a mesma permissão `organograma` dos demais recursos desta tela (não existe
    uma permissão própria para "Membros") e, como todo o módulo Organograma (`RN-ORGANOGRAMA-003`),
    **não participa da fila de validação do Master** — alterações se aplicam de imediato.
  - **Exibição pública: pendente.** O usuário confirmou que a lista de membros **também será exibida
    na página pública do organograma**, mas ainda está avaliando o formato (16/12/2026 em diante,
    verificar se já há decisão antes de implementar a parte pública). Até lá, `GET
    /api/organograma-membros` exige a permissão `organograma` mesmo para leitura (dado pessoal —
    nome, e-mail, ramal — sem formato de exibição pública definido), diferente de `GET
    /api/organograma`, que é público.
  - `assets/js/mock-backend.js` (entidade `organograma_membros`, `SEED_VERSION` 37, sem dado de seed
    — não há pessoa real informada pelo usuário para inventar), `painel.html`
    (`#organograma-membros-view`, `organograma-membro-dialog`), `assets/js/painel.js`,
    `assets/css/styles.css` (`.view-heading-actions`, `.organograma-membros-layout`,
    `.organograma-membros-locais`, `.organograma-membros-local-item`,
    `.organograma-membros-local-heading`, `.view-back-link`).
- **RN-ORGANOGRAMA-038** `E-ORGANOGRAMA-MEMBRO` `revogada` (18/12/2026, a pedido do usuário — "não
  teremos mais vínculos"; revogação registrada em `RN-ORGANOGRAMA-051`). Texto original, mantido só
  para histórico (15/12/2026, a pedido do usuário):
  Membros passam a poder ser **vinculados em cascata a outro membro** (`membro_pai_id`), formando uma
  hierarquia interna por cartão — mesmo padrão já usado pelos cartões do organograma (`parent_id`,
  `RN-ORGANOGRAMA-006`), aplicado desta vez à lista de pessoas de um cartão, não aos próprios
  cartões.
  - **Escopo do vínculo**: um membro só pode ter como "superior" **outro membro do mesmo
    cartão/local** (`organograma_item_id` igual) — nunca um membro de outro cartão. Cada cartão tem a
    sua própria árvore de membros, começando do zero.
  - **Seletor "Membro superior"** (campo opcional, seção "Hierarquia" do pop-up de cadastro/edição,
    logo depois de "E-mail corporativo"): mesmo padrão de busca por digitação do "Cartão superior"
    (`input`+`datalist`, mapa texto-exato→id recriado a cada abertura), listando só membros do cartão
    atualmente selecionado na tela, **excluindo** o próprio membro (edição) e todos os seus
    descendentes — impede tanto vincular um membro a si mesmo quanto fechar um laço (ex.: A é
    superior de B, não é possível tornar A subordinado de B). Validado também no backend
    (`organogramaMembroWouldCycle`, mesmo mecanismo de `organogramaWouldCycle` dos cartões), como
    defesa em profundidade. O texto de cada opção mostra só `"Cargo/Função na SSP — Nome"` — **sem o
    ID em cascata** (ajuste de 15/12/2026, a pedido do usuário: "nos membros cadastrados, não exibir
    o id"); o ID continua existindo e sendo usado só internamente, para ordenar a lista de opções e
    calcular a profundidade de cada membro, nunca aparece em texto visível.
  - **Lista de membros de um cartão em árvore recolhível, não tabela** (ajuste de 15/12/2026, a
    pedido do usuário: "exibir os membros vinculados, em forma de cascata, ao clicar expandi[r]"):
    reaproveita exatamente o mesmo padrão visual e de interação do cadastro de cartões do organograma
    (`.organograma-group`/`.organograma-node`/`.organograma-row`/`.organograma-toggle`/
    `.organograma-children`, função `organogramaMembroNodeHtml`) — todo membro que tem outros
    vinculados a ele **nasce recolhido** (um botão ▸/▾ aparece só quando há vinculados; clicar
    expande ou recolhe só os filhos diretos daquele membro, escondendo os netos juntos ao recolher,
    mesmo comportamento já estabelecido para os cartões). Reabrir a tela ou trocar de cartão
    selecionado sempre reinicia o estado de expandir/recolher (nada fica "lembrado" de uma visita
    anterior); um membro recém-vinculado nasce **expandido** na mesma sessão (mesma convenção já
    usada pelos cartões: o que acabou de ser criado fica visível, sem precisar clicar para achar).
  - **Exclusão em cascata entre membros**: excluir um membro que tem outros membros vinculados a ele
    exclui também esses vinculados (e os vinculados deles, recursivamente) — mesmo mecanismo das
    exclusões de cartão. O texto de confirmação passa a informar quantos membros serão excluídos
    junto, quando houver algum (mesmo padrão de `bindOrganogramaActions` para cartões). Continua
    existindo, sem alteração, a exclusão em cascata de `RN-ORGANOGRAMA-037` (excluir o cartão remove
    todos os seus membros, independentemente da hierarquia entre eles).
  - `assets/js/mock-backend.js` (`membro_pai_id` em `organograma_membros`, `SEED_VERSION` 38,
    `organogramaMembroWouldCycle`, `organogramaMembroDescendantIds`), `painel.html` (campo
    `organograma-membro-pai`, `#organograma-membros-table` deixou de ser uma `<table>`),
    `assets/js/painel.js` (`organogramaMembroCodeMap`, `organogramaMembroChildren`,
    `organogramaMembroDescendantIds`, `organogramaMembroNodeHtml`,
    `organogramaMembrosEnsureCollapsedInit`), `assets/css/styles.css` (reaproveita `.organograma-
    list`/`.organograma-group`/`.organograma-node`/`.organograma-row`/`.organograma-toggle`/
    `.organograma-children` já existentes, sem CSS novo).
- **RN-ORGANOGRAMA-039** `confirmada` (15/12/2026, a pedido do usuário — "na pagina publica do
  organograma, aqueles que estão cadastrado com o modo de visão lateral, não precisam ficar tão
  distante entre eles (os que estão do mesmo lado)"): ajusta `RN-ORGANOGRAMA-027`. Antes, os
  cartões `lateral` formavam **uma única sequência vertical** alternando lado esquerdo/direito — ou
  seja, dois cartões do mesmo lado sempre tinham um cartão do lado oposto entre eles no fluxo
  vertical, ficando mais distantes entre si do que o necessário. Como essa restrição estrutural
  fazia parte do texto já `confirmada` de `RN-ORGANOGRAMA-027`, a mudança foi parada e confirmada
  com o usuário antes de implementar (`AskUserQuestion`, duas opções: "duas colunas independentes"
  vs. "só reduzir o espaçamento atual") — escolhida a primeira.
  - **Cada lado agora empilha de forma independente**: `.org-lateral-public`/`.org-lateral-preview`
    passam a ser um grid CSS de 3 colunas (esquerda / vão central / direita) com `row-gap:16px`;
    cada `.org-lateral-public-row`/`.org-lateral-preview-row` recebe um `grid-row` explícito via
    `style` inline, calculado em JS por um contador **próprio de cada lado** (`lateralLeftRow`/
    `lateralRightRow` em `organogramaBranchHtml`/`organogramaPreviewBranchHtml`) — não mais um único
    índice compartilhado (`i`). Resultado: dois cartões consecutivos do mesmo lado ficam separados só
    pelo `row-gap` (antes, pela soma da altura do cartão do lado oposto mais dois `gap`s). A ordem de
    exibição (esquerda/direita alternado) continua a mesma de `RN-ORGANOGRAMA-019`; só a posição
    vertical final deixou de ser compartilhada entre os lados.
  - **Tronco único, bifurcando para os dois lados a cada linha** (ajuste no mesmo dia, a pedido do
    usuário, depois de ver o resultado da primeira versão — "todos devem estar ligados a mesma
    linha e não 3 linhas"; a primeira versão desenhava dois trilhos paralelos lado a lado, o que
    visualmente parecia "3 linhas" em vez de um tronco só): o desenhador de conectores em SVG
    (`drawOrganogramaLines`/`organogramaPreviewDrawLines`) percorre os cartões laterais em pares
    (esquerda, direita) — como a ordem no DOM alterna `side-left`/`side-right` e cada par de mesma
    posição cai na mesma `grid-row` (ver item anterior), o par sempre está à mesma altura. A cada
    par, o tronco desce reto pelo mesmo eixo `x` do cartão-pai e se bifurca **ao mesmo tempo** para
    os dois lados (curva + seta para a esquerda e curva + seta para a direita, a partir do mesmo
    ponto), depois volta a descer reto até o próximo par. O último par pode ter só o lado esquerdo
    (cartão sem par, quando o total de laterais é ímpar). Nunca há mais de uma linha vertical
    visível ao mesmo tempo — resultado visual equivalente ao tronco único de antes de
    `RN-ORGANOGRAMA-027`, só que agora bifurcando os dois lados por linha em vez de alternar um
    lado por linha.
  - Em telas estreitas (`max-width:720px`), a página pública mantém a degradação de
    `RN-ORGANOGRAMA-027` — a lista lateral some do modo grid (`display:block`) e os cartões empilham
    em coluna única, na ordem original de exibição.
  - Aplicado às duas superfícies (página pública e pré-visualização do painel), seguindo o mesmo
    precedente de `RN-ORGANOGRAMA-028` de manter as duas em sincronia, embora o pedido do usuário
    tenha mencionado só a página pública.
  - Arquivos: `assets/js/organograma.js`, `assets/js/painel.js`, `assets/css/styles.css`.
- **RN-ORGANOGRAMA-044** `confirmada` (15/12/2026, a pedido do usuário — "precisava que o visual
  fosse de zig zag, hoje quando visualizo, vejo que Secretaria executiva, esta na mesma linha que
  ouvidoria da secretaria segurança pública, precisava que o visual fosse de zig zag... uma escada"):
  substitui, só na forma de exibir a posição vertical, a parte de `RN-ORGANOGRAMA-039` em que pares
  esquerda/direita compartilhavam a mesma `grid-row` (mesma altura) — o usuário via isso como "dois
  cartões na mesma linha", não como um zigue-zague. Antes de implementar, como a mudança pedida
  contrariava o texto já `confirmada` de `RN-ORGANOGRAMA-039`, a conversa foi pausada e confirmada
  com o usuário (`AskUserQuestion`, três opções: "escada aceitando afastamento maior entre cartões do
  mesmo lado", "escada com passo menor" ou "manter como hoje") — escolhida a segunda.
  - **Cada cartão lateral ganha sua própria posição vertical** (um "degrau" por cartão, alternando
    lado a cada um), em vez de dois cartões (um de cada lado) dividindo a mesma linha. O lado ainda
    alterna na mesma ordem de exibição de `RN-ORGANOGRAMA-019`.
  - **Posição calculada em JS, não mais CSS Grid** (`layoutOrganogramaLateralRows`, nova função,
    duplicada em `assets/js/organograma.js`/`assets/js/painel.js` seguindo o mesmo padrão de
    duplicação já usado pelo resto do desenho de conectores): o passo entre um cartão e o próximo é
    metade da altura real do cartão anterior (lida via `offsetHeight`, variável conforme o texto)
    mais metade do espaçamento padrão de 16px. Resultado: dois cartões do **mesmo lado** (2 degraus)
    ficam ~altura+16px um do outro — **a mesma distância de antes desta regra**, satisfazendo o
    pedido de "passo menor"; cartões de **lados opostos** (1 degrau) ficam a metade dessa distância,
    sobrepondo-se parcialmente na vertical — inofensivo, pois estão em colunas diferentes
    (esquerda/direita), e é exatamente esse entrelaçamento que cria o efeito de escada/zigue-zague.
    Trocado porque uma trilha de CSS Grid de altura fixa não acompanha cartões de altura variável
    (texto mais longo) sem risco de sobrepor cartões do mesmo lado.
  - **Conector em SVG**: o tronco central desce em degraus, bifurcando para **um único lado** a cada
    cartão (antes bifurcava para os dois lados ao mesmo tempo, a cada par).
  - Em telas estreitas (`max-width:720px`), a degradação de `RN-ORGANOGRAMA-027`/`039` é preservada:
    volta ao empilhamento simples em coluna única, sem zigue-zague — `!important` no CSS neutraliza a
    posição/altura calculadas em JS para a tela larga.
  - Verificado via Playwright (1600×1400, página pública e pré-visualização do painel): distância
    entre cartões do mesmo lado medida em 104px antes e depois da mudança (idêntica); zero
    sobreposição entre cartões do mesmo lado; fallback mobile (390px) confirmado sem zigue-zague,
    empilhamento simples; zero erros de console nas três verificações.
  - Aplicado às duas superfícies (página pública e pré-visualização do painel), mesmo precedente de
    `RN-ORGANOGRAMA-028`/`039`.
  - Arquivos: `assets/js/organograma.js`, `assets/js/painel.js`, `assets/css/styles.css`.
  - **Correção (mesmo dia, a pedido do usuário — "o primeiro item cadastrado em modo lateral, deve
    ter um espaço maior do pai, pois ele esta muito colado")**: a troca para `position:absolute` nesta
    mesma regra, logo acima, quebrou silenciosamente o `padding-top:20px` que até então dava um
    respiro entre o cartão-pai e o primeiro cartão lateral — para um elemento com filhos
    `position:absolute`, `top:0` é relativo à borda do próprio container (padding não entra nessa
    conta), então o `padding-top` do container passou a não ter mais nenhum efeito, e o primeiro
    cartão lateral ficou colado (`gap:0`) no cartão-pai. Trocado `padding-top` por `margin-top:60px`
    (mesmo valor do `padding-top:60px` padrão de `.org-children`, para o respiro ficar igual ao de
    uma fileira em árvore comum) — `margin` no próprio container (`position:relative`, não abspos)
    funciona normalmente. Verificado via Playwright: gap de 60px na página pública e no fallback
    mobile, 43px (60px×0.72, mesmo `zoom` do canvas) na pré-visualização do painel; distância entre
    cartões do mesmo lado continua 104px (inalterada); zero erros de console.
- **RN-ORGANOGRAMA-045** `E-ORGANOGRAMA-MEMBRO` `confirmada` (16/12/2026, a pedido do usuário — spec
  detalhada de um pop-up de integrantes ao clicar num cartão do Organograma): resolve a pendência
  deixada em aberto por `RN-ORGANOGRAMA-037` ("exibição pública: pendente, formato a definir").
  - **Escopo confirmado com o usuário** (`AskUserQuestion`, pois a mudança de permissão abaixo
    contraria texto já `confirmada` de RN-037): só a **página pública** do Organograma
    (`organograma.html`) — não mexe na pré-visualização do painel nem nas telas administrativas de
    membros (`RN-ORGANOGRAMA-037`/`038`/`041`/`043`), que continuam exatamente como estavam.
  - **`GET /api/organograma-membros` passa a ser público** (sem `requirePermission`) — decisão
    explícita do usuário ("tornar público, pois é um protótipo"), com todos os campos (nome, cargo na
    SSP, cargo externo, ramal, e-mail corporativo). `POST`/`PUT`/`DELETE` continuam exigindo a
    permissão `organograma` — gestão (criar/editar/excluir membro) continua restrita ao painel
    administrativo, só a leitura pública mudou. **Risco aceito explicitamente pelo usuário**: nome,
    e-mail e ramal de pessoas reais já cadastradas (`RN-ORGANOGRAMA-042`) ficam visíveis a qualquer
    visitante do site sem login — adequado a um protótipo de demonstração, a reconsiderar caso o
    projeto evolua para um ambiente de produção real.
  - **Cartão com integrante(s) cadastrado(s)** (`organogramaNodeHtml`): fica clicável e focável por
    teclado (`tabindex`, `role="button"`, ativa também com Enter/Espaço), cursor `pointer`, destaque
    sutil de `hover`. **Sem selo de contagem no próprio cartão** (ícone de pessoas + número,
    `.org-members-badge`, removido em 17/12/2026 a pedido do usuário — "não exibir esse ícone de
    destaque"; classe CSS correspondente também removida de `styles.css` por ficar sem uso). O
    tooltip do cartão (`.org-node-tooltip`, `RN-ORGANOGRAMA-040`) **não** ganha texto extra sobre o
    pop-up (ajuste de 16/12/2026, a pedido do usuário — a versão original acrescentava "Clique para
    visualizar os integrantes do setor" numa segunda linha; removido, tooltip volta a mostrar só
    sigla/descrição, igual a qualquer outro cartão). Cartão sem nenhum integrante não muda em nada
    (sem cursor, sem pop-up, todas as demais funcionalidades preservadas).
  - **Conflito de área de clique resolvido**: cartão com filhos no organograma já usa o cartão
    inteiro como botão de expandir/recolher (`.org-toggle{inset:0}`), o que tomaria toda a área de
    clique de um cartão que também tenha integrantes. Resolvido só para essa combinação: a área
    clicável do toggle encolhe para o círculo +/- já visível (mesma posição/tamanho do indicador
    visual), liberando o resto do cartão para abrir o pop-up — o toggle continua funcionando
    normalmente, só não cobre mais o cartão inteiro. Cartão com filhos e sem integrantes não muda.
  - **Painel de integrantes** (`#org-members-panel`, painel flutuante fixo no desktop — lado direito,
    ~480px, ~85vh, só o corpo rola —, bottom sheet no mobile a partir de 720px de largura, sem
    bloquear a interação com o restante do organograma — sem *backdrop*, permitindo selecionar outro
    cartão com o painel já aberto): cabeçalho com gradiente institucional fixo (não o tema de cor do
    admin — ver nota de contraste abaixo), sigla/descrição do setor e botão fechar — **sem** o selo de
    contagem de integrantes no cabeçalho (ajuste de 16/12/2026, a pedido do usuário: "não exibir o
    destaque de quantos integrantes tem cadastrado"; a contagem continua só no selo do próprio cartão
    do organograma e no título "Equipe do setor (N)" do corpo do painel, que não é um "destaque"
    chamativo). Corpo com um cartão por integrante — **avatar com ícone genérico de pessoa**, não
    iniciais do nome (ajuste de 16/12/2026, a pedido do usuário), cargo externo acima do nome com
    ícone, nome em destaque, cargo na SSP abaixo; ramal (sem botão de copiar, a pedido do usuário) em
    cima e e-mail (com botão de copiar) embaixo, exibido **por inteiro**, sem truncar — quebra linha
    dentro do cartão em vez de cortar com reticências (ajuste de 16/12/2026, a pedido do usuário);
    campos ausentes mostram "Não informado" sem ação de cópia (texto revogado em 18/12/2026 por
    `RN-ORGANOGRAMA-048` — campo ausente passa a ocultar a linha inteira). Campo de busca (nome, cargo SSP, cargo
    externo, ramal, e-mail, sem acento/maiúscula) só aparece quando o setor tem mais de 5
    integrantes, com contagem de resultados e mensagem "Nenhum integrante encontrado" quando a busca
    não casa com nada; rodapé fixo ("Diretório institucional" + botão "Fechar").
  - **Ordem dos integrantes** (`orgMembersSortFlat`, revertido para ordem plana em 18/12/2026 por
    `RN-ORGANOGRAMA-051` — texto original abaixo mantido só para histórico): respeitava a hierarquia
    em cascata já cadastrada (`membro_pai_id`,
    `RN-ORGANOGRAMA-038`) — ajuste de 16/12/2026, a pedido do usuário ("como os integrantes são
    cadastrados em forma de cascata... exibir respeitando essa hierarquia, mostre os pais, depois os
    filhos"), revogando **só para este pop-up** a decisão anterior de lista alfabética simples (sem
    hierarquia), que havia seguido o precedente da tela "Lista" do painel (`RN-ORGANOGRAMA-043`) — a
    tela "Lista" continua alfabética simples, sem alteração. `orgMembersSortHierarchical` (nova
    função) percorre a árvore de cada cartão em profundidade (pai antes dos próprios filhos,
    recursivamente); entre irmãos do mesmo nível (mesmo cartão + mesmo `membro_pai_id`), o critério é
    o campo `display_order` (ordem manual definida no cadastro administrativo — ver atualização
    abaixo, 16/12/2026), com empate alfabético (`localeCompare` pt-BR) só quando nenhum dos dois tem
    o campo (dado anterior a ele existir) — **só a ordem** muda com o nível; o cartão de cada
    integrante é sempre do mesmo tamanho e cor,
    independentemente da profundidade (ajuste de 16/12/2026, a pedido do usuário: "os cartões podem
    ser padronizados, tamanho cor" — revoga a indentação visual/acento de borda por nível
    inicialmente implementados junto com esta mesma regra), sem botão de expandir/recolher (lista
    sempre expandida, diferente da árvore interativa do painel). Um membro
    cujo `membro_pai_id` apontar para um id fora do próprio cartão — não deveria acontecer, dado o
    escopo do vínculo em `RN-ORGANOGRAMA-038` — vira raiz em vez de desaparecer da lista, por
    segurança. A busca continua filtrando a lista plana, sem reconstruir a hierarquia dos resultados.
    **A partir de `RN-ORGANOGRAMA-051`**: sem `membro_pai_id`, a ordem volta a ser só por
    `display_order` por cartão (com empate alfabético), igual à tela "Lista" — `orgMembersSortFlat`
    substitui `orgMembersSortHierarchical`.
  - **Fecha** no botão X do cabeçalho, no botão "Fechar" do rodapé ou na tecla ESC, devolvendo o foco
    ao cartão que abriu o pop-up. **Clicar em outro cartão com integrantes atualiza o painel já
    aberto**, sem fechar e reabrir, trocando o destaque (`.is-members-active`) do cartão anterior para
    o novo. Zoom, posição de rolagem e cartões expandidos/recolhidos do organograma são preservados
    (o pop-up não re-renderiza a árvore).
  - **Nota de contraste de tema** (revista em 16/12/2026, a pedido do usuário — "no pop up, que
    aparece as informações da equipe do setor, deve seguir as cores do perfil que esta ativo"):
    revoga o gradiente institucional fixo descrito anteriormente nesta nota. O cabeçalho
    (`.org-members-header`) agora segue o perfil visual ativo: fundo
    `linear-gradient(135deg,var(--navy),color-mix(in srgb,var(--navy) 80%,black))` — os dois pontos
    do gradiente derivam de `var(--navy)` (mistura com preto), **não** de `var(--navy)`/`var(--blue-2)`
    misturados entre si, evitando reintroduzir o problema original: um perfil com `color_secondary`
    quase branco (ex. "Governo Tarcísio", `docs/DESIGN-SYSTEM.md`) deixaria metade do cabeçalho clara
    se o segundo ponto do gradiente viesse de `--blue-2`. Texto/ícone usam `var(--on-primary)` — a
    cor de contraste que `theme.js` já calcula para `--navy` —, garantindo legibilidade em qualquer
    perfil. Elementos translúcidos do cabeçalho (fundo do ícone, fundo/hover do botão fechar,
    legenda "UNIDADE ORGANIZACIONAL", descrição do cartão) usam `color-mix(in srgb,var(--on-primary)
    N%,transparent)` em vez de `rgba(255,255,255,...)`/cores fixas, para acompanhar a mesma cor de
    contraste. O restante do pop-up (avatar, botão "Fechar" do rodapé) continua como antes: fundo
    `var(--blue-2)` com texto/ícone `var(--on-secondary)`; o `hover` do botão "Fechar" do rodapé usa
    `var(--secondary-hover)`/`var(--on-secondary-hover)` (corrigido em 17/12/2026 — antes usava
    `var(--navy)` no fundo sem trocar a cor do texto, o mesmo par usado no `hover` de
    `.button-secondary`, de contraste calculado para `color_primary`; como o texto normal do botão é
    `var(--on-secondary)` — contraste calculado para `color_secondary` — um perfil em que as duas
    cores exigem texto de contraste oposto deixava o texto ilegível sobre o fundo no `hover`; agora
    usa o par `--secondary-hover`/`--on-secondary-hover`, mesmo usado em `.button-primary:hover`, que
    mantém o par fundo/texto coerente com o estado normal do botão). Verificado via
    Playwright trocando o perfil ativo entre "Governo Tarcísio" (`color_primary` preto → cabeçalho
    preto, texto branco) e "Paleta Padrão" (`color_primary` `#0b2d48` → cabeçalho azul-marinho igual
    ao gradiente fixo anterior, por coincidência de valor), confirmando que o cabeçalho muda com o
    perfil e o texto permanece legível nos dois casos.
  - **Acessibilidade**: navegação por teclado (cartão e botões focáveis, indicador visível de foco),
    `aria-label`/`role="dialog"` no painel, fechamento por ESC com retorno de foco, não depende só de
    cor para indicar que um cartão tem integrantes (ícone + número).
  - Verificado via Playwright: cartão do CGI (5 integrantes semeados por `RN-ORGANOGRAMA-042`) abre o
    painel com os dados corretos, na ordem hierárquica esperada (Paulo Fernando Silva Ricca no topo,
    Mara Pires e Marcelo Tamashiro indentados como seus subordinados, Marcelo Peixoto Azevedo e Paulo
    Henrique Machado indentados mais ainda como subordinados de Marcelo Tamashiro); cartão sem
    integrante não abre nada; clique no botão de expandir/recolher do mesmo cartão não abre o pop-up;
    Enter/Espaço no teclado abrem o pop-up; ESC fecha e devolve o foco; cópia de e-mail testada via
    `navigator.clipboard` (sem botão de copiar no ramal); campo de busca simulado com 6 integrantes
    (acima do limite de 5) filtra a cada tecla digitada e mostra a mensagem de "nenhum encontrado";
    campos vazios (ramal/e-mail/cargo externo) mostram "Não informado"; avatar exibe o ícone de
    pessoa (não mais iniciais); e-mail exibido por inteiro, sem truncar; selo de contagem não aparece
    mais no cabeçalho do painel; bottom sheet mobile confirmado ocupando a largura e a altura
    inferior da tela; zero erros de console em todas as verificações.
  - Arquivos: `assets/js/mock-backend.js` (permissão do `GET`), `assets/js/organograma.js` (fetch,
    selo, pop-up), `organograma.html` (`#org-members-panel`), `assets/css/styles.css`.
- **RN-ORGANOGRAMA-048** `confirmada` (18/12/2026, a pedido do usuário — "quando no cadastro de um
  membro, não foi incluído alguma informação, na página pública, não exibir a informação de não
  informado"): ajusta `RN-ORGANOGRAMA-045`. No cartão de integrante do painel público
  (`#org-members-panel`), um campo não preenchido no cadastro deixa de mostrar o texto "Não
  informado" — a linha inteira do campo some do cartão, em vez de aparecer vazia com um rótulo
  "Não informado" (revoga, só nesta tela, o texto correspondente de `RN-ORGANOGRAMA-045`). Vale
  para os quatro campos opcionais do membro: cargo externo (badge acima do nome), cargo na SSP,
  ramal e e-mail institucional. Se nenhum dos dois campos de contato (ramal/e-mail) estiver
  preenchido, o bloco de contato inteiro (com a borda superior divisória) também não aparece, para
  não sobrar uma área vazia com borda e sem conteúdo. Cadastro administrativo de membros
  (`RN-ORGANOGRAMA-037`/`038`/`041`/`043`) não muda — a mudança é só na exibição pública.
  - Arquivos: `assets/js/organograma.js` (`orgMemberContactItemHtml`, `orgMemberCardHtml`),
    `assets/css/styles.css` (remove `.org-member-cargo-externo.is-empty` e
    `.org-member-contact-item.is-empty`, sem uso após a mudança).
- **RN-ORGANOGRAMA-049** `confirmada` (18/12/2026, a pedido do usuário — "dentro do cadastro de
  membros do organograma, possibilitar mover um membro de um setor para o outro, sem necessidade de
  excluir de um setor e incluir em outro"): ajusta `RN-ORGANOGRAMA-037`. O campo "Cartão/Setor" do
  pop-up de cadastro/edição de membro — que, antes desta regra, só aparecia quando o pop-up era
  aberto a partir da tela "Lista" (`RN-ORGANOGRAMA-043`), ficando oculto e travado no cartão já
  selecionado quando aberto a partir da tela mestre-detalhe "Membros do Organograma"
  (`RN-ORGANOGRAMA-037`) — passa a aparecer **também** ao editar um membro já existente a partir da
  mestre-detalhe, permitindo trocar o cartão/setor do membro diretamente no próprio cadastro, em vez
  de excluir o membro de um cartão e recriá-lo do zero em outro.
  - **Escopo da mudança**: só ao **editar** um membro já existente. Ao **criar** um membro novo a
    partir da mestre-detalhe, o campo continua oculto e preenchido automaticamente pelo cartão já
    selecionado na tela (atalho mantido — criar um membro já pressupõe que o cartão certo está
    selecionado). A tela "Lista" não muda em nada — já mostrava o campo em criação e edição, por não
    ter um cartão de contexto.
  - **Reaproveita inteiramente a lógica já existente** da tela "Lista" para trocar de cartão
    (`RN-ORGANOGRAMA-038`: ao mudar o "Cartão/Setor", a lista de "Membro superior" é recalculada
    para o novo cartão e a escolha anterior é descartada, já que um membro só pode ter como
    superior outro membro do mesmo cartão) e do backend (`PUT /api/organograma-membros/:id`: ao
    mudar de cartão e/ou de superior, o membro vai para o fim do novo grupo de irmãos, mesmo
    `display_order` já usado na criação) — nenhuma mudança de modelo de dados ou de validação, só a
    tela mestre-detalhe passa a expor um campo que já existia e já funcionava a partir da Lista.
  - Nova variável `organogramaMembroSetorEditable` (`assets/js/painel.js`), substitui o uso de
    `organogramaMembroDialogFromList` como condição de exibir/validar o campo "Cartão/Setor" —
    `organogramaMembroSetorEditable = organogramaMembroDialogFromList || !!membro` (editável quando
    vem da Lista **ou** quando é edição de um membro já existente, de qualquer tela).
  - Mover um membro para outro cartão pela mestre-detalhe faz com que ele deixe de aparecer na
    lista do cartão de origem (continua selecionado na tela) assim que o diálogo fecha — mesmo
    comportamento já esperado ao mudar de cartão pela Lista, só que visível de imediato por já
    estar olhando para o cartão de origem.
  - Arquivos: `assets/js/painel.js` (`openOrganogramaMembro`, listener de `#organograma-membro-setor`,
    `onsubmit` de `#organograma-membro-form`).
- **RN-ORGANOGRAMA-050** `revogada` (18/12/2026, a pedido do usuário — "não teremos mais vínculos";
  revogação registrada em `RN-ORGANOGRAMA-051`, no mesmo dia em que esta regra foi criada). Texto
  original, mantido só para histórico: dois ajustes no cadastro de
  membro, ambos em `#organograma-membro-dialog`.
  - **(1) Confirmação ao mover um membro com vínculos para outro cartão** (ajusta
    `RN-ORGANOGRAMA-049`, a pedido do usuário — "quando for mover um membro de setor e ele possuir
    filhos, o usuário deve ser avisado que ele possui membros vinculados, se deseja mover também
    esses membros"): ao salvar a edição de um membro que (a) já tem ao menos um vínculo
    (`membro_pai_id` de outro membro apontando para ele, em qualquer profundidade) e (b) teve o
    "Cartão/Setor" alterado nesta edição, o salvamento é interrompido por uma confirmação (mesmo
    `confirmAction` padrão do site, Sim/Não) informando quantos vínculos existem ao todo (contando
    toda a cadeia abaixo dele) e perguntando se devem acompanhar a mudança de cartão.
    - **"Sim" (mover todos)**: a árvore inteira — o próprio membro e todos os descendentes, em
      qualquer profundidade — muda de cartão/setor junto, mantendo os vínculos internos intactos
      (`membro_pai_id` de cada descendente não muda, só o `organograma_item_id`). As chamadas ao
      backend seguem a ordem "pai antes do filho" (`organogramaMembroOrderedDescendants`, busca em
      largura a partir do membro), já que o backend valida que "Membro superior" pertence ao mesmo
      cartão do filho — se um filho fosse salvo antes do próprio pai ter mudado de cartão, a
      validação falharia.
    - **"Não" (mover só este)**: só o membro editado muda de cartão. Seus **filhos diretos** perdem o
      superior (`membro_pai_id` vira `null`, deixado como raiz no cartão **antigo**) — exatamente o
      pedido do usuário ("os filhos ficam sem o pai"). Vínculos mais abaixo na cadeia (netos em
      diante) **não são tocados**: continuam apontando para o próprio pai deles (um filho direto do
      membro movido), que não mudou de lugar nem de vínculo.
    - Sem vínculo nenhum (nem direto nem indireto), ou sem troca de Cartão/Setor nesta edição: a
      confirmação não aparece, comportamento idêntico ao de antes desta regra.
  - **(2) "Membros subordinados" — incluir um membro como pai de vários de uma vez** (a pedido do
    usuário — "possibilitar incluir ele como filho de um ou pai de muitos"): o único "Membro
    superior" (`RN-ORGANOGRAMA-038`, continua existindo sem mudança — filho de um) ganha um campo
    irmão, "Membros subordinados", lista de checkboxes com os demais membros do mesmo cartão/setor
    (escopo igual ao de "Membro superior"), para marcar de uma vez vários membros **já existentes**
    que devem passar a ter **este** membro (o que está sendo criado ou editado) como superior.
    - **Candidatos excluídos**: o próprio membro (edição) e seus **ancestrais** — o "Membro superior"
      escolhido nesta mesma sessão do diálogo e os ancestrais dele —, nunca os descendentes (que são
      candidatos normais, sentido oposto do seletor "Membro superior", que exclui descendentes).
      Marcar um ancestral como subordinado fecharia um laço (o membro viraria, ao mesmo tempo,
      ancestral e descendente de si mesmo); recalculado a cada troca de "Cartão/Setor" **ou** de
      "Membro superior" durante a edição, nunca só na abertura do diálogo.
    - **Pré-marca quem já é filho direto** dele hoje, no mesmo cartão (consulta normal ao abrir o
      diálogo); desmarcar remove o vínculo ao salvar (`membro_pai_id` vira `null`, candidato
      permanece no mesmo cartão).
    - **Reatribuição automática**: marcar alguém que já tem outro superior move esse vínculo para o
      membro atual (decisão confirmada com o usuário via `AskUserQuestion`, em vez de bloquear a
      seleção de quem já está vinculado a outra pessoa) — mesmo princípio de "mover" já usado no
      item (1), sem precisar editar o outro membro à parte.
    - **Criar um membro novo também suporta esta lista** (decisão confirmada com o usuário): como o
      `id` do novo membro só existe depois do `POST`, o endpoint passou a devolver `id` no corpo da
      resposta (`docs/API.md`, aditivo) para a reatribuição dos subordinados marcados acontecer na
      mesma operação de salvar.
  - Nenhuma mudança de modelo de dados (mesmos campos `organograma_item_id`/`membro_pai_id` já
    existentes) nem de validação de backend — reaproveita inteiramente `PUT
    /api/organograma-membros/:id` (recálculo de `display_order` ao mudar de grupo de irmãos,
    `RN-ORGANOGRAMA-042`) e a defesa em profundidade contra laço já existente
    (`organogramaMembroWouldCycle`), chamada uma vez por membro reatribuído.
  - Arquivos: `assets/js/painel.js` (`organogramaMembroAncestorIds`,
    `organogramaMembroOrderedDescendants`, `populateOrganogramaMembroFilhosOptions`,
    `organogramaMembroCurrentScopeItemId`, `organogramaMembroReassignBody`, `onsubmit` de
    `#organograma-membro-form`), `assets/js/mock-backend.js` (`id` no retorno do `POST
    /api/organograma-membros`), `painel.html` (`#organograma-membro-filhos-row`), `assets/css/
    styles.css` (`.organograma-membro-filhos-list`, reaproveita `.check-row` já existente para cada
    item). Validado por teste de lógica isolado em Node (descendentes/ancestrais/ordem de mover/
    exclusão de candidatos, sem navegador disponível nesta sessão) — recomenda-se conferência manual
    (mover um membro com filhos e netos escolhendo as duas opções; marcar/desmarcar "Membros
    subordinados" criando e editando) na próxima sessão com acesso a browser.
- **RN-ORGANOGRAMA-051** `E-ORGANOGRAMA-MEMBRO` `confirmada` (18/12/2026, a pedido do usuário —
  "analise o cadastro de membros, vamos deixar apenas Nome completo, Cargo/Função na ssp, Cargo/
  Função externo, Ramal e Email corporativo. Não teremos mais vínculos. Manteremos a possibilidade
  de arrastar e definir a posição que irá aparecer. Manteremos também a possibilidade de alterar o
  membro de setor"): simplifica o cadastro de membro do Organograma, removendo por completo o
  conceito de vínculo/hierarquia **entre membros** (campo `membro_pai_id`) introduzido por
  `RN-ORGANOGRAMA-038` e estendido por `RN-ORGANOGRAMA-050` — ambas revogadas nesta data, pelo mesmo
  motivo. **Não afeta** a hierarquia própria dos **cartões** do organograma (`parent_id` em
  `organograma_items`, `RN-ORGANOGRAMA-006`), que é uma entidade diferente e continua existindo sem
  qualquer mudança.
  - **Campos do membro voltam a ser só os 5 originais** de `RN-ORGANOGRAMA-037`: Nome completo,
    Cargo/Função na SSP, Cargo/Função externo, Ramal, E-mail corporativo. Removidos do pop-up de
    cadastro/edição (`#organograma-membro-dialog`): o campo "Membro superior" (`RN-ORGANOGRAMA-038`)
    e a lista de checkboxes "Membros subordinados" (`RN-ORGANOGRAMA-050`), incluindo a seção
    "Hierarquia" que os agrupava.
  - **Removida a confirmação de "mover com vínculos"** (`RN-ORGANOGRAMA-050`, item 1): mudar o
    Cartão/Setor de um membro (`RN-ORGANOGRAMA-049`, que continua existindo sem alteração) não pede
    mais confirmação nem move/orfaniza ninguém — não há mais filhos/vínculos para considerar.
  - **Removida a exclusão em cascata entre membros** (`RN-ORGANOGRAMA-038`): excluir um membro exclui
    só ele mesmo. Continua existindo, sem alteração, a exclusão em cascata de `RN-ORGANOGRAMA-037`
    (excluir um **cartão** remove os membros vinculados a ele).
  - **Lista de membros de um cartão volta a ser plana**, não mais árvore recolhível: todo membro de
    um cartão é "irmão" de todos os demais, ordenados só por `display_order` (ver abaixo). Removido
    o recolher/expandir (`organogramaMembrosEnsureCollapsedInit` e relacionados).
  - **Arrastar-e-soltar (`RN-ORGANOGRAMA-041`) e `display_order` (`RN-ORGANOGRAMA-042`) são
    mantidos**, só com o escopo do grupo de irmãos simplificado: antes, "mesmo cartão + mesmo
    `membro_pai_id`" (podendo haver vários grupos de irmãos dentro do mesmo cartão, um por nível);
    agora, só "mesmo cartão" — um único grupo por cartão, já que não há mais níveis. Endpoint `PUT
    /api/organograma-membros/reorder` ajustado para não receber/considerar mais
    `organograma_item_id` de filho algum (`docs/API.md`).
  - **Pop-up público de integrantes (`RN-ORGANOGRAMA-045`)**: a ordenação hierárquica
    (`orgMembersSortHierarchical`, pai antes dos filhos) é revertida para ordenação plana por
    `display_order` (`orgMembersSortFlat`), igual à tela "Lista" (`RN-ORGANOGRAMA-043`) — que nunca
    teve hierarquia e não muda nesta regra.
  - **Migração de dados** (`assets/js/mock-backend.js`, `SEED_VERSION` 44→45): para não "embaralhar"
    a ordem já exibida de quem já tinha membros cadastrados com vínculo, a migração primeiro achata a
    árvore de cada cartão em ordem de profundidade (pai antes dos próprios filhos, por
    `display_order` entre irmãos do mesmo nível como critério de desempate) atribuindo um novo
    `display_order` sequencial por cartão, e só então remove o campo `membro_pai_id` de todos os
    membros. Um cartão sem nenhum vínculo cadastrado (a maioria dos casos) mantém exatamente a mesma
    ordem de antes. Executa incondicionalmente para bancos novos e já existentes. As funções de seed
    histórico (`DEMO_ORGANOGRAMA_MEMBROS_SEED`/`buildDemoOrganogramaMembros`, upgrades de
    `SEED_VERSION` 37→44) **não foram reescritas** — continuam construindo `membro_pai_id`
    internamente durante a migração; a nova etapa de achatamento, ao rodar por último, neutraliza o
    campo de qualquer forma, tornando reescrever o histórico desnecessário e mais arriscado que
    simplificar no fim da cadeia.
  - **Funções/campos removidos**: `assets/js/painel.js` (`organogramaMembroChildren`,
    `organogramaMembroCodeMap`, `organogramaMembroDescendantIds`, `organogramaMembroAncestorIds`,
    `organogramaMembroOrderedDescendants`, `organogramaMembroOptionText`,
    `organogramaMembrosCollapsed`, `organogramaMembrosEnsureCollapsedInit`,
    `organogramaMembroPaiTextToId`, `populateOrganogramaMembroPaiOptions`,
    `populateOrganogramaMembroFilhosOptions`, `organogramaMembroCurrentScopeItemId`,
    `organogramaMembroReassignBody`), `assets/js/mock-backend.js` (`organogramaMembroWouldCycle`,
    `organogramaMembroDescendantIds`, `membro_pai_id` em `organograma_membros`, `id` no retorno do
    `POST /api/organograma-membros`), `assets/js/organograma.js` (`orgMembersSortHierarchical`,
    substituída por `orgMembersSortFlat`), `painel.html` (`#organograma-membro-pai`,
    `#organograma-membro-pai-options`, `#organograma-membro-filhos-row`,
    `#organograma-membro-filhos-list`), `assets/css/styles.css` (`.organograma-membro-filhos-list`).
  - Validado via `node --check` nos três arquivos JS alterados e verificação de lógica isolada em
    Node da migração de achatamento (árvore sintética reproduzindo o cartão CGI real, confirmando
    ordem DFS pai-antes-dos-filhos); sem navegador disponível nesta sessão — recomenda-se
    conferência manual (abrir/editar/criar/excluir membro, arrastar para reordenar, mover de setor,
    conferir pop-up público) na próxima sessão com acesso a browser.
- **RN-ORGANOGRAMA-052** `confirmada` (18/12/2026, a pedido do usuário — lista de 92 cartões/quadros
  com sigla, enviada para comparação com o cadastro atual): preenchidas 21 siglas que estavam vazias
  em `DEMO_ORGANOGRAMA_SEED`/`DEMO_ORGANOGRAMA_QUADROS_SEED` — Unidade de Gestão da Integridade
  (UGI), Assessoria Técnica de Gabinete (ATG), Assessoria de Estudo e Pesquisa em Segurança Pública
  (ASSESP), Consultoria Jurídica (CJ), Subsecretaria de Gestão Corporativa (SGC), Assessoria Adjunta
  da Subsecretaria de Gestão Corporativa (AASGC), Diretoria de Recursos Humanos (DRH), Diretoria de
  Relações Governamentais e Parlamentares (DRGP), Diretoria Técnico Policial (DTP), Diretoria dos
  Conselhos Comunitários de Segurança (DCONSEG), Subsecretaria de Políticas e Planejamento
  Estratégico (SPPE), Assessoria Adjunta da Subsecretaria de Políticas e Planejamento Estratégico
  (AASPPE), Coordenadoria de Consolidação de Dados Criminais (CCDC), Coordenadoria de Divulgação de
  Transparência de Dados (CDTD), Coordenadoria de Monitoramento e Avaliação de Políticas (CMAP),
  Coordenadoria de Gestão de Projetos e Processos (CGPP), Diretoria de Formulação e Implementação de
  Políticas de Segurança Pública (DFIPSP), Coordenadoria de Identificação e Análise de Problemas
  Criminais (CIAPC), Coordenadoria de Formulação de Políticas de Segurança Pública (CFPSP),
  Coordenadoria de Implementação de Políticas de Segurança Pública (CIPSP) e, no quadro complementar
  "Autarquia", Caixa Beneficente da Polícia Militar (CBPMESP). Ajusta `RN-ORGANOGRAMA-006` (entidade
  cartão, campo `sigla`), sem mudar o modelo de dados nem a validação — campo já existia e já era
  opcional.
  - **Conferência prévia obrigatória**: a lista enviada foi comparada item a item, na mesma ordem, com
    os 92 cartões/quadros já cadastrados (87 da árvore principal + 5 dos quadros complementares,
    `RN-ORGANOGRAMA-006`/`035`), via script Node descartável — nenhuma sigla já cadastrada divergia da
    enviada (zero conflitos) e nenhum item da lista ficou sem correspondência no cadastro (zero itens
    novos). Antes de implementar, uma divergência de texto foi reportada ao usuário e confirmada por
    `AskUserQuestion`: o cartão "Coordenadoria de Gestão Técnico-administrativa e Demandas Municipais
    e Parlamentares" estava cadastrado com um travessão indevido ("Demandas **–** Municipais") — não
    presente na lista enviada, nem no texto oficial da Lei 17.211/2019 que criou a estrutura. O usuário
    confirmou remover o travessão (opção recomendada); corrigido nesta mesma regra.
  - **Migração** (`SEED_VERSION` 45→46, `assets/js/mock-backend.js`): estende o mapa
    `ORGANOGRAMA_SIGLA_UPGRADES` já existente (mesmo padrão de DGIP/CGI/DCDE, `RN-ORGANOGRAMA-010`
    e correções pontuais anteriores) com as 21 siglas acima, mais um novo
    `ORGANOGRAMA_QUADROS_SIGLA_UPGRADES` (CBPMESP) e uma renomeação pontual de descrição (travessão) —
    todos casados por `descricao` exata e aplicados só quando o campo ainda está no valor antigo/vazio,
    nunca sobrescrevendo edição manual do visitante.
  - Validado por `node --check` (sintaxe) e por script Node descartável que recarrega
    `DEMO_ORGANOGRAMA_SEED`/`DEMO_ORGANOGRAMA_QUADROS_SEED` do próprio arquivo e confirma: 31 itens com
    sigla (10 já existentes + 21 novos) e 61 sem sigla (itens que não vieram com sigla na lista
    enviada, mantidos vazios); zero ocorrência do caractere de travessão nas descrições; simulação
    isolada do novo bloco de migração contra um banco "antigo" sintético confirma preenchimento
    correto e preservação de sigla/descrição já editada manualmente.
  - Arquivos: `assets/js/mock-backend.js` (`DEMO_ORGANOGRAMA_SEED`, `DEMO_ORGANOGRAMA_QUADROS_SEED`,
    `ORGANOGRAMA_SIGLA_UPGRADES`, `ORGANOGRAMA_QUADROS_SIGLA_UPGRADES`, `SEED_VERSION`).
- **RN-ORGANOGRAMA-040** `confirmada` (15/12/2026, a pedido do usuário — "no organograma, ao passar
  o mouse sobre o cartão, é exibido o texto completo, melhore esse local que aparece o texto, deixe
  mais moderno, mais bonito"): troca o tooltip nativo do navegador (`title`, ver
  `RN-ORGANOGRAMA-015`) de cada cartão (`.org-node`) por um balão próprio (`.org-node-tooltip`), no
  mesmo padrão visual já usado pelo tooltip do ícone de informação do topo da página
  (`.organograma-info-tooltip`): fundo escuro (`#1a2733`), texto branco, cantos arredondados,
  sombra, seta apontando para o cartão, aparece com transição suave ao passar o mouse
  (`:hover`) ou focar via teclado (`:focus-within`, acessível) num elemento dentro do cartão. O
  conteúdo mostrado é exatamente o mesmo de antes (sigla + descrição na página pública; o que
  `organogramaLabel` já retornava na pré-visualização do painel) — só a apresentação visual mudou.
  Aplicado às duas superfícies (`assets/js/organograma.js`, `assets/js/painel.js`,
  `assets/css/styles.css`), mesmo precedente de manter as duas em sincronia.
  - **Padrão único para todo cartão da página pública** (ajuste no mesmo dia, a pedido do usuário —
    "deve ser padrão a forma de exibir ao passar o mouse, incluindo nos cartões da autarquia fundos
    e grupos"): os cartões dos quadros complementares (`organogramaQuadroNodeHtml` — "Autarquia",
    "Fundos", "Grupos") usavam `title` nativo antes deste ajuste; passam a usar o mesmo
    `.org-node-tooltip`. Removido também o `title` nativo residual que ainda existia na descrição
    truncada dentro do cartão (`.org-desc`/`.org-lei`, nas duas superfícies) — texto redundante com o
    que o tooltip do cartão inteiro já mostra, e que quebrava a consistência do padrão novo.
  - **Correção de sobreposição visual**: o balão do cartão-raiz (próximo ao título "Organograma")
    chegava a sobrepor o próprio título da página, por falta de espaço vertical entre o fim do título
    e o topo do balão (~9px, insuficiente para a altura do balão mais a distância de 12px do cartão).
    Corrigido de duas formas: (1) `.organograma-tree-wrap` ganhou mais `padding-top` (28px→48px no
    desktop, 20px→36px em `max-width:720px`), dando folga vertical ao cartão-raiz; (2)
    `.org-node:hover`/`.org-node:focus-within` ganham `z-index:20` (acima da busca flutuante,
    `.organograma-search-row`, `z-index:15`), para o cartão ativo e seu balão sempre vencerem
    qualquer outro conteúdo da página em caso de proximidade futura, por segurança.
  - **Mesmo problema nos quadros complementares** (reportado separadamente pelo usuário — "os
    cartões autarquia, fundos e grupos, estao aparecendo atras do cartão"): os cartões-raiz de
    "Autarquia", "Fundos" e "Grupos" (`.organograma-quadro-tree`, cada um dentro do próprio grid
    `.organograma-quadros`) tinham só `16px` de `padding-top`, e o contêiner usa `overflow-x:auto`
    (que por especificação força `overflow-y` também a `auto`, em vez de `visible`) — o balão, ao
    extrapolar esse padding por cima, era **recortado** pela própria área de rolagem do contêiner,
    em vez de só perder a disputa de `z-index` (diferente do caso do cartão-raiz da árvore
    principal, que era sobreposição, não corte). Corrigido aumentando `padding-top` de
    `.organograma-quadro-tree` para `58px` (folga de ~11px testada, mesmo princípio da correção
    acima).
- **RN-ORGANOGRAMA-041** `confirmada` (15/12/2026, a pedido do usuário — "a tela de Membros do
  Organograma, melhore ela, estruture, modernize"): reestrutura visualmente o cartão de membro
  (`organogramaMembroNodeHtml`) nesta tela, sem alterar o modelo de dados ou a lógica (hierarquia em
  cascata, recolher/expandir, exclusão em cascata). Nova classe própria `.organograma-membro-card`
  (não reaproveita `.organograma-row`, para não afetar visualmente o cadastro de cartões do
  organograma, que também usa essa classe): avatar circular com iniciais do nome
  (`organogramaMembroInitials` — primeira letra do primeiro e do último nome, ou as duas primeiras
  letras quando só há uma palavra), nome em destaque, `cargo_ssp` como subtítulo, `cargo_externo`
  (quando houver) como etiqueta/tag arredondada, e e-mail/ramal como itens com ícone (mesmos
  traçados de ícone já usados no rodapé público, estilo `fill:currentColor`) em vez de texto unido
  por "·" — com a mensagem "Sem contato cadastrado" quando nenhum dos dois existe. Botões
  "Editar"/"Excluir" continuam texto simples (`.action-btn`/`.action-btn.danger`), mesmo padrão do
  resto do painel administrativo (não vira botão de ícone). Acrescenta também: (1) subtítulo "N
  membros cadastrados"/"Nenhum membro cadastrado ainda" abaixo do título do cartão selecionado,
  atualizado a cada criação/edição/exclusão de membro; (2) selo colorido com o ícone do próprio
  cartão (prédio/andar, conforme é raiz ou não) ao lado de cada item da lista "locais" à esquerda,
  reaproveitando `organogramaPreviewTheme`/`organogramaPreviewIconSvg` já usados na pré-visualização
  do painel. Removida a função `organogramaMembroContactText` (só tinha um usuário, substituída
  pelos itens com ícone). Arquivos: `painel.html`, `assets/js/painel.js`, `assets/css/styles.css`.
  - **Avatar: ícone de pessoa em vez de iniciais** (16/12/2026, a pedido do usuário — "excluir a
    informação de iniciais do nome, alterar para o icone que represente a pessoa"): revoga a parte
    de `organogramaMembroInitials` acima — função removida (não tinha mais nenhum uso); avatar passa
    a exibir um ícone SVG genérico de pessoa (`organogramaMembroIconSvg('person')`, mesmo traçado do
    avatar do pop-up público, `RN-ORGANOGRAMA-045`), com fundo sólido `var(--blue-2)` e ícone
    `var(--on-secondary)` (não mais o tom 12%-tint sobre o texto das iniciais) — mesma correção de
    contraste já aplicada no pop-up público para o tema "Governo Tarcísio" ativo por padrão (ver
    `docs/DESIGN-SYSTEM.md`).
  - **Arrastar-e-soltar para reordenar integrantes** (16/12/2026, a pedido do usuário —
    "possibilitar arrastar e alterar a pessoa cadastrada de posição, conforme o padrão ja feito no
    site"): cada cartão de integrante ganha alça de arraste (`.drag-handle`, mesmo ícone/estilo já
    usado no cadastro de cartões do organograma e de menu/avisos/acessos rápidos) e `draggable="true"`
    (`data-organograma-membro-row`); arrastar e soltar entre irmãos do mesmo grupo (mesmo cartão +
    mesmo `membro_pai_id` — escopo por `membro_pai_id` revogado em 18/12/2026 por
    `RN-ORGANOGRAMA-051`: sem vínculo entre membros, o grupo de irmãos passa a ser **todo** membro do
    mesmo cartão) persiste a nova ordem via `display_order` (`RN-ORGANOGRAMA-042`),
    reaproveitando o padrão exato de `bindOrganogramaDrag`/`bindOrganogramaQuadroDrag` (mesma
    sequência `confirmAction` → `PUT .../reorder` → `refreshData`) com seletores próprios
    (`.organograma-membros-group`/`[data-organograma-membro-row]`) para não cruzar com o
    drag-and-drop do cadastro de cartões, que convive na mesma tela/DOM. Nova função
    `bindOrganogramaMembrosDrag`, chamada a cada `renderOrganogramaMembrosList`. Novo endpoint
    `PUT /api/organograma-membros/reorder` (ver `docs/API.md`). A ordem arrastada no admin é a mesma
    exibida no pop-up público (`RN-ORGANOGRAMA-045`), já que ambos ordenam por `display_order`. **Não**
    altera a tela "Lista" (`RN-ORGANOGRAMA-043`), que continua alfabética simples, sem arraste.
    - **Correção encontrada durante o teste** (mesma tarefa): o evento nativo `dragend` não tinha
      `e.stopPropagation()`, então, ao soltar um integrante aninhado (ex.: filho de um filho),
      o evento borbulhava e disparava também o `ondragend` de grupos ANCESTRAIS (de outro cartão/
      superior, com seu próprio `dropStarted` nunca setado), cada um chamando
      `renderOrganogramaMembrosList()` desnecessariamente e desfazendo visualmente o arraste que
      acabara de ser confirmado. Corrigido adicionando `e.stopPropagation()` no `ondragend`
      (mesmo padrão já usado em `ondragstart`/`ondragover`/`ondrop`). Reproduzido e confirmado via
      teste automatizado (Playwright) antes e depois da correção — **esta falha já existia também no
      arraste de cartões do organograma (`bindOrganogramaDrag`) e de quadros
      (`bindOrganogramaQuadroDrag`)**, copiado junto com o padrão, mas só se manifesta quando a
      própria árvore tem mais de um nível aninhado sendo arrastado; não corrigida nesses dois pontos
      por estar fora do escopo desta tarefa — **registrar como pendência**.
- **RN-ORGANOGRAMA-042** `confirmada` (15/12/2026, a pedido do usuário): primeiros membros reais
  cadastrados no diretório de pessoas (`E-ORGANOGRAMA-MEMBRO`), vinculados ao cartão "CGI —
  Coordenadoria de Gestão da Informação": Paulo Fernando Silva Ricca (Coordenador / Cel PM, topo da
  hierarquia deste cartão); Marcelo Tamashiro (Assessor Militar / Major PM) e Mara Pires (Assessora /
  Perito Criminal), ambos subordinados a Paulo Fernando Silva Ricca; Marcelo Peixoto Azevedo
  (Assessor Militar / Tenente PM) e Paulo Henrique Machado (Assessor Militar / Sargento PM), ambos
  subordinados a Marcelo Tamashiro. O campo "Cargo/Função (em outra instituição)" guarda a
  patente/instituição externa (ex.: "Cel PM", "Perito Criminal"); "Cargo/Função na SSP" guarda a
  função de fato na SSP (ex.: "Coordenador", "Assessor Militar"). **Nota**: o pedido original também
  trazia "Subordinado ao Paulo Fernando Siva Ricca" no próprio Paulo Fernando Silva Ricca — tratado
  como erro de digitação/cópia (auto-referência não é possível) e ignorado, mantendo-o como topo da
  hierarquia deste cartão; ⚠ a confirmar com o usuário se a intenção era outra. Dado semeado via
  `DEMO_ORGANOGRAMA_MEMBROS_SEED`/`buildDemoOrganogramaMembros` em `assets/js/mock-backend.js`
  (`SEED_VERSION` 38→39), aplicado tanto a bancos novos quanto a bancos já existentes (upgrade em
  `reconcileSeed`, só quando `organograma_membros` ainda está vazio — nunca sobrescreve membros já
  cadastrados manualmente pelo visitante).
  - **Ramal e e-mail fictícios** (ajuste no mesmo dia, a pedido do usuário — "crie um ramal e um
    email fictício"): os 5 membros acima ganharam ramal (`4521`–`4525`, sequencial por ordem de
    cadastro) e e-mail fictício no mesmo padrão `nome.sobrenome@ssp.gov.br` já usado pelas contas de
    demonstração (`DEMO_ACCOUNTS`) — ex.: `paulo.ricca@ssp.gov.br`. `SEED_VERSION` 39→40; upgrade em
    `reconcileSeed` casa por **nome** (não por id, independente da ordem de inserção) e só preenche
    quando o campo ainda está vazio, para não sobrescrever um contato real que o visitante já tenha
    preenchido manualmente num membro já existente.
  - **Patentes corrigidas e três novos subordinados de Marcelo Tamashiro** (16/12/2026, a pedido do
    usuário): Marcelo Peixoto Azevedo passa de "Tenente PM" para "**1º Tenente PM**"; Paulo Henrique
    Machado passa de "Sargento PM" para "**2º Sargento PM**". Três novos membros, todos Assessor
    Militar na SSP e subordinados (`membro_pai_id`) a Marcelo Tamashiro: Anderson Mascarenhas
    Cypriano (1º Sargento PM), Diego Correa Cantarin da Silva (3º Sargento PM) e Thiago Dante Rucci
    (Cabo PM) — ramal `4526`–`4528` e e-mail fictício, mesmo padrão dos demais. `SEED_VERSION`
    40→41; upgrade em `reconcileSeed` casa por **nome**: a correção de patente só aplica quando o
    valor ainda é o antigo (nunca sobrescreve edição manual para outro valor); a inclusão dos três
    novos só insere quem ainda não existe no banco (nunca duplica).
  - **Campo `display_order` em `organograma_membros`** (16/12/2026, a pedido do usuário — "cadastrar
    os filhos de marcelo tamashiro, na seguinte ordem: azevedo, mascarenhas, paulo henrique, diego,
    rucci"): novo campo numérico, sequencial por grupo de irmãos (mesmo cartão + mesmo
    `membro_pai_id` — escopo por `membro_pai_id` revogado em 18/12/2026 por `RN-ORGANOGRAMA-051`,
    junto com o campo em si; a partir de então o campo é sequencial só por cartão, já que todo membro
    do cartão é irmão de todos os demais), substitui o `id`/ordem alfabética como critério de ordenação — ver uso em
    `RN-ORGANOGRAMA-045` (pop-up público) e no painel administrativo (`organogramaMembroChildren`,
    `assets/js/painel.js`). Filhos de Marcelo Tamashiro passam a `display_order` 1–5 na ordem acima:
    Azevedo, Anderson Mascarenhas Cypriano, Paulo Henrique Machado, Diego Correa Cantarin da Silva,
    Thiago Dante Rucci. `POST`/`PUT /api/organograma-membros` atribuem `display_order` automaticamente
    (fim do grupo, na inclusão ou ao mudar de cartão/superior) — sem UI própria ainda para o
    visitante reordenar manualmente (arrastar-e-soltar), só o valor inicial/migrado. `SEED_VERSION`
    41→42; upgrade em `reconcileSeed` preenche quem ainda não tem o campo (por ordem de `id`
    existente, preservando a ordem já exibida) e, em seguida, força a ordem acima especificamente
    para os filhos de Marcelo Tamashiro (sobrepõe o que o preenchimento genérico teria atribuído a
    quem já estava cadastrado antes desta versão). A tela "Lista" (`RN-ORGANOGRAMA-043`) **não** é
    afetada — continua alfabética simples, por não ter hierarquia na própria listagem.
  - **Seis novos integrantes no cartão DGIP, todos independentes** (16/12/2026, a pedido do usuário —
    "dentro de dgip, cadastre [...] todos independentes, sem ter vinculo um com o outro"): Herik
    Cortez Lima, Jefferson Oliveira Pereira (único com "Cargo/Função externo" informado — "Cabo
    PM"), Karla Carolina Lucena Silva, Luis Fernando Oliveira Xavier, Rogerio Bispo da Silva e
    Thiago Ferreira Yoshida, todos vinculados ao cartão "DGIP — Diretoria de Gestão de Informações e
    Projetos" com `membro_pai_id: null` (sem hierarquia entre si, conforme pedido). Nenhum
    "Cargo/Função na SSP" foi informado pelo usuário para os seis — confirmado com o usuário usar
    "Servidor" como valor padrão para todos; os cinco sem cargo externo ficam com o campo vazio
    (confirmado com o usuário, já que é opcional); nenhum ramal foi informado, campo também vazio
    para os seis (confirmado com o usuário). Dado semeado via `DEMO_ORGANOGRAMA_MEMBROS_SEED`/
    `buildDemoOrganogramaMembros` em `assets/js/mock-backend.js`. `SEED_VERSION` 42→43; upgrade em
    `reconcileSeed` casa por **nome**, só insere quem ainda não existe no banco (nunca duplica), com
    `display_order` sequencial ao final do grupo de irmãos já existente sob o cartão DGIP (vazio
    neste caso, já que são os primeiros membros cadastrados ali).
  - **"Pedro da X" em 10 cartões diferentes, dado fictício só para fins de teste** (16/12/2026, a
    pedido do usuário — "cadastre Pedro da (um sobrenome diferente) em 10 locais diferentes... coloque
    uma função e um ramal ficticio"): dez membros, um por cartão (Secretaria Executiva, CICC,
    Consultoria Jurídica, Divisão de Tecnologia da Informação, Serviço de Licitações, Coordenadoria
    de Gestão de Pessoas, Diretoria de Relações Governamentais e Parlamentares, Coordenadoria de
    Planejamento/Orçamento/Finanças Públicas, Diretoria de Consolidação de Dados Estatísticos,
    Coordenadoria de Formulação de Políticas de Segurança Pública), cada um `membro_pai_id: null`
    (sem vínculo com outro membro). Nomes: Pedro da Silva/Costa/Rocha/Conceição/Cruz/Mata/Paz/Luz/
    Fonseca/Veiga. "Cargo/Função na SSP" fictício "Assessor Técnico" (único, igual nos dez) e ramal
    fictício sequencial `9001`–`9010` (faixa deliberadamente fora de `4521`–`4528`, usada nos dados
    "reais" do cartão CGI, para não ser confundida com dado de produção); sem e-mail e sem
    "Cargo/Função externo" (não pedidos). **Propósito explícito do usuário é teste** (ex.: validar a
    navegação entre múltiplos resultados de busca, `RN-ORGANOGRAMA-017`) — não representa pessoas
    reais, ao contrário dos demais membros cadastrados nos cartões CGI/DGIP. Dado semeado via
    `DEMO_ORGANOGRAMA_MEMBROS_SEED`/`buildDemoOrganogramaMembros`. `SEED_VERSION` 43→44; upgrade em
    `reconcileSeed` localiza cada cartão por `descricao` (a maioria não tem `sigla`), casa por
    **nome**, só insere quem ainda não existe.
- **RN-ORGANOGRAMA-043** `E-ORGANOGRAMA-MEMBRO` `confirmada` (15/12/2026, a pedido do usuário — "em
  organograma, crie ao lado de membros do organograma, um botão com o nome lista, o qual deve listar
  todos os membros cadastrados, por ordem alfabetica, deve possibilitar realizar busca, por nome e
  setores, deve possuir filtros, em cascata [...], possibilitando também incluir, excluir e editar,
  deve possibilitar exportar as informações"): novo botão "Lista", ao lado de "Membros do
  Organograma" no cabeçalho da tela Organograma, abrindo uma nova tela (`#organograma-membros-lista-view`)
  que lista **todos** os membros cadastrados de **todos** os cartões numa única tabela, diferente da
  tela mestre-detalhe existente (`RN-ORGANOGRAMA-037`/`038`), que mostra só os membros do cartão
  selecionado.
  - **Ordenação**: alfabética por nome (`localeCompare` com locale `pt-BR`), sempre, independente de
    busca/filtro.
  - **Busca**: um único campo, casa contra nome do membro **ou** rótulo do setor/cartão
    (`organogramaQuadroLabel`), sem acento/maiúscula (mesma normalização já usada pela busca de
    "locais" da tela mestre-detalhe).
  - **Filtros em cascata**: três dimensões — Setor, Cargo/Função na SSP, Cargo/Função externo (com
    opção "Sem cargo externo" para quem não tem o campo preenchido). Cada `<select>` é recalculado a
    cada render a partir do dataset completo filtrado pela busca **e** pelos demais filtros já
    ativos, exceto a própria dimensão (parâmetro `excludeKey`) — nunca oferece um valor que se tornou
    impossível dado o restante da seleção. Se um filtro já escolhido deixar de existir entre as
    opções recalculadas, é limpo automaticamente e a tela re-renderiza uma vez. Aplicação imediata
    (`onchange`/`input`, sem botão "Aplicar"), com botão único "Limpar filtros".
  - **Incluir/editar**: reaproveita o mesmo diálogo (`#organograma-membro-dialog`) da tela
    mestre-detalhe, sem duplicar formulário. Como a Lista não tem cartão pré-selecionado, ganha um
    campo novo, "Cartão/Setor" (`#organograma-membro-setor-row`), com `datalist` de todos os cartões
    (mesmo padrão exato-por-texto já usado pelo campo "Membro superior") — visível só quando o
    diálogo é aberto a partir da Lista (flag `organogramaMembroDialogFromList`); na tela
    mestre-detalhe continua oculto e auto-preenchido pelo cartão já selecionado lá **ao criar um
    membro novo**, mas passa a aparecer também ali **ao editar um membro já existente** (texto
    original revogado em 18/12/2026 por `RN-ORGANOGRAMA-049` — "sem nenhuma mudança de
    comportamento nessa tela" valia só para criação, a partir desta data). Trocar o
    Cartão/Setor limpa e restringe de novo as opções de "Membro superior" ao novo cartão escolhido.
    Nenhuma mudança de API/backend foi necessária: o endpoint `GET /api/organograma-membros` já
    retornava todos os membros de todos os cartões, e `PUT /api/organograma-membros/:id` já permitia
    trocar `organograma_item_id` livremente (validando no servidor que o cartão existe e que
    "Membro superior", se houver, pertence ao mesmo cartão).
  - **Excluir**: mesmo fluxo de confirmação e exclusão em cascata de descendentes já usado na tela
    mestre-detalhe (`RN-ORGANOGRAMA-037`), reaproveitado sem alteração.
  - **Exportar**: botão "Exportar CSV" gera um arquivo com o resultado **atualmente filtrado/buscado**
    (não o total irrestrito), colunas Nome / Cargo-Função na SSP / Cargo-Função externo / Setor /
    Ramal / E-mail, separador `;` (não `,`, para abrir corretamente no Excel em `pt-BR`, onde `,` é o
    separador decimal), com BOM UTF-8 (`﻿`) para acentos exibirem corretamente, nome de arquivo
    `membros-organograma-<AAAA-MM-DD>.csv`.
  - Arquivos: `painel.html`, `assets/js/painel.js`. Nenhuma alteração em `assets/js/mock-backend.js`
    nem em `docs/API.md` (endpoints reaproveitados sem mudança de contrato).
  - **Correção (mesmo dia, verificação independente pós-implementação)**: a flag
    `organogramaMembroDialogFromList` só era zerada ao abrir o diálogo pelo botão "+ Novo membro" da
    tela mestre-detalhe, não pelo botão "Editar" dela (`bindOrganogramaMembrosActions`). Resultado: ao
    editar um membro pela Lista e, na mesma sessão do navegador, editar um membro pela tela
    mestre-detalhe, o campo "Cartão/Setor" permanecia visível indevidamente nessa segunda tela,
    contrariando o comportamento `confirmada` que diz que ele "continua oculto" ali. Corrigido
    zerando a flag também no clique de "Editar" da tela mestre-detalhe. Confirmado por teste de
    regressão dedicado reproduzindo exatamente essa sequência (editar pela Lista → editar pelo
    mestre-detalhe → campo oculto).
  - **Reestruturação do diálogo (mesmo dia, a pedido do usuário — "o pop up que exibe ao clicar em
    novo membro, estruture melhor, para não exibir barra de rolagem")**: campos empilhados um por
    linha excediam `max-height:90vh` do `<dialog>` padrão do site, forçando rolagem interna. Campos
    relacionados agrupados em pares lado a lado com `.two-fields` (mesmo padrão em grade de duas
    colunas já usado em `#notice-form-dialog`): "Cargo/Função na SSP" + "Cargo/Função externo" numa
    linha, "Ramal" + "E-mail corporativo" noutra. "Nome completo", "Cartão/Setor" (quando visível) e
    "Membro superior" continuam em linha cheia (textos de apoio/placeholder longos demais para meia
    largura). Nenhuma mudança de campo, validação ou comportamento de salvamento — só de layout.
    Verificado via Playwright (viewport 1366×768): altura do diálogo caiu de acima de 90vh (com
    rolagem) para 588px (tela mestre-detalhe) / 675px (Lista, com "Cartão/Setor" visível), sem
    rolagem em nenhum dos dois casos, zero erros de console.
  - **Colunas em duas linhas (mesmo dia, a pedido do usuário)**: na tabela da Lista, coluna "Setor"
    mostra a sigla em destaque (`<strong>`) e a descrição como subtítulo (`<small>`) — mesmo padrão
    `td strong`/`td small` já usado nas demais tabelas do painel — em vez do texto único "SIGLA —
    Descrição"; busca, filtro em cascata e exportação CSV continuam usando o texto único
    (`organogramaMembrosListaSetorLabel`), só a exibição na tabela mudou
    (`organogramaMembrosListaSetorHtml`, nova função). Coluna "Contato" empilha e-mail e ramal cada
    um em sua própria linha (`.organograma-membro-contact.is-stacked`, modificador novo e escopado só
    à Lista) em vez de lado a lado; o cartão de membro da tela mestre-detalhe
    (`organogramaMembroNodeHtml`) continua usando a classe base sem o modificador, sem nenhuma mudança
    visual lá.

Complemento de `RN-ORGANOGRAMA-040` (mesmo dia, sem criar regra nova): a lista de "locais" (cartões)
à esquerda da tela mestre-detalhe "Membros do Organograma" ganhou o mesmo balão `.org-node-tooltip`
ao passar o mouse/focar num item, mostrando o rótulo completo do cartão quando o texto é truncado por
`text-overflow:ellipsis` (`.organograma-membros-local-text`). Como essa lista rola
(`overflow-y:auto`), o balão não pode usar só `:hover`/CSS puro — ficaria recortado pela área de
rolagem dependendo da posição do scroll. Posicionado via JS (`positionOrganogramaMembroLocalTooltip`,
`position:fixed` em coordenadas de viewport, classe `.org-node-tooltip.is-fixed`), abrindo para cima
por padrão e virando para baixo quando não há espaço acima do item. Arquivos: `assets/js/painel.js`,
`assets/css/styles.css`.

## T-09 — Painel: Validações Pendentes (`E-PENDENCIA`, `E-CONTROLE`)

Item e view ocultos para Administrador do Site — exclusivo do Master.

### Bloqueio geral de alterações

- **RN-BLOQ-001** `confirmada`: O Administrador Master pode ativar a flag "Exigir validação do
  Master" (`change_control.locked`), apresentada como seletor "Não/Sim", sem campo de observação.
- **RN-BLOQ-002** `confirmada`: Ao alterar o seletor, o sistema pede confirmação (ver
  `RN-OVERVIEW-005`) e aplica a mudança imediatamente; cancelar restaura o estado anterior do
  seletor.
- **RN-BLOQ-003** `confirmada`: Com o bloqueio ativo, ações do Administrador do Site sobre
  **menu, acessos rápidos e avisos** são registradas como pendentes e não alteram o site
  imediatamente (`queueIfRequired`). Perfis visuais seguem a regra própria e sempre-em-fila
  descrita em `RN-PERFIL-009`, independente deste bloqueio.
- **RN-BLOQ-004** `confirmada`: Alterações feitas diretamente por um Master continuam sendo
  aplicadas imediatamente, bloqueio ativo ou não.
- **RN-BLOQ-005** `confirmada`: Um Master, ou um Administrador com a funcionalidade "Validações
  Pendentes" liberada (`RN-PERM-005`, `RN-PERM-007`), pode aprovar (aplicando a alteração) ou
  recusar cada solicitação pendente (`PUT /api/pending-changes/<id>`).
- **RN-BLOQ-006** `confirmada`: O item "Validações Pendentes" do menu lateral exibe um indicador
  numérico (badge vermelho) com a quantidade de solicitações pendentes; fica oculto quando não há
  nenhuma pendente. Visível ao Master e a qualquer Administrador com a funcionalidade liberada.
- **RN-BLOQ-013** `confirmada`: Um usuário (Master ou Administrador delegado) **não pode aprovar
  nem recusar** uma alteração pendente que ele mesmo solicitou (`409`) — evita que um Administrador
  delegado em "Validações Pendentes" aprove a própria solicitação, esvaziando o propósito da fila.
- **RN-BLOQ-007** `confirmada`: O bloqueio **não pode ser desativado** enquanto existir qualquer
  alteração pendente; o sistema informa isso em pop-up com a contagem de pendências.
- **RN-BLOQ-008** `revogada` (07/12/2026): Ao **ativar** o bloqueio, o carrossel global mudava
  automaticamente para "Não" e todos os avisos eram desativados. Ao **desativar** o bloqueio (só
  possível sem pendências), o carrossel global voltava para "Sim". **Motivo da revogação**: a
  pedido do usuário — ativar/desativar "Exigir validação do Master" não deve alterar nada no site
  publicado; só passa a exigir (ou deixa de exigir) validação para ações futuras de Administradores
  do Site. Substituída por `RN-BLOQ-014`.
- **RN-BLOQ-014** `E-CONTROLE` `confirmada`: Ativar ou desativar "Exigir validação do Master" não
  altera carrossel, bloqueio da página de avisos, bloqueio da página de organograma nem o status de
  nenhum aviso — os quatro controles do Master (`RN-OVERVIEW-004`) são independentes entre si. A
  única cascata que ainda afeta carrossel/avisos automaticamente é a do Período Eleitoral
  (`RN-PERFIL-013`), que é disparada pela ativação de um perfil visual específico, não pelo
  bloqueio geral; o bloqueio da página de organograma não participa dessa cascata.

### Fila de aprovação

- **RN-BLOQ-009** `confirmada`: Cada item pendente registra: solicitante, ação (`create`, `update`,
  `delete`, `reorder`, `status`, `activate`, `bulk_status`, `bulk_carousel`), entidade afetada,
  payload da alteração, data e, após decisão, quem revisou e quando.
- **RN-BLOQ-010** `confirmada`: Ao aprovar, o mock tenta reaplicar a alteração original; se os dados
  não forem mais válidos (ex.: ordem já ocupada por outro item criado nesse meio-tempo), a
  aprovação falha com uma mensagem orientando a conferir a fila e os dados duplicados — a
  solicitação pendente **permanece pendente** nesse caso (não é marcada como aprovada nem recusada
  automaticamente).
- **RN-BLOQ-011** `confirmada`: Ao recusar, a solicitação só muda de status; nenhuma alteração é
  aplicada ao site.

### Cascata do Período Eleitoral

- **RN-BLOQ-012**: ver `RN-PERFIL-013` (regra central documentada na seção de Perfis Visuais, por
  ser disparada pela ativação de um perfil específico, não pelo bloqueio geral).

## T-10 — Painel: Perfis e Permissões (revogada — mesclada em T-05, 17/11/2026)

Esta tela deixou de existir separadamente. As permissões não são mais um perfil nomeado e
reutilizável (`E-PERFILACESSO`) — cada Administrador configura as próprias permissões diretamente
no cadastro de usuário (ver **T-05** → `RN-USR-008`, `RN-PERM-005`). Motivo: pedido explícito do
usuário, para reduzir um nível de indireção na gestão de administradores.

- **RN-PERFILACESSO-001** a **005** `revogada` (17/11/2026): descreviam a tela e a entidade
  `access_profiles` (perfil de acesso nomeado, reutilizável entre usuários, com matriz de ações por
  área). **Motivo da revogação**: substituídas por `RN-USR-008`/`RN-USR-010` e `RN-PERM-005`
  (permissões diretas no usuário, um toggle por funcionalidade, sem nome nem reuso).

## T-11 — Painel: Logs de Auditoria (`E-LOG`)

- **RN-AUDIT-001** `confirmada`: Tela somente leitura — não existe endpoint de edição ou exclusão
  de registros na API simulada; os registros são imutáveis pela interface administrativa.
- **RN-AUDIT-002** `confirmada`: Acesso exclusivo do Administrador Master por padrão; pode ser
  delegado a um Administrador com a funcionalidade "Logs de Auditoria" liberada (`RN-PERM-005`) —
  diferente de Cadastro de Usuários, que é sempre Master-exclusivo (`RN-PERM-006`).
- **RN-AUDIT-003** `confirmada`: Cada registro guarda data/hora, usuário (nome e papel), área
  administrativa, ação, entidade/id afetado, um **detalhe textual breve e legível** (frase em PT
  descrevendo o que foi feito, ex.: `Criou Cadastro de Menu "Item Teste".`) e resultado
  (`sucesso`/`negado`). O detalhe nunca inclui senha ou hash, mesmo quando o payload original da
  requisição os contém (ex.: cadastro/edição de usuário) — só campos seguros de exibir
  (nome/título do registro afetado).
- **RN-AUDIT-007** `confirmada`: Cada linha da tabela tem um ícone ("ℹ", "Ver detalhes") que abre
  um pop-up com os dados estruturados completos do registro: id, data/hora, usuário, papel, área,
  ação, entidade/id, resultado, o detalhe legível e os campos técnicos da chamada (método HTTP,
  rota, status HTTP, mensagem de erro quando houver). Mesmo nesse pop-up, nunca são exibidos dados
  de payload bruto da requisição (ver `RN-AUDIT-003`) — só os campos já armazenados na entrada do
  log.
- **RN-AUDIT-004** `confirmada`: São registrados: login bem-sucedido e malsucedido (identificando o
  CPF da tentativa quando malsucedido), logout, toda mutação administrativa
  (criar/editar/excluir/publicar/aprovar) e toda tentativa negada por falta de permissão (`403`).
  Chamadas de leitura (`GET`) não são registradas, para não inundar o log com o tráfego público do
  portal (home, avisos, tema) — limitação assumida do protótipo; se for necessária granularidade de
  navegação/leitura no futuro, é um ajuste a ser pedido explicitamente.
- **RN-AUDIT-005** `confirmada`: A tela permite filtrar por usuário, área, tipo de ação e período
  (data inicial/final).
- **RN-AUDIT-009** `confirmada`: A tabela é paginada no cliente (sobre o resultado já filtrado):
  10, 20, 50 ou 100 registros por página (seletor, padrão 10), com navegação primeira/anterior/
  próxima/última página (`«`/`‹`/`›`/`»`) e indicador "Página X de Y". Trocar o tamanho de página ou
  aplicar/limpar um filtro volta para a primeira página.
- **RN-AUDIT-006** `confirmada`: O mock mantém apenas os últimos 2000 registros
  (`localStorage`, por navegador/aba) — limitação de armazenamento do protótipo, sem equivalente a
  uma política de retenção real de banco de dados.
- **RN-AUDIT-008** `confirmada`: São semeados 10 registros de demonstração (login/logout, criação e
  edição de conteúdo, uma tentativa de login malsucedida, uma tentativa negada por ação exclusiva
  do Master, uma aprovação de fila e uma edição de cadastro de usuário), para a tela não aparecer
  vazia na primeira visita. Navegadores com banco de uma versão anterior a esta regra (que já
  tinham a entidade `audit_logs` criada, porém vazia) recebem os mesmos 10 registros numa migração
  automática única.

## Matriz de permissões (resumo)

A coluna "Administrador (padrão semeado)" descreve as permissões dos dois administradores de
demonstração (Rafael, Juliana — ver `docs/Auth.md`). Cada Administrador tem seu próprio conjunto de
permissões (um toggle por funcionalidade, `RN-PERM-005`); esta tabela não é mais exaustiva para
todo Administrador não-Master, só ilustra o padrão semeado.

| Entidade / Funcionalidade                | Master                | Administrador (padrão semeado)                              |
| ----------------------------------------- | ---------------------- | ---------------------------------------------------------- |
| Usuários (`E-USUARIO`)                   | CRUD completo, direto  | Sem acesso — exclusivo do Master (`RN-PERM-006`)            |
| Solicitações de acesso (`E-SOLICITACAO`) | Aprova/recusa          | Sem acesso (só cria a própria, antes de ter login)         |
| Perfis visuais (`E-PERFIL`)               | CRUD + ativar, direto  | CRUD + ativar, **sempre** em fila (`RN-PERFIL-009`)        |
| Acessos rápidos (`E-ACESSO`)              | CRUD + reordenar, direto | CRUD + reordenar; em fila só com bloqueio ativo          |
| Itens de menu (`E-MENU`)                  | CRUD + reordenar + status, direto | CRUD + reordenar + status; em fila só com bloqueio ativo |
| Avisos (`E-AVISO`)                        | CRUD + reordenar + status em lote, direto | idem; em fila só com bloqueio ativo       |
| Rodapé (`E-RODAPE`)                       | Edita, direto          | Sem acesso                                                  |
| Bloqueio/configurações gerais (`E-CONTROLE`) | Único que altera    | Somente visualiza (read-only)                               |
| Fila de validação (`E-PENDENCIA`)         | Aprova/recusa          | Delegável via toggle "Validações Pendentes" (`RN-PERM-007`); nunca a própria solicitação (`RN-BLOQ-013`) |
| Logs de auditoria (`E-LOG`)               | Visualiza (somente leitura) | Sem acesso no padrão semeado; delegável via toggle (`RN-AUDIT-002`) |

## Estados e enumerações

- `E-USUARIO.active`: `Ativo` ou `Inativo` (a interface atual cria usuários sempre ativos).
- `E-SOLICITACAO.status`: `pending` (Pendente), `approved` (Aprovado) ou `rejected` (Recusado).
- `E-PENDENCIA.status`: `pending`, `approved` ou `rejected`.
- `E-PERFIL.active` / `.locked`: perfil em uso / perfil protegido (independentes entre si).
- `E-AVISO.active` / `.active_carousel`: ativo na listagem pública / ativo no carrossel
  (independentes entre si).
- `E-MENU.active`, `E-ACESSO.active`: ativo/oculto no portal público.
- `E-CONTROLE.locked`, `.carousel_enabled`, `.notices_page_blocked`: as três flags globais do
  bloqueio/validação e das áreas de destaque.

## Confirmações e feedback ao usuário

- **RN-UX-001** `confirmada`: Exclusões, aprovações, recusas, troca de perfil visual e encerramento
  de sessão exigem confirmação pelo diálogo estilizado `#confirm-dialog` ("Sim"/"Não"). A única
  exceção observada é "Restaurar dados de demonstração" em `admin.html`, que usa o `confirm()`
  nativo do navegador (ver `RN-LOGIN-005`).
- **RN-UX-002** `confirmada`: Toda conclusão ou falha administrativa mostra um pop-up informativo
  (`#notice-dialog`).
- **RN-UX-003** `confirmada`: Após a confirmação, listas, indicadores, estados e o perfil visual são
  atualizados imediatamente no painel, sem recarregar a página (`refreshData()`/`loadAll()`).

## Restrições e validações conhecidas

- Sem persistência compartilhada entre visitantes — cada navegador/aba tem sua própria cópia dos
  dados (ver `docs/ARQUITETURA.md`).
- Sem segurança real na autenticação — ver `docs/Auth.md`.
- CPF e e-mail não têm validação de **formato** em nenhum formulário (nem cadastro de
  administrador, nem solicitação de acesso) — só a obrigatoriedade de preenchimento, e, para
  administradores, a unicidade dentro do mock. O único campo de e-mail com validação de formato é o
  e-mail de suporte do rodapé (`RN-RODAPE-004`).
- Banner precisa estar listado manualmente em `BANNER_FILES`
  (`assets/js/mock-backend.js`) quando **não** for enviado por upload — arquivo "por nome-base"
  sem entrada no manifesto não é resolvido.

## Dados institucionais pendentes

- Confirmar e substituir o logotipo provisório pela marca oficial.
- Confirmar e-mail, telefone, endereço e horário de atendimento oficiais exibidos no rodapé — os
  valores atuais (endereço da sede da SSP-SP) são dados de demonstração fornecidos pelo usuário como
  mock, não confirmados como definitivos.
- Definir destinos reais dos acessos Polícia Civil, Polícia Militar, Polícia Científica e Conseg.

## Histórico

- 17/12/2026: botão global "Recolher"/"Expandir" do Organograma público passa a funcionar também
  durante uma busca ativa (`RN-ORGANOGRAMA-017`/`036`), a pedido do usuário ("quando eu pesquiso
  algo no organograma e abre expandi todo o organograma, se eu clicar em recolher, deve recolher o
  organograma, aí se eu clicar em algum resultado, abre e direciona para o local"). Antes, a busca
  forçava a árvore inteira aberta independentemente do botão, então "Recolher" não tinha efeito
  nenhum enquanto havia termo digitado. Nova flag `organogramaSearchExpandOverride` controla esse
  "forçar aberto"; o botão agora alterna essa flag durante a busca (em vez de
  `organogramaPublicOpen`); clicar num resultado (seta ‹ › ou item da lista) com a árvore recolhida
  reabre só o caminho até aquele cartão (`organogramaExpandAncestorsForMatch`) antes de rolar até
  ele. Toda busca nova volta a forçar tudo aberto. `assets/js/organograma.js`.
- 16/12/2026: cabeçalho do pop-up "Integrantes do setor" (`.org-members-header`,
  `RN-ORGANOGRAMA-045`, nota de contraste de tema) passa a seguir o perfil visual ativo, a pedido do
  usuário ("no pop up, que aparece as informações da equipe do setor, deve seguir as cores do perfil
  que esta ativo"): revoga o gradiente institucional fixo anterior. Fundo agora
  `linear-gradient(135deg,var(--navy),color-mix(in srgb,var(--navy) 80%,black))` (ambos os pontos
  derivados só de `--navy`, não misturando com `--blue-2`, para não reintroduzir o problema de
  contraste original); texto/ícone usam `var(--on-primary)`. Verificado via Playwright que o
  cabeçalho muda de cor entre perfis ("Governo Tarcísio" → preto; "Paleta Padrão" → azul-marinho) e
  o texto permanece legível nos dois.
- 16/12/2026: corrigida quebra de linha da busca do Organograma quando o contador passa de 1 para 2
  dígitos (`RN-ORGANOGRAMA-017`), a pedido do usuário ("esses campos e botões, devem sempre estar
  alinhados horizontalmente... quando chego em 10 de 10, o botão expandir tudo desce"):
  `flex-wrap:nowrap` na linha + contador com largura fixa (antes só `min-width`, variava entre "1 de
  10" e "10 de 10"). Também encurtado o texto do botão de "Expandir tudo" para "Expandir"
  (`RN-ORGANOGRAMA-036`) e fixada a largura do botão, para não mudar de tamanho ao alternar com
  "Recolher".
- 16/12/2026: visual modernizado da busca do Organograma (`RN-ORGANOGRAMA-017`), a pedido do
  usuário ("melhore a exibição da informações, deixe mais moderno seguindo padrão do site"): ícone
  circular por item (pessoa/local), nome do cartão como legenda quando o item é um integrante,
  barra de acento no item em foco, contador em formato de selo (mesmo padrão de
  `.org-members-badge`), transições suaves e anel de foco visível no campo em qualquer perfil
  visual ativo. Também corrigido o anel de foco, que usava `var(--blue-2)` puro e ficava invisível
  no perfil "Governo Tarcísio" (onde essa variável é branca) — trocado por
  `var(--secondary-on-light)`, garantidamente visível sobre fundo claro.
- 16/12/2026: janela de até 5 itens na lista de resultados da busca do Organograma
  (`RN-ORGANOGRAMA-017`), a pedido do usuário ("não precisa na tela exibir todos, mostre uns 5...
  e na seta, se for seguindo, ai sim iremos passando um a um, até ir em todos"): lista mostra no
  máximo 5 por vez (contador continua com o total), setas deslizam a janela um resultado por vez
  em vez de pular para uma nova janela.
- 16/12/2026: lista de resultados abaixo do campo de busca do Organograma (`RN-ORGANOGRAMA-017`), a
  pedido do usuário ("abaixo do campo de busca, é possivel ir listando os nomes completos que foram
  encontrados e destacando suavemente, conforme formos seguindo com as setas"): um item por
  resultado (nome do integrante, quando o termo bateu nele, senão nome completo do cartão),
  destaque suave no item em foco, clique no item pula direto para o resultado — confirmado com o
  usuário via pergunta de esclarecimento.
- 16/12/2026: "Pedro da X" cadastrado em 10 cartões diferentes, dado fictício só para fins de teste
  (`RN-ORGANOGRAMA-042`), a pedido do usuário ("cadastre Pedro da (um sobrenome diferente) em 10
  locais diferentes... coloque uma função e um ramal ficticio"): dez membros independentes entre
  si, um por cartão, cargo fictício "Assessor Técnico" e ramal fictício `9001`–`9010`. Propósito
  explícito de teste (ex.: navegação entre múltiplos resultados de busca), não representa pessoas
  reais. `SEED_VERSION` 43→44.
- 16/12/2026: seis novos integrantes cadastrados no cartão DGIP, todos independentes entre si
  (`RN-ORGANOGRAMA-042`), a pedido do usuário ("dentro de dgip, cadastre [...] todos independentes,
  sem ter vinculo um com o outro"): Herik Cortez Lima, Jefferson Oliveira Pereira (único com cargo
  externo informado, "Cabo PM"), Karla Carolina Lucena Silva, Luis Fernando Oliveira Xavier, Rogerio
  Bispo da Silva e Thiago Ferreira Yoshida, todos com `membro_pai_id: null`. "Cargo/Função na SSP"
  não foi informado para nenhum — confirmado com o usuário usar "Servidor" para os seis.
  `SEED_VERSION` 42→43.
- 16/12/2026: navegação entre resultados de busca com setas e contador "N de M" na página pública
  do Organograma (`RN-ORGANOGRAMA-017`), a pedido do usuário ("crie uma forma de mostrar onde esta
  localizado, quem sabe uma seta para ir passando de local em local"; escopo/estilo confirmados via
  pergunta de esclarecimento — só página pública, setas + contador). Cartão correspondente ao
  resultado focado ganha `.is-active-match` (contorno dourado), distinto do destaque padrão
  `.is-match` dos demais resultados. Não altera os campos de busca do painel administrativo.
- 16/12/2026: busca por nome de integrante cadastrado, a pedido do usuário ("no campo de busca hoje
  busca por sigla e por descrição, incluir também a busca por nome do membro cadastrado"): aplicado
  em dois campos — busca principal da página pública do Organograma (`RN-ORGANOGRAMA-017`) e busca
  da lista de cartões na tela "Membros do Organograma" do admin (`RN-ORGANOGRAMA-037`). Placeholders
  atualizados nos dois.
- 16/12/2026: arrastar-e-soltar para reordenar integrantes na tela "Membros do Organograma" do
  admin (`RN-ORGANOGRAMA-041`), a pedido do usuário ("possibilitar arrastar e alterar a pessoa
  cadastrada de posição, conforme o padrão ja feito no site"): alça de arraste por cartão de
  integrante, persistindo a nova ordem via `display_order` (`PUT /api/organograma-membros/reorder`,
  novo), refletida também no pop-up público. Avatar passa de iniciais do nome para ícone de pessoa.
  Corrigido também um `dragend` sem `stopPropagation()` que desfazia o arraste em árvores aninhadas
  (mesma falha latente, não corrigida, em `bindOrganogramaDrag`/`bindOrganogramaQuadroDrag`).
- 16/12/2026: ordem manual entre irmãos no diretório de pessoas, a pedido do usuário
  (`RN-ORGANOGRAMA-042`, "cadastrar os filhos de marcelo tamashiro, na seguinte ordem: azevedo,
  mascarenhas, paulo henrique, diego, rucci"): novo campo `display_order` em `organograma_membros`,
  usado como critério de ordenação no painel administrativo e no pop-up público (`RN-ORGANOGRAMA-045`),
  substituindo `id`/ordem alfabética. Filhos de Marcelo Tamashiro reordenados conforme pedido.
  `SEED_VERSION` 41→42.
- 16/12/2026: ajuste de dados do diretório de pessoas do cartão CGI, a pedido do usuário
  (`RN-ORGANOGRAMA-042`): Marcelo Peixoto Azevedo passa a "1º Tenente PM" e Paulo Henrique Machado a
  "2º Sargento PM"; incluídos três novos subordinados de Marcelo Tamashiro (Anderson Mascarenhas
  Cypriano, Diego Correa Cantarin da Silva, Thiago Dante Rucci), todos Assessor Militar. `SEED_VERSION`
  40→41.
- 16/12/2026: mais dois ajustes no pop-up de integrantes do Organograma, a pedido do usuário
  (`RN-ORGANOGRAMA-045`): (1) cartões de integrante padronizados — a indentação visual/acento de
  borda por nível de hierarquia, introduzidos pouco antes no mesmo dia, foram revogados ("os cartões
  podem ser padronizados, tamanho cor"); a ordem continua respeitando a hierarquia em cascata, só não
  há mais diferença visual entre pai e filho. (2) Removido o texto "Clique para visualizar os
  integrantes do setor" do tooltip dos cartões do organograma — tooltip volta a mostrar só
  sigla/descrição, igual a qualquer outro cartão.
- 16/12/2026: cinco ajustes no pop-up de integrantes do Organograma, a pedido do usuário
  (`RN-ORGANOGRAMA-045`): (1) removido o selo de contagem do cabeçalho do pop-up; (2) avatar passou
  de iniciais do nome para um ícone genérico de pessoa; (3) removido o botão de copiar do ramal
  (mantido só no e-mail); (4) e-mail passou a ficar abaixo do ramal, exibido por inteiro, sem truncar;
  (5) ordem dos integrantes passou a respeitar a hierarquia em cascata já cadastrada
  (`membro_pai_id`) — pai antes dos filhos, com indentação visual por nível — revogando, só para este
  pop-up, a lista alfabética simples decidida antes. Verificado via Playwright (ordem hierárquica com
  os 5 integrantes reais do CGI, busca, campos ausentes, zero erros de console).
- 16/12/2026: pop-up de integrantes ao clicar num cartão do Organograma, só na página pública
  (`RN-ORGANOGRAMA-045` nova, resolve a pendência de `RN-ORGANOGRAMA-037`), a pedido do usuário
  (spec detalhada). Decisão confirmada via `AskUserQuestion` (contrariava texto já `confirmada` de
  RN-037): escopo só página pública; `GET /api/organograma-membros` passa a público, com todos os
  campos, por decisão explícita do usuário ("tornar público, pois é um protótipo"). Cartão com
  integrante ganha selo de contagem e fica clicável/focável; área de clique do toggle de
  expandir/recolher encolhida para o círculo +/- nos cartões que têm ambos (filhos e integrantes),
  liberando o resto do cartão para o pop-up. Corrigido também, durante a implementação, um problema
  de contraste descoberto via teste: o perfil visual ativo por padrão neste protótipo ("Governo
  Tarcísio") tem `color_secondary` branco, o que deixava texto/ícones brancos invisíveis em elementos
  que usavam `var(--blue-2)` como fundo com `color:#fff` fixo (avatar, selo, botão "Fechar") — trocado
  por `var(--on-secondary)`, mesma variável de contraste que `.button-primary` já usa; o cabeçalho do
  pop-up passou a usar gradiente institucional fixo, mesmo precedente de `.auth-brand-panel`.
  Verificado via Playwright (desktop, mobile, teclado, busca com mais de 5 integrantes, cópia para
  área de transferência, campos "Não informado"), zero erros de console.
- 15/12/2026: corrigido espaçamento entre o cartão-pai e o primeiro cartão lateral
  (`RN-ORGANOGRAMA-044`), a pedido do usuário ("muito colado") — efeito colateral não percebido da
  mudança anterior no mesmo dia (`position:absolute` quebrou silenciosamente o `padding-top` que
  antes criava esse respiro). Trocado por `margin-top:60px`, mesmo valor usado numa fileira em árvore
  comum. Verificado via Playwright nas três superfícies (público, preview, mobile).
- 15/12/2026: visual de "escada"/zigue-zague para os cartões em modo lateral, na página pública e na
  pré-visualização do painel (`RN-ORGANOGRAMA-044`), a pedido do usuário — cada cartão lateral ganha
  sua própria posição vertical (não mais dois cartões dividindo a mesma linha), calculada em JS para
  manter a distância entre cartões do mesmo lado igual à de antes (escolha confirmada com o usuário
  entre três opções, via `AskUserQuestion`, por contrariar o texto já `confirmada` de
  `RN-ORGANOGRAMA-039`). Verificado via Playwright nas duas superfícies e no fallback mobile.
- 15/12/2026: na tabela da Lista de membros do Organograma (`RN-ORGANOGRAMA-043`), a pedido do
  usuário ("na coluna contato, manter em duas linhas, email em uma e ramal em outra, na coluna
  Setor, manter em duas, sigla em uma e descrição em outra"): coluna Setor em duas linhas (sigla em
  destaque + descrição como subtítulo); coluna Contato com e-mail e ramal empilhados, um por linha.
  Busca/filtro/CSV inalterados (continuam usando o texto único). Tela mestre-detalhe inalterada.
- 15/12/2026: reestruturado o diálogo "Novo/Editar membro" do Organograma (`RN-ORGANOGRAMA-043`), a
  pedido do usuário ("estruture melhor, para não exibir barra de rolagem"), agrupando os campos
  Cargo/Função na SSP + Cargo/Função externo, e Ramal + E-mail, em pares lado a lado (`.two-fields`,
  mesmo padrão já usado em `#notice-form-dialog`). Sem mudança de campo/validação/comportamento, só
  de layout. Verificado via Playwright: sem rolagem em 1366×768, nos dois modos (mestre-detalhe e
  Lista).
- 15/12/2026: corrigida regressão em `RN-ORGANOGRAMA-043`, achada em verificação independente da
  implementação anterior (fork em segundo plano): o botão "Editar" da tela mestre-detalhe "Membros do
  Organograma" não zerava a flag `organogramaMembroDialogFromList`, deixando o campo "Cartão/Setor"
  visível ali depois de o usuário ter editado/criado um membro pela tela "Lista" na mesma sessão.
  Corrigido em `bindOrganogramaMembrosActions` (`assets/js/painel.js`). Reproduzido e confirmado via
  Playwright antes e depois da correção.
- 15/12/2026: nova tela "Lista" de membros do Organograma (`RN-ORGANOGRAMA-043`), a pedido do
  usuário — tabela única com todos os membros de todos os cartões, ordem alfabética, busca por
  nome/setor, 3 filtros em cascata (Setor, Cargo/Função na SSP, Cargo/Função externo), incluir/
  editar/excluir reaproveitando o diálogo existente (com um novo campo "Cartão/Setor", visível só
  nessa tela) e exportação CSV (`;`, BOM UTF-8) do resultado filtrado. Zero mudança de API/backend.
  Complementa também `RN-ORGANOGRAMA-040` (sem regra nova): tooltip próprio na lista de "locais" da
  tela mestre-detalhe, posicionado via JS (`position:fixed`) por essa lista rolar.
- 15/12/2026: adicionados ramal e e-mail fictícios aos 5 membros do cartão CGI (ajuste de
  `RN-ORGANOGRAMA-042`, não regra nova), a pedido do usuário. `SEED_VERSION` 39→40; upgrade casa por
  nome e só preenche campo vazio, preservando qualquer contato real já editado manualmente.
- 15/12/2026: cadastrados os primeiros membros reais do diretório de pessoas do Organograma
  (`RN-ORGANOGRAMA-042`), a pedido do usuário, vinculados ao cartão "CGI — Coordenadoria de Gestão
  da Informação", com hierarquia em cascata de dois níveis (Paulo Fernando Silva Ricca no topo;
  Marcelo Tamashiro e Mara Pires subordinados a ele; Marcelo Peixoto Azevedo e Paulo Henrique
  Machado subordinados a Marcelo Tamashiro). Implementado como seed de demonstração
  (`DEMO_ORGANOGRAMA_MEMBROS_SEED`/`buildDemoOrganogramaMembros`, `SEED_VERSION` 38→39) em vez de
  só criado na sessão de teste, para persistir no repositório e valer para qualquer
  navegador/visitante (mesmo padrão dos demais `DEMO_*_SEED`). Verificado via Playwright (login
  Master, busca por "CGI" na lista de locais, expandir todos os níveis): os 5 membros aparecem com
  os cargos corretos, hierarquia correta, subtítulo "5 membros cadastrados" e zero erros de console.
- 15/12/2026: modernizada a tela "Membros do Organograma" do painel administrativo
  (`RN-ORGANOGRAMA-041`), a pedido do usuário ("melhore ela, estruture, modernize"). Cartão de
  membro reescrito com avatar de iniciais, nome em destaque, cargo como subtítulo, tag para cargo
  externo e itens de contato com ícone (em vez do texto antigo unido por "·"); nova classe própria
  (`.organograma-membro-card`) para não afetar visualmente o cadastro de cartões do organograma, que
  reaproveita as mesmas classes estruturais (`.organograma-group`/`.organograma-node`); mantidos os
  botões de texto simples "Editar"/"Excluir", consistentes com o resto do painel. Acrescentado
  também um subtítulo de contagem de membros no cabeçalho do cartão selecionado e um selo colorido
  com o ícone do próprio cartão em cada item da lista "locais" à esquerda. Verificado via Playwright
  (login Master): avatar com iniciais corretas (ex.: "Maria da Silva Santos" → "MS", "Joao" → "JO"),
  tag de cargo externo aparece só quando preenchida, itens de contato com ícone aparecem só quando
  há e-mail/ramal (com fallback "Sem contato cadastrado" quando nenhum existe), subtítulo de
  contagem atualiza após cadastrar membros, zero erros de console.
- 15/12/2026: dois ajustes no organograma público, pedidos em sequência depois da entrega de
  `RN-ORGANOGRAMA-038`. (1) `RN-ORGANOGRAMA-039`: cartões `lateral` do mesmo lado ficavam distantes
  demais entre si, porque formavam uma única fila vertical alternando lado a lado (regra já
  `confirmada` em `RN-ORGANOGRAMA-027`) — mudança estrutural, então parada via `AskUserQuestion`
  antes de implementar; o usuário escolheu reestruturar cada lado em coluna independente (em vez de
  só reduzir o espaçamento), o que por sua vez exigiu reescrever o desenhador do tronco SVG em dois
  trilhos independentes (um por lado), já que o algoritmo anterior assumia posição Y sempre
  crescente na ordem do DOM. Aplicado também à pré-visualização do painel, por consistência (mesmo
  precedente de `RN-ORGANOGRAMA-028`), embora o pedido tenha mencionado só a página pública.
  Verificado via Playwright: distância entre dois cartões do mesmo lado caiu de ~2×altura+2×gap para
  altura+gap (104px medidos, batendo com `88px` de cartão + `16px` de gap); conectores SVG seguem
  desenhando sem erros; fallback de tela estreita (coluna única) continua funcionando; preview do
  painel replica o mesmo comportamento. (2) `RN-ORGANOGRAMA-040`: tooltip nativo do navegador
  (`title`) ao passar o mouse sobre um cartão, pedido para ficar "mais moderno, mais bonito",
  trocado por um balão próprio (`.org-node-tooltip`), reaproveitando o padrão visual já existente do
  tooltip do ícone de informação (`.organograma-info-tooltip`: fundo escuro, texto branco, cantos
  arredondados, seta, transição suave). Aplicado às duas superfícies. Verificado via Playwright:
  atributo `title` removido de `.org-node`; balão escondido por padrão (`visibility:hidden`);
  aparece ao posicionar o mouse sobre o cartão; texto exibido idêntico ao que o `title` mostrava
  antes. Zero erros de console em ambos os testes. Dois ajustes no mesmo dia, logo em seguida: (a) o
  usuário notou que o balão do cartão-raiz ("SSP") aparecia sobreposto ao título "Organograma" —
  investigado e confirmado como falta de espaço vertical entre o fim do título e o topo do balão
  (~9px de folga, insuficiente); corrigido aumentando o `padding-top` de `.organograma-tree-wrap`
  (28px→48px desktop, 20px→36px em telas estreitas) e, por segurança, elevando o `z-index` do
  cartão em `:hover`/`:focus-within` para acima de qualquer outro elemento da página. Reverificado
  via Playwright: folga entre o título e o balão subiu de ~9px para ~29px, captura de tela confirma
  texto do balão totalmente legível, sem sobreposição. (b) o usuário pediu que a forma de exibir ao
  passar o mouse fosse "padrão", incluindo nos cartões de "Autarquia", "Fundos" e "Grupos" (os
  quadros complementares) — esses cartões ainda usavam `title` nativo; migrados para o mesmo
  `.org-node-tooltip`. Também removido um `title` nativo residual que sobrava na descrição truncada
  dentro do cartão (`.org-desc`/`.org-lei`), redundante com o tooltip do cartão inteiro. Verificado
  via Playwright: nenhum `.org-node` ou `.org-desc` da página pública mantém atributo `title`; cartão
  "Autarquia" mostra o balão com o texto esperado. Zero erros de console. Correção adicional no
  mesmo dia, depois que o usuário viu o resultado em tela: a primeira versão de `RN-ORGANOGRAMA-039`
  desenhava **dois trilhos paralelos** (um por lado), o que visualmente parecia "3 linhas" em vez de
  um tronco único — o usuário pediu "todos devem estar ligados a mesma linha e não 3 linhas", com a
  mesma distribuição de cartões por lado (6 de um lado e 5 do outro, no exemplo de 11 cartões).
  Reescrito o desenhador de conectores para um **tronco único que se bifurca para os dois lados a
  cada par** (esquerda e direita da mesma posição, que já caem na mesma `grid-row`), em vez de dois
  trilhos independentes — a divisão de cartões por lado e o espaçamento reduzido entre cartões do
  mesmo lado (ajuste original desta regra) não mudaram, só a forma de desenhar o conector. Aplicado
  às duas superfícies. Verificado via Playwright: distribuição 6/5 preservada, espaçamento entre
  cartões do mesmo lado continua ~104px, pares da mesma posição confirmados na mesma altura
  (`grid-row`), conectores SVG desenhando sem erros nas duas superfícies, fallback de tela estreita
  intacto. Captura de tela confirma visualmente uma única linha vertical central, com setas para os
  dois lados em cada par. Zero erros de console. Correção adicional no mesmo dia: o usuário reportou
  que os cartões "Autarquia", "Fundos" e "Grupos" (quadros complementares) tinham o mesmo problema de
  tooltip, só que **recortado** (corte pela área de rolagem do contêiner), não sobreposto por outro
  elemento — causa raiz diferente da correção anterior, mesma categoria de sintoma. Corrigido
  aumentando o `padding-top` de `.organograma-quadro-tree` de `16px` para `58px`. Verificado via
  Playwright nos três cartões: balão de cada um (`Autarquia`/`Fundos`/`Grupos`) com ~11px de folga
  acima do contêiner e `visibility:visible` ao posicionar o mouse; conectores SVG de cada quadro
  seguem desenhando sem erros. Zero erros de console.
- 15/12/2026: dois ajustes de usabilidade pedidos pelo usuário logo após a entrega do vínculo em
  cascata entre membros ("nos membros cadastrados, não exibir o id" + "exibir os membros vinculados,
  em forma de cascata, aoi clicar expandi[r]"), ajustam `RN-ORGANOGRAMA-038`: (1) o seletor "Membro
  superior" deixa de mostrar o ID em cascata no texto de cada opção (mostra só `"Cargo/Função na SSP
  — Nome"`; o ID continua existindo só para ordenar internamente); (2) a lista de membros de um
  cartão deixa de ser uma tabela plana com coluna de ID e recuo fixo, e passa a ser uma **árvore
  recolhível de verdade** — mesmo padrão visual e de interação já usado pelo cadastro de cartões do
  organograma (`.organograma-group`/`.organograma-node`/`.organograma-toggle`/
  `.organograma-children`): todo membro com vinculados nasce recolhido, um botão ▸/▾ expande ou
  recolhe só os filhos diretos. `#organograma-membros-table` deixou de ser uma `<table>` e passou a
  ser um contêiner da árvore. Testado via Playwright: texto da opção do seletor sem número inicial;
  texto da árvore sem nenhum ID em cascata visível; vincular um membro a outro o torna visível de
  imediato (convenção de "recém-criado nasce expandido", igual aos cartões); clicar no botão ▸/▾
  alterna corretamente entre mostrar e esconder o vinculado; sair da tela e reabrir o mesmo cartão
  reinicia o estado para recolhido. Zero erros de console. `painel.html`, `assets/js/painel.js`,
  `assets/css/styles.css`.
- 15/12/2026: a pedido do usuário ("ao cadastrar um membro, deve possibilitar vinvular ele (cascata)
  a outro membro (usando o padrão do organograma"), membros do organograma passam a poder ser
  vinculados em cascata a **outro membro** (nova `RN-ORGANOGRAMA-038`), no mesmo padrão já usado
  pelos cartões (`parent_id`/`organogramaWouldCycle`/`organogramaCodeMap`): novo campo
  `membro_pai_id`, restrito a membros do mesmo cartão/local; seletor "Membro superior" no pop-up de
  cadastro/edição, mesmo padrão de busca por digitação do "Cartão superior", excluindo o próprio
  membro e seus descendentes (evita laço, validado também no servidor); lista de membros de um
  cartão ganha coluna de ID em cascata (reiniciado por cartão) e recuo visual por profundidade;
  exclusão de um membro passa a excluir em cascata os membros vinculados a ele, com aviso na
  confirmação. Testado via Playwright, login como Master: criar um membro raiz (ID "1"), vincular um
  segundo a ele como superior (ID "1.1", recuo visível); editar o membro raiz confirma que ele não
  pode escolher o próprio subordinado como seu superior (lista de opções fica vazia); validação de
  e-mail inválido continua bloqueando o envio nativamente; excluir o membro raiz exibe aviso "1
  membro vinculado" e remove ambos, sem órfão. Testes diretos na API confirmaram também a defesa em
  profundidade no servidor: tentar fechar um laço (tornar o pai subordinado do próprio filho) e
  tentar vincular a um membro de outro cartão são ambos rejeitados com erro 400. Zero erros de
  console. `assets/js/mock-backend.js`, `painel.html`, `assets/js/painel.js`,
  `assets/css/styles.css`.
- 15/12/2026: dois ajustes de usabilidade na lista de escolha de "Membros do Organograma", a pedido
  do usuário: (1) a lista deixa de mostrar o ID em cascata do cartão (ex.: "1.0 —"), mostrando só
  `sigla — descrição` (mesmo texto já usado nos quadros complementares, `organogramaQuadroLabel`) —
  o ID continua existindo e sendo usado internamente só para ordenar a lista, nunca aparece no texto
  visível; (2) o campo de busca passa a usar a mesma aparência já padronizada no resto do site
  (`.organograma-list-search`: campo branco com ícone de lupa, mesma classe da busca de cartões do
  Organograma e da busca pública de Avisos/Organograma), em vez de um campo de busca sem estilo
  próprio. Ajusta `RN-ORGANOGRAMA-037`. Testado via Playwright: primeiro item da lista exibe
  "SSP — Secretaria da Segurança Pública" (sem ID), campo de busca tem o ícone de lupa via CSS e
  está dentro de `.organograma-list-search`, buscar "ssp" filtra corretamente. Zero erros de
  console. `painel.html`, `assets/js/painel.js`, `assets/css/styles.css`.
- 15/12/2026: a pedido do usuário ("ao clicar em membros do organograma, não exibir um pop up e sim
  uma tela, para escolha"), a etapa de **escolher o local** em "Membros do Organograma" deixou de ser
  um `<dialog>` e virou uma tela própria do painel (`#organograma-membros-view`, ajusta
  `RN-ORGANOGRAMA-037`). Layout mestre-detalhe: lista completa e sempre visível de cartões à esquerda
  (com busca em tempo real e contagem de membros por cartão), detalhe do cartão escolhido à direita —
  em vez do antigo campo de busca com `<datalist>` escondido dentro de um pop-up. O pop-up de
  cadastro/edição de um membro continua existindo (formulário curto, mesmo padrão dos demais
  formulários do Organograma); só a etapa de escolha foi redesenhada. Testado via Playwright, login
  como Master: clicar no botão abre a tela cheia (sem nenhum `<dialog>` aberto), a view Organograma
  fica oculta e o item "Organograma" do menu lateral permanece destacado; lista mostra os 87 cartões
  do seed; busca por "SSP" filtra para 1 resultado; selecionar um cartão mostra o detalhe e marca o
  item como selecionado; criar um membro atualiza a contagem ao lado do cartão na lista; "Voltar para
  Organograma" retorna à view anterior; reabrir a tela sempre volta ao estado vazio (sem seleção
  anterior). Zero erros de console. `painel.html`, `assets/js/painel.js`, `assets/css/styles.css`.
- 15/12/2026: nova tela "Membros do Organograma" no painel administrativo (nova `RN-ORGANOGRAMA-037`,
  nova entidade `E-ORGANOGRAMA-MEMBRO`/`organograma_membros`, `SEED_VERSION` 37) — CRUD de pessoas
  (Nome completo, Cargo/Função na SSP, Cargo/Função em outra instituição, Ramal, E-mail corporativo)
  vinculadas a um cartão do organograma, com busca do "local" por digitação (mesmo padrão do campo
  "Cartão superior"), lista/pré-visualização simples por cartão selecionado (opção confirmada pelo
  usuário entre as alternativas apresentadas) e exclusão em cascata ao excluir o cartão vinculado (ou
  qualquer ascendente dele). Exibição na página pública fica **pendente de decisão do usuário sobre o
  formato** — por enquanto a tela é só administrativa, com `GET /api/organograma-membros` exigindo a
  permissão `organograma` mesmo para leitura (dado pessoal). Testado via Playwright, login como
  Master: abrir a tela, localizar cartão, validação client-side de nome+Cargo/Função na SSP (campos
  `required` bloqueiam o submit nativamente), criar, editar, excluir, e exclusão em cascata ao excluir
  um cartão de teste com um membro vinculado (confirmação menciona o membro que será excluído junto;
  nenhum órfão restou depois). Zero erros de console. `assets/js/mock-backend.js`, `painel.html`,
  `assets/js/painel.js`, `assets/css/styles.css`.
- 15/12/2026: a pedido do usuário, reintroduzido um botão global de expandir no Organograma
  público, ao lado do campo de busca (nova `RN-ORGANOGRAMA-036`, revoga **só essa parte** de
  `RN-ORGANOGRAMA-023`, que tinha removido o botão global em 12/12/2026 por a árvore ter 87 cartões
  e "expandir tudo" ficar impraticamente largo — parei para confirmar com o usuário antes de
  implementar, já que contradizia uma regra `confirmada`, e ele manteve a decisão ciente da mesma
  limitação). Em vez de restaurar o antigo par de botões "Expandir tudo"/"Recolher tudo", virou **um
  único botão alternando rótulo e ação** no mesmo lugar do "Recolher" que já existia: mostra
  "Expandir tudo" quando nada está aberto (clicar abre todos os cartões com filhos, em qualquer
  profundidade) e "Recolher" quando algo está aberto (clicar fecha tudo) — nunca os dois ao mesmo
  tempo. `updateOrganogramaCollapseAllButton()` ganhou a lógica de alternância; a condição de
  visibilidade do botão deixou de ser "algo está aberto" e passou a ser "existe algum cartão com
  filhos na árvore" (cobre também o estado inicial, tudo fechado). `assets/js/organograma.js`.
- 15/12/2026: a pedido do usuário ("considerando a nova regra de cadastro de acesso rápido,
  podemos excluir o campo de ordem de exibição ao cadastrar um novo acesso rápido" — referência à
  reordenação por arrastar, `RN-ACESSO-002`), removido o campo "Ordem de exibição" do pop-up de
  **criação** de acesso rápido (nova `RN-ACESSO-009`). Novo acesso passa a entrar automaticamente na
  menor posição livre entre 1 e 5 (`nextQuickAccessOrder()`, nova função em `painel.js`) — calculada
  a partir das ordens já em uso, não apenas `quantidade atual + 1` (que colidiria sempre que houvesse
  uma lacuna deixada por uma exclusão anterior). O campo continua existindo, visível e obrigatório
  no pop-up de **edição**, inalterado. Nenhuma mudança no mock-backend: o `POST /api/quick-access`
  continua recebendo e validando `display_order` normalmente. Testado via Playwright, login como
  Master: (1) ao abrir "Novo acesso" com 4 cartões já cadastrados, campo oculto, não obrigatório,
  pré-preenchido com "5"; criado com sucesso, lista foi de 4 para 5 itens; (2) ao editar um cartão
  existente, campo visível, obrigatório, com o valor atual; (3) excluído o cartão de ordem 3 (de 5),
  reaberto "Novo acesso" e confirmado prefill "3" (lacuna), criado com sucesso sem erro de ordem
  duplicada. Sem erros de console em nenhum passo. `painel.html`, `assets/js/painel.js`.
- 15/12/2026: usuário pediu um teste de que um novo cartão-raiz (ex.: `2.0`), na página pública,
  não ficasse colado ao cartão-raiz anterior (`1.0`) quando ambos estão recolhidos — deveria haver
  distância entre eles (ajusta `RN-ORGANOGRAMA-006`). Reproduzido via Playwright: injetado um
  segundo cartão-raiz (`descricao: 'Teste Raiz Dois'`, `parent_id: null`) direto no banco simulado
  (`localStorage['sspIntranetDb']`) e medida a distância horizontal entre as duas caixas `.org-node`
  de topo em `organograma.html` — `0px` (coladas). Causa: `.org-tree-canvas` (contêiner que distribui
  os cartões-raiz lado a lado) nunca teve padding/gap entre seus filhos diretos (`.org-branch`),
  diferente de `.org-children>.org-branch{padding:0 10px}`, já existente para irmãos dentro de um
  mesmo grupo de filhos. Corrigido com `.org-tree-canvas>.org-branch{padding:0 10px}` (mesma folga já
  usada nos demais níveis da árvore) — reteste confirmou `20px` de distância entre os dois
  cartões-raiz, sem erro de console e sem alterar o layout de um organograma com um único cartão-raiz
  (caso real atual, só a SSP). `assets/css/styles.css`.
- 15/12/2026: a pedido do usuário, os cartões `1.15.1` ("Assessoria Adjunta da Subsecretaria de
  Políticas e Planejamento Estratégico") e `1.15.2` ("Divisão de Apoio Administrativo") voltam a
  nascer com modo de exibição `arvore` em vez de `lateral` (ajusta a narrativa de
  `RN-ORGANOGRAMA-011`) — esses dois cartões tinham entrado em `lateral` no `SEED_VERSION` 31→32
  (11/12/2026) e o usuário pediu a reversão. Removidos de `ORGANOGRAMA_LATERAL_SEED_DESCRICOES` e
  adicionados a um novo conjunto `ORGANOGRAMA_ARVORE_FORCED_DESCRICOES`, com upgrade que força
  `layout: 'arvore'` nesses dois cartões em bancos já semeados (mesma técnica de reaplicação
  incondicional já usada para marcá-los `lateral`, por ser troca de conteúdo explícita, não
  preenchimento de campo vazio). Os 11 primeiros filhos diretos da Secretaria (1.1-1.11) continuam
  `lateral`, sem alteração. `SEED_VERSION` 35→36. `assets/js/mock-backend.js`.
- 12/12/2026: criada a página `resolucoes.html` (`T-14`, nova), a pedido do usuário, a partir de um
  protótipo fornecido ("prototipo-resolucoes", réplica do site institucional da SSP). Instrução
  explícita: sem gestão/CRUD no painel — resoluções e convênios são cadastrados em outro sistema, a
  Intranet só consome e exibe. Lidos por completo `index.html` (markup/abas/filtros/paginação/diálogo
  de PDFs), `app.js` (dados seed, lógica de filtro/busca/paginação) e `styles.css`/`portal.css` (só
  como referência de layout, não copiados) do protótipo-fonte. Implementado: dois endpoints
  só-leitura no mock-backend (`GET /api/resolucoes`, `GET /api/convenios`, sem `POST`/`PUT`/`DELETE`
  — mesmo padrão já usado em `/api/organograma-quadros`), seed `DEMO_RESOLUCOES`/`DEMO_CONVENIOS`
  transcrito do protótipo (fora de `seedDb`/`localStorage`, já que nunca muda), a página
  `resolucoes.html` com cabeçalho/rodapé/tema padrão da Intranet e `assets/js/resolucoes.js`
  reproduzindo a lógica de abas/busca/filtros/paginação/diálogo de PDF do protótipo, restilizada com
  os componentes e tokens de cor já existentes (`.button`, `.action-icon-btn`, `.pagination-bar`,
  variáveis de tema `--primary-on-light`/`--secondary-on-light`/`--gold`). PDFs de exemplo do
  protótipo copiados para `assets/pdf/resolucoes-convenios/`. Decisão deliberada de divergir do
  protótipo-fonte no seletor "Filtrar período pela data de" (ver `RN-RESOLUCONV-004` e
  `docs/Memoria.md`): no protótipo esse seletor é compartilhado pelas duas abas e quebraria o filtro
  de Resoluções se outra opção fosse escolhida (campo de data inexistente nesse conjunto) — tratado
  como bug do protótipo-fonte, não como regra a replicar; nesta implementação o seletor só existe na
  aba Convênios. `RN-PORTAL-016` passou de `a definir` para `confirmada`. Testado via Playwright:
  troca de abas e navegação por teclado, busca textual e por número/ano, cada filtro isolado e
  combinado (ano/mês/tipo de 31 valores/município), paginação completa, diálogo de PDF com múltiplos
  arquivos e link direto de PDF único (ambos funcionando), "Limpar filtros", aplicação das cores do
  perfil visual ativo e ausência de rolagem horizontal em mobile (390px) — sem erros de console.
  `resolucoes.html`, `assets/js/resolucoes.js`, `assets/js/mock-backend.js`, `assets/css/styles.css`,
  `assets/pdf/resolucoes-convenios/*.pdf`.
- 12/12/2026: a pedido do usuário, a ordem dos itens do cabeçalho da página inicial mudou para
  "Organograma, Resoluções/ Convênios, acessos rápidos, Avisos" (ajusta `RN-PORTAL-001`) — antes era
  "acessos rápidos, Avisos, Organograma". Reordenação pura de HTML: o item de acessos rápidos
  continua sendo inserido via `insertAdjacentHTML('beforebegin', ...)` relativo ao mesmo elemento-
  âncora (`#quick-access-anchor`), que só mudou de posição no `<nav>`; nenhuma lógica de JS precisou
  mudar. Também adicionado o novo item "Resoluções/ Convênios" (`RN-PORTAL-016` nova, `a definir`) logo
  após "Organograma" — a pedido do usuário, que confirmou que a página de destino ainda não existe e
  "será criada no futuro"; por ora é só um item de navegação sem página, sem flag de bloqueio e sem
  gestão no painel. Confirmado via Playwright: ordem renderizada no DOM confere exatamente com a
  pedida, sem erros de console. `index.html`.
- 12/12/2026: usuário reportou dois trechos da árvore principal sem conexão entre a linha que sai de
  um cartão e a linha que chega à seção seguinte dele — a distribuição para "Chefia de Gabinete"/
  "Subsecretaria de Gestão Corporativa"/"Diretoria dos Conselhos..."/"Subsecretaria de Políticas..."
  (filhos diretos da SSP) e a chegada ao cartão "DCDE" (filho de "Subsecretaria de Políticas e
  Planejamento Estratégico") — ajusta `RN-ORGANOGRAMA-031`, item 8 novo. Causa: depois de desenhar a
  lista lateral de um cartão, o tronco pulava direto para a borda inferior do último cartão lateral
  sem desenhar o trecho que liga esse ponto ao ponto de ramificação anterior, deixando um vão real;
  um bug relacionado de sinal também fazia a coluna empilhada (DCDE/DGIP) desenhar 3px para trás em
  vez de descer. Corrigido fechando o trecho que faltava e corrigindo o afastamento da coluna
  empilhada. Confirmado por inspeção direta das coordenadas do `<path>` (sem mais segmentos soltos)
  e por captura de tela da árvore completa expandida, tanto na página pública quanto na
  pré-visualização do painel. `assets/js/organograma.js`, `assets/js/painel.js`.
- 12/12/2026: a pedido do usuário ("no mobile, evitar ao máximo a criação de barra de rolagem
  horizontal"), investigado e corrigido um vão de rolagem horizontal da **página inteira** do
  Organograma no mobile, presente mesmo com a árvore recolhida (ajusta `RN-ORGANOGRAMA-014`). Causa:
  o tooltip do ícone de informação (`#organograma-info-tooltip`, introduzido numa tarefa anterior)
  fica oculto via `visibility:hidden` (não `display:none`), então continua ocupando espaço de
  layout mesmo invisível — centralizado sob um ícone próximo ao lado direito do título, ele se
  estendia ~54px além da borda direita da tela num viewport de 390px, forçando a página inteira a
  ganhar rolagem horizontal. Corrigido de duas formas: (1) o tooltip passou a se centralizar sob o
  título inteiro (`h1`, com `position:relative`) em vez de sob o ícone pequeno, ficando
  automaticamente dentro da área já seguramente contida pelo padding da página; (2)
  `.organograma-page{overflow-x:hidden}` como rede de segurança geral contra qualquer elemento
  futuro que extrapole a largura da tela. Confirmado via Playwright: `document.documentElement.
  scrollWidth` igual ao `innerWidth` tanto com a árvore recolhida quanto totalmente expandida (antes
  da correção, só o tooltip invisível já causava 53px de vão mesmo com a árvore recolhida); tooltip
  continua totalmente visível e legível ao abrir. `organograma.html`, `assets/css/styles.css`.
- 12/12/2026: a pedido do usuário, o ícone de informação do título "Organograma" aproximou mais da
  última letra da palavra, em dois ajustes sucessivos (`margin-left` de 4px para 1px, depois para
  -4px — quase colado na letra "a"). `assets/css/styles.css`.
- 12/12/2026: usuário reportou que clicar no ícone de link do cartão "SSP" não abria o site da SSP
  (ajusta `RN-ORGANOGRAMA-016`). Causa: `.org-toggle` (botão de expandir/recolher) usa
  `position:absolute;inset:0` — cobre o cartão inteiro — e, como vem **depois** de `.org-go` no HTML,
  pintava por cima dele sem que nenhuma das duas regras tivesse `z-index` explícito; qualquer cartão
  com link **e** filhos ao mesmo tempo (a árvore principal só tem um assim: o cartão-raiz "SSP") tinha
  o clique no ícone de link silenciosamente capturado pelo toggle, apesar do ícone aparecer visível e
  clicável. Corrigido com `.org-go{z-index:2}`. Confirmado via Playwright: `elementFromPoint` no
  centro do ícone passou a retornar o próprio `.org-go` (antes retornaria o `.org-toggle`), e o clique
  passou a abrir corretamente uma nova aba com a URL da SSP. `assets/css/styles.css`.
- 12/12/2026: a pedido do usuário, o ícone de informação do título "Organograma" (introduzido na
  tarefa anterior) mudou de posição: de "à frente da palavra, alinhado ao meio da linha" para **do
  lado direito da palavra, próximo à parte superior da última letra** (ajusta `RN-ORGANOGRAMA-001`),
  como uma marca de nota — `position:relative;top:-0.7em`, ícone reduzido de 22px para 16px.
  `organograma.html`, `assets/css/styles.css`.
- 12/12/2026: a pedido do usuário, o cartão "Ouvidoria da Polícia do Estado de São Paulo" (árvore
  principal) ganhou o link oficial `https://www.ssp.sp.gov.br/ouvidoria/` (ajusta
  `RN-ORGANOGRAMA-016`), preenchido no seed e via upgrade (`ORGANOGRAMA_LINK_UPGRADES`) para bancos
  já existentes, mesmo mecanismo do link da SSP. Confirmado via Playwright que o botão de link do
  cartão abre a URL correta em nova aba. `assets/js/mock-backend.js`.
- 12/12/2026: a pedido do usuário, o cartão "Caixa Beneficente da Polícia Militar" (quadro
  Autarquia) ganhou o link oficial `https://www.cbpm.sp.gov.br/cbpm` (ajusta `RN-ORGANOGRAMA-035`),
  preenchido no seed e via upgrade (`ORGANOGRAMA_QUADROS_LINK_UPGRADES`) para bancos já existentes.
  Confirmado via Playwright que o botão de link do cartão abre a URL correta em nova aba.
  `assets/js/mock-backend.js`.
- 12/12/2026: a pedido do usuário, o subtítulo fixo "Estrutura organizacional da Secretaria de
  Segurança Pública." foi retirado da tela e passou a aparecer só sob demanda, num tooltip de um
  ícone de informação colocado à frente da palavra "Organograma" (ajusta `RN-ORGANOGRAMA-001`). O
  tooltip aparece ao passar o mouse (`:hover`/`:focus-visible`, acessível por teclado) e também ao
  clicar no ícone (alterna uma classe `is-open`, para telas sem mouse); clicar fora do ícone fecha o
  tooltip se tiver sido aberto por clique. Confirmado via Playwright: texto some da árvore de
  acessibilidade/leitura da tela por padrão, aparece ao `hover`, alterna ao clicar e fecha ao clicar
  fora. `organograma.html`, `assets/css/styles.css`, `assets/js/organograma.js`.
- 12/12/2026: a pedido do usuário ("o campo de busca devem considerar a busca nos cartões dos
  quadros complementares"), a busca da página pública do Organograma passa a alcançar também os
  cartões da seção Quadros complementares, que até então tinham árvore/estado de expandir-recolher
  totalmente independentes da árvore principal e nenhum atributo de busca (ajusta
  `RN-ORGANOGRAMA-017`). `organogramaQuadroNodeHtml` ganha `data-organograma-search` (mesma
  normalização de acento/caixa já usada na árvore principal); `organogramaQuadroBranchHtml` ganha um
  parâmetro `forceOpen` (espelhando `organogramaBranchHtml`) para expandir temporariamente os ramos
  do quadro durante uma busca ativa, sem alterar o estado que o usuário já tinha escolhido
  manualmente; `applyOrganogramaSearch` passa a destacar cartões e redesenhar os conectores SVG de
  ambas as seções (árvore principal e cada mini-árvore de quadro). Testado com termo que só existe
  num cartão de quadro ("FUNDESP"): quadro expande, cartão é destacado, linha é redesenhada; termo
  limpo reverte ambas as seções ao estado anterior; termo que só existe na árvore principal continua
  funcionando sem regressão. `assets/js/organograma.js`.
- 12/12/2026: a pedido do usuário, os cartões de Quadros complementares passam a seguir o mesmo
  padrão sigla/descrição/link do organograma principal (ajusta `RN-ORGANOGRAMA-035`): campo `link`
  opcional em `organograma_quadros`, com a mesma validação de URL segura (`safeUrl`), badge "🔗" na
  lista do painel e botão circular de link (globo com cursor) na página pública quando preenchido.
  Confirmado de ponta a ponta editando o link de um cartão no painel e verificando o resultado na
  página pública. `assets/js/mock-backend.js`, `assets/js/organograma.js`, `assets/js/painel.js`,
  `painel.html`.
- 12/12/2026: usuário reportou que, na tela Administração, o botão "+ Novo quadro" (cabeçalho da
  seção Quadros complementares) e o botão "+ Novo cartão" do primeiro quadro apareciam colados, sem
  espaçamento. Causa: `#organograma-quadros-admin` não tinha nenhuma margem superior própria, e o
  cabeçalho acima (`.view-heading{align-items:end}`) deixava pouca folga quando a descrição ocupava
  3 linhas. Corrigido com uma nova regra `.organograma-quadros-admin{margin-top:20px}`, aplicada à
  `div` correspondente em `painel.html`. Confirmado medindo a distância real entre o fim do
  cabeçalho e o início da lista (20px após a correção, ~0px antes). `assets/css/styles.css`,
  `painel.html`.
- 12/12/2026: usuário reportou, com captura de tela, que todos os cartões marcados como `lateral`
  tinham "um espaço" nas linhas entre eles e pediu para "aumentar a linha, para que elas fiquem numa
  sequência" sem alterar a distância entre os cartões (ajusta `RN-ORGANOGRAMA-031`, item 7 novo).
  Causa: o tronco vertical entre cartões laterais consecutivos era redesenhado a cada fileira
  partindo da borda inferior do cartão anterior, em vez de continuar do ponto de ramificação onde o
  segmento anterior do tronco havia parado — como o tronco fica no espaço vazio entre as colunas
  alternadas, a lacuna ficava visível, e não escondida atrás de um cartão. Corrigido fazendo cada
  segmento do tronco iniciar exatamente onde o anterior terminou, preservando separado o ponto usado
  pela transição final lateral→árvore (já corrigida por `RN-ORGANOGRAMA-031`, item 5). Confirmado
  por inspeção direta das coordenadas do `<path>` (fim de um segmento = início exato do próximo) e
  por captura de tela mostrando o tronco como uma linha reta contínua. `assets/js/organograma.js`,
  `assets/js/painel.js`.
- 12/12/2026: a pedido do usuário, o ícone do botão circular de link do Organograma público muda de
  uma seta saindo de caixa para um globo com cursor (ajusta `RN-ORGANOGRAMA-016`), e o cartão-raiz
  "Secretaria da Segurança Pública" (SSP) ganha o link oficial `https://www.ssp.sp.gov.br/`
  (preenchido no seed e via upgrade para bancos já existentes, preenche só quando o link ainda está
  vazio). Confirmado que o botão já abre a URL em nova aba (`target="_blank" rel="noopener
  noreferrer"`, mecanismo já existente, sem mudança de código nesse ponto). `assets/js/organograma.js`,
  `assets/js/mock-backend.js`.
- 12/12/2026: a pedido do usuário, campo de busca do Organograma público ganha um botão "×" dentro
  dele para limpar o texto digitado com um clique (ajusta `RN-ORGANOGRAMA-017`), visível só quando
  há texto. `organograma.html`, `assets/js/organograma.js`, `assets/css/styles.css`.
- 12/12/2026: a pedido do usuário, os quadros complementares do Organograma (antes só "Autarquia",
  "Fundos", "Grupos", fixos) passam a ser eles mesmos uma entidade com CRUD completo no painel —
  criar, editar (renomear) e excluir um quadro, não só os cartões dentro dele (`RN-ORGANOGRAMA-035`
  nova, revoga parcialmente a restrição de categorias fixas de `RN-ORGANOGRAMA-033`). Nova entidade
  `organograma_quadro_categorias` (`id`, `nome`, `display_order`), com endpoints `GET` (público),
  `POST`, `PUT /:id`, `DELETE /:id` em `/api/organograma-quadro-categorias`. **Excluir um quadro
  exclui em cascata todos os seus cartões** — decisão confirmada explicitamente com o usuário antes
  de implementar (mesma política já usada para excluir um cartão do Organograma principal com
  filhos), com o aviso de confirmação informando quantos cartões serão perdidos. Os cartões
  (`organograma_quadros`) trocam o campo de texto fixo `categoria` por `categoria_id` (referência
  numérica) — migração automática para bancos já semeados (`SEED_VERSION` 34→35), preenchendo as 3
  categorias originais e convertendo o texto de cada cartão existente para o id correspondente,
  testada simulando um banco pré-migração via Playwright. Página pública passa a buscar a lista de
  quadros via `GET /api/organograma-quadro-categorias` em vez de uma lista fixa no código.
  `assets/js/mock-backend.js`, `assets/js/painel.js`, `assets/js/organograma.js`, `painel.html`.
- 12/12/2026: a pedido do usuário, painel ganha cadastro dedicado (criar/editar/excluir/reordenar)
  para os quadros complementares do Organograma — Autarquia, Fundos e Grupos (`RN-ORGANOGRAMA-033`
  nova, ajusta `RN-ORGANOGRAMA-022`, resolvendo a pendência de "sem CRUD no painel ainda" deixada
  naquela regra). Backend: `POST`/`PUT`/`PUT .../reorder`/`DELETE` em `/api/organograma-quadros`,
  reaproveitando a permissão `organograma` e o padrão de validação/reordenação já usado por
  `organograma_items`. **Bug encontrado e corrigido durante o teste**: o inicializador de `db.seq`
  para bancos **novos** (`seedDb()`) nunca incluía a chave `organograma_quadros` (só
  `organograma_items`); como `nextId()` usa `(db.seq[tabela]||0)+1`, o primeiro item criado pelo
  painel recebia `id:1`, colidindo com o primeiro item já semeado ("Caixa Beneficente da Polícia
  Militar", também `id:1`) — editar o item novo na verdade editava o item semeado (confirmado via
  teste automatizado: a descrição do item editado substituiu a do item semeado errado, com sigla
  em branco). Corrigido adicionando `organograma_quadros: DEMO_ORGANOGRAMA_QUADROS_SEED.length` ao
  objeto `seq` de `seedDb()`. Testado via Playwright: criar, editar, excluir e reordenar
  (arrastar/soltar) dentro de uma categoria, com persistência confirmada após recarregar a página,
  sem erros de console. `assets/js/mock-backend.js`, `assets/js/painel.js`, `painel.html`,
  `assets/css/styles.css`.
- 12/12/2026: a pedido do usuário, campo de busca e botão "Recolher" do Organograma público passam a
  flutuar fixos no canto superior esquerdo da tela, abaixo do cabeçalho, permanecendo visíveis
  enquanto a busca rola a página até o cartão encontrado (`RN-ORGANOGRAMA-034` nova, ajusta
  `RN-ORGANOGRAMA-017`/`023`). Ajuste de `padding-top` no título em telas estreitas para não ficar
  coberto pela caixa flutuante. Confirmado, sem necessidade de mudança de código, que a busca já
  filtrava por sigla **e** descrição desde `RN-ORGANOGRAMA-017` — pedido do usuário de "buscar
  também pela descrição" já estava atendido. `organograma.html`, `assets/css/styles.css`.
- 12/12/2026: usuário reportou que, após a correção da sobreposição do cartão "CIISP-SP" (entrada
  anterior deste histórico), as linhas para os filhos em árvore seguintes (1.12-1.15) passaram a
  parecer "curtas, ou quebradas" (ajusta `RN-ORGANOGRAMA-031`, item 6). Causa: a folga fixa de 60px
  em CSS entre a lista lateral e a fileira em árvore seguinte precisava acomodar tanto a nova margem
  para sair do cartão quanto o afastamento pré-curva antigo (`+20`/`+14`), que juntos não cabiam mais
  no mesmo espaço, sobrando ~25px para curva+linha+seta. Corrigido com uma flag `afterLateral` que
  usa um afastamento menor (`+6`) só nesta transição específica, devolvendo ~39px de orçamento.
  Confirmado por inspeção direta das coordenadas do `<path>` e por captura de tela.
  `assets/js/organograma.js`, `assets/js/painel.js`.
- 12/12/2026: usuário reportou, com captura de tela, que o último filho lateral do item "1.0"
  (SSP, cartão "CIISP-SP") sobrepunha a linha dos demais filhos cadastrados em árvore (1.12-1.15).
  Causa: a linha horizontal que liga o tronco à fileira em árvore nascia 10px abaixo do **centro**
  vertical do último cartão lateral, não da sua borda inferior — com o cartão em altura fixa de
  88px (`RN-ORGANOGRAMA-031`), a linha nascia 14px dentro do próprio cartão. Corrigido (ajusta
  `RN-ORGANOGRAMA-031`) usando `box.bottom-origin.top+10` em vez de `cy+10` em
  `drawOrganogramaLines`/`organogramaPreviewDrawLines`. `assets/js/organograma.js`,
  `assets/js/painel.js`.
- 12/12/2026: a pedido do usuário, três cartões do Organograma que ficaram "sem sigla" na
  transcrição original ganharam sigla confirmada (`RN-ORGANOGRAMA-032` nova, ajusta
  `RN-ORGANOGRAMA-021`): "Diretoria de Gestão de Informações e Projetos" → **DGIP**, "Coordenadoria
  de Gestão da Informação" → **CGI**, "Diretoria de Consolidação de Dados Estatísticos" → **DCDE**
  (descrição mantida como já estava nos três). Adicionado ao seed
  (`DEMO_ORGANOGRAMA_SEED`) e via upgrade (`ORGANOGRAMA_SIGLA_UPGRADES` em `reconcileSeed`) para
  bancos já existentes no navegador do usuário — exigiu incrementar `SEED_VERSION` (33→34), sem o
  qual a reconciliação não roda em bancos já na versão atual (armadilha já registrada em
  `docs/Memoria.md`, quase repetida aqui — só percebida por testar o caminho de upgrade, não só o
  seed novo). `assets/js/mock-backend.js`.
- 12/12/2026: a pedido do usuário, cabeçalho de `organograma.html` e `avisos.html` deixa de linkar
  para a outra página de conteúdo (ajusta `RN-PORTAL-001`): `organograma.html` não exibe mais o
  link "Avisos" e `avisos.html` não exibe mais o link "Organograma" — cada um mostra só "Página
  inicial" e "Adm". `index.html` não foi alterado (continua linkando para as duas, é o hub).
  Removidos `#notices-nav-link` de `organograma.html` e `#organograma-nav-link` de `avisos.html`,
  junto da lógica de mostrar/ocultar correspondente em `assets/js/organograma.js`/
  `assets/js/avisos.js`. `organograma.html`, `avisos.html`, `assets/js/organograma.js`,
  `assets/js/avisos.js`.
- 12/12/2026: usuário reportou, com captura de tela, que o cartão "CIISP-SP" (último item da lista
  lateral da Secretaria) ainda aparecia com a seta do conector sobrepondo a borda do cartão, mesmo
  após a correção de `RN-ORGANOGRAMA-031`. Diagnóstico via inspeção direta do atributo `d` do
  `<path>` confirmou que a folga entre a ponta da seta e a borda do cartão era tecnicamente de 8px
  (conforme projetado), mas visualmente pequena demais para ser percebida como folga em capturas de
  tela/compressão. Ajusta `RN-ORGANOGRAMA-031`: folga do tronco lateral (`--org-lateral-gap`)
  aumentada de 56px para 72px, e o afastamento da ponta da seta até a borda do cartão dobrado de 8px
  para 16px (bend radius 10 + afastamento 16 + sobreposição 5 = 31, dentro do novo orçamento de
  36px) — confirmado visualmente, com folga clara em todos os 11 cartões da lista lateral, inclusive
  "CICC" e "CIISP-SP". `assets/css/styles.css`, `assets/js/organograma.js`, `assets/js/painel.js`.
- 12/12/2026: a pedido do usuário, quatro ajustes visuais no Organograma (`RN-ORGANOGRAMA-031`
  nova, ajusta `RN-ORGANOGRAMA-013`/`023`/`028`): (1) cartões com tamanho padronizado (`height`
  fixa, sigla e descrição com `line-clamp:2`, cortando texto longo — antes um nome completo sem
  sigla podia deixar o cartão bem mais alto, ex.: "CIISP-SP"); (2) sigla em destaque
  (`font-weight:800`) e descrição mais sutil (`color:var(--muted)`), fontes gerais reduzidas; (3)
  mais espaço entre o tronco central e os cartões da lista lateral (coluna do meio 28px→56px) e
  correção de um erro de aritmética no conector SVG que fazia a seta quase encostar/sobrepor
  cartões como "Secretaria Executiva" e "CICC"; (4) conectores dos quadros complementares
  (Autarquia/Fundos/Grupos) restaurados — regressão de `RN-ORGANOGRAMA-028` que havia deixado esses
  quadros sem nenhuma linha. `docs/Memoria.md` ganhou uma lição sobre o erro de aritmética do
  conector. `assets/js/organograma.js`, `assets/js/painel.js`, `assets/css/styles.css`.
- 12/12/2026: a pedido do usuário, três ajustes no painel administrativo do Organograma
  (`RN-ORGANOGRAMA-029` nova, `RN-ORGANOGRAMA-030` nova, ajusta `RN-ORGANOGRAMA-013`): (1) campo de
  busca ao vivo (`#organograma-list-search`) entre a pré-visualização e a lista de cadastro,
  destacando e expandindo ramos em vez de remover cartões da lista (preserva o arrastar/soltar de
  reordenação); (2) etiqueta do modo de exibição (Árvore/Lateral) antes do botão "Editar" de cada
  linha da lista; (3) a legenda de cores e o seletor de cor do cadastro/edição deixam de expandir
  inline dentro do próprio pop-up e passam a abrir como pop-up próprio empilhado por cima (mesmo
  padrão de "Permissões de acesso" do cadastro de administradores). `painel.html`,
  `assets/js/painel.js`, `assets/css/styles.css`.
- 12/12/2026: a pedido do usuário, três ajustes na lista lateral do Organograma
  (`RN-ORGANOGRAMA-028`, ajusta `RN-ORGANOGRAMA-019`/`027`): (1) corrigido
  `ORGANOGRAMA_LATERAL_SEED_DESCRICOES` em `assets/js/mock-backend.js` — 4 strings com erro de
  digitação faziam só 7 dos 11 filhos diretos da Secretaria (`1.1` a `1.11`) nascerem `lateral`;
  agora os 11 nascem corretamente; (2) a lista lateral ganha seta em SVG no mesmo padrão visual do
  resto do organograma, em vez do tronco/talo só em CSS sem seta; (3) cartões `lateral` passam a
  aparecer **acima** da fileira/empilhado `arvore` do mesmo pai, não abaixo. Durante a correção,
  também corrigido um bug anterior (introduzido pelo redesenho de `RN-ORGANOGRAMA-025`): o
  desenhador de conectores não desenhava nenhuma linha para ramos em árvore sem filhos `lateral`
  (buscava o alvo errado depois que os filhos em árvore passaram a ficar sempre dentro de
  `.org-children-row`); e um zoom duplicado nas coordenadas dos conectores, só na pré-visualização
  do painel (que usa `zoom:.72`). `assets/js/organograma.js`, `assets/js/painel.js`,
  `assets/css/styles.css`.
- 12/12/2026: a pedido do usuário (depois de notar que um cartão real marcado "lateral" —
  "Secretaria Executiva" — não aparecia diferente na página pública), o modo de exibição
  `arvore`/`lateral` do cadastro passa a valer **também na página pública**, não só na
  pré-visualização do painel (`RN-ORGANOGRAMA-027`, revoga a restrição de `RN-ORGANOGRAMA-018`/
  `RN-ORGANOGRAMA-019`). Mesma técnica já usada na pré-visualização (fileira/empilhado para cartões
  `arvore`, lista vertical alternando lado para cartões `lateral` sem filhos, tronco central em
  CSS), com classes próprias (`org-lateral-public`/`org-lateral-public-row`). `assets/js/organograma.js`,
  `assets/css/styles.css`.
- 12/12/2026: a pedido do usuário, (1) lista e pré-visualização do painel do Organograma deixam de
  compartilhar o estado de expandir/recolher — agora são independentes (`organogramaListCollapsed`/
  `organogramaPreviewCollapsed`, `RN-ORGANOGRAMA-024` revoga parte de `RN-ORGANOGRAMA-010`); (2) a
  pré-visualização passa a usar o mesmo desenho em pílula do organograma público, em tamanho
  reduzido (`zoom:.72`), em vez de caixas só com ID (`RN-ORGANOGRAMA-025` revoga
  `RN-ORGANOGRAMA-009`, ajusta `RN-ORGANOGRAMA-012`/`RN-ORGANOGRAMA-013`); (3) os quadros
  complementares (Autarquia/Fundos/Grupos) passam a usar o mesmo cartão em pílula com clique para
  expandir — categoria como raiz, itens como filhos (`RN-ORGANOGRAMA-026` revoga parte de
  `RN-ORGANOGRAMA-022`); (4) corrigido cartão duplicando o mesmo texto (sigla ausente) e corrigidas
  as linhas conectoras do organograma público, que apareciam com manchas pretas por falta de
  `fill="none"` nos paths do SVG (ajuste em `RN-ORGANOGRAMA-023`). `assets/js/organograma.js`,
  `assets/js/painel.js`, `assets/css/styles.css`.
- 12/12/2026: a pedido do usuário, removido o botão "Expandir tudo" da árvore pública do
  Organograma — fica só o botão **"Recolher"**, que some quando não há nenhum ramo aberto e, ao
  aparecer, fica **alinhado na mesma linha do campo de busca** (`.organograma-search-row`, antes o
  botão ficava numa linha abaixo da busca). Botão global de expandir removido porque a árvore real
  tem 87 cartões — expandir tudo de uma vez deixava de fazer sentido como atalho (e deixava a
  árvore muito larga); a expansão continua existindo ramo a ramo, pelo `+`/`−` de cada cartão.
  `RN-ORGANOGRAMA-023` ajustada. `organograma.html`, `assets/js/organograma.js`,
  `assets/css/styles.css`.
- 12/12/2026: a pedido do usuário (modelo de referência fornecido em `pr/outputs/modelo/`),
  **redesenho completo da árvore pública do Organograma** e **substituição da estrutura de dados**
  pela transcrição real da SSP-SP (87 cartões). (1) Cartões viram pílulas brancas com selo
  circular de ícone, borda de acento e cores (`color-mix()`) derivadas da cor já salva no cartão
  (`RN-ORGANOGRAMA-013`), botão de link separado (`RN-ORGANOGRAMA-016` ajustada). (2) Árvore nasce
  **recolhida** (só a raiz visível); cada cartão com filhos tem um botão flutuante `+`/`−` que
  expande só os filhos diretos; recolher esquece a expansão de todos os descendentes; botão global
  "Expandir tudo"/"Recolher tudo"; dica de texto contextual abaixo da árvore
  (`RN-ORGANOGRAMA-001`, `RN-ORGANOGRAMA-009`, `RN-ORGANOGRAMA-023`, nova). (3) Busca força a árvore
  inteira a aparecer durante o termo digitado, sem alterar o estado manual de expandir/recolher
  (`RN-ORGANOGRAMA-017` ajustada). (4) Conectores viraram um `<svg>` com linhas curvas e seta,
  recalculado a cada mudança/redimensionamento, com modo "linha" (até o 2º nível) e "empilhado" (3º
  nível em diante) para não deixar a árvore absurdamente larga. (5) Corrigido durante o teste: a
  centralização no cartão-raiz (`RN-ORGANOGRAMA-020`) disparava de novo a cada clique de
  expandir/recolher, forçando a tela a voltar à raiz — corrigido para disparar só uma vez, na carga
  inicial. (6) Campo "Modo de exibição" (`arvore`/`lateral`) continua existindo e editável no
  painel, mas passou a só afetar a pré-visualização do painel, não mais a página pública
  (`RN-ORGANOGRAMA-018`, `RN-ORGANOGRAMA-019` ajustadas). (7) **Estrutura de dados substituída por
  completo**: a transcrição provisória da imagem (85 cartões, `⚠ inferida`) foi trocada pela
  estrutura real fornecida pelo usuário (87 cartões, 6 níveis, 15 unidades diretamente ligadas à
  SSP), sem inventar sigla nem link; troca aplicada mesmo em bancos já semeados, via
  `ORGANOGRAMA_STRUCTURE_VERSION` 1→2 (`SEED_VERSION` 32→33) — substituição integral, não merge
  (`RN-ORGANOGRAMA-011` revogada, `RN-ORGANOGRAMA-021` nova). Pendência do próprio usuário: o
  vínculo entre "Diretoria de Gestão de Informações e Projetos" e o par de coordenadorias abaixo
  dela é `⚠ inferida` (posição/traço comum na imagem, sem linha explícita). (8) **Quadros
  complementares**: Autarquia/Fundos/Grupos voltaram, como três quadros informativos fora da árvore
  (`db.organograma_quadros`, `GET /api/organograma-quadros`), sem CRUD no painel ainda
  (`RN-ORGANOGRAMA-022`, nova). (9) Corrigido texto desatualizado no painel ("A página pública ainda
  não exibe este conteúdo.", de quando a página pública nem existia). `assets/js/organograma.js`,
  `assets/js/mock-backend.js`, `assets/css/styles.css`, `organograma.html`, `painel.html`.
- 12/12/2026: a pedido do usuário, novo refinamento do pop-up de criar/editar cartão do
  Organograma (depois da modernização registrada na entrada seguinte, mesmo dia). (1) Sigla e cor
  do cartão passaram a dividir uma linha no topo (`.organograma-top-row`), Sigla numa coluna
  estreita; seções caíram de três para duas ("Identificação", "Hierarquia"); espaçamentos enxutos —
  o pop-up inteiro passou a caber sem rolagem vertical nem horizontal em alturas de janela comuns
  (`<dialog>` ganhou `overflow-x:hidden`, a barra horizontal era artefato de `overflow:auto` nos
  dois eixos). (2) Cor do cartão virou lista expansível (fechada por padrão, mostrando só a cor
  atual) em vez da grade de 15 círculos sempre visível. (3) Modo de exibição virou flag deslizante
  ("Árvore"/"Lateral", `.yes-no-switch`) no lugar do `<select>`. (4) Lista de sugestões de "Cartão
  superior" passou a seguir a ordem do ID em cascata (1.0, 1.1, 1.1.1, 1.1.1.2, 1.2, 2.0...), via
  `codes.keys()` do `Map` já calculado por `organogramaCodeMap()`, em vez da ordem bruta da API.
  `RN-ORGANOGRAMA-005`, `RN-ORGANOGRAMA-006`, `RN-ORGANOGRAMA-013`, `RN-ORGANOGRAMA-018` ajustadas.
  `painel.html`, `assets/js/painel.js`, `assets/css/styles.css`.
- 12/12/2026: a pedido do usuário, dois ajustes no painel do Organograma. (1) **Pop-up de
  criar/editar modernizado**: campos agrupados em três seções rotuladas ("Identificação",
  "Aparência", "Hierarquia"), rótulo "Descrição" renomeado para "Nome completo", "Vincular a"
  renomeado para "Cartão superior", botão "Confirmar" renomeado para "Salvar cartão", placeholders
  de exemplo nos campos de sigla/nome/vínculo, e o `<dialog>` agora sempre reabre com a rolagem
  interna no topo (`RN-ORGANOGRAMA-004`, `RN-ORGANOGRAMA-005`, `RN-ORGANOGRAMA-006`,
  `RN-ORGANOGRAMA-012`, `RN-ORGANOGRAMA-018` ajustadas; regra genérica de `dialog` ganhou
  `max-height:90vh;overflow:auto`, beneficiando todos os pop-ups do painel, não só este). (2)
  **Pré-visualização expansível por clique**: abre mostrando só o(s) cartão(ões)-raiz, centralizado
  na área visível; clicar numa caixa com filhos expande/recolhe só aquele nível, em cascata — mesmo
  estado de expandir/recolher já usado pela lista de cartões abaixo, agora compartilhado entre os
  dois (`RN-ORGANOGRAMA-009`, `RN-ORGANOGRAMA-010` ajustadas). Como consequência, a área de
  pré-visualização passou a ocupar bem menos altura por padrão. `painel.html`,
  `assets/js/painel.js`, `assets/css/styles.css`.
- 12/12/2026: a pedido do usuário, a página pública do Organograma (`organograma.html`) agora abre
  já centralizada no cartão-raiz (`1.0`), rolando até ele uma vez após a árvore renderizar, sem
  animação (`RN-ORGANOGRAMA-020`, nova). `assets/js/organograma.js`.
- 11/12/2026: a pedido do usuário, mais dois ajustes no seed do Organograma. (1) Os 2 primeiros
  filhos da Subsecretaria de Políticas e Planejamento Estratégico (1.15.1 e 1.15.2) passam a usar
  "lista lateral" (`RN-ORGANOGRAMA-011` anotada; `SEED_VERSION` 31→32). (2) O cartão `1.15.4`
  (sigla `DGIP`) é renomeado de "Diretoria de Gestão de Informações Policiais" para "Diretoria de
  Gestão de Informações Projetos" — sigla continua válida —, com upgrade que renomeia bancos já
  semeados com o texto antigo. `assets/js/mock-backend.js`.
- 11/12/2026: a pedido do usuário, os 11 primeiros filhos diretos da Secretaria (1.1 a 1.11) passam
  a nascer com modo de exibição "lista lateral" em vez de "árvore" (`RN-ORGANOGRAMA-011` anotada).
  `SEED_VERSION` 30→31, com upgrade que reaplica o valor em bancos já semeados (diferente dos
  upgrades anteriores de sigla/cor, aqui o valor é sempre reaplicado, não só quando o campo estava
  vazio, por ser uma troca de conteúdo explicitamente pedida). `assets/js/mock-backend.js`.
- 11/12/2026: a pedido do usuário, três ajustes no painel/organograma. (1) Corrigido bug de
  alinhamento da "lista lateral" (`RN-ORGANOGRAMA-019`): linhas `side-right` tinham o conector
  horizontal colado na base do cartão em vez de centralizado, por um comportamento de
  auto-posicionamento do CSS Grid (o conector caía numa segunda linha implícita sempre que o cartão
  vinha antes dele na ordem das colunas) — corrigido com `grid-row:1` explícito
  (`assets/css/styles.css`). (2) Novo ícone "?" ao lado de "Cor do cartão" no pop-up de
  criar/editar, abrindo um painel com a legenda palavra-chave → cor usada no seed
  (`RN-ORGANOGRAMA-013` estendida; `assets/js/painel.js`, `painel.html`, `assets/css/styles.css`).
  (3) Espaçamento adicionado entre o seletor "Modo de exibição" e o texto de ajuda abaixo dele
  (`painel.html`, `assets/css/styles.css`).
- 11/12/2026: a pedido do usuário (experimental, para testar o resultado visual), novo modo de
  exibição por cartão — "Na árvore" (padrão, inalterado) ou "Na lista lateral do pai" (só com
  efeito em cartão sem filhos): cartões `lateral` saem da fileira horizontal de irmãos e formam uma
  lista vertical abaixo do pai, alternando lado esquerda/direita automaticamente, ligada a um tronco
  vertical comum — reaproveitado tanto na pré-visualização do painel quanto na página pública.
  Também a pedido, removido o olho editorial "Institucional" acima do título da página pública e
  reduzido o espaço entre o título e o subtítulo. Novo campo `layout` em `organograma_items`
  (`SEED_VERSION` 29→30, upgrade de backfill `arvore` para bancos já semeados). Novas regras
  `RN-ORGANOGRAMA-018`, `RN-ORGANOGRAMA-019` (`⚠ inferida`, pendente de confirmação do usuário após
  o teste visual); `RN-ORGANOGRAMA-001` ajustada. `assets/js/mock-backend.js`, `assets/js/painel.js`,
  `assets/js/organograma.js`, `painel.html`, `organograma.html`, `assets/css/styles.css`.
- 11/12/2026: a pedido do usuário, página pública `organograma.html` reconstruída por completo,
  substituindo o espaço reservado: layout moderno em largura inteira (margens laterais reduzidas, só
  o título/busca centralizados), árvore horizontal reaproveitando o layout/conectores já usados na
  pré-visualização do painel, cartões de tamanho padronizado mostrando sigla **e** descrição juntos,
  link abre em nova aba, e campo de busca que destaca (sem esconder) o(s) cartão(ões) correspondentes.
  Também adicionada cor por cartão: paleta fixa de 15 cores suaves escolhida no cadastro/edição no
  painel (lista de círculos clicáveis), aplicada tanto na pré-visualização do painel quanto nos
  cartões da página pública; seed de demonstração ganhou cor automática por categoria (mesma cor para
  todas as Diretorias, Divisões, Serviços etc.), reproduzindo a legenda fornecida pelo usuário.
  Também confirmadas pelo usuário as siglas `DGIP` (`1.15.4`) e `CGI` (`1.15.4.2`). `SEED_VERSION`
  28→29. Revogado o texto de espaço reservado de `RN-ORGANOGRAMA-001`; novas regras
  `RN-ORGANOGRAMA-013` a `RN-ORGANOGRAMA-017`; `RN-ORGANOGRAMA-001`, `RN-ORGANOGRAMA-009` e
  `RN-ORGANOGRAMA-011` ajustadas. `organograma.html`, `assets/js/organograma.js`, `painel.html`,
  `assets/js/painel.js`, `assets/js/mock-backend.js`, `assets/css/styles.css`.
- 11/12/2026: a pedido do usuário, três ajustes no organograma: (1) removidos os cartões-raiz de
  categoria "Autarquia", "Fundos" e "Grupos" (8 cartões ao todo) do seed — `RN-ORGANOGRAMA-011`
  atualizada (93→85 cartões), `SEED_VERSION` 27→28, com upgrade que remove esses cartões também de
  bancos já semeados antes dessa mudança; (2) espaçamento horizontal entre caixas da
  pré-visualização reduzido (`RN-ORGANOGRAMA-009`); (3) cartão sendo arrastado na lista do painel
  passou a ser destacado, mesmo padrão visual já usado em Cadastro de Menu/Avisos
  (`RN-ORGANOGRAMA-007` ampliada). `assets/js/mock-backend.js`, `assets/css/styles.css`.
- 11/12/2026: a pedido do usuário, dois ajustes finais no organograma: (1) layout da
  pré-visualização retomado e refeito para horizontal, de cima para baixo, com pai centralizado
  acima dos filhos (`RN-ORGANOGRAMA-009` reescrita) — pendência deixada na entrada anterior; (2)
  campo "Vincular a" deixou de ser `<select>` e virou texto com busca (`<input list>`/`<datalist>`),
  permitindo digitar para localizar por ID/sigla/nome além de escolher na lista (`RN-ORGANOGRAMA-006`
  ampliada); também ajustado o tooltip da caixa da prévia para mostrar sigla **e** descrição juntas
  (antes mostrava só uma das duas). `painel.html`, `assets/js/painel.js`,
  `assets/css/styles.css`.
- 11/12/2026: a pedido do usuário ("para facilitar a prévia, crie um id... em cascata"), todo
  cartão do organograma ganhou um ID calculado pela posição na árvore (`1.0`, `1.1`, `1.1.1`, `2.0`
  ...; `RN-ORGANOGRAMA-012`), exibido na lista do painel, no select "Vincular a" e, sozinho (sem
  sigla/descrição), dentro de cada caixa da pré-visualização — substituindo o texto que a caixa
  mostrava antes (`RN-ORGANOGRAMA-009` ajustada). Pedido também incluía deixar o organograma com o
  mesmo layout horizontal da imagem enviada pelo usuário; esse ajuste de layout ficou pendente (o
  usuário interrompeu esse pedido e pivotou direto para a solução do ID, que resolve o problema de
  legibilidade sem depender de refazer o CSS da árvore). `assets/js/painel.js`,
  `assets/css/styles.css`.
- 11/12/2026: a pedido do usuário, organograma institucional da SSP-SP semeado por completo (93
  cartões, transcritos manualmente de uma imagem fornecida pelo usuário — `⚠ inferida`,
  `RN-ORGANOGRAMA-011`, aguardando conferência) e lista do painel ganhou expandir/recolher por
  cartão, recolhido por padrão (`RN-ORGANOGRAMA-010`), para a árvore grande não aparecer inteira de
  uma vez. `SEED_VERSION` 26→27. `assets/js/mock-backend.js`, `assets/js/painel.js`,
  `assets/css/styles.css`.
- 11/12/2026: a pedido do usuário, ajuste na pré-visualização do organograma
  (`RN-ORGANOGRAMA-009`): a caixa passa a exibir somente a sigla — ou a descrição completa, se não
  houver sigla — podendo quebrar em até duas linhas; antes exibia um trecho fixo de 20 caracteres
  da descrição. `assets/js/painel.js`, `assets/css/styles.css`.
- 11/12/2026: a pedido do usuário, CRUD completo do organograma no painel (`#organograma-view`):
  criar/editar/excluir cartões (sigla, descrição, link), hierarquia em cascata via "Vincular a"
  (floresta, com prevenção de laço), arrastar-e-soltar para reordenar irmãos (filhos se movem
  junto, por estarem aninhados na lista) e pré-visualização em caixas conectadas. Exclusão de um
  cartão com filhos é sempre em cascata, com aviso prévio da quantidade — decisão confirmada pelo
  usuário via pergunta direta (`AskUserQuestion`), entre cascata/promoção/bloqueio. Nova
  permissão delegável "Organograma" (`RN-PERM-005`), liberada por padrão para administradores
  novos; esta entidade **não** participa da fila "Exigir validação do Master" nesta versão
  (`RN-BLOQ-003`) — pendência registrada para decisão futura. Pop-up de criar/editar só fecha por
  "Confirmar"/"Cancelar" (Esc bloqueado), sem segunda confirmação ao salvar — por pedido explícito
  do usuário, diferente do padrão das demais telas de conteúdo. Página pública
  (`organograma.html`) continua sem nenhum conteúdo real, por pedido explícito ("não fazer nada
  ainda"). Novas regras `RN-ORGANOGRAMA-004` a `RN-ORGANOGRAMA-009`; `RN-ORGANOGRAMA-003`
  atualizada de `a definir` para `confirmada`. Nova entidade `E-ORGANOGRAMA`
  (`organograma_items`), `SEED_VERSION` 25→26. `assets/js/mock-backend.js`, `assets/js/painel.js`,
  `painel.html`, `assets/css/styles.css`.
- 11/12/2026: a pedido do usuário, nova página pública `organograma.html` (link "Organograma" no
  cabeçalho, logo após "Avisos") e novo item "Organograma" no menu CONTEÚDO do painel
  (`#organograma-view`) — ambos apenas espaço reservado, sem o formato do organograma em si, que
  fica para uma tarefa futura. Novo controle "Bloquear página de organograma" em Visão Geral, no
  mesmo padrão do bloqueio de avisos. Novas telas `T-12`, `T-13`; novas regras
  `RN-ORGANOGRAMA-001`, `RN-ORGANOGRAMA-002`, `RN-ORGANOGRAMA-003`; `RN-OVERVIEW-004` e
  `RN-BLOQ-014` ajustadas de três para quatro controles independentes. `organograma.html`,
  `assets/js/organograma.js` (novos); `index.html`, `avisos.html`, `assets/js/main.js`,
  `assets/js/avisos.js`, `painel.html`, `assets/js/painel.js`, `assets/js/mock-backend.js`.
- 08/12/2026: a pedido do usuário, campo de busca com filtro em tempo real (título/descrição,
  ignora acento e caixa) na página pública de avisos. Nova `RN-AVISO-018`. `avisos.html`,
  `assets/js/avisos.js`, `assets/css/styles.css` (`.notices-search`).
- 08/12/2026: a pedido do usuário, seletor "Todos" adicionado ao "Por página" da paginação do
  painel (`RN-AVISO-016`), além de 10/20/50/100 — mostra a lista inteira numa única página.
  Exclusivo do painel; a paginação da página pública (`RN-AVISO-017`) não ganhou essa opção.
  `painel.html`, `assets/js/painel.js`.
- 08/12/2026: a paginação pedida pelo usuário era para a página **pública** de avisos
  (`avisos.html`), não para o painel — mal-entendido corrigido na mesma tarefa. Nova regra
  `RN-AVISO-017`: paginação cliente (10/20/50/100), página padrão **primeira** (diferente do
  painel, que abre na última — `RN-AVISO-016`). `avisos.html`, `assets/js/avisos.js`. A paginação
  do painel administrativo (`RN-AVISO-016`) permanece como ganho adicional.
- 08/12/2026: a pedido do usuário, 30 avisos de teste adicionados ao seed (banner `teste-banner`,
  imagem enviada pelo usuário), inicialmente com o carrossel ligado; depois, também a pedido,
  corrigido para carrossel desligado nesses 30 avisos (com migração automática para quem já os
  tinha com o valor antigo). Também a pedido, a tabela de avisos do painel passou a ser paginada
  no cliente (10/20/50/100 por página), sempre voltando para a última página por padrão — diferente
  do padrão de `RN-AUDIT-009`, que volta para a primeira. Novas regras: `RN-AVISO-015`,
  `RN-AVISO-016`. `assets/js/mock-backend.js`, `assets/js/painel.js`, `painel.html`,
  `images_banner/teste-banner.png` (novo).
- 07/12/2026: a pedido do usuário, ativar ou desativar "Exigir validação do Master" deixou de
  disparar qualquer alteração no site — não desativa mais o carrossel nem os avisos ao ativar, nem
  os restaura ao desativar. Revogadas: `RN-BLOQ-008`, `RN-AVISO-012`. Nova: `RN-BLOQ-014`. Texto de
  `RN-OVERVIEW-004` ajustado (a cascata restante sobre carrossel/avisos é só a do Período
  Eleitoral). Implementado em `assets/js/mock-backend.js` (`PUT /api/change-control`) e
  `assets/js/painel.js` (texto de confirmação do seletor).
- 17/11/2026: nova regra **`RN-AUDIT-009`** — tabela de Logs de Auditoria paginada no cliente
  (10/20/50/100 por página, navegação primeira/anterior/próxima/última), a pedido do usuário.
  `painel.html`, `assets/js/painel.js`, `assets/css/styles.css`.
- 17/11/2026: a pedido do usuário, "Perfis e Permissões" deixou de ser uma tela/entidade separada
  (`T-10`, `E-PERFILACESSO`, ambas revogadas) e passou a viver dentro de **T-05** (Cadastro de
  Usuários): cada Administrador configura suas próprias permissões (um toggle por funcionalidade,
  sem perfil nomeado nem reutilizável) direto no cadastro, via pop-up quando "Administrador" é
  escolhido em "Tipo de acesso". Revogadas: `RN-PERM-001`, `RN-PERM-003`, `RN-PERM-008`,
  `RN-PERFILACESSO-001..005`. Novas: `RN-USR-008`, `RN-USR-009`, `RN-USR-010`, `RN-BLOQ-013`
  (trava de autoaprovação). `RN-PERM-005`-`007`/`009` reescritas para o novo modelo — inclusive
  `RN-PERM-007`, que agora permite delegar "Validações Pendentes" a um Administrador (antes
  Master-exclusivo por decisão interna; revisto a pedido do usuário). Também: lista de
  administradores dividida em abas Ativos/Inativos, com flag deslizante por linha substituindo o
  antigo botão "Excluir" (endpoint `DELETE` mantido na API, só não é mais chamado pela UI); 4
  administradores de demonstração extras semeados (2 ativos, 2 inativos) para popular as novas
  abas. Implementado em `assets/js/mock-backend.js`, `painel.html`, `assets/js/painel.js`,
  `assets/css/styles.css`.
- 17/11/2026: nova regra **`RN-AUDIT-008`** — Log de Auditoria passou a vir com 10 registros de
  demonstração semeados (`buildDemoAuditLogs()`), cobrindo login/logout, criação/edição de
  conteúdo, login malsucedido, ação negada e aprovação de fila; navegadores que já tinham
  `audit_logs` vazio (versão anterior) recebem os mesmos registros numa migração automática
  (`SEED_VERSION` 22→23). Motivo: tela aparecia vazia para quem via o protótipo pela primeira vez
  (nenhuma ação havia sido registrada ainda), a pedido do usuário.
- 17/11/2026: dois ajustes na tela de Logs de Auditoria (`T-11`), a pedido do usuário: (1) o campo
  `detail` deixou de ser o trace técnico cru (`PUT /api/menu/3 -> 200`) e passou a ser uma frase
  legível em PT descrevendo a ação (nova regra em `RN-AUDIT-003`, função `describeAudit` em
  `assets/js/mock-backend.js`) — nunca inclui senha/hash, mesmo quando o payload original os
  contém; (2) nova regra **`RN-AUDIT-007`**: cada linha ganhou um ícone que abre um pop-up com os
  dados estruturados completos do registro, incluindo os campos técnicos (método/rota/status/
  mensagem), agora guardados separadamente na entrada do log em vez de concatenados em uma string
  só. Implementado em `assets/js/mock-backend.js`, `painel.html` (`#audit-detail-dialog`) e
  `assets/js/painel.js`. Reorganização do menu lateral do painel em três grupos (Geral/Conteúdo/
  Administração), também a pedido do usuário, sem mudança de regra de negócio — ver
  `docs/DESIGN-SYSTEM.md`.
- 17/11/2026: três funcionalidades novas na área administrativa, a pedido do usuário:
  1. **Identidade Visual**: renomeação de rótulo — "Cabeçalho e Rodapé" (menu lateral e título da
     tela, `T-06`) passa a se chamar "Identidade Visual". Nenhuma regra de comportamento mudou; o
     bloqueio do perfil "Período Eleitoral" (`RN-PERFIL-010`) continua idêntico.
  2. **Perfis e Permissões** (`T-10`, nova entidade `E-PERFILACESSO`): o antigo papel fixo único
     "Administrador do Site" (`role: "site"`) foi substituído por perfis de acesso configuráveis
     pelo Master, com matriz de permissões por área × ação. `RN-PERM-001` (`"não há outros papéis"`)
     foi **revogada**, substituída por `RN-PERM-005`–`RN-PERM-009`. O perfil semeado "Administrador
     do Site" replica exatamente o comportamento antigo, para não quebrar usuários já cadastrados
     (migração automática e não destrutiva em `assets/js/mock-backend.js`, `SEED_VERSION` 21→22).
     Por decisão de segurança (evitar escalonamento de privilégio), as áreas Usuários, Validações
     Pendentes e Perfis e Permissões continuam exclusivas do Master no backend, independentemente
     da matriz (`RN-PERM-006`) — registrado aqui como decisão de implementação, não pedido
     explícito do usuário sobre esse detalhe específico.
  3. **Trava de último Master generalizada** (`RN-USR-007`): `RN-USR-005b` (protegia só o CPF fixo
     de demonstração contra exclusão) foi **revogada** e substituída por uma regra mais ampla, que
     bloqueia excluir, desativar ou rebaixar qualquer conta Master quando for a última ativa.
  4. **Logs de Auditoria** (`T-11`, nova entidade `E-LOG`): tela somente leitura registrando login
     (sucesso/falha), logout, mutações administrativas e tentativas negadas por permissão, com
     filtros por usuário/área/ação/período. Não registra chamadas `GET` (decisão para não poluir o
     log com tráfego público do portal — ver `RN-AUDIT-004`).

  Validação: `node -c` em `assets/js/mock-backend.js` e `assets/js/painel.js` (sintaxe OK); harness
  Node ad hoc (descartado após a execução, mesmo padrão já usado em tarefas anteriores) cobrindo
  login/perm granular/negação de permissão/log de auditoria/trava de último Master/proteção do
  perfil semeado contra exclusão — todos os cenários passaram.

- 13/11/2026: nova regra **`RN-PORTAL-015`** — ícones de redes sociais do rodapé público agora
  ficam ocultos enquanto o perfil "Período Eleitoral" está ativo, voltando a ser exibidos ao ativar
  qualquer outro perfil (`window.applySspFooter` em `assets/js/theme.js`).
- 13/11/2026: reescrita completa do documento a pedido do usuário — reorganizado por tela (`T-NN`)
  e entidade (`E-NOME`), com ID estável e status (`confirmada`/`⚠ inferida`) em cada regra. Nenhuma
  regra de negócio de fato mudou nesta tarefa (documentação apenas); foram corrigidas duas
  referências desatualizadas a um antigo backend SQLite (seção "Cadastro Menu" e "Visão Geral
  administrativa", migração já registrada em `docs/ARQUITETURA.md` desde 11/11/2026) e adicionadas
  três regras implementadas no código, mas não documentadas antes. Todo o histórico de decisões
  anterior a esta data foi preservado abaixo.
- 13/11/2026: resolvidas com o usuário, uma a uma, as três divergências levantadas na reescrita
  acima (`RN-USR-005`, `RN-MENU-006`, `RN-PERFIL-014`), todas promovidas de `⚠ inferida` para
  `confirmada`:
  - **`RN-USR-005b`** (nova): restaurada em código a proteção ao cadastro "Administrador Master"
    principal da demonstração (CPF `000.000.000-00`) — não pode mais ser excluído por nenhum
    administrador, nem mesmo por outro Master (`MASTER_PRINCIPAL_CPF` em
    `assets/js/mock-backend.js`, checado em `DELETE /api/users/<id>`).
  - **`RN-MENU-006`**: confirmado como recurso intencional, sem alteração de código — itens de
    menu continuam com flag de status individual e botão dedicado no painel.
  - **`RN-PERFIL-014`**: corrigido em código — o branch `delete` de perfil em `applyPendingChange`
    (`assets/js/mock-backend.js`) deixou de ignorar silenciosamente a exclusão quando violaria uma
    invariante (perfil ativo, Paleta Padrão, quantidade mínima) e passou a lançar erro, fazendo a
    aprovação falhar com a mesma mensagem genérica das demais entidades e mantendo a solicitação
    pendente, em vez de reportar sucesso sem efeito real.
- 11/11/2026: seção Autenticação atualizada para refletir a migração para protótipo estático
  (sem servidor); demais regras de negócio permanecem válidas, apenas a camada de persistência mudou.
- 11/11/2026: seção "Página de avisos" corrigida — o bloqueio deixou de retornar HTTP 403 real
  (não há mais servidor) e passou a ser um redirecionamento client-side sem valor de segurança real.
- 11/11/2026: "Gestão do Cabeçalho" atualizada — logomarca passou de campo de texto (nome de
  arquivo) para upload de imagem; título da página passou a ser fixo ("Intranet SSP") em todos
  os perfis, não mais editável por perfil.
- 11/11/2026: adicionada a regra de perfil protegido (sem edição/exclusão por ninguém); semeados
  2 perfis visuais extras de demonstração: `Período Eleitoral` (protegido) e `Governo Tarcísio`
  (não protegido, pode ser editado/excluído pelo Master normalmente).
- 11/11/2026: perfil ativo por padrão no seed passou de `Paleta Padrão` para `Governo Tarcísio`.
- 11/11/2026: nova seção "Acessos Rápidos" — os 4 links fixos do cabeçalho público viraram uma
  entidade editável (até 5, com ocultar/exibir), gerenciada em Gestão do Cabeçalho.
- 11/11/2026: seção renomeada de "Gestão do Cabeçalho" para "Cabeçalho e Rodapé"; adicionada a
  subseção "Rodapé" (endereço, contato e redes sociais, exclusivo do Master).
- 11/11/2026: dados de demonstração do rodapé preenchidos com endereço/telefone/horário de
  atendimento (mock fornecido pelo usuário, sede da SSP-SP); adicionado o campo "Horário de
  atendimento".
- 11/11/2026: os 4 acessos rápidos passaram de âncoras internas (`#civil` etc.) para os links
  oficiais reais dos respectivos órgãos, abrindo em nova aba.
- 11/11/2026: "Instituições e serviços" ganhou 15 itens de demonstração com sistemas internos
  reais da SSP-SP (Lista Ramais, Infocrim, RH, FISP etc.), cada um com descrição e URL; o link
  de "Polícia Civil" nos acessos rápidos foi simplificado para `https://www.policiacivil.sp.gov.br/`.
- 11/11/2026: os 4 acessos institucionais foram removidos de "Instituições e serviços" a pedido
  do usuário (continuam só nos Acessos Rápidos). Rodapé: Facebook/Instagram/YouTube semeados com
  perfis oficiais reais; corrigido bug visual de borda branca/invisível ao focar campos quando o
  perfil ativo tem cor secundária clara (ver `docs/Memoria.md`).
- 11/11/2026: banner de aviso passou de campo de texto (nome-base) para upload de imagem, no
  mesmo padrão da logomarca; semeados 4 avisos de demonstração com banner, descrição longa e
  botão "Acesse Aqui", já ativos e no carrossel.
- 11/11/2026: botão "Acesse Aqui" dos avisos "O que é uma Hospitalidade no Serviço Público?" e
  "São Paulo por Todas" passou a usar links específicos fornecidos pelo usuário, em vez do link
  genérico da SSP; os demais avisos de demonstração continuam com o link genérico.
- 11/11/2026: descrições de "Campanha de Arrecadação de Prendas" e "São Paulo por Todas"
  ampliadas com mais detalhes; botão "Acesse Aqui" removido do aviso de Arrecadação; ordem dos 4
  avisos de demonstração invertida (São Paulo por Todas passou a ser o primeiro, Arrecadação o
  último).
- 11/11/2026: novo aviso de demonstração "Consulta ao Conselho de Usuários – Avalie os Serviços de
  Segurança Pública" adicionado como o primeiro da ordem (à frente de São Paulo por Todas), para
  também aparecer no pop-up de destaque da página inicial (primeiro aviso ativo com banner).
  Banner próprio (`banner_ConselhoUsuarios.png`), descrição baseada em conteúdo fornecido pelo
  usuário e botão "Participe" com link para o Portal Fala.SP.
- 11/11/2026: adicionada a regra de quantidade mínima de perfis (além do Período Eleitoral, ao
  menos mais um perfil é obrigatório) e a cascata de ativação do Período Eleitoral (bloqueia a
  página de avisos, suprime o pop-up de destaque, desativa o carrossel e inativa todos os avisos;
  ao sair do perfil, a página de avisos e o carrossel voltam a ficar disponíveis automaticamente,
  mas os avisos individuais continuam inativos até o Master reativá-los manualmente, um a um).
- 11/11/2026: rodapé público reorganizado — e-mail e telefone passaram a ficar na mesma linha;
  endereço, contato e horário de atendimento ganharam ícones; texto de "Desenvolvido por" alterado
  de "Desenvolvido pelo GTI" para "CGI - Coordenadoria de Gestão da Informação" (reconciliação
  atualiza quem ainda tinha o texto antigo, sem tocar em customização real do Master). SEED_VERSION
  14->15.
- 11/11/2026: corrigido o comportamento de saída do Período Eleitoral — o usuário esclareceu que
  página de avisos, carrossel e avisos da página inicial devem voltar a ser exibidos
  automaticamente ao ativar outro perfil (reativação em massa de todos os avisos), substituindo o
  comportamento anterior (flags preservadas, exigindo reativação manual item a item).
- 11/11/2026: simplificado o texto do pop-up de confirmação ao ativar "Bloqueio de alterações" —
  passou a exibir apenas a regra principal (validação obrigatória do Master para alterações de
  Administradores do Site), a pedido do usuário, em vez da lista completa de consequências. O
  comportamento de fato (avisos/carrossel desativados ao bloquear) não mudou, só o texto exibido.
- 11/11/2026: a pedido do usuário, criação/edição/exclusão/ativação de perfil por um Administrador
  do Site passou a exigir aprovação do Master sempre (não mais só quando o bloqueio geral de
  alterações está ligado). Ao confirmar a ação, o Administrador do Site recebe uma mensagem
  orientando a contatar um Administrador Master para solicitar a aprovação.
- 11/11/2026: ícones de redes sociais do rodapé trocados de badge de letra única para a logomarca
  real (`assets/images/social/`), com escolha automática entre tema claro/escuro conforme o
  contraste do fundo do rodapé (cor primária do perfil visual ativo).
- 12/11/2026: novo item "Resoluções SSP" adicionado como último de "Instituições e serviços"
  (`https://www.intranet.ssp.sp.gov.br/intranetV3/assets/resolucoes/`), a pedido do usuário.
  SEED_VERSION 19->20.
- 12/11/2026: novo item "Almoxarifado" adicionado como último de "Instituições e serviços"
  (`https://www.intranet.ssp.sp.gov.br/intranetV3/assets/almoxarifado/`), a pedido do usuário.
  SEED_VERSION 20->21.
- 11/11/2026: a pedido do usuário, o favicon do site passou a acompanhar a logomarca do perfil
  visual ativo — troca automaticamente junto com a troca de perfil.
- 11/11/2026: a pedido do usuário, adicionado indicador numérico destacado (badge vermelho,
  animação sutil de pulso) no item "Validações pendentes" do menu do Master, com a quantidade de
  solicitações pendentes; oculto quando a fila está vazia.
- 11/11/2026: a pedido do usuário, favicon de perfis com cor primária preta (ou quase) passou a
  compor a logo sobre um fundo preto (via canvas), em vez de exibi-la direto — logos pensadas para
  fundo escuro (traço claro/branco) ficavam ilegíveis sobre o fundo claro da aba do navegador.
- 11/11/2026: novo aviso de demonstração "Agência SP — Sua Fonte de Informações do Governo de São
  Paulo" cadastrado como o último da ordem (`images_banner/ssp-agenciaSP.png`), para ficar
  "ativo só no carrossel" a pedido do usuário: por ficar fora dos "5 primeiros avisos" da home
  (regra já existente), não aparece como card na página inicial, mas continua no carrossel e na
  listagem completa de avisos.html. Botão "Acesse Aqui" → agenciasp.sp.gov.br. SEED_VERSION 15->16.
- 11/11/2026: revertida a composição de favicon com fundo preto (perfis de cor primária preta) —
  usuário não gostou do resultado visual. Favicon volta a exibir a logo diretamente em todos os
  perfis, sem composição.
- 11/11/2026: novo aviso de demonstração "Hospitalidade no Serviço Público — Registre no
  SP-Agendas" cadastrado como o último da ordem (`images_banner/hospitalidade-banner-2560x397.png`),
  também "ativo só no carrossel" (mesmo mecanismo do Agência SP). O aviso original de Hospitalidade
  teve `active_carousel` desligado (substituído por este no carrossel), permanecendo ativo
  normalmente como card/listagem. SEED_VERSION 16->17.
- 11/11/2026: descrição do aviso "Consulta ao Conselho de Usuários" substituída por versão com
  parágrafos e itens de lista separados por quebra de linha, a pedido do usuário — já suportado
  pelo CSS existente (`white-space: pre-line`), sem necessidade de mudança de renderização.
  SEED_VERSION 17->18.
- 11/11/2026: usuário substituiu diretamente no disco os arquivos `banner_ConselhoUsuarios.png` e
  `Hospitalidades.png` por versões largas (2560x397): `avaliacao-seguranca-publica-banner-2560x397.png`
  (Conselho de Usuários) e `hospitalidade-banner-2560x397.png` (Hospitalidade). O aviso separado
  "Hospitalidade no Serviço Público — Registre no SP-Agendas" (criado na entrada anterior do
  histórico como item carrossel-only) foi consolidado de volta no aviso original de Hospitalidade,
  que passou a usar o novo banner largo e voltou a ficar ativo no carrossel — evitando duplicidade
  de avisos sobre o mesmo tema. `AcessoRapido.png` também foi removido do disco (não estava em uso
  por nenhum aviso) e retirado do manifesto. SEED_VERSION 18->19.
- 17/12/2026: a pedido do usuário, ajustes na página `resolucoes.html` espelhando mudanças feitas
  por ele mesmo no protótipo-fonte mais recente (`phenriquemachado26/prototipo_dtp`, pasta `dist`,
  lido via API pública do GitHub para confirmar o texto exato antes de implementar). Mudanças
  (`RN-RESOLUCONV-002`, `RN-RESOLUCONV-003`, `RN-RESOLUCONV-004`): (1) aba e título/texto
  introdutório "Convênios firmados" → "Convênios diversos"; (2) novo filtro "Interessado" na aba
  Convênios, entre "Tipo de ajuste" e "Município" (dado `interessado` já existia no seed desde
  12/12/2026, só faltava o controle de filtro); (3) campo "Filtrar período pela data de" deixou de
  vir preenchido com "Publicação", passando a ficar em branco com o texto de apoio "Escolha o tipo
  de data" (comportamento do filtro não muda: vazio continua caindo em `publicacao`); (4) busca
  textual passou a cobrir qualquer campo de texto do cadastro (antes era uma lista fixa de campos,
  que deliberadamente excluía `interessado`); (5) placeholder do campo de busca da aba Resoluções
  → "Busca de resoluções e resoluções conjuntas...". Grid de filtros da aba Convênios
  (`.resolucoes-filter-fields.is-agreement`) ajustado de 5 para 3 colunas iguais, para acomodar o
  6º campo em 2 linhas equilibradas. `resolucoes.html`, `assets/js/resolucoes.js`,
  `assets/css/styles.css`. Validado por leitura de código e `node -c` (sintaxe); sem ferramenta de
  navegador disponível nesta sessão para teste visual interativo — recomenda-se conferência manual
  rápida (troca de aba, filtro "Interessado", busca por um termo presente só em `interessado`) na
  próxima sessão com acesso a browser.
- 17/12/2026: dois ajustes no pop-up de integrantes do Organograma (`RN-ORGANOGRAMA-045`), a pedido
  do usuário. (1) Removido o selo de contagem (ícone de pessoas + número) exibido no cartão do
  organograma quando ele tem integrantes cadastrados — cartão continua clicável/focável
  normalmente, só o selo visual saiu; classe `.org-members-badge`, sem mais uso, removida de
  `styles.css` (comentário de `.organograma-search-nav` que citava essa classe como referência de
  estilo também ajustado, para não apontar para uma classe inexistente). `assets/js/organograma.js`,
  `assets/css/styles.css`. (2) Corrigido bug de contraste no `hover` do botão "Fechar" do rodapé do
  pop-up (`.org-members-footer-close`): o estado normal usa fundo `--blue-2`/texto `--on-secondary`
  (cores da cor secundária do perfil), mas o `hover` trocava só o fundo para `--navy` (cor primária)
  sem trocar a cor do texto — em um perfil onde `color_primary`/`color_secondary` exigem texto de
  contraste oposto, o texto ficava da mesma cor do fundo no `hover` (reportado pelo usuário como "o
  botão fica sem texto"). Troca para o par já usado em `.button-primary:hover`
  (`--secondary-hover`/`--on-secondary-hover`), que mantém o par fundo/texto coerente com o estado
  normal do botão em qualquer perfil visual. `assets/css/styles.css`. Validado por leitura de
  código (cadeia de variáveis em `theme.js`/`styles.css`); sem ferramenta de navegador disponível
  nesta sessão para confirmar visualmente em cada perfil.
- 17/12/2026: pop-up de criar/editar cartão do Organograma (`RN-ORGANOGRAMA-046`, nova) passa a
  buscar, em tempo real, os nomes completos já cadastrados enquanto o usuário digita, e a bloquear
  nome completo duplicado (cliente + servidor, HTTP 409), a pedido do usuário. Comparação
  case-insensitive só para detectar duplicidade — confirmado com o usuário que a grafia exibida
  continua a mesma já usada hoje, mesmo que o cadastro tenha sido feito todo em maiúsculas; nenhuma
  normalização foi aplicada ao texto armazenado/exibido. `painel.html`, `assets/js/painel.js`,
  `assets/js/mock-backend.js`, `assets/css/styles.css`. Validado por leitura de código e `node -c`
  (sintaxe) nos dois arquivos JS; sem ferramenta de navegador disponível nesta sessão para teste
  visual interativo — recomenda-se conferência manual (digitar um nome já existente e um
  duplicado, inclusive em maiúsculas) na próxima sessão com acesso a browser.
- 17/12/2026: corrigido bug de contraste reportado pelo usuário no `hover` do botão "← Voltar para
  Organograma" (`RN-ORGANOGRAMA-047`, nova) — ficava ilegível sobre o fundo claro quando o perfil
  visual ativo usa uma cor secundária clara, por usar `var(--blue-2)` (cor crua do perfil, sem ajuste
  de contraste) em vez de `var(--secondary-on-light)` (variável já calculada para garantir contraste
  mínimo contra fundo claro). `assets/css/styles.css`. Validado por leitura da cadeia de variáveis em
  `theme.js` (`themeVisibleOn`); sem ferramenta de navegador disponível nesta sessão para confirmar
  visualmente com um perfil de cor secundária clara.
- 18/12/2026: no cartão de integrante do painel público do Organograma (`RN-ORGANOGRAMA-048`, nova,
  ajusta `RN-ORGANOGRAMA-045`), a pedido do usuário, campo não preenchido no cadastro do membro
  (cargo externo, cargo na SSP, ramal ou e-mail) deixa de mostrar "Não informado" — a linha some do
  cartão; se ramal e e-mail estiverem ambos ausentes, o bloco de contato inteiro some junto, para não
  sobrar borda/área vazia. Escopo confirmado via `AskUserQuestion` (contrariava texto já `confirmada`
  de `RN-ORGANOGRAMA-045`). `assets/js/organograma.js` (`orgMemberContactItemHtml`,
  `orgMemberCardHtml`), `assets/css/styles.css` (remove `.org-member-cargo-externo.is-empty` e
  `.org-member-contact-item.is-empty`, sem uso). Validado por `node --check` (sintaxe); sem
  ferramenta de navegador disponível nesta sessão para confirmar visualmente — recomenda-se
  conferência manual (membro com campos vazios) na próxima sessão com acesso a browser.
- 18/12/2026: no cadastro de Membros do Organograma, possibilitado mover um membro de um cartão/setor
  para outro direto no próprio cadastro (`RN-ORGANOGRAMA-049`, nova, ajusta `RN-ORGANOGRAMA-037`), a
  pedido do usuário — sem precisar mais excluir o membro de um cartão e recriá-lo em outro. O campo
  "Cartão/Setor" do pop-up de edição, que antes só aparecia vindo da tela "Lista"
  (`RN-ORGANOGRAMA-043`), passa a aparecer também ao **editar** um membro já existente a partir da
  tela mestre-detalhe "Membros do Organograma" — continua oculto só ao **criar** um membro novo
  nessa tela (atalho de auto-preencher pelo cartão já selecionado, mantido). Reaproveita 100% da
  lógica e validação já existentes (troca de cartão invalida "Membro superior" de outro cartão;
  backend já permitia mudar `organograma_item_id` livremente, recalculando `display_order` para o
  fim do novo grupo). Nova variável `organogramaMembroSetorEditable` substitui
  `organogramaMembroDialogFromList` como condição de exibir/validar o campo.
  `assets/js/painel.js` (`openOrganogramaMembro`, listener do campo, `onsubmit` do formulário).
  Validado por `node --check` (sintaxe); sem ferramenta de navegador disponível nesta sessão para
  confirmar visualmente — recomenda-se conferência manual (editar um membro na mestre-detalhe e
  trocar o Cartão/Setor) na próxima sessão com acesso a browser.
- 18/12/2026: dois ajustes no cadastro de membro do Organograma (`RN-ORGANOGRAMA-050`, nova), a
  pedido do usuário. (1) Ajusta `RN-ORGANOGRAMA-049`: mover um membro com vínculos para outro
  cartão/setor passa a pedir confirmação (Sim/Não) perguntando se os vínculos (toda a cadeia abaixo
  dele) acompanham a mudança — "Sim" move a árvore inteira junto, mantendo os vínculos internos;
  "Não" move só o membro editado, e seus filhos **diretos** ficam sem superior no cartão antigo
  (netos não são afetados, continuam com o próprio pai deles). Escopo confirmado com o usuário via
  `AskUserQuestion` antes de implementar. (2) Novo campo "Membros subordinados" (lista de
  checkboxes) no cadastro/edição de membro: além do único "Membro superior" existente (filho de
  um), permite marcar vários membros já existentes do mesmo cartão para virarem subordinados do que
  está sendo salvo (pai de muitos) — exclui o próprio membro e seus ancestrais (evita laço); marcar
  alguém que já tem outro superior move automaticamente o vínculo (confirmado com o usuário via
  `AskUserQuestion`, em vez de bloquear a seleção); disponível tanto ao criar quanto ao editar
  (confirmado com o usuário). `POST /api/organograma-membros` passou a devolver `id` no corpo da
  resposta (`docs/API.md`, aditivo) para suportar a reatribuição ao criar um membro novo. Nenhuma
  mudança de modelo de dados nem de validação de backend — reaproveita `PUT
  /api/organograma-membros/:id` já existente. `assets/js/painel.js`, `assets/js/mock-backend.js`,
  `painel.html`, `assets/css/styles.css`. Validado por teste de lógica isolado em Node (descendentes,
  ancestrais, ordem "pai antes do filho" ao mover, exclusão de candidatos por ciclo) e `node --check`
  (sintaxe); sem ferramenta de navegador disponível nesta sessão para confirmar visualmente —
  recomenda-se conferência manual (mover membro com filhos e netos nas duas opções; marcar/desmarcar
  subordinados criando e editando) na próxima sessão com acesso a browser.
- 18/12/2026: simplificado o cadastro de membro do Organograma (`RN-ORGANOGRAMA-051`, nova), a pedido
  do usuário — "não teremos mais vínculos". Revogadas `RN-ORGANOGRAMA-038` e `RN-ORGANOGRAMA-050`:
  removido por completo o conceito de vínculo/hierarquia entre membros (`membro_pai_id`, campos
  "Membro superior"/"Membros subordinados", confirmação de mover-com-vínculos, exclusão em cascata
  entre membros, lista em árvore recolhível). Cartão de membro volta aos 5 campos originais de
  `RN-ORGANOGRAMA-037`. **Mantidos sem alteração de comportamento**: mover membro entre cartões/
  setores (`RN-ORGANOGRAMA-049`) e arrastar-e-soltar para reordenar (`RN-ORGANOGRAMA-041`/`042`),
  este último com o escopo do grupo de irmãos simplificado para "todo membro do mesmo cartão" (antes,
  também segmentado por `membro_pai_id`). Pop-up público de integrantes (`RN-ORGANOGRAMA-045`) volta
  a ordenar só por `display_order` (`orgMembersSortFlat`), em vez de respeitar hierarquia
  (`orgMembersSortHierarchical`, removida). Migração (`SEED_VERSION` 44→45) achata a ordem de cada
  cartão em profundidade antes de remover `membro_pai_id`, preservando a ordem já exibida para quem
  já tinha vínculos cadastrados. `assets/js/painel.js`, `assets/js/mock-backend.js`,
  `assets/js/organograma.js`, `painel.html`, `assets/css/styles.css`. Validado por `node --check`
  (sintaxe) nos três arquivos JS, grep de confirmação de zero referências remanescentes aos
  identificadores removidos, e teste de lógica isolado em Node da migração de achatamento; sem
  ferramenta de navegador disponível nesta sessão — recomenda-se conferência manual (criar/editar/
  excluir membro, arrastar para reordenar, mover de setor, conferir pop-up público e tela Lista) na
  próxima sessão com acesso a browser.
- 18/12/2026: preenchidas 21 siglas que estavam vazias no cadastro do Organograma
  (`RN-ORGANOGRAMA-052`, nova), a partir de uma lista de 92 cartões/quadros com sigla enviada pelo
  usuário para comparação com o cadastro atual. Conferência prévia via script Node descartável:
  zero conflitos de sigla, zero itens sem correspondência; uma divergência de texto encontrada
  (travessão indevido em "Demandas – Municipais") reportada e confirmada com o usuário via
  `AskUserQuestion` antes de corrigir. `SEED_VERSION` 45→46 (`assets/js/mock-backend.js`), estendendo
  o mapa `ORGANOGRAMA_SIGLA_UPGRADES` já existente, mais `ORGANOGRAMA_QUADROS_SIGLA_UPGRADES` (novo)
  para a sigla do quadro "Caixa Beneficente da Polícia Militar". Validado por `node --check` e por
  script Node confirmando a contagem final (31 cartões/quadros com sigla, 61 sem) e simulando a
  migração contra um banco "antigo" sintético.
