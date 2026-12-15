# Memória do projeto

Decisões técnicas, convenções e armadilhas não óbvias.

## Decisões

- **11/11/2026 — Protótipo estático, sem backend/banco.** Decisão explícita do usuário: publicar
  no GitHub Pages (`phenriquemachado26/ssp.intranet`), sem servidor nem banco de dados real.
  Motivo: é um protótipo para outras pessoas acompanharem via link, sem custo de infraestrutura.
  Toda a lógica de `app.py` (Python + SQLite) foi portada para `assets/js/mock-backend.js`,
  que intercepta `window.fetch('/api/...')` e persiste em `localStorage`, para que as páginas e
  scripts existentes (`main.js`, `admin.js`, `painel.js`, `avisos.js`) não precisassem ser
  reescritos — eles continuam chamando `fetch('/api/...')` normalmente.

- **07/12/2026 — "Exigir validação do Master" não mexe mais em carrossel/avisos.** Decisão
  explícita do usuário, que revogou uma regra `confirmada` (`RN-BLOQ-008`): antes, ativar o
  seletor desativava carrossel e todos os avisos (e desativar o seletor restaurava o carrossel).
  Agora o seletor só liga/desliga a exigência de validação para ações futuras de Administradores
  do Site — nada no site é alterado no momento do toggle. A cascata do Período Eleitoral
  (`RN-PERFIL-013`) continua existindo e **não foi tocada**: ao ativar aquele perfil específico,
  carrossel/avisos ainda são desativados automaticamente — não confundir as duas cascatas ao ler
  `mock-backend.js`.

## Armadilhas / pontos não óbvios

- **Existe uma pasta irmã parecida, mas é outro projeto.** `Particular/Projetos/` tem
  `Protótipo Intranet_SSP_V2` (com "Protótipo" no nome e acento) **e** este projeto,
  `Intranet_SSP_V2` (sem "Protótipo", sem CLAUDE.md/docs locais nenhum em comum com o outro) — são
  repositórios Git distintos e não relacionados. O primeiro é um protótipo HTML estático antigo e
  bem mais simples (sem `painel.html`/`organograma.html`/`docs/`); **este** é o projeto publicado em
  `phenriquemachado26/ssp.intranet` no GitHub Pages, com toda a governança (`CLAUDE.md`, `docs/*`).
  Se uma sessão começar na pasta errada (ex.: aberta por engano no VS Code a partir de um atalho
  antigo), nenhum arquivo relevante é encontrado por busca de texto — confirmar sempre o caminho
  completo do diretório de trabalho antes de concluir que algo "não existe no projeto".
- **Testar o `mock-backend.js` de verdade (não só stubar `fetch`) com jsdom.** Este jsdom não
  implementa `crypto.subtle` nem o construtor `Response` — necessários para login real (hash de
  senha) e para as respostas que `window.fetch` monta dentro do mock. Antes de `window.eval` do
  `mock-backend.js`: (1) `Object.defineProperty(window.crypto,'subtle',{value:require('node:crypto')
  .webcrypto.subtle,configurable:true})` — Node tem WebCrypto nativo, compatível o bastante; (2)
  `window.Response = Response` (global do próprio Node); (3) definir `window.fetch` como uma função
  qualquer (mesmo um stub que rejeita) **antes** do eval, porque o mock faz
  `window.fetch.bind(window)` para guardar o "fetch real" de passagem (rotas fora de `/api/`) — sem
  isso, `undefined.bind` estoura. Depois disso, dá para logar de verdade (`POST /api/login` com CPF/
  senha de `DEMO_ACCOUNTS`) e exercitar toda a lógica de negócio (permissões, validação, cascata)
  contra o mock real, em vez de só testar a camada de UI com fetch mockado.
- **Toda nova área de permissão delegável precisa ser adicionada em pelo menos 3 lugares em
  sincronia** (comentário já existe no código, mas é fácil esquecer um): `PERMISSION_AREAS` em
  `mock-backend.js` (gate real via `requirePermission`), `PERMISSION_AREAS`/`AREA_LABELS` em
  `painel.js` (pop-up "Configurar permissões" e filtro de auditoria) e, se a área deve vir marcada
  por padrão para administradores novos, `defaultAdminPermissions()` (mock-backend) e
  `defaultPermDraft()` (painel.js). Esquecer um deles não quebra a sintaxe — só faz a permissão
  nunca aparecer no pop-up, ou nunca vir marcada por padrão, silenciosamente.
- **Testar redirecionamento client-side (`location.replace`) com jsdom.** `window.location` no
  jsdom não aceita sobrescrever `.replace`/`.assign` por atribuição direta (`window.location.replace
  = fn` não tem efeito nenhum, sem erro). Para confirmar que um redirecionamento foi de fato
  chamado (ex.: `RN-AVISO-002`, `RN-ORGANOGRAMA-002`), o sinal confiável é o próprio jsdom
  imprimir `Not implemented: navigation to another Document` no console — ausência desse aviso
  nos cenários "não deveria redirecionar" e presença só nos cenários "deveria redirecionar" já
  serve como confirmação indireta, sem precisar de um mock mais sofisticado de `Location`.
- **Resolução de banner é um manifesto estático**, não mais uma listagem de diretório: o antigo
  servidor lia `images_banner/` em tempo real; o mock usa a constante `BANNER_FILES` em
  `mock-backend.js`. Ao adicionar um novo arquivo de banner, é preciso incluir o nome nessa lista
  manualmente, senão o aviso correspondente nunca resolve o banner.
- **Sem persistência compartilhada**: cada navegador/aba tem sua própria cópia de
  `localStorage["sspIntranetDb"]`. Isso não é um bug — é a natureza da opção "estático puro"
  escolhida pelo usuário. Quem acompanha o link vê os dados de demonstração iniciais até mexer
  no próprio painel.
- **Autenticação sem valor de segurança real**: PBKDF2 client-side via `crypto.subtle` foi mantido
  por fidelidade ao desenho original, mas qualquer visitante pode inspecionar ou contornar via
  DevTools. Nunca usar senhas reais neste protótipo. Ver `docs/Auth.md`.
- **Logo de perfil visual: data URL vs. arquivo estático.** `p.logo` pode ser um nome de arquivo
  em `assets/images` (perfis semeados, ex.: `logo-ssp.svg`) OU uma data URL base64 (perfis com
  logo enviada por upload). Qualquer lugar que renderize a logo deve usar
  `window.sspResolveImageSrc(logo, 'assets/images')` — nunca montar o `src` manualmente, senão
  perfis com upload quebram. Limite de 300 KB por imagem (validado no navegador e em
  `profileValues`) existe para não estourar a cota de `localStorage` do navegador (tipicamente
  5-10 MB por origem) com poucos perfis.
- **Logos de perfil visual embutidas como base64 direto no código.** Os perfis de demonstração
  `Período Eleitoral` e `Governo Tarcísio` têm a logo codificada em base64 dentro de
  `assets/js/mock-backend.js` (`DEMO_EXTRA_PROFILES`), gerada a partir de
  `assets/images/BrasaoEstadoSP.png`/`GovTarcisio.png` por um script Node pontual (fora do
  repositório) que fez a substituição de um placeholder de texto pelo conteúdo real — nunca
  colado à mão. Por isso o arquivo `mock-backend.js` ficou com ~400 KB: é esperado, não é bug.
  Se precisar trocar essas imagens no futuro, repita o mesmo processo (ler o PNG, gerar
  `data:image/png;base64,...`, substituir a string no arquivo) em vez de editar o base64 à mão.
- **Reconciliação de avisos "adicionar item faltante" inverte a ordem se inserir sempre na
  posição 1 (empurrando os demais).** Esse era o comportamento copiado de `insertNoticeFirst`
  (correto para quando um Master cria 1 aviso por vez — o mais novo sempre fica em primeiro). Mas
  ao adicionar VÁRIOS itens de `DEMO_NOTICES` em sequência dentro do mesmo loop de reconciliação,
  inserir cada um na posição 1 faz o ÚLTIMO item do array terminar em primeiro — ordem invertida
  em relação ao array. Corrigido trocando para "anexar no fim" (maior `display_order` atual + 1),
  que preserva a ordem do array ao adicionar múltiplos itens de uma vez. Only `insertNoticeFirst`
  (usada quando o Master cria avisos manualmente, um de cada vez) deve continuar com a semântica
  de "sempre no topo".
- **Ao mostrar a pré-visualização de um banner existente, usar `banner_resolved`, nunca
  `banner_file` direto.** `banner_file` guarda o nome-base sem extensão (ex.: `"CasaPaulista"`,
  convenção antiga de quando o admin digitava o nome) ou uma data URL (upload novo). Só
  `banner_resolved` (calculado no servidor/mock por `resolveBanner`) tem o nome do arquivo REAL
  com extensão (`"CasaPaulista.png"`) ou, se já for upload, a própria data URL. Ao abrir "Editar
  aviso" e popular a pré-visualização do dropzone, usar `item.banner_resolved || item.banner_file`
  — usar só `banner_file` quebra a imagem para qualquer aviso com banner por nome-base (sem
  extensão não há arquivo para carregar). Esse foi um bug real encontrado e corrigido nesta tarefa,
  só visível testando de verdade a tela de edição com Playwright, não apenas lendo o código.
- **Bug visual: borda do campo ficava branca/invisível ao focar, dependendo do perfil ativo.**
  `.auth-card input:focus`, `dialog input:focus/select:focus`, `dialog textarea:focus` e
  `.footer-form input:focus` usavam `border-color:var(--blue-2)` direto — `--blue-2` é a cor
  secundária do perfil visual ATIVO, sem garantia de contraste contra o fundo branco do próprio
  campo. Como o perfil "Governo Tarcísio" (ativo por padrão) tem `color_secondary:#FFFFFF`, a
  borda em foco ficava branca sobre fundo branco, efetivamente invisível — foi assim que o usuário
  percebeu o bug no formulário de rodapé. Corrigido trocando para `var(--secondary-on-light)`, a
  variável que `theme.js` já calcula especificamente para ter contraste garantido contra fundo
  claro (`themeVisibleOn(color_secondary,'#FFFFFF')`, com fallback automático para uma cor escura
  quando a cor do perfil não tem contraste suficiente). Ao adicionar qualquer novo estilo de foco/
  destaque sobre fundo claro, usar `--secondary-on-light` (ou `--primary-on-light`/
  `--detail-on-light`, conforme a cor), nunca `--blue-2`/`--navy`/`--gold` crus.
- **Os 4 itens "Polícia Civil/Militar/Científica/Conseg" só existem em `quick_access`
  (Acessos Rápidos do cabeçalho) — não existem mais em `menu_items` ("Instituições e
  serviços").** Eles chegaram a existir nos dois lugares (histórico: primeiro só em `menu_items`,
  depois adicionados também a `quick_access` com link real; por fim, removidos de `menu_items` a
  pedido do usuário). `reconcileSeed` tem um passo explícito de remoção por título
  (`REMOVED_MENU_TITLES`) para quem já tinha os 4 em `menu_items` de uma versão anterior. Não
  reintroduzir esses 4 em `DEFAULT_MENU_ITEMS` sem confirmar com o usuário.
- **Upgrade de URL "por valor antigo conhecido", não só por padrão (`#`).** Quando o link de
  "Polícia Civil" em `quick_access` foi simplificado (de uma URL longa com parâmetros ADF para
  `https://www.policiacivil.sp.gov.br/`), a heurística de upgrade existente (só trocava URLs que
  começassem com `#`) não pegava esse caso, porque a URL antiga já não era mais uma âncora interna.
  Foi necessário adicionar uma checagem extra comparando com o valor antigo literal
  (`OLD_POLICIA_CIVIL_URL`) em `reconcileSeed`. Ao trocar um valor de demonstração que já não é
  mais o placeholder genérico (`#x` ou vazio), lembrar de fazer o mesmo: checar o valor antigo
  específico, não só os padrões genéricos de "nunca customizado".
- **Playwright já está disponível neste ambiente via `npx` (cache em
  `AppData/Local/npm-cache/_npx/<hash>/node_modules/playwright`), com Chromium funcional —
  mesmo sem `chromium-cli`.** Para rodar um script `.mjs`, importar com caminho absoluto
  `file:///C:/...` (ESM no Windows exige URL de arquivo, não caminho puro). Foi assim que se
  encontrou e corrigiu, nesta tarefa, dois bugs reais de responsividade mobile (ver itens abaixo)
  — sem isso, o CSS teria sido revisado só "de olho", sem confirmação visual real.
- **Bug de responsividade: sidebar do painel travava aberta no celular.** `.dashboard-header`
  não tinha `position`/`z-index` definidos, então o `<aside class="sidebar open">` (z-index:10,
  fixed) ficava por cima do botão `#sidebar-toggle` quando aberto — o toque no botão não
  alcançava mais o botão, só o próprio sidebar. Corrigido dando `position:relative;z-index:11`
  ao `.dashboard-header` dentro do breakpoint de 950px.
- **Bug de responsividade: nav de `avisos.html` sobrepunha o título da página no celular.**
  `.main-nav.open-static{display:flex}` é uma regra fora de qualquer media query (para a navzinha
  simples de `avisos.html` ficar sempre visível), mas ela só define `display`, não `position` —
  então, abaixo de 950px, essa nav herdava `position:absolute;top:80px` da regra genérica
  `.main-nav` do breakpoint mobile e flutuava por cima do conteúdo em vez de empurrá-lo para
  baixo. Corrigido com `.main-nav.open-static{position:static;...}` dentro do mesmo breakpoint.
- **Autofill do navegador pode sobrescrever o formulário de rodapé antes de salvar.** Campos
  rotulados "Logradouro", "Número", "Bairro", "Cidade", "Estado", "CEP" são reconhecidos pelo
  Chrome/Edge como endereço e podem ser preenchidos automaticamente com dados salvos do perfil do
  usuário, substituindo os valores corretos antes do clique em "Salvar rodapé" — o usuário salva
  sem perceber a substituição. Por isso todos os campos do `#footer-form` têm
  `autocomplete="off"` (no `<form>` e em cada `<input>`); como o rodapé então passa a ser tratado
  como "customizado" pela lógica de reconciliação (ver item abaixo), um autofill indevido que já
  foi salvo não se autocorrige sozinho — é preciso editar os campos manualmente ou usar
  "Restaurar dados de demonstração".
- **Atualizar os valores padrão de `FOOTER_DEFAULTS` não basta — é preciso tratar quem já
  reconciliou.** Quando os dados de demonstração do rodapé mudaram (endereço/telefone/horário
  reais da sede da SSP-SP), `reconcileSeed` não podia simplesmente pular por já existir
  `footer_settings` (como faz com contas/perfis novos), senão quem já tinha visitado o site
  ficaria preso nos placeholders antigos (`(00) 0000-0000`) para sempre. A regra adotada: se o
  rodapé salvo ainda parece "intocado" (telefone igual ao placeholder antigo E sem endereço
  preenchido), ele é substituído pelos novos `FOOTER_DEFAULTS` inteiros; caso contrário (o Master
  já customizou algo), só os campos novos que ainda não existem no objeto salvo (ex.:
  `business_hours` quando o campo foi criado depois) são preenchidos, sem tocar no resto. Ao
  adicionar mais campos de demonstração no futuro, replicar esse cuidado — nunca sobrescrever
  dado que pode ter sido editado de verdade pelo Master.
- **Os 4 banners de demonstração (`Arrecadacao.png`, `CasaPaulista.png`, `Hospitalidades.png`,
  `SPTodas.gif`) NÃO foram embutidos como data URL no seed, ao contrário das logos de perfil.**
  Eles pesam entre 700 KB e 2 MB cada (~6 MB juntos) — embutir isso em `mock-backend.js` inflaria
  o arquivo em megabytes e arriscaria estourar a cota de `localStorage` do navegador (tipicamente
  5-10 MB) sozinho. Por isso `DEMO_NOTICES` usa `banner_file` por nome-base (arquivo físico já
  existente em `images_banner/`, servido como estático via HTTP, fora do `localStorage`), não
  upload. O limite de 800 KB em `validateBannerFile`/`MAX_BANNER_DATA_URL_LENGTH` existe
  justamente para impedir que um upload futuro repita esse problema.
- **`footer_settings` é Master-exclusivo, sem fila de validação — decisão deliberada, não
  esquecimento.** Ao contrário de `quick_access`/`menu_items`/`notices`/`header_profiles` (onde
  Administrador do Site também atua, sujeito a aprovação quando o bloqueio está ativo), o usuário
  pediu explicitamente que o rodapé fosse gerenciado só pelo Master. Por isso `PUT
  /api/footer-settings` usa `requireMaster()` direto, sem passar por `queueIfRequired`. Se um dia
  o Site admin precisar editar o rodapé, replicar o padrão de fila das outras entidades.
- **`quick_access` é uma entidade própria, não reaproveita `menu_items`.** Os 4 links do
  cabeçalho público tinham o mesmo título dos itens semeados em "Cadastro Menu" (Polícia Civil,
  Militar, etc.), mas sempre foram HTML fixo, nunca ligados a `menu_items` de fato. Em vez de
  conectar o cabeçalho a `menu_items` (o que mudaria o comportamento do "Instituições e
  serviços"), foi criada uma entidade nova e independente — editar um acesso rápido nunca deve
  afetar o Cadastro Menu, e vice-versa, mesmo que o conteúdo inicial coincida.
- **Renderização do cabeçalho é via âncora, não wrapper `<div>`.** `index.html` tem um
  `<span id="quick-access-anchor" hidden>` dentro de `.main-nav`; `main.js` insere os `<a>` de
  acesso rápido com `insertAdjacentHTML('beforebegin', ...)` para que fiquem como filhos diretos
  de `.main-nav` (a CSS `.main-nav>a` depende disso). Um `<div>` teria quebrado o estilo. O bind
  do clique em links `#` (que abre a seção "Instituições e serviços") também precisou ser movido
  para dentro do `.then()` do fetch, já que os links não existem no DOM até a resposta chegar.
- **Dados de demonstração (`DEMO_ACCOUNTS`/`DEMO_ACCESS_REQUESTS`) usam reconciliação por
  `SEED_VERSION`, não resseed total**: navegadores que já tinham `localStorage` salvo de uma
  versão anterior do protótipo recebem automaticamente as contas/solicitações novas que ainda não
  existem (comparando por CPF), sem apagar nada que o visitante já tenha criado, editado ou
  excluído. Ao adicionar um novo item em `DEMO_ACCOUNTS`/`DEMO_ACCESS_REQUESTS` em
  `assets/js/mock-backend.js`, é obrigatório incrementar `SEED_VERSION` no mesmo arquivo —
  senão o item novo nunca chega a quem já visitou o site antes.
- **Reaproveitar a reordenação condicional existente evita escrever lógica nova de "inserir no
  topo" na reconciliação.** Ao adicionar o aviso "Consulta ao Conselho de Usuários" como o
  primeiro (para também aparecer no pop-up de destaque), bastou: 1) colocá-lo como primeiro item
  de `DEMO_NOTICES`; 2) deixar o loop genérico de "adicionar item semeado faltante" anexá-lo no
  fim (`display_order` = máximo atual + 1), como qualquer outro item novo; 3) o bloco já existente
  que reordena todos os avisos por `DEMO_NOTICES` (quando os 4 avisos originais ainda estão na
  ordem antiga intocada) naturalmente o reposiciona para o lugar certo, porque itera sobre
  `DEMO_NOTICES` — que já tem o novo item na frente — e não sobre uma lista fixa de 4 títulos.
  Nenhuma lógica nova de inserção foi necessária; só a condição de guarda (4 títulos antigos
  intocados) precisa continuar valendo para o reposicionamento acontecer.
- **Reaproveitar `notices_page_blocked` + `active=false` em massa, em vez de criar um novo
  mecanismo de "ocultar tudo"**: o pop-up de destaque, o carrossel e a própria renderização de
  avisos na home já filtram por `notice.active` e por `config.settings.notices_page_blocked`
  (ver `assets/js/main.js`/`avisos.js`). Por isso, a cascata do perfil `Período Eleitoral` não
  precisou de nenhuma lógica nova de ocultação: bastou forçar essas mesmas flags já existentes
  (mesmo truque já usado pelo bloqueio geral de alterações em `PUT /api/change-control`).
- **Antes de excluir arquivo "duplicado", confirmar por hash (md5sum), não só por nome/tamanho
  parecido.** Ao organizar `docs/logo/` (pasta de entrada criada pelo usuário para novos assets),
  `BrasaoEstadoSP.png`/`GovTarcisio.png` lá dentro eram bytes idênticos aos já existentes em
  `assets/images/` — confirmado por hash antes de remover. Arquivos com nome parecido mas conteúdo
  diferente não devem ser tratados como duplicata.
- **`images_banner/Teste.png`, `MuralhaPaulista.png` e `banner_periodoeleitoral.png` eram lixo
  herdado do protótipo Python original** (presentes desde o commit inicial, antes da migração
  estática), sem nenhum aviso/perfil semeado referenciando-os — removidos do disco e do manifesto
  `BANNER_FILES`. `banner_periodoeleitoral.png` tinha nome ambíguo (parecia ligado à regra do
  Período Eleitoral), então essa remoção específica foi confirmada com o usuário antes de agir, em
  vez de decidir sozinho.
- **Cascata do Período Eleitoral: restauração é reativação em massa, não preservação de flags.**
  Diferente do precedente de `change_control.locked` (onde desbloquear NÃO reativa avisos
  individualmente), o usuário esclareceu explicitamente que sair do Período Eleitoral deve
  reexibir avisos, carrossel e página de avisos automaticamente — `applyElectoralCascade` força
  `active=true`/`active_carousel=true` em todos os avisos ao desativar. Não assumir que todo
  "sair de um estado bloqueado" segue o mesmo padrão de outro já existente no código; cada regra
  pode ter semântica própria mesmo quando a implementação se parece.
- **Nem toda entidade usa a mesma regra de fila de aprovação.** A maioria (avisos, menu, acessos
  rápidos) só enfileira ação de Administrador do Site quando `change_control.locked=true`
  (`queueIfRequired`). Perfis visuais têm regra própria e mais restritiva: enfileiram sempre,
  independente do bloqueio geral (`queueProfileChange`) — não assumir que uma regra vista em uma
  entidade se aplica às demais sem conferir.
- **Validar payload antes de enfileirar, não só na aprovação.** Os endpoints de perfil (POST/PUT)
  chamavam `queueIfRequired`/`queueProfileChange` antes de `profileValues(data)`, então um
  Administrador do Site podia enfileirar um payload totalmente inválido (cores erradas, nome
  duplicado) que só falhava de forma pouco clara na hora da aprovação pelo Master. Reordenado para
  validar primeiro; `applyPendingChange` também ganhou checagem de nome duplicado nos branches
  `create`/`update` de perfil, que faltava.
- **Calcular o tema claro/escuro do ícone a partir da cor do perfil ativo, não de uma preferência
  de UI fixa.** O rodapé já tinha `themeLum`/`themeContrast` em `theme.js` para decidir cor de
  texto sobre fundo colorido; reaproveitado para decidir qual arquivo de logomarca
  (`tema-claro`/`tema-escuro`) carregar, em vez de inventar uma lógica nova. Isso também significa
  que a logomarca muda sozinha se o perfil visual ativo mudar (ex.: Governo Tarcísio com fundo
  preto usa uma variante diferente da Paleta Padrão com fundo azul escuro — ambas "escuras" aqui,
  mas um perfil hipotético com fundo claro usaria a outra variante automaticamente).
- **Favicon dinâmico reaproveita a mesma resolução de logo já existente.** `applySspTheme()` já
  calculava `resolvedLogo = window.sspResolveImageSrc(p.logo, 'assets/images')` para os `<img>` de
  marca; o favicon (`#site-favicon`) só precisou do mesmo valor + um `type` MIME correto (SVG dos
  perfis semeados por arquivo estático vs. PNG das logos enviadas por upload/embutidas como data
  URL) — nenhuma lógica de resolução nova foi necessária.
- **Preto puro (#000000) e azul-marinho escuro (#0B2D48) têm luminância quase idêntica** (ambos
  muito próximos de 0 pela fórmula de luminância relativa já usada em `themeLum`), então não dá
  para diferenciar "logo pensada para fundo preto" de "perfil só escuro" usando o mesmo limiar de
  contraste (`.48`) já usado para ícones sociais/texto. Foi preciso um teste literal e mais
  restrito (RGB ≤16 nos 3 canais) para isolar só os perfis realmente pretos (Governo Tarcísio,
  Período Eleitoral) da Paleta Padrão (azul-marinho, mesma lógica de logo direta de sempre).
- **"Ativo só no carrossel" não precisou de uma flag nova.** `setupCarousel()` em `main.js` já
  filtra o array COMPLETO de avisos (`notices`, não `homeNotices`) por `active_carousel`; só a
  renderização dos cards da home (`homeNotices = notices.slice(0,5)`) é limitada aos 5 primeiros.
  Posicionar um aviso na 6ª posição (ou além) já basta para ele ficar de fora dos cards da home e
  continuar no carrossel — reaproveitando uma regra de negócio já existente e documentada, em vez
  de inventar um campo/flag novo para esse caso.
- **Harness Node (`C:\tmp\intranet-ssp-test\test-v2.mjs`, fora do repositório) tem um
  `seedVersion` hardcoded em `profileMinimumCountGuardIsolatedTest()`** que precisa bater
  exatamente com o `SEED_VERSION` atual de `mock-backend.js` (senão a reconciliação dispara sobre
  aquele banco mínimo e quebra o teste com erro confuso). Lembrar de atualizar esse valor sempre
  que `SEED_VERSION` for incrementado — já esquecido 2 vezes nesta sessão.
- **Composição de favicon com fundo preto (canvas) foi revertida a pedido do usuário** — mesmo
  tecnicamente correta (confirmada por verificação visual antes do revert), o resultado não
  agradou. Lição: nem toda solução tecnicamente correta é a solução desejada; preferências visuais
  do usuário podem reverter uma feature mesmo sem bug.
- **`seedDb()` forçava `active_carousel: true` para TODO item de `DEMO_NOTICES`, sem permitir
  override por item.** Para o aviso original de Hospitalidade nascer já com o carrossel desligado
  (substituído pelo novo banner carrossel-only), foi preciso trocar
  `active_carousel: true` fixo por `item.active_carousel !== undefined ? item.active_carousel :
  true` — compatível com todos os itens anteriores (que não definem o campo, continuam `true`).
- **Harness de teste (`C:\tmp\intranet-ssp-test\test-v2.mjs`) parou de hardcodar `SEED_VERSION`
  em testes que simulam "banco já na versão atual".** Esqueci de atualizar esse número 2 vezes
  seguidas a cada bump de versão; agora é extraído dinamicamente do próprio `mock-backend.js` via
  regex (`CURRENT_SEED_VERSION`) logo após carregá-lo, eliminando a necessidade de lembrar disso
  manualmente no futuro.
- **`.notice-description{white-space:pre-line}` já existia antes de qualquer aviso usar `\n` na
  descrição** — provavelmente herdado do design original "por precaução". Ao precisar de
  parágrafos/itens de lista reais na descrição do Conselho de Usuários, bastou escrever `\n`/`\n\n`
  no texto da fonte (`DEMO_NOTICES`); não foi preciso tocar em CSS nem na renderização.
- **Usuário gerencia arquivos de `images_banner/` diretamente no disco, fora do meu controle.**
  Nesta sessão, duas vezes um arquivo referenciado por um aviso sumiu sem eu ter feito nada (uma
  vez foi acidente, restaurado via git; outra foi substituição deliberada por uma versão nova em
  formato largo). Sempre que `git status` mostrar deleção inesperada em `images_banner/`, checar
  se há um arquivo novo "parecido" (mesmo tema, nome diferente) antes de assumir acidente — pode
  ser troca intencional que precisa só de atualização do `banner_file` correspondente.
- **Reconciliação pode remover um aviso, não só adicionar/atualizar.** Para desfazer uma decisão de
  design anterior (aviso separado carrossel-only, depois consolidado de volta no original), foi
  preciso um upgrade que faz `db.notices = db.notices.filter(...)` para remover o duplicado — guarda
  pela condição "banner ainda é o default", mesmo padrão de "só mexe se ainda não foi customizado"
  usado em todos os outros upgrades, mas aplicado a uma remoção em vez de uma atualização de campo.
- **Subir `python -m http.server`/`npx serve` em background (`&` ou `run_in_background`) junto com
  um `curl` de verificação na mesma sessão foi bloqueado pelo classificador de auto mode** ("Undermining
  Oversight"), mesmo sendo só para testar um protótipo estático local. Nessa sessão não insisti de
  novo (regra: não repetir a mesma chamada negada); a verificação funcional em navegador ficou como
  pendência para o usuário. Se precisar validar visualmente de novo, considerar pedir para o próprio
  usuário rodar o servidor e descrever o resultado, em vez de tentar automatizar.
- **17/11/2026 — Harness ad hoc sem navegador para testar `mock-backend.js` isoladamente.** Como o
  arquivo só depende de `window`/`localStorage`/`crypto.subtle`/`fetch` (sem DOM), dá para validar
  toda a lógica de API com `new Function('window','localStorage','crypto','location', code)` em
  Node puro — sem precisar subir servidor nem navegador headless. Stub mínimo:
  `localStorage` como objeto JS simples, `crypto: require('crypto').webcrypto`,
  `location: {reload(){},replace(){}}`. Útil para qualquer alteração futura em `mock-backend.js`.
- **Decisão — áreas "Usuários", "Validações Pendentes" e "Perfis e Permissões" não são
  gatilháveis pela matriz de permissões**, mesmo com o catálogo de Perfis e Permissões cobrindo
  todas as 8 áreas administrativas. Motivo: permitir que um perfil de acesso conceda essas três
  permitiria a um Administrador configurado pelo próprio Master criar/promover outro Master, aprovar
  sua própria fila de validação, ou editar a própria matriz de permissões — escalonamento de
  privilégio. Essas três áreas continuam com `requireMaster()` hardcoded no backend; os checkboxes
  existem na UI só para registro, sem efeito de liberação. Se o usuário pedir explicitamente para
  delegar alguma dessas três no futuro, é mudança de modelo de segurança — tratar como nova decisão
  a confirmar, não como extensão trivial da matriz existente.
- **Migração de schema em `localStorage` é sempre aditiva/não destrutiva** (padrão já usado antes,
  reaplicado aqui): a cada `SEED_VERSION` nova, `reconcileSeed` só adiciona o que falta (ex.: cria
  o perfil "Administrador do Site" e faz backfill de `profile_id` em usuários antigos), nunca apaga
  ou reescreve dado que o visitante já tinha customizado. Qualquer alteração de schema futura em
  `mock-backend.js` deve seguir o mesmo padrão.
- **17/11/2026 — Decisões de segurança que eu tomo por conta própria (não pedidas explicitamente)
  devem ser sinalizadas claramente e tratadas como reversíveis, não como regra definitiva.** Numa
  tarefa, decidi hardcodar "Validações Pendentes" como sempre Master-exclusiva (prevenção de
  autoaprovação) sem o usuário ter pedido esse detalhe. Na tarefa seguinte, no mesmo dia, o usuário
  pediu explicitamente para poder delegar essa função — o que exigiu reverter a decisão e, em vez
  disso, resolver o problema real (autoaprovação) com uma trava específica (`requested_by ===
  session.id`) em vez de uma proibição ampla. Lição: quando eu tomar uma decisão de segurança não
  pedida, registrar o motivo tanto no código quanto na documentação de regras (já fazia isso), mas
  também não tratar a decisão como imutável — ela é um palpite meu, o usuário pode legitimamente
  querer o contrário, e o motivo original (evitar escalonamento de privilégio) quase sempre tem uma
  solução mais cirúrgica do que "nunca permitir".
- **Perfis e Permissões como entidade nomeada/reutilizável foi uma escolha minha de arquitetura, não
  pedida explicitamente** — o pedido original ("criar outros perfis e configurar o que cada perfil
  pode fazer") era ambíguo o suficiente para admitir tanto um perfil reutilizável quanto permissão
  direta por usuário. Construí a versão reutilizável (mais "enterprise") sem perguntar primeiro;
  horas depois, o usuário pediu exatamente o modelo mais simples (permissão direta no usuário, sem
  nome, sem reuso), exigindo reverter boa parte do trabalho. Quando o pedido do usuário for
  genuinamente ambíguo entre um modelo mais simples e um mais flexível/reutilizável, perguntar antes
  de escolher a opção mais complexa, em vez de implementar e descobrir depois que era a errada.
- **17/11/2026 — `var(--blue-2)` (e demais tokens "crus" de tema: `--blue`, `--navy`, `--gold`) não
  são seguros para usar como `color` de texto em componentes do painel administrativo.** Essas
  variáveis são sobrescritas em tempo real por `theme.js` (`applySspTheme`) com as cores do perfil
  visual PÚBLICO ativo — e o perfil padrão semeado ("Governo Tarcísio") tem `color_secondary:
  '#FFFFFF'`. Qualquer elemento com `color:var(--blue-2)` fica branco sobre fundo branco (invisível)
  sob esse perfil. Para texto/ícone sobre fundo claro no painel, usar sempre as variantes "on-light"
  já existentes para isso: `--secondary-on-light`, `--primary-on-light`, `--detail-on-light`
  (computadas em `theme.js` via `themeVisibleOn(cor, '#FFFFFF')`, que garante contraste mínimo e cai
  para uma cor escura fixa quando a cor do tema não serve). **Pendência conhecida, não corrigida**:
  `.action-btn` (botões "Editar"/"Excluir" usados em quase todas as tabelas do painel) ainda usa
  `color:var(--blue-2)` bruto — mesmo risco de ficar invisível sob o perfil padrão. Só não foi
  corrigido porque o usuário pediu especificamente sobre os ícones novos (`.action-icon-btn`), não
  sobre esse padrão mais amplo; perguntar antes de expandir o fix para `.action-btn` no painel
  inteiro, já que afeta muito mais elementos.
- **11/12/2026 — `npm install --no-save --no-package-lock <pacote>` sem listar TODOS os pacotes já
  instalados localmente pode apagá-los.** Este repositório não tem `package.json`; ao rodar
  `npm install` para um único pacote novo (ex.: `playwright`), o npm tratou o `node_modules`
  existente (ex.: `jsdom`, instalado numa sessão anterior só para depuração pontual) como
  "extraneous" e removeu tudo que não fazia parte do alvo do install, sem aviso. Corrigido rodando
  de novo com os dois pacotes juntos (`npm install --no-save --no-package-lock playwright jsdom`).
  Lição: neste repositório sem `package.json`, sempre listar **todos** os pacotes de depuração que
  precisam continuar instalados no mesmo comando `npm install`, nunca instalar um de cada vez.
- **12/12/2026 — `overflow-x:auto` sem `overflow-y` definido faz o eixo vertical virar `auto`
  também (CSS spec), transformando o contêiner num segundo scroll container inesperado.** Em
  `.organograma-tree-wrap{overflow-x:auto}` (sem `overflow-y`), a especificação do CSS diz que se um
  eixo é `visible` e o outro não, o eixo `visible` é recomputado para `auto` — então o wrap virou,
  sem intenção, um contêiner que também captura overflow vertical, e não só horizontal. Isso só
  importa na prática se algo depender de o documento inteiro crescer com o conteúdo (ex.: um
  screenshot `fullPage` do Playwright, que mede a altura do `<html>`, não a de contêineres internos
  com scroll próprio) — conteúdo "existe" e está corretamente posicionado, só não aparece na captura
  porque ficou dentro de uma área com scroll interno. Ao depurar "onde sumiu o conteúdo" num
  contêiner com overflow, sempre conferir `getComputedStyle(el).overflowY`, não só o que foi
  escrito no CSS.
- **12/12/2026 — árvore de organograma horizontal fica exponencialmente larga sem um ponto de corte
  por profundidade.** Um layout onde cada nível de filhos é uma fileira horizontal
  (`.org-children{display:flex}`) funciona bem para 2–3 níveis, mas com dados reais de 6 níveis e
  até 15 irmãos no mesmo grupo, a largura de um ramo plenamente expandido soma a largura de **todo**
  o subárvore, nível a nível — um único ramo bem recursivo (ex.: uma subsecretaria com 7
  diretorias, cada uma com coordenadorias e divisões) pode sozinho passar de 2000px de largura.
  Resolvido replicando a técnica do modelo de referência do usuário: a partir do 3º nível de
  aninhamento (`.org-children .org-children .org-children{flex-direction:column}`), os irmãos
  passam a empilhar verticalmente em vez de ficar lado a lado — o algoritmo de desenho de conector
  (SVG) já precisa detectar esse modo (`getComputedStyle(group).flexDirection==='column'`) para
  desenhar a linha certa, então os dois (CSS e JS) têm que mudar de modo juntos.
- **12/12/2026 — centralizar no elemento-raiz dentro da própria função de render dispara a cada
  re-render, não só na carga inicial.** Ao reaproveitar uma função `renderArvore()` única tanto para
  o primeiro carregamento quanto para toda atualização de estado (expandir/recolher um cartão,
  busca), um `scrollIntoView` no cartão-raiz escrito direto no corpo da função roda de novo a cada
  clique em qualquer `+`/`−` da árvore inteira — a tela "pula" de volta à raiz a cada interação,
  mascarando o próprio resultado do clique. Só percebido testando cliques sequenciais com
  Playwright (screenshot único não revela o salto). Corrigido com uma flag de módulo
  (`organogramaInitialCenterDone`) que só deixa o `scrollIntoView` disparar uma vez. Qualquer
  "centralizar ao abrir" feito dentro de uma função de render compartilhada precisa desse tipo de
  guarda.
- **12/12/2026 — `<dialog>` reutilizado entre aberturas mantém `scrollTop` da vez anterior.** Ao
  dar a todo `dialog{max-height:90vh;overflow:auto}` (para pop-ups mais altos que a tela, como o do
  Organograma, não estourarem a viewport), um efeito colateral apareceu: como cada pop-up é o
  MESMO elemento `<dialog>` reaberto entre criar/editar (nunca recriado), se o usuário rolou até o
  fim numa edição anterior (para alcançar os botões), a próxima abertura do mesmo pop-up reabre já
  rolada para aquele ponto — escondendo título e primeiros campos, sem nenhum erro visível. Só foi
  percebido testando com Playwright (que rola a página/dialog automaticamente antes de clicar num
  botão fora da área visível, reproduzindo exatamente esse cenário). Corrigido com `dialog.scrollTop
  = 0` logo após `showModal()`, na função que abre o pop-up (`openOrganograma`). Qualquer pop-up
  cujo conteúdo possa exceder a altura da tela deve fazer o mesmo ao abrir.
- **12/12/2026 — path de SVG sem `fill="none"` pinta um preenchimento preto invisível que vira
  "sombra" escura nas curvas.** Os conectores do organograma (`drawOrganogramaLines`) desenham cada
  segmento como `<path d="...">` sem atributo `fill`; o padrão do SVG para `fill` é **preto sólido**,
  não "sem preenchimento". Para um traço reto isso é imperceptível (a área "fechada" implicitamente
  entre o fim e o início do path é uma linha, quase sem área), mas os segmentos com curva (`q`/`Q`,
  usados nos cotovelos de ligação pai→filho) fecham uma área real, que o navegador preenche de preto
  por baixo do traço colorido — visualmente aparecia como uma mancha/sombra escura bem em cima de
  cada bifurcação. Só ficou óbvio pedindo para olhar a tela renderizada; a lógica de geometria dos
  paths, lida só como código, parecia correta. Corrigido acrescentando `fill="none"` em todo path de
  linha (não nas setas, que usam `fill` de propósito para formar o triângulo). Qualquer novo path
  de SVG desenhado via string JS que seja só traço (linha, não forma fechada) precisa de
  `fill="none"` explícito.
- **12/12/2026 — dar um `id` diferente a um elemento copiado perde o CSS que o posicionava.** Ao
  portar o `<svg>` de conectores do organograma público para a pré-visualização do painel, o novo
  elemento ganhou um id próprio (`#organograma-preview-lines`) para não colidir com
  `#organograma-lines` (ambos existiriam na mesma página se os dois scripts fossem carregados
  juntos). Só que a regra de CSS que torna o SVG um overlay (`position:absolute;inset:0;...`)
  continuava seletora só por `#organograma-lines` — o SVG novo renderizava como elemento de bloco
  normal (sem overlay, sem `position:absolute`), então os `<path>` desenhados existiam no DOM mas
  apareciam fora de lugar/invisíveis atrás do conteúdo, dando a impressão de "as linhas não ligam os
  cartões". Só percebido inspecionando `getComputedStyle(svg).position` via Playwright — visualmente
  parecia só "sem linha nenhuma". Corrigido agrupando os dois ids no mesmo seletor CSS
  (`#organograma-lines,#organograma-preview-lines{...}`). Sempre que um elemento com estilo via `id`
  for duplicado/portado para outro contexto com um id novo, conferir se o seletor de CSS
  correspondente foi atualizado junto.
- **11/12/2026 — `.org-tree{display:table}` sem `width:max-content` quebra a árvore do organograma
  em várias linhas, de forma silenciosa.** O layout clássico de organograma só-CSS
  (`display:table`+`float:left` nos `<li>`) depende do `display:table` para conter os floats e
  dimensionar a tabela pelo conteúdo — mas sem `width` explícito, o algoritmo de "shrink-to-fit" do
  navegador limita a largura da "tabela" ao espaço **disponível** do contêiner pai, não ao espaço
  **necessário** pelo conteúdo. Com uma árvore funda e desbalanceada (ex.: um nó com 15 filhos),
  isso faz grupos de irmãos genuínos quebrarem em linhas separadas sempre que a largura somada deles
  excede o espaço disponível — em qualquer nível da árvore, não só na raiz. Só foi detectado via
  screenshot real em Chromium (Playwright) + inspeção de coordenadas DOM; não é visível lendo só o
  CSS, e jsdom não calcula layout o suficiente para pegar isso. Corrigido com `width:max-content`
  no `.org-tree`. Qualquer novo uso dessa técnica de árvore só-CSS (reaproveitada em
  `organograma.html`, página pública) precisa manter essa regra.
- **12/12/2026 — introduzir um wrapper novo entre pai e filhos silenciosamente quebra um seletor de
  "filho direto" que não foi atualizado junto.** Ao separar cartões `lateral` dos `arvore` dentro de
  um grupo de irmãos (`RN-ORGANOGRAMA-019`), os filhos em árvore passaram a ficar sempre dentro de
  um novo wrapper (`.org-children-row`), mesmo quando não havia nenhum cartão `lateral` no grupo —
  ou seja, deixaram de ser filhos diretos de `.org-children`. O desenhador de conectores em SVG
  (`drawOrganogramaLines`/`organogramaPreviewDrawLines`) continuou buscando `.org-branch` como filho
  direto de `.org-children` nesse caso (só olhava dentro de `.org-children-row` quando o grupo tinha
  a classe `has-lateral`), então passou a não encontrar nenhum alvo e não desenhar nenhuma linha
  para a imensa maioria dos ramos (todo ramo sem filho `lateral` — a maior parte da árvore de 87
  cartões). Passou despercebido porque os testes anteriores só verificavam os ramos que tinham
  cartões `lateral` (onde o código "certo" por acaso cobria o caso). Só detectado inspecionando
  `pathCount` via Playwright antes/depois de expandir um ramo sem `lateral` — visualmente, sem
  conector nenhum, a árvore ainda parecia "funcionar" (cartões apareciam, só sem linha). Corrigido
  generalizando a busca do alvo para sempre `:scope>.org-children-row` (existe sempre que o grupo
  tem algum filho em árvore, com ou sem `lateral` junto). Lição: ao introduzir um wrapper
  intermediário numa estrutura de árvore, conferir todo código que soma `:scope>filho-direto` dessa
  estrutura — não só o código escrito ao mesmo tempo que o wrapper.
- **12/12/2026 — `zoom` do CSS aplica o fator de escala de novo a coordenadas já pós-zoom vindas de
  `getBoundingClientRect()`, se usadas como coordenada local de um SVG descendente do elemento com
  `zoom`.** A pré-visualização do painel desenha o organograma em tamanho reduzido via
  `zoom:.72` no `.org-tree-canvas` (`RN-ORGANOGRAMA-025`). O desenhador de conectores calcula
  posições de cartão com `getBoundingClientRect()` — que já retorna pixels de tela **depois** do
  zoom ser aplicado — e usa essas distâncias diretamente como coordenadas no atributo `d` de um
  `<path>` dentro de um `<svg>` que é descendente do mesmo elemento com `zoom`. Como o `zoom` escala
  a renderização de **todo** o subtree, incluindo o espaço de coordenadas local do SVG, o navegador
  aplicava o fator `.72` uma segunda vez só para o SVG — resultando num erro cumulativo que cresce
  com a distância da origem (pouco visível perto da raiz, bem visível no fim de uma lista lateral
  longa, onde as linhas acabavam desenhadas bem acima de onde os cartões realmente estavam).
  Só ficou óbvio com uma lista lateral comprida (11 cartões) — o organograma público, sem `zoom`,
  nunca teve esse problema, o que mascarou o bug em telas anteriores (listas laterais mais curtas e
  sem conector em SVG até `RN-ORGANOGRAMA-028`). Corrigido sem tocar nas fórmulas de coordenada:
  o `markup` inteiro é envolvido num `<g transform="scale(${1/zoomFactor})">` antes de ser atribuído
  ao `svg.innerHTML`, cancelando o zoom duplicado (o zoom do ancestral escala o `<g>` de volta ao
  tamanho correto). Regra geral: nunca misturar coordenadas de `getBoundingClientRect()` (pixel de
  tela, pós-zoom) com coordenadas locais de um elemento SVG que vive dentro de um ancestral com
  `zoom` — ou compensar com um `transform` no sentido inverso, como feito aqui.
- **12/12/2026 — aumentar os números de um conector não corrige sobreposição se a soma deles ainda
  ultrapassar o espaço disponível; é preciso somar e comparar com o orçamento real, não só "dar mais
  espaço".** O conector SVG da lista lateral do Organograma (`drawOrganogramaLines`/
  `organogramaPreviewDrawLines`, `RN-ORGANOGRAMA-028`) desenha um traço vertical do tronco central,
  uma curva de raio fixo (`q`) e depois um traço horizontal (`H`) até um ponto de chegada perto da
  borda do cartão. A primeira tentativa de corrigir "seta encostando no cartão" (`CICC`,
  "Secretaria Executiva") foi só aumentar esses números (raio da curva 13, afastamento da ponta 16),
  mas com a metade do espaço central (`--org-lateral-gap`) valendo 28px, `13 + 16 + 8 (sobreposição)
  = 37 > 28`: a curva sozinha já ultrapassava o ponto de chegada antes do traço reto sequer começar,
  fazendo o comando `H` seguinte desenhar **para trás** (ex.: `M788 1075 q0 13 13 13 H792` — a curva
  chega a x=801, mas "H792" manda voltar para x=792, menor) — na tela isso aparecia como a linha
  entrando de volta no canto arredondado do cartão, exatamente a sobreposição que se queria corrigir.
  Só ficou claro inspecionando o atributo `d` do `<path>` diretamente (script Playwright dedicado),
  não visualmente. Corrigido recalculando com valores que cabem na folga disponível (raio 10,
  afastamento 8, sobreposição 5 — soma 20, dentro do orçamento de 28px). Lição: antes de "aumentar
  os números" num conector geométrico, somar todos os deslocamentos que competem pelo mesmo eixo e
  comparar com o espaço realmente disponível — aumentar sem essa conta pode piorar a sobreposição em
  vez de resolver.
- **12/12/2026 — uma folga tecnicamente correta pode não ser *visualmente* suficiente, sobretudo
  perto da borda arredondada de um cartão (`border-radius` grande, quase um "pill").** Após corrigir
  o erro de aritmética do conector lateral do Organograma (lição acima), a folga entre a ponta da
  seta e a borda do cartão ficou em 8px — número tecnicamente correto, confirmado via inspeção
  direta do atributo `d` do `<path>`. Mesmo assim, o usuário reportou de novo (captura de tela do
  cartão "CIISP-SP") que a seta parecia sobrepor o cartão. A causa provável: 8px é pouco perceptível
  numa captura de tela redimensionada/comprimida, e a borda muito arredondada do cartão (pill,
  `border-radius` ≈ metade da altura) reforça a sensação de proximidade mesmo havendo gap real.
  Corrigido aumentando a folga para 16px (e o orçamento total — `--org-lateral-gap` — de 56px para
  72px, mantendo a mesma fórmula/conta da lição anterior). Lição: para elementos que o usuário avalia
  visualmente (não por medição), prefira uma folga generosa e óbvia a uma folga apenas
  "matematicamente correta" — o padrão de aceite aqui é o olho humano, não o valor do atributo `d`.
  `zoom` (ou qualquer `transform:scale()`), sem compensar o fator numa ponta ou na outra.
- **12/12/2026 — corrigir uma sobreposição pode apertar o orçamento geométrico da transição
  seguinte; ao mudar o ponto de partida de uma linha, reconferir também os deslocamentos fixos que
  um trecho posterior soma a partir dele.** Ao trocar, no conector lateral→árvore do Organograma, o
  ponto de partida da linha do centro do cartão (`cy+10`) para a borda inferior real
  (`box.bottom-origin.top+10`, lição acima), a sobreposição no cartão "CIISP-SP" foi resolvida, mas
  o trecho seguinte (curva+linha para a fileira em árvore) usava um afastamento fixo (`+20`/`+14`)
  pensado para o *antigo* ponto de partida — com o novo ponto de partida (mais abaixo) e a mesma
  folga de 60px em CSS entre as duas seções, sobrava pouco espaço para a curva, dando a impressão de
  linha "curta, ou quebrada". Corrigido com um afastamento menor (`+6`), só nesta transição
  específica (flag `afterLateral`). Lição: ao mudar de onde uma linha "nasce", sempre reconferir o
  orçamento de tudo que vem depois dela no mesmo eixo — não só o ponto que estava sendo corrigido.
- **12/12/2026 — ao adicionar uma nova entidade com `nextId(db, tabela)`, conferir se `db.seq` inclui
  essa chave tanto no caminho de banco novo (`seedDb()`) quanto no de upgrade (`reconcileSeed()`);
  faltar só num dos dois caminhos pode passar despercebido no teste errado.** Ao implementar o CRUD
  de `organograma_quadros`, a chave `organograma_quadros` foi adicionada a `db.seq` dentro de
  `reconcileSeed()` (caminho de banco **já existente**), mas esquecida no objeto `seq` inicial de
  `seedDb()` (caminho de banco **novo**). Resultado: `nextId(db,'organograma_quadros')` em
  `(db.seq['organograma_quadros']||0)+1` começava em `1` para qualquer navegador novo, colidindo com
  o `id:1` já usado pelo primeiro item semeado ("Caixa Beneficente da Polícia Militar") — criar um
  item novo pelo painel não dava erro, mas **editar** esse item novo na verdade editava o item
  semeado (mesmo `id`, `Array.find` sempre retorna o primeiro). Só foi pego testando o fluxo completo
  (criar → editar → conferir texto) num navegador com banco **recém-criado** via Playwright; um teste
  que só conferisse a criação (contagem de itens) não teria notado a colisão. Corrigido adicionando
  `organograma_quadros: DEMO_ORGANOGRAMA_QUADROS_SEED.length` ao `seq` de `seedDb()`. Lição: toda
  entidade nova com `nextId()` precisa de uma entrada em `db.seq` **nos dois lugares** onde `db` é
  construído — e o teste de verificação precisa cobrir edição/exclusão do item criado, não só a
  contagem após criar.
- **12/12/2026 — um traço SVG desenhado "por fileira" (um `M...` por item de uma lista) só fica
  visualmente contínuo se cada novo segmento começar exatamente onde o anterior parou; começar do
  último elemento de **dados** (ex.: a borda do cartão anterior) em vez do último ponto **desenhado**
  (ex.: o ponto de ramificação) deixa uma lacuna real sempre que os dois não coincidem.** O tronco
  vertical da lista lateral do Organograma (`drawOrganogramaLines`/`organogramaPreviewDrawLines`)
  redesenhava, a cada fileira, um novo `M${x} ${y}` com `y` vindo de `box.bottom-origin.top+10` (a
  borda inferior do cartão anterior) — valor correto para a transição final lateral→árvore
  (`afterLateral`, lição acima), mas usado por engano também entre fileiras **lateral→lateral**, onde
  o segmento anterior do tronco só ia até o ponto de ramificação (`cy-10`, bem acima da borda do
  cartão). Como o tronco fica no espaço vazio entre as colunas alternadas (nunca atrás de um cartão),
  a lacuna entre `cy-10` e `box.bottom-origin.top+10` ficava **visível**, não escondida — só
  percebida pelo usuário olhando a tela renderizada, não teria aparecido num teste automatizado que
  só conferisse "o path existe"/"tem N segmentos". Corrigido guardando `y=cy-10` para o início do
  próximo segmento, e calculando a borda inferior (`lastBottom`) à parte, só para quando o loop
  termina (valor que o código seguinte, de transição final, ainda precisa). Lição: ao desenhar uma
  sequência de segmentos conectados, o ponto de partida do próximo é sempre o ponto de chegada
  **desenhado** do anterior, não um valor recalculado independentemente a partir dos dados — mesmo
  que esse valor pareça "mais preciso".
- **12/12/2026 — um elemento `position:absolute;inset:0` (cobre o pai inteiro) intercepta cliques de
  qualquer irmão posicionado que venha ANTES dele no HTML, mesmo que esse irmão pareça visualmente
  "por cima" — sem `z-index` explícito, a ordem do DOM decide quem pinta por último (e recebe o
  clique).** O botão de expandir/recolher do cartão do Organograma (`.org-toggle`,
  `position:absolute;inset:0`) vem depois de `.org-go` (o botão circular de link) no HTML
  (`${go}${toggle}`). Em qualquer cartão com link **e** filhos ao mesmo tempo (ex.: o cartão-raiz
  "SSP"), clicar no ícone de link na verdade acionava o toggle por baixo dele — reportado pelo
  usuário como "o ícone do link não está direcionando para o site". Só ficou claro inspecionando
  `document.elementFromPoint()` no centro do ícone (retornava o toggle, não o link), não só olhando
  o HTML/CSS isoladamente. Corrigido com `.org-go{z-index:2}`. Lição: ao sobrepor um controle menor
  (ícone/botão) a um controle maior que cobre toda a área (`inset:0`, comum em cartões clicáveis por
  inteiro), sempre dar `z-index` explícito ao controle menor — não contar com a ordem do HTML nem com
  a aparência visual para garantir qual elemento recebe o clique.
- **12/12/2026 — um elemento oculto com `visibility:hidden` (ou `opacity:0`) continua ocupando
  espaço de layout e contribuindo para o `scrollWidth` da página, mesmo totalmente invisível; só
  `display:none` remove um elemento do cálculo de overflow.** O tooltip do ícone de informação do
  Organograma (`#organograma-info-tooltip`, oculto por padrão via `visibility:hidden` para permitir
  transição suave de `opacity` no hover) ficava centralizado (`left:50%;transform:translateX(-50%)`)
  sob um ícone pequeno posicionado perto do lado direito do título — em telas estreitas, essa
  centralização fazia o tooltip (invisível) se estender além da borda direita da viewport, e esse
  "vazamento" bastava para forçar a **página inteira** a ganhar rolagem horizontal no mobile, mesmo
  com a árvore do organograma totalmente recolhida (nenhum cartão grande visível). Só ficou claro
  comparando `document.documentElement.scrollWidth` antes/depois de forçar `display:none` no
  elemento via script de diagnóstico — inspecionar o HTML/CSS visualmente não revela o problema,
  porque o elemento problemático nunca aparece na tela. Corrigido centralizando o tooltip relativo a
  um contêiner mais largo e já contido com segurança (o título inteiro, não o ícone), e reforçado com
  `overflow-x:hidden` no contêiner da página como rede de segurança geral. Lição: ao investigar uma
  barra de rolagem horizontal inesperada, não presumir que a causa é um elemento **visível** — medir
  `scrollWidth` e procurar elementos `position:absolute`/`fixed` cujo retângulo (via
  `getBoundingClientRect()`, que não se importa com `visibility`/`opacity`) ultrapasse a viewport,
  estejam eles visíveis ou não no momento da medição.
- **12/12/2026 — reatribuir a "posição da caneta" (`y`) para um novo valor, sem antes desenhar o
  segmento que liga o ponto antigo ao novo, deixa um vão real no desenho — mesmo que o novo valor
  tenha sido calculado corretamente.** Depois de desenhar a lista lateral de um cartão do Organograma,
  o código fazia `y=lastBottom` para preparar a seção seguinte (fileira em árvore ou coluna
  empilhada) a partir da borda inferior do último cartão lateral — mas nunca desenhava o trecho entre
  o último ponto de ramificação já traçado (`cy-10`) e esse novo `y`, deixando o tronco visivelmente
  cortado em qualquer cartão com lista lateral seguida de outra seção (reproduzido tanto no
  cartão-raiz "SSP" quanto num cartão filho, "Subsecretaria de Políticas..."). Relacionado: a mesma
  correção revelou que um afastamento condicional (`bend=y+(afterLateral?6:14)`, reduzido para `+6`
  depois de uma lista lateral) tinha sido copiado do caso de distribuição horizontal (`split`) para o
  caso de coluna empilhada **sem reconferir** se a conta seguinte (`bend-9`) continuava não-negativa
  nesse novo contexto — não continuava (`6-9=-3`), causando um traço de 3px para trás. Lição dupla:
  (1) ao reatribuir uma coordenada usada como "onde o próximo traço começa", sempre desenhar primeiro
  o segmento que leva até lá; (2) um ajuste condicional (`afterLateral?X:Y`) tunado para UM ponto de
  uso não se transporta automaticamente para outro ponto de uso que faça contas diferentes com esse
  mesmo valor — reconferir a aritmética em cada lugar onde a condicional é reaproveitada.
- **12/12/2026 — ao replicar um protótipo externo "mesma informação, visual diferente", nem todo
  comportamento do protótipo-fonte é uma regra a copiar; pode ser um bug dele.** No protótipo de
  Resoluções/Convênios fornecido pelo usuário, o campo "Filtrar período pela data de" (seletor entre
  Publicação/Assinatura/Início/Encerramento da vigência) é desenhado por um único `<template>`
  compartilhado pelas duas abas — inclusive a aba Resoluções, cujos registros só têm o campo
  `publicacao`. Selecionar qualquer outra opção nessa aba faria o filtro tentar ler
  `registro.assinatura`/`registro.inicio`/`registro.encerramento`, que não existem ali
  (`undefined.split(...)` quebraria a busca). Decisão: não replicar esse comportamento — na
  implementação da Intranet (`resolucoes.html`, `RN-RESOLUCONV-004`) o seletor só aparece na aba
  Convênios, que de fato tem as 4 datas. Lição: ao portar um protótipo de terceiros, ler a lógica
  (não só o HTML) o suficiente para notar quando um campo compartilhado entre duas visões só faz
  sentido para uma delas — e registrar a divergência explicitamente (`docs/REGRAS-DE-NEGOCIO.md` +
  aqui), em vez de copiar silenciosamente um comportamento frágil.
- **12/12/2026 — conteúdo só-leitura sem nenhuma tela de gestão não precisa viver em
  `seedDb`/`localStorage`.** Todas as demais coleções do mock-backend (`notices`, `menu_items`,
  `organograma_items` etc.) passam por `seedDb`/`SEED_VERSION`/`reconcileSeed` porque o usuário pode
  editá-las no painel, e um navegador com dado salvo precisa receber itens novos do seed sem perder
  edições locais. `DEMO_RESOLUCOES`/`DEMO_CONVENIOS` não têm equivalente no painel (`RN-RESOLUCONV-
  008`): são constantes do próprio arquivo, devolvidas diretamente pelo endpoint, sem nunca passar
  por `localStorage`. Mais simples e sem necessidade de incrementar `SEED_VERSION` a cada ajuste no
  conteúdo — válido sempre que uma nova coleção de dados for comprovadamente imutável pelo visitante.
- **12/12/2026 — ao comparar uma pasta de protótipo "mais nova" contra uma já lida, usar tamanho de
  arquivo + `diff` para focar só no que mudou, e conferir por aritmética de contagem de linhas que o
  diff não ficou cortado.** O usuário apontou uma segunda cópia do protótipo de Resoluções/Convênios
  e pediu para conferir se tudo dela já estava na Intranet. Em vez de reler os ~5 arquivos inteiros
  de novo, `ls -la` das duas pastas mostrou que três arquivos (`index.html`, `styles.css`,
  `portal.css`) tinham exatamente o mesmo tamanho em bytes — sinal forte de que são idênticos,
  confirmado depois por `diff` vazio; só `app.js` mudou de tamanho, e foi o único que precisou de
  diff de verdade. Depois de aplicar o diff, uma conferência rápida (linhas do arquivo novo − linhas
  do arquivo antigo == soma das linhas adicionadas em cada hunk do diff) confirmou que nada do diff
  tinha ficado de fora por um limite de output do terminal — relevante porque a ferramenta de
  execução de comando trunca saída muito longa e a salva num arquivo à parte, então um `head -N`
  aplicado antes dessa truncagem pode dar a falsa impressão de que o diff "acabou" quando só foi
  cortado. Lição: ao auditar "o que mudou" entre duas versões de uma pasta pequena, tamanho de
  arquivo é um filtro quase grátis antes de gastar diff/leitura, e a aritmética de linhas é uma forma
  barata de confirmar que a comparação foi completa.
- **15/12/2026 — uma cor que usa `--gold`/`--detail-on-light` pode renderizar bem diferente do
  esperado dependendo do Perfil Visual ativo naquele `localStorage`, sem nenhum bug de CSS.**
  Construindo a tag de "cargo em outra instituição" em "Membros do Organograma"
  (`.organograma-membro-tag`, `color-mix(in srgb, var(--gold) 18%, #fff)`), o resultado apareceu
  vermelho/rosa em vez do dourado esperado. Não era bug: `window.applySspHeaderTheme`/`theme.js`
  aplica as cores do perfil visual ativo como propriedades customizadas **inline no `<html>`**
  (`--gold`, `--detail-on-light`, etc.), que sobrescrevem os valores de `:root` em
  `assets/css/styles.css` — e o `localStorage` daquela instância de teste (criada numa sessão
  anterior) tinha um perfil customizado com `--gold:#FF0000`. Confirmado isolando a mesma fórmula
  `color-mix` num HTML mínimo, sem o resto do app (deu a cor dourada esperada), e depois inspecionando
  a cadeia de ancestrais via `getComputedStyle`/`style` do elemento real na página — o `<html>` tinha
  o `style` inline com as cores do perfil. Lição: ao auditar visualmente uma cor baseada em variável
  de tema (`--gold`, `--blue`, `--detail-on-light`, etc.) neste projeto, sempre checar qual Perfil
  Visual está ativo naquele `localStorage` antes de supor erro no CSS — o valor "errado" pode ser só
  o tema customizado daquela sessão de teste específica, não um bug na regra.
- **15/12/2026 — num teste Playwright, um segundo `<dialog>.showModal()` enquanto outro já está
  aberto não lança erro nem fica visível, mas os `page.fill()` seguintes travam em "element is not
  visible".** Testando a nova tela "Lista" de Membros do Organograma, um `<dialog>` de sucesso
  (ex.: "Membro incluído.") ficava aberto quando o teste tentava abrir, em seguida, o diálogo de
  edição — o preenchimento via JS funcionava (`page.inputValue()` lia o valor certo), mas o diálogo
  de edição não estava de fato visível, e um `page.fill()` posterior (que exige visibilidade) dava
  timeout. `<dialog>` nativo não suporta dois modais abertos e visíveis ao mesmo tempo. Lição: em
  scripts de teste deste projeto, fechar todo `dialog[open]` explicitamente
  (`document.querySelectorAll('dialog[open]').forEach(d=>d.close())`) antes de qualquer ação que
  abra um novo diálogo, não só confiar que o diálogo anterior "deve" ter sido fechado pelo fluxo.
- **15/12/2026 — um `<input list="...">` + `<datalist>` neste projeto exige o texto **completo e
  exato** de uma `<option>`, não um prefixo/substring; o navegador não autocompleta.** Testando o
  novo campo "Cartão/Setor" (texto exibido, ex., "CGI — Coordenadoria de Gestão da Informação"),
  preencher só "CGI" não casava com nenhuma entrada do mapa texto→id interno, e o submit retornava
  "Selecione um cartão/setor válido da lista de sugestões." — não é bug da tela, é o mesmo
  comportamento já usado de propósito pelos demais seletores por texto do painel (ex.: "Membro
  superior"). Lição: ao escrever um teste que preenche um campo desses, ler o valor real da opção no
  DOM (`page.$eval('#id-options option', el=>el.value)`) em vez de adivinhar/abreviar o texto.
