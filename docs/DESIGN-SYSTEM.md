# Design System — Intranet SSP

Atualizado em: 12/12/2026 (Resoluções/ Convênios).

## Direção visual

Visual institucional, sóbrio e contemporâneo. Azul representa segurança e confiança; dourado marca autoridade e destaques. Fundos claros reduzem o peso visual nas áreas de trabalho.

## Paleta de cores

| Token | Hex | Uso |
|---|---:|---|
| `--navy` | `#0B2D48` | Cabeçalho, menu lateral e fundos institucionais |
| `--blue` | `#123F62` | Marca e elementos principais |
| `--blue-2` | `#19577F` | Botões e ações |
| `--gold` | `#D7A62A` | Destaques, detalhes e chamadas |
| `--gold-light` | `#F5E4AE` | Variação clara do dourado |
| `--ink` | `#172635` | Texto principal |
| `--muted` | `#637384` | Texto secundário |
| `--paper` | `#F5F7F8` | Fundo geral |
| `--white` | `#FFFFFF` | Cartões e superfícies |
| `--line` | `#DCE3E8` | Bordas e divisores |
| `--success` | `#19734A` | Sucesso e status ativo |
| `--danger` | `#B42318` | Erros e ações destrutivas |

**`--navy`/`--blue`/`--blue-2`/`--gold` são sobrescritas em runtime** por `theme.js` conforme o
"Perfil Visual" ativo (`header_profiles`, `color_primary`/`color_secondary`/`color_detail`) — os
valores acima são só os da "Paleta Padrão" (perfil id 1), **não** o perfil ativo por padrão neste
protótipo (seed: "Governo Tarcísio" — `color_primary`/`color_secondary` pretos/brancos,
`color_detail` vermelho; descoberto durante `RN-ORGANOGRAMA-045`, ao achar um botão com texto branco
sobre `--blue-2` branco, invisível). Qualquer elemento novo que use uma dessas quatro variáveis como
`background` deve usar a variável de contraste correspondente, já calculada por `theme.js`, em vez de
uma cor de texto fixa: `--on-primary` (para fundo `--navy`/`--blue`), `--on-secondary` (para fundo
`--blue-2`), `--on-detail` (para fundo `--gold`) — mesmo padrão já usado por `.button-primary`. Para
texto/ícone sobre fundo claro (branco/`--paper`), a variável correspondente é `--secondary-on-light`/
`--primary-on-light`/`--detail-on-light` (contraste garantido mesmo quando a cor do tema por si só
não teria contraste suficiente). Um cabeçalho ou painel que precisa de texto branco **garantido**,
independente do perfil ativo (ex. `.auth-brand-panel`, `.site-header`), usa cor fixa (hex literal),
não a variável de tema. **Exceção (16/12/2026)**: `.org-members-header` deixou de usar cor fixa —
agora segue o perfil ativo (`var(--navy)`, com o segundo ponto do gradiente derivado só de
`--navy` via `color-mix` com preto, nunca misturando com `--blue-2`) e usa `var(--on-primary)` para
texto/ícone, em vez de cor fixa + gradiente institucional. Ver nota de contraste em
`RN-ORGANOGRAMA-045`.

## Tipografia

- Títulos: Source Serif 4, alternativa Georgia.
- Interface e corpo: Inter, alternativa Arial.
- As fontes utilizam a pilha local do dispositivo, sem dependência de serviços externos.

## Componentes e medidas

- Cabeçalho público fixo: `80px` no desktop e `70px` no celular.
- Raio padrão de cartões: `14px`.
- Botões: altura mínima de `44px`, raio de `8px`.
- Sombra principal: `0 18px 50px rgba(11,45,72,.12)`.
- Breakpoints: `950px` para menu compacto e `620px` para layout móvel.
- Cartões de perfil exibem miniatura do cabeçalho, cores e flag `Em uso`.
- Confirmações usam modal com ações explícitas “Sim” e “Não”; retornos usam modal informativo.
- Pop-ups de cadastro (Menu, Avisos, Acessos Rápidos, Perfis, Usuários) fecham por "×", clique nos
  botões do formulário ou tecla Esc. Exceção: o pop-up de cartão do Organograma só fecha pelos
  botões "Salvar cartão"/"Cancelar" do próprio formulário — sem "×" e com Esc bloqueado
  (`dialog.addEventListener('cancel', e => e.preventDefault())`) — e "Salvar cartão" aplica direto,
  sem um segundo pop-up de "tem certeza?". Decisão específica deste fluxo, não um novo padrão geral.
- Todo `<dialog>` do painel tem `max-height:90vh;overflow-y:auto;overflow-x:hidden` na regra
  genérica — a barra horizontal nunca aparece; a vertical é só rede de segurança para telas muito
  baixas (o pop-up do Organograma, por exemplo, foi reestruturado para caber inteiro sem rolar numa
  altura útil de ~720px). Pop-ups reabertos (mesmo elemento `<dialog>` reutilizado entre
  criar/editar) devem resetar a rolagem interna para o topo ao abrir (`dialog.scrollTop = 0` logo
  após `showModal()`) — sem isso, a rolagem de uma edição anterior "vaza" para a próxima abertura do
  mesmo pop-up, escondendo o título/primeiros campos. Primeiro aplicado no pop-up do Organograma;
  candidato a reaproveitar em qualquer pop-up cujo conteúdo possa ultrapassar a altura da tela.
- Seções dentro de um formulário de pop-up (Organograma: "Identificação", "Hierarquia") usam
  `.dialog-section-label` — rótulo pequeno, maiúsculo, cor `--muted`, com linha divisória acima
  (`border-top`); a primeira seção do formulário usa o modificador `.is-first` (sem borda nem
  respiro extra, já que vem logo após o cabeçalho). Candidato a reaproveitar em qualquer pop-up com
  campos agrupáveis por tema, em vez de uma lista plana de campos.
- Dois campos lado a lado no topo de um formulário de pop-up (Organograma: "Sigla" + "Cor do
  cartão"): `.organograma-top-row` — `display:flex`, coluna estreita de largura fixa (`flex:0 0
  110px`) para o campo curto à esquerda, coluna `flex:1` para o campo mais rico à direita, ambos
  `align-items:flex-start` para os rótulos começarem exatamente na mesma altura. Candidato a
  reaproveitar sempre que um campo curto (sigla, código, número) puder dividir linha com um campo
  maior, para economizar altura vertical do pop-up.
- Seletor de cor como **pop-up próprio**, não inline (Organograma, "Cor do cartão",
  `RN-ORGANOGRAMA-030`): `#organograma-color-toggle` é um botão do tamanho de um campo normal
  (`.organograma-color-current`) mostrando um círculo com a cor atual + o nome dela + uma seta (▾);
  clicar abre `#organograma-color-picker-dialog`, um `<dialog>` empilhado por cima do pop-up de
  cadastro/edição (mesmo padrão de `user-permissions-dialog`, "Permissões de acesso"), com a grade
  de círculos clicáveis (`#organograma-color-options`); escolher uma cor fecha esse pop-up
  automaticamente e atualiza o círculo/nome do botão no pop-up de edição, que continua aberto por
  baixo. O "?" ao lado do rótulo ("Ver legenda de cores") segue o mesmo padrão, abrindo
  `#organograma-color-legend-dialog` em vez de um painel inline. Até 12/12/2026 os dois eram painéis
  que expandiam **dentro** do próprio pop-up de edição (`toggleOrganogramaColorList`); revertido a
  pedido do usuário porque alongava o scroll de um formulário já longo. Candidato a reaproveitar
  sempre que um pop-up de cadastro precisar mostrar informação ou escolha secundária (paleta fixa,
  legenda, lista auxiliar) sem inchar o próprio formulário.
- Escolha binária como **flag deslizante**, não `<select>` (Organograma, "Modo de exibição"):
  reaproveita o componente `.yes-no-switch` já usado em permissões de administrador e nos
  controles de Visão Geral — rótulo a esquerda ("Árvore"), rótulo a direita ("Lateral"), dentro de
  um `.change-toggle-wrap` (variante `.is-compact`, com menos padding, para pop-ups onde espaço
  vertical é mais disputado). Candidato padrão para qualquer campo do painel com exatamente duas
  opções mutuamente exclusivas, no lugar de um `<select>` de duas opções.
- Árvore/lista arrastável com múltiplos níveis (Organograma): mesmo visual de linha com
  `drag-handle` já usado em Menu/Avisos/Acessos Rápidos, mas agrupado por nível de hierarquia —
  arrastar só reordena entre itens do mesmo grupo (mesmo "pai"); cada grupo aninhado tem sua
  própria área de soltar, indentada com borda à esquerda; botão ▸/▾ de expandir/recolher por item
  com filhos, recolhido por padrão, estado próprio da lista (`organogramaListCollapsed`,
  `RN-ORGANOGRAMA-024`) — não afeta mais a pré-visualização ao lado.
- Busca ao vivo sobre lista arrastável (Organograma, painel, `RN-ORGANOGRAMA-029`): mesma técnica
  de "não desmontar a estrutura" já usada na busca pública (`RN-ORGANOGRAMA-017`), adaptada para uma
  lista com arrastar/soltar — remover cartões quebraria a reordenação. Campo de busca
  (`.organograma-list-search`, mesmo visual com ícone de lupa de `.notices-search`) entre a
  pré-visualização e a lista; a cada tecla, destaca o(s) cartão(ões) correspondente(s)
  (`.organograma-row.is-match`), esmaece os demais (`.organograma-list.is-searching
  .organograma-row:not(.is-match)`) e expande temporariamente todo ramo recolhido (sem alterar o
  estado de expandir/recolher escolhido manualmente) — ao limpar a busca, a lista é re-renderizada
  para restaurar esse estado. Candidato a reaproveitar em qualquer lista hierárquica/arrastável que
  precise de busca sem perder a estrutura de arrastar.
- Etiqueta de modo antes da ação (Organograma, lista do painel, `RN-ORGANOGRAMA-029`):
  `.organograma-layout-badge` (pílula pequena, maiúsculas, mesma cor neutra de outras badges do
  painel; variante `.is-lateral` em tom dourado) mostra "Árvore"/"Lateral" **antes** do botão
  "Editar" de cada linha — só leitura, facilita decidir se vale abrir a edição sem precisar abrir o
  pop-up para conferir o campo. Candidato a reaproveitar sempre que uma lista tiver um campo
  configurável cujo valor ajuda a decidir se a linha precisa de atenção, sem exigir abrir o
  cadastro.
- Pré-visualização em cartão-pílula reduzido (Organograma, painel, 12/12/2026,
  `RN-ORGANOGRAMA-025`): a pré-visualização deixou de ser a caixa simples com só o ID em cascata
  (`.org-tree`/`.org-box`, removidos) e passou a reaproveitar o **mesmo desenho do organograma
  público** (`.org-node`/`.org-branch`/`.org-children`, selo com ícone, borda de acento, conectores
  em SVG) com seu próprio toggle `+`/`−` por cartão. Para não ocupar o painel inteiro, todo o
  desenho roda em tamanho reduzido via `zoom:.72` em `.organograma-preview-tree .org-tree-canvas`
  (zoom escala layout + render juntos, diferente de `transform:scale`, que só escala a aparência e
  deixaria sobra de espaço em branco do tamanho original). Estado de expandir/recolher próprio
  (`organogramaPreviewCollapsed`, `RN-ORGANOGRAMA-024`), independente da lista — todo cartão com
  filhos nasce recolhido, mostrando só o(s) cartão(ões)-raiz.
- Campo de vínculo pai/filho com muitos itens (Organograma, "Cartão superior"): `<input list="...">` +
  `<datalist>` em vez de `<select>` — filtragem nativa do navegador conforme o usuário digita
  (sem componente de combobox customizado), com um mapa texto-exato→id em JS para resolver a
  escolha no envio. Candidato a reaproveitar em qualquer campo futuro com dezenas/centenas de
  opções onde um `<select>` tradicional ficaria difícil de navegar.
- Cor por item escolhida de uma paleta fixa (Organograma): em vez de `<input type="color">` (cor
  livre, usado em Perfis Visuais), uma lista de círculos clicáveis (`.organograma-color-list` >
  `.organograma-color-swatch`) — uma opção por cor da paleta fixa (`ORGANOGRAMA_COLORS`, 15 cores
  suaves), com borda destacada + "✓" na cor selecionada. Candidato a reaproveitar sempre que o
  domínio exigir um conjunto fechado e pequeno de cores (não cor livre).
- Página pública em largura inteira (Organograma): única página pública que **não** usa
  `.section-shell` (largura central de 1240px das demais páginas) — decisão explícita para um
  conteúdo "extenso" que precisa ocupar a largura toda da tela, com só o bloco de
  título/descrição/busca centralizado por cima.
- Árvore pública em cartões-pílula recolhidos por padrão (Organograma, `organograma.html`,
  12/12/2026, a partir de modelo de referência do usuário): cada cartão (`.org-node`, dentro de um
  `.org-branch`) é uma pílula branca de **tamanho padronizado** (largura/altura fixas, texto
  truncado com `-webkit-line-clamp` + tooltip próprio (`.org-node-tooltip`, desde 15/12/2026 —
  `RN-ORGANOGRAMA-040`, reaproveitando o mesmo padrão de balão escuro descrito abaixo para
  `.organograma-info-tooltip`) para o texto completo), com borda de
  acento colorida à esquerda (`::before` + `clip-path`) e um **selo circular de ícone**
  (`.org-badge`, prédio no cartão-raiz, escritório nos demais). As três cores do cartão (acento,
  selo, texto do selo: `--org-accent`/`--org-light`/`--org-ink`) são derivadas por `color-mix()` a
  partir da única cor livre já salva no cartão (`RN-ORGANOGRAMA-013`) — não duplica a paleta fixa,
  só deriva tons a partir dela. Cartão com `link` ganha um botão circular separado (`.org-go`); com
  filhos, ganha um botão flutuante `+`/`−` (`.org-toggle`) preso à borda inferior. Todo cartão com
  filhos nasce **recolhido**; clicar no `+`/`−` expande só os filhos diretos, clicar de novo recolhe
  e esquece a expansão de todos os descendentes (reabrir mostra de novo só os filhos diretos). Botão
  global único (`.organograma-collapse-all`) **alinhado na mesma linha do campo de busca**
  (`.organograma-search-row`, `display:flex`), alternando rótulo/ação conforme o estado — "Expandir
  tudo" quando nada está aberto (abre todos os cartões com filhos, em qualquer profundidade),
  "Recolher" quando algo está aberto (fecha tudo de uma vez) — nunca os dois ao mesmo tempo
  (`RN-ORGANOGRAMA-036`, 15/12/2026, reintroduz o lado "expandir" removido em 12/12/2026). Só some
  quando a árvore não tem nenhum cartão com filhos. Desde `RN-ORGANOGRAMA-025` (12/12/2026) a
  pré-visualização do painel usa o mesmo cartão em pílula, só que em tamanho reduzido (`zoom:.72`).
  Quando não há sigla, a linha de descrição some para não repetir o mesmo texto (nome completo
  aparece uma única vez, em destaque).
- Conectores dinâmicos em SVG (Organograma, página pública e, desde `RN-ORGANOGRAMA-025`, também a
  pré-visualização do painel): um `<svg id="organograma-lines">`
  (`#organograma-preview-lines` na pré-visualização) sobreposto é recalculado via
  `getBoundingClientRect()` a cada
  render/expandir/recolher/redimensionar (`ResizeObserver` + evento `resize`), desenhando curvas com
  seta na ponta. Dois modos conforme a profundidade/largura da tela: "linha" (filhos lado a lado,
  `.org-children{flex-direction:row}`, até o 2º nível) e "empilhado" (`.org-children .org-children
  .org-children{flex-direction:column}`, 3º nível em diante, ou tela estreita) — evita que ramos
  profundos deixem a árvore absurdamente larga. Candidato a reaproveitar em qualquer visualização de
  árvore onde o conector precise acompanhar conteúdo que muda de posição dinamicamente (CSS puro não
  dá conta).
- Busca que destaca em vez de esconder (Organograma): diferente da busca de Avisos
  (`RN-AVISO-018`, que filtra a lista), a busca pública do Organograma mantém todos os cartões
  visíveis (forçando a árvore inteira a aparecer enquanto o termo estiver preenchido, já que ela
  nasce recolhida) — destaca o(s) correspondente(s) (`.is-match`, contorno com `--detail-on-light`)
  e esmaece os demais (`.is-searching .org-node:not(.is-match)`), porque esconder quebraria a
  estrutura visual da árvore. Candidato a reaproveitar em qualquer busca sobre uma estrutura
  hierárquica/visual que não deva ser desmontada pelo filtro.
- Lista lateral alternada para filhos sem filhos (Organograma, painel **e** página pública desde
  `RN-ORGANOGRAMA-027` — `RN-ORGANOGRAMA-019`, ajustada por `RN-ORGANOGRAMA-028`): dentro de um
  grupo de irmãos, cartões `arvore` (ou com filhos próprios) continuam na fileira/empilhado padrão
  (`.org-children-row`); cartões `lateral` **sem filhos** saem dessa fileira e formam uma lista
  vertical **acima** dela (`.org-lateral-preview`/`.org-lateral-public` >
  `...-row.side-left`/`.side-right`, alternando automaticamente pela ordem — "irmãos mais velhos",
  por isso vêm antes no empilhamento). Desde `RN-ORGANOGRAMA-028` (12/12/2026), a ligação de cada
  cartão lateral **não é mais um tronco/talo só em CSS** (`::before`/`::after`, sem seta) — o
  próprio desenhador de conectores em SVG (`drawOrganogramaLines`/`organogramaPreviewDrawLines`)
  desenha o tronco central e, para cada cartão lateral, uma curva com seta entrando pela lateral do
  cartão (esquerda ou direita, conforme o lado alternado), no mesmo padrão visual do resto do
  organograma; o tronco então continua até a fileira `arvore`, se houver. O layout em grid que
  posiciona os cartões esquerda/direita foi mantido (o SVG só mede a posição final renderizada).
  Reimplementado em 12/12/2026 sobre o cartão em pílula (antes era `.org-box`, técnica de
  `display:table`) depois que o redesenho da pré-visualização (`RN-ORGANOGRAMA-025`, mesmo dia)
  derrubou esse comportamento por descuido — a função de montar a árvore da pré-visualização passou
  a ignorar o campo `layout`, fazendo cartões `lateral` reais do seed aparecerem na fileira normal;
  corrigido ainda no mesmo dia, primeiro na pré-visualização e depois, a pedido do usuário, também
  na página pública (`org-lateral-public`/`org-lateral-public-row`, mesma técnica, classes
  próprias). Em telas estreitas (`max-width:720px`) a página pública empilha a lista lateral em
  coluna única, sem alternar lado (mesma degradação já aplicada à fileira `arvore`); a
  pré-visualização não precisa dessa variante porque sempre roda em `zoom` reduzido dentro de um
  painel com rolagem própria — único lugar onde isso importa: as coordenadas dos conectores vêm de
  `getBoundingClientRect()` (pixel pós-zoom), então o `markup` do SVG da pré-visualização é
  envolvido num `<g transform="scale(1/zoom)">` antes de ser atribuído, senão o navegador aplicaria
  o fator de zoom **de novo** ao renderizar o SVG (zoom duplicado, bug encontrado e corrigido junto
  com `RN-ORGANOGRAMA-028` — ver `docs/Memoria.md`). O desenhador de conectores sempre mira os
  ramos em árvore dentro de `:scope>.org-children-row` (existe mesmo quando o pai também tem
  cartões `lateral` — essa generalização corrigiu um bug anterior em que nenhum conector de árvore
  era desenhado para ramos sem filhos `lateral`, ver `docs/Memoria.md`); a lista lateral tem seu
  próprio bloco de desenho, que continua o mesmo tronco vertical a partir de onde a árvore pararia.
  Pegadinha de CSS Grid reaproveitada
  da implementação original, mantida como lição: quando dois itens da mesma linha têm `grid-column`
  explícito mas nenhum `grid-row`, o auto-posicionamento "esparso" do Grid só avança a coluna —
  nunca retrocede. Se os itens aparecem no DOM em ordem **decrescente** de coluna, o segundo item
  não cabe mais na linha já "andada" e cai sozinho numa linha implícita nova. Sempre que uma linha
  de grid tiver itens com `grid-column` fixo e a ordem de colunas não for necessariamente crescente,
  fixar `grid-row` explicitamente em todos eles em vez de confiar no auto-posicionamento.
- Quadros complementares expansíveis (Organograma, "Autarquia"/"Fundos"/"Grupos", 12/12/2026,
  `RN-ORGANOGRAMA-026`): `.organograma-quadros` — grade responsiva
  (`grid-template-columns:repeat(auto-fit,minmax(...))`) de cartões brancos (`.organograma-quadro`),
  cada um com sua própria mini-árvore (`.organograma-quadro-tree` > `.org-tree-canvas`) no mesmo
  padrão do organograma público: a categoria é o cartão-raiz, recolhido por padrão; clicar no `+`
  expande os itens da categoria como filhos. Reaproveita as mesmas funções de tema/ícone
  (`organogramaNodeTheme`, `organogramaIconSvg`) e o mesmo `drawOrganogramaLines`, só que sobre uma
  árvore sintética (`buildOrganogramaQuadrosItems`, ids prefixados `cat:`/`item:` para não colidir
  com os ids reais do organograma) — não existe vínculo de dados entre as três categorias.
- Ícone de ajuda com painel de legenda (Organograma): padrão genérico para expor uma legenda
  opcional sem ocupar espaço permanente no formulário — um botão circular pequeno (`.icon-help-btn`,
  "?") ao lado do rótulo de um campo, que alterna (`hidden`) um painel de texto/lista logo abaixo
  (`.organograma-color-legend`, com `aria-expanded` no botão e `aria-controls` apontando pro painel).
  Usado para mostrar a classificação palavra-chave → cor do cartão (referência, não aplica a cor
  automaticamente). Candidato a reaproveitar em qualquer campo cujo preenchimento se beneficie de
  uma referência/exemplo que a maioria dos usuários não precisa ver toda vez.
- Cabeçalho, rodapé, ícones de acesso, banner e tela de login usam os tokens do perfil ativo.
- A cor do texto sobre cada cor configurável é calculada automaticamente para manter contraste quando o administrador escolher tons claros.
- Botões sólidos, botões de contorno, links, ícones e estados `hover` usam variações calculadas da paleta. Quando uma cor configurada não contrasta com o fundo, a interface seleciona automaticamente preto institucional ou branco.
- Botões sólidos em superfícies claras usam uma cor de borda calculada independentemente do fundo; assim, botões brancos continuam delimitados e visíveis.
- Banners usam a proporção natural de cada arquivo, largura responsiva e altura automática, evitando cortes; o detalhe inferior acompanha a paleta ativa.
- O cadastro recomenda banners de `1650 × 555 px`, orientação exibida no placeholder, texto auxiliar e ícone informativo.
- O menu público exibe no máximo cinco cards por linha; cards usam altura mínima de `240px`, áreas consistentes para título e descrição e ação alinhada à base.

## Marca

`assets/images/logo-ssp.svg` é um símbolo provisório criado para esta versão, usado pela Paleta Padrão. Deve ser substituído pelo arquivo oficial da Secretaria quando disponibilizado, preservando texto alternativo e proporções.

Nos demais perfis visuais (Cabeçalho e Rodapé), a logomarca é enviada por upload (PNG, JPG, SVG, WebP ou AVIF, até 300 KB) em vez de referenciar um arquivo estático; fica salva como imagem embutida no navegador de quem a cadastrou. O campo de upload é uma área de arrastar-e-soltar (ícone + "Clique para enviar" / "ou arraste a imagem aqui"); com uma imagem selecionada, a área exibe a pré-visualização e um link "Remover logomarca" para limpar a seleção. O banner de avisos (Cadastro de Avisos) usa o mesmo componente de dropzone, com limite de 800 KB e formatos PNG/JPG/WebP/GIF/SVG/AVIF.

## Permissões do administrador e tabela de auditoria

- As permissões de um Administrador são uma lista vertical de linhas `.change-toggle-wrap` (mesmo
  padrão já usado nos controles da Visão Geral), uma por funcionalidade, cada uma com um
  `.yes-no-switch` (flag deslizante Não/Sim) — não é mais uma grade de checkboxes por ação. Exibida
  em um pop-up (`#user-permissions-dialog`) aberto a partir do cadastro de usuário, não em uma tela
  própria.
- Os filtros de Logs de Auditoria usam uma barra horizontal (`flex-wrap`) de campos curtos
  (selects e dois campos de data) alinhados pela base, com botões "Filtrar"/"Limpar" ao final —
  mesmo padrão de altura (`40px`) e borda (`--line`) dos demais campos do painel.
- Ambos reaproveitam os tokens de cor já definidos em `:root`; nenhuma cor nova foi introduzida.
- Ação icon-only em linha de tabela (ex.: "ver detalhes" do Log de Auditoria) usa `.action-icon-btn`
  (quadrado `30×30px`, borda `--line`, inverte para `--blue-2` sólido no hover) em vez do padrão
  textual `.action-btn` — sempre com `aria-label`/`title` descritivo, nunca só o ícone sem texto
  alternativo.

## Menu lateral do painel

O menu administrativo é agrupado em seções rotuladas (`<p>` maiúsculo, mesmo estilo de
"eyebrow" das demais telas): **GERAL** (Visão Geral), **CONTEÚDO** (Identidade Visual, Cadastro de
Menu, Cadastro de Avisos, Organograma) e **ADMINISTRAÇÃO** (Cadastro de Usuários, Validações Pendentes, Logs de
Auditoria — "Perfis e Permissões" não é mais um item próprio, vive dentro de Cadastro de Usuários).
Novos itens de menu devem ser adicionados ao grupo
correspondente, não ao final da lista.

## Cartões do Organograma

- Todo cartão (`.org-node`) tem altura fixa de `88px` (não mais `min-height`) — sigla/nome e
  descrição usam `-webkit-line-clamp:2` com `overflow:hidden` para caber sempre no mesmo espaço;
  texto cortado continua acessível via `title` (hover), nunca só via clamp visual.
- Havendo sigla, ela é o elemento de destaque do cartão (`font-weight:800`, cor de tinta —
  `var(--org-ink)`, calculada por cartão); a descrição abaixo é sempre mais sutil
  (`color:var(--muted)`, fonte menor). Sem sigla cadastrada, a descrição assume sozinha o peso
  visual de destaque (mesmo `<strong>`) — nunca duplicar o mesmo texto nos dois campos.
- A coluna central da lista lateral (`--org-lateral-gap`, tronco + conector) tem `72px`; qualquer
  ajuste futuro no raio da curva/afastamento da seta do SVG deve somar todos os deslocamentos que
  competem pelo mesmo eixo e conferir que cabem nessa folga antes de aumentar números soltos (ver
  lição em `docs/Memoria.md`).
- Cadastro de lista plana por categoria (ex.: quadros complementares do Organograma,
  `#organograma-quadros-admin`): reaproveita as mesmas classes do cadastro em árvore
  (`.organograma-node`/`.organograma-row`/`.organograma-actions`/`.action-btn`/`.drag-handle`), sem
  o selo/badge de modo de exibição (que só existe para cartões com layout árvore/lateral). Um grupo
  por categoria (`[data-quadro-categoria]`), com arrastar/soltar restrito a reordenar **dentro** do
  grupo — sem mover item entre categorias. Quando a própria categoria (quadro) também tem CRUD
  (criar/renomear/excluir), seus botões de ação ficam no cabeçalho da seção
  (`.organograma-quadro-admin-heading`), ao lado do "+ Novo cartão" — não dentro da lista de itens.
  Quando o cabeçalho da seção (`.view-heading{align-items:end}`) também tem um botão próprio (ex.:
  "+ Novo quadro"), reservar uma margem superior explícita no contêiner da lista abaixo (não confiar
  só no espaçamento natural do cabeçalho) — texto de descrição de tamanho variável pode empurrar o
  botão do cabeçalho para perto do primeiro botão da lista.
- Botão circular de link do cartão (`.org-go`): ícone de globo com cursor (não um ícone de link
  genérico), reaproveitando o mesmo sistema de `<path>` com `stroke:currentColor;fill:none` dos
  demais ícones do Organograma (`ORGANOGRAMA_ICONS`).
- Dois botões no cabeçalho da view (Organograma, "Membros do Organograma" + "+ Novo cartão",
  `RN-ORGANOGRAMA-037`): quando o `.view-heading` precisa de mais de um botão de ação, agrupá-los
  num `.view-heading-actions{display:flex;gap:10px;flex-wrap:wrap}` como segundo filho do
  `.view-heading`, em vez de soltos lado a lado — mantém o comportamento `align-items:end` existente
  do `.view-heading` sem precisar de CSS extra por página.
- Tela mestre-detalhe para sub-cadastro vinculado a um item já existente (Organograma, "Membros do
  Organograma", `RN-ORGANOGRAMA-037`, ajustado 15/12/2026 a pedido do usuário — "não exibir um pop up
  e sim uma tela, para escolha"): quando a escolha do "pai"/"local" é o primeiro passo de um
  sub-cadastro, **não** esconder essa escolha atrás de um campo de busca com `<datalist>` dentro de
  um pop-up — usar uma view própria do painel (`showView`, mesmo mecanismo de navegação das demais
  telas), com layout de duas colunas (`.organograma-membros-layout{display:grid;grid-template-
  columns:minmax(260px,320px) 1fr}`): à **esquerda**, a lista inteira e sempre visível dos itens-pai
  possíveis (não uma sugestão de autocomplete escondida), mostrando só o **texto identificador**
  (sigla/descrição — nunca o ID interno em cascata usado só para ordenar a lista, a pedido do
  usuário, 15/12/2026), com um campo de busca que filtra em tempo real e uma contagem (badge) de
  quantos registros já existem para cada item. O campo de busca reaproveita a classe
  `.organograma-list-search` já padronizada no resto do site (campo branco, ícone de lupa à esquerda,
  borda e `border-radius` padrão) em vez de um `<input type="search">` sem estilo — **toda busca do
  site usa essa mesma aparência**, nunca o campo de busca nativo do navegador sem tratamento visual.
  Clicar num item da
  lista o seleciona (`.is-selected`) e popula o painel de detalhe à **direita** com a lista/tabela
  simples dos registros vinculados àquele item (oculta num estado vazio enquanto nada estiver
  selecionado), "+ Novo" no cabeçalho do detalhe e Editar/Excluir por linha. Um link
  `.view-back-link{color:var(--muted);font-weight:700}` ("← Voltar para [tela de origem]") no topo
  da view substitui o "×" que um pop-up teria; a view de origem (Organograma) permanece destacada no
  menu lateral enquanto esta view secundária está ativa, para deixar claro que é uma extensão dela,
  não uma seção independente. Reabrir a tela sempre volta ao estado vazio (nenhum item pré-selecionado
  de uma visita anterior). O cadastro/edição de **um** registro (formulário curto) continua sendo um
  pop-up empilhado por cima, `<form method="dialog">` convencional (mesmo padrão de
  `organograma-quadro-dialog`: sem "×", só Cancelar/Salvar, `cancel` bloqueado) — o que muda de
  pop-up para tela é só a etapa de **escolha**, não o formulário em si. Título da seção de detalhe
  (`.organograma-membros-local-heading{display:flex;justify-content:space-between}`) repete o texto
  exato do item escolhido.
- Vínculo em cascata **entre os próprios registros** de um sub-cadastro (Organograma, "Membros do
  Organograma", `RN-ORGANOGRAMA-038`): quando os registros de uma lista também podem se referenciar
  entre si (não só ao item-pai), reaproveitar exatamente o mesmo padrão de "Cartão superior" num
  segundo campo, dentro de uma seção `<p class="dialog-section-label">Hierarquia</p>` própria no
  formulário — `input`+`datalist`, mapa texto-exato→id recriado a cada abertura do pop-up,
  **excluindo** o próprio registro (ao editar) e todos os seus descendentes da lista de opções
  (impede laço já na interface, antes mesmo da validação do servidor). O texto de cada opção mostra
  só o identificador visível do registro (ex.: `"Cargo — Nome"`) — **nunca um ID interno em cascata**
  (ajuste de 15/12/2026, a pedido do usuário: "não exibir o id"); o ID continua existindo só para
  ordenar as opções e calcular profundidade, nunca aparece em texto visível.
- Lista de registros com hierarquia própria, em **árvore recolhível de verdade** (Organograma,
  "Membros do Organograma", `RN-ORGANOGRAMA-038`, ajustado 15/12/2026 a pedido do usuário — "exibir
  os membros vinculados, em forma de cascata, ao clicar expandir"): quando a lista de um sub-cadastro
  tem a hierarquia acima, **não** simular profundidade com indentação numa tabela plana sempre
  expandida — reaproveitar o **esqueleto estrutural** já usado pelo cadastro de cartões do
  organograma (`.organograma-list`/`.organograma-group`/`.organograma-node`/`.organograma-toggle`/
  `.organograma-toggle-spacer`/`.organograma-children`): todo registro que tem outros vinculados a ele
  nasce **recolhido**, um botão ▸/▾ aparece só quando há vinculados, clicar expande ou recolhe **só os
  filhos diretos** daquele registro (recolher esconde os netos junto, sem "lembrar" quais deles
  estavam abertos). O estado de expandir/recolher reinicia sempre que a lista muda de contexto (aqui:
  ao trocar de item-pai selecionado, ou reabrir a tela do zero) — nunca persiste entre contextos
  diferentes. Um registro **recém-vinculado como pai** nasce expandido na mesma sessão (mesma
  convenção dos cartões: o que o usuário acabou de criar fica visível sem precisar clicar). O
  **conteúdo interno** de cada linha, porém, **não** reaproveita `.organograma-row` (ver próximo
  item) — só o esqueleto de recolher/expandir é compartilhado; o container deixa de ser uma `<table>`
  e passa a ser um `<div>` simples.
- Cartão de membro modernizado (Organograma, "Membros do Organograma", `RN-ORGANOGRAMA-041`, a
  pedido do usuário — "melhore ela, estruture, modernize", 15/12/2026): quando o registro de uma
  lista em árvore (ver item acima) representa uma **pessoa**, não reaproveitar `.organograma-row`
  (que também estiliza o cadastro de cartões do organograma — alterá-la mudaria as duas telas) — usar
  uma classe própria (`.organograma-membro-card`) com: avatar circular com iniciais do nome (duas
  letras, primeira do primeiro + primeira do último nome; ou as duas primeiras letras quando há só
  uma palavra), nome em destaque, cargo como subtítulo logo abaixo, uma tag arredondada
  (`.organograma-membro-tag`, mesma fórmula de cor do selo "lateral" do cadastro de cartões —
  `color-mix` sobre `--gold`/`--detail-on-light`) para o cargo em outra instituição quando houver, e
  contato (e-mail/ramal) como itens com ícone próprio (`fill:currentColor`, mesmos traçados já usados
  no rodapé público) em vez de texto unido por "·" — com uma mensagem em itálico ("Sem contato
  cadastrado") quando nenhum dos dois existe. Os botões "Editar"/"Excluir" continuam texto simples
  (`.action-btn`/`.action-btn.danger`), nunca viram botão de ícone — consistente com toda ação de
  linha do painel administrativo (Usuários, Auditoria, Menu, Avisos, cartões do Organograma).

- Para texto explicativo que não precisa ficar sempre visível (ex.: subtítulo de uma página),
  prefira um ícone de informação (círculo com "i", `stroke:currentColor;fill:none`) ao lado do
  título, com o texto completo num tooltip (`role="tooltip"`), em vez de um parágrafo fixo abaixo do
  título. Padrão de interação: `:hover`/`:focus-visible` (CSS puro, mouse e teclado) **e** clique
  (classe `.is-open` alternada via JS, para telas sem mouse) — um clique fora do botão fecha o
  tooltip se tiver sido aberto por clique. Tooltip em `position:absolute` ancorado no próprio botão
  (`position:relative`), oculto por padrão com `opacity:0;visibility:hidden` (não `display:none`,
  para permitir transição e não quebrar leitura por teclado/clique). Ver `#organograma-info` em
  `organograma.html`. Importante: um tooltip assim, mesmo oculto por `visibility:hidden`/`opacity:0`,
  continua ocupando espaço de layout e pode causar rolagem horizontal inesperada da página se
  centralizado sob um ícone pequeno perto da borda da tela em mobile — centralizar o tooltip relativo
  a um contêiner mais largo e já contido com segurança (ex.: o título inteiro, não o ícone) evita o
  problema sem abrir mão da transição suave.

- Para texto completo escondido por truncamento visual (ex.: sigla/descrição cortada num cartão de
  tamanho fixo), mesmo balão escuro acima (`.org-node-tooltip`, `RN-ORGANOGRAMA-040`, 15/12/2026, a
  pedido do usuário — "deixe mais moderno, mais bonito" — substituindo o tooltip nativo do
  navegador, `title`), mas sem o botão próprio: ancorado direto no elemento truncado
  (`position:relative`), aparece com `:hover`/`:focus-within` (sem necessidade de `:focus-visible`
  dedicado nem de alternância por clique, pois o elemento não é um botão isolado — o cartão inteiro
  já tem alvos focáveis próprios, como o botão de expandir/recolher). Padrão **único para todo
  cartão** da página pública — árvore principal, quadros complementares (Autarquia/Fundos/Grupos,
  `organogramaQuadroNodeHtml`) e pré-visualização do painel; nenhuma variante mantém `title` nativo,
  nem no cartão inteiro nem nos campos internos truncados (`.org-desc`/`.org-lei`), para não haver
  dois padrões de tooltip coexistindo na mesma página. Elemento com `position:relative` próximo ao
  topo da árvore ganha folga vertical extra (`.organograma-tree-wrap` com mais `padding-top`) e o
  cartão em hover/foco sobe acima de qualquer outro elemento da página (`z-index:20`, maior que a
  busca flutuante) — sem isso, o balão de um cartão muito perto do topo pode ficar visualmente
  espremido ou sobreposto por conteúdo acima dele. Ver `.org-node`/`.org-node-tooltip` em
  `assets/css/styles.css` e `organogramaNodeHtml`/`organogramaQuadroNodeHtml`/
  `organogramaPreviewNodeHtml`.

## Busca flutuante (página pública do Organograma)

- Campo de busca + botão de ação (ex.: "Recolher") podem flutuar fixos no canto superior esquerdo
  da tela (`position:fixed`, abaixo do cabeçalho `sticky`), em vez de ficar centralizado sob o
  título — útil quando a busca rola a página e o campo precisa continuar visível. Elemento deve ser
  um irmão estrutural do título (não um filho de um contêiner `text-align:center`), e o título
  abaixo precisa de `padding-top` extra em telas estreitas para não ficar coberto pela caixa
  flutuante.
- Campo de busca com botão "×" embutido para limpar: `.organograma-search` com
  `position:relative`, botão `position:absolute` à direita (padding extra no input para não
  sobrepor o texto digitado), visível só quando o campo tem valor.
- Um único campo de busca pode cobrir várias árvores independentes na mesma página (ex.: árvore
  principal do Organograma + cada mini-árvore de "Quadros complementares", cada uma com seu próprio
  estado de expandir/recolher e seu próprio canvas SVG de conectores): marcar `data-organograma-
  search` em todo cartão pesquisável, não só na árvore "principal", e replicar — em vez de
  compartilhar — o parâmetro `forceOpen`/estado de busca para cada árvore, redesenhando o SVG de
  cada uma após o re-render.

## Consulta com abas, filtros e paginação (Resoluções/ Convênios)

- Padrão genérico para uma página pública só-leitura de consulta a um conjunto de registros
  cadastrados em outro sistema (`resolucoes.html`, `RN-RESOLUCONV-001`): abas (`role="tab"`,
  `.resolucoes-tab`, navegação por seta/`Home`/`End` com ativação imediata ao mover o foco — mesmo
  padrão ARIA do protótipo-fonte) para conjuntos de dados com a mesma estrutura de consulta mas
  campos diferentes; cada aba tem busca textual própria (`.resolucoes-search-bar`, mesmo ícone de
  lupa de `.notices-search`), painel de filtros (`.resolucoes-filters` > `.resolucoes-filter-fields`,
  `<input list="...">` + `<datalist>` para cada filtro — datalists dinâmicos recalculados a partir
  dos dados reais, não uma lista fixa de validação) e paginação reaproveitando
  `.pagination-bar`/`.pagination-controls`/`.action-icon-btn` já usados em Avisos. Resultado em
  cartão (`.resolucoes-record`, borda de acento à esquerda igual a `.notice-list-item`) com
  descrição clamped + "Ver mais"/"Ver menos" (mesma técnica de Avisos, `RN-PORTAL-009`) e um botão
  de anexo que vira link direto (um arquivo) ou diálogo de lista (mais de um arquivo,
  `#resolucoes-pdf-dialog`). Candidato a reaproveitar em qualquer futura tela pública de consulta
  a conteúdo só-leitura com filtros múltiplos e anexos.

## Lista cross-cadastro com filtros em cascata e exportação CSV (Membros do Organograma)

- Padrão novo (`#organograma-membros-lista-view`, `RN-ORGANOGRAMA-043`, 15/12/2026) para uma tela
  que lista **todos** os registros de um sub-cadastro vinculado, independente do item-pai a que cada
  um pertence — diferente da tela mestre-detalhe (`RN-ORGANOGRAMA-037`), que mostra só os registros
  do item-pai selecionado. Reaproveita a mesma tabela/diálogo de edição do cadastro mestre-detalhe,
  sem duplicar formulário.
- **Busca**: um único campo texto, casa contra múltiplos campos do registro (não só o nome) —
  diferente de `.resolucoes-search-bar`, que busca só um campo por aba.
- **Filtros em cascata** (`.audit-filters` como base visual, aplicação imediata via
  `onchange`/`input`, sem botão "Aplicar" — diferente do padrão de Logs de Auditoria, que exige
  "Filtrar"/"Limpar" e opções estáticas): cada `<select>` de filtro é recalculado a cada render a
  partir do dataset completo, filtrado pela busca **e** pelos demais filtros já ativos, **exceto a
  própria dimensão** (parâmetro `excludeKey`) — nunca oferece um valor que o restante da seleção
  tornou impossível. Mais restritivo que o padrão de `<datalist>` dinâmico de Resoluções/Convênios
  (que recalcula a partir dos dados reais, mas não exclui a própria dimensão do filtro cruzado). Se
  um filtro já escolhido deixar de existir entre as opções recalculadas, é limpo automaticamente e a
  tela re-renderiza uma vez (no máximo uma vez por dimensão, já que um reset só pode encolher o
  conjunto de filtros ativos). Um único botão "Limpar filtros" (não um por dimensão).
- **Campo de escopo condicional no diálogo compartilhado**: quando o diálogo de edição não tem
  contexto de item-pai pré-selecionado (aberto a partir da Lista, não da tela mestre-detalhe), ganha
  um campo extra visível (`<div hidden>` alternado por uma flag de módulo, ex.
  `organogramaMembroSetorEditable`), com `datalist` de todos os itens-pai possíveis (mesmo padrão
  exato-por-texto dos demais seletores por texto do painel). Na tela mestre-detalhe original esse
  campo continua oculto e auto-preenchido só ao **criar** um registro novo; ao **editar** um já
  existente, o campo também aparece ali, permitindo mover o registro para outro item-pai sem excluir
  e recadastrar (`RN-ORGANOGRAMA-049`, 18/12/2026) — a flag passou de "veio da Lista" para "campo é
  editável" (`organogramaMembroDialogFromList || !!registro`), condição mais ampla que inclui edição
  em qualquer tela.
- **Exportação CSV**: botão próprio, exporta o resultado **atualmente filtrado/buscado** (não o
  total irrestrito). Separador `;` (não `,`, por causa do `,` decimal do Excel em `pt-BR`), BOM UTF-8
  prefixado (`﻿`) para acentos abrirem corretamente, `Blob`+`URL.createObjectURL`+`<a download>`
  temporário+`URL.revokeObjectURL`, nome de arquivo com a data do dia
  (`<entidade>-<AAAA-MM-DD>.csv`). Primeiro uso desse padrão de exportação no projeto — candidato a
  reaproveitar em qualquer tela futura de listagem tabular.
- Candidato a reaproveitar em qualquer sub-cadastro futuro vinculado a um item-pai que também
  precise de uma visão cross-item, com busca, filtros e exportação.
- **Lista de checkboxes para marcar vários vínculos de uma vez** (`RN-ORGANOGRAMA-050`,
  18/12/2026 — "Membros subordinados", `#organograma-membro-filhos-list`): container
  `max-height`+`overflow-y:auto` (nunca cresce com a página), cada candidato é um `.check-row`
  (classe já existente, reaproveitada sem CSS novo por item — só o container
  `.organograma-membro-filhos-list` é novo). Complementa um seletor de vínculo único existente
  (`input`+`datalist`, "filho de um") com a direção oposta ("pai de vários"): candidatos excluem o
  próprio registro e seus ancestrais (nunca os descendentes, que são candidatos válidos — sentido
  inverso do seletor único, que exclui descendentes), recalculados a cada troca do escopo ou do
  vínculo único durante a mesma edição. Pré-marca quem já tem o vínculo hoje; marcar alguém que já
  está vinculado a outro registro reatribui automaticamente (sem bloquear a seleção). Candidato a
  reaproveitar em qualquer hierarquia interna 1-para-N que precise gerenciar vários filhos de uma vez
  a partir do registro-pai, em vez de um de cada vez a partir de cada filho.

## Pop-up de integrantes do Organograma (página pública)

`RN-ORGANOGRAMA-045` (16/12/2026). `#org-members-panel` — painel único e reutilizado (reconstruído
a cada abertura/troca de cartão, mesmo padrão dos demais containers do organograma preenchidos via
`innerHTML`, ex. `#organograma-tree-wrap`): fixo no desktop, lado direito (`~480px`, `~85vh`, só o
corpo rola), bottom sheet a partir de `max-width:720px`, sem *backdrop* (não bloqueia clique no
restante do organograma — permite trocar de cartão com o painel aberto).

- Cabeçalho (`.org-members-header`) com gradiente que segue o perfil visual ativo (`var(--navy)`,
  texto/ícone em `var(--on-primary)` — ver exceção na seção de paleta, acima): ícone do cartão,
  "UNIDADE ORGANIZACIONAL", sigla, descrição, selo de contagem (`.org-members-count-chip`), botão
  fechar.
- Corpo: um cartão por integrante (`.org-member-card`) — avatar com iniciais (fundo sólido
  `var(--blue-2)` + texto `var(--on-secondary)`, não um tom claro de `--blue-2` com o próprio
  `--blue-2` como cor do texto, que ficaria ilegível sob o perfil "Governo Tarcísio"), cargo externo
  acima do nome (ícone escudo, linha some quando ausente — `RN-ORGANOGRAMA-048`), nome em destaque, cargo na SSP
  abaixo, divisor, ramal/e-mail com ícone + botão de copiar (troca o próprio ícone para um check por
  1,5s como confirmação, em vez de um toast separado). Campo de busca (`#org-members-search`, reaproveita
  `.organograma-list-search`) só aparece com mais de 5 integrantes; o resultado filtrado é um
  container próprio (`#org-members-results`), **nunca** o campo de busca em si — recriar o `<input>`
  a cada tecla digitada destrói seu próprio listener de `oninput` e para de filtrar depois da
  primeira tecla.
- Cartão do organograma com integrante(s) ganha `.org-members-badge` (selo de contagem) e fica
  clicável/focável (`tabindex`, `role="button"`, Enter/Espaço). Quando o cartão também tem filhos no
  organograma (já usa o cartão inteiro como botão de expandir/recolher, `.org-toggle{inset:0}`), a
  área clicável do toggle encolhe para o círculo +/- já visível (`.org-node.has-members .org-toggle`),
  liberando o resto do cartão para abrir o pop-up — único ajuste condicional desse tipo no projeto.
- Candidato a reaproveitar como padrão de painel flutuante não-bloqueante sempre que uma tela
  precisar mostrar detalhe de um item sem perder o contexto por trás (diferente de `<dialog>`, que
  sempre bloqueia com `::backdrop`).

## Acessibilidade

- Elementos interativos usam HTML semântico.
- Campos possuem rótulos associados.
- Mensagens importantes usam `role="alert"` ou `role="status"`.
- Menu móvel informa seu estado por `aria-expanded`.
- Contraste de texto e ações foi definido para fundos claros e escuros.
