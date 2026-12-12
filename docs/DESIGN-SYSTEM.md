# Design System — Intranet SSP

Atualizado em: 12/12/2026.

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
- Todo `<dialog>` do painel tem `max-height:90vh;overflow:auto` na regra genérica — protege contra
  conteúdo mais alto que a janela (ex.: pop-up do Organograma, com várias seções) sem cortar nem
  impedir o acesso aos botões no rodapé; o pop-up passa a rolar internamente em telas baixas, em vez
  de estourar a viewport. Pop-ups reabertos (mesmo elemento `<dialog>` reutilizado entre criar/editar)
  devem resetar a rolagem interna para o topo ao abrir (`dialog.scrollTop = 0` logo após
  `showModal()`) — sem isso, a rolagem de uma edição anterior "vaza" para a próxima abertura do
  mesmo pop-up, escondendo o título/primeiros campos. Primeiro aplicado no pop-up do Organograma;
  candidato a reaproveitar em qualquer pop-up cujo conteúdo possa ultrapassar a altura da tela.
- Seções dentro de um formulário de pop-up (Organograma: "Identificação", "Aparência",
  "Hierarquia") usam `.dialog-section-label` — rótulo pequeno, maiúsculo, cor `--muted`, com linha
  divisória acima (`border-top`); a primeira seção do formulário usa o modificador `.is-first` (sem
  borda nem respiro extra, já que vem logo após o cabeçalho). Candidato a reaproveitar em qualquer
  pop-up com campos agrupáveis por tema, em vez de uma lista plana de campos.
- Árvore/lista arrastável com múltiplos níveis (Organograma): mesmo visual de linha com
  `drag-handle` já usado em Menu/Avisos/Acessos Rápidos, mas agrupado por nível de hierarquia —
  arrastar só reordena entre itens do mesmo grupo (mesmo "pai"); cada grupo aninhado tem sua
  própria área de soltar, indentada com borda à esquerda; botão ▸/▾ de expandir/recolher por item
  com filhos, recolhido por padrão. Pré-visualização em árvore (`.org-tree`/`.org-box`, tokens de
  cor já existentes — `--blue-2`, `--line`, `--paper`, mais a cor própria do cartão, ver abaixo) usa
  o layout clássico de organograma só-CSS: pai centralizado acima da linha de filhos, irmãos lado a
  lado, ligados por linhas retas (`display:table`+`float:left`+`width:max-content` nos `<li>`, sem
  JS de posicionamento) — rolagem horizontal própria quando a árvore é mais larga que a tela. Cada
  caixa mostra só o ID em cascata do cartão; sigla+descrição aparecem via tooltip nativo (`title`)
  ao passar o mouse. O mesmo layout/CSS de árvore (`.org-tree`) é reaproveitado, sem duplicar, na
  página pública (`organograma.html`) — só o conteúdo do cartão muda (ver abaixo).
- Pré-visualização expansível por clique (Organograma, painel): a caixa (`.org-box`) de todo cartão
  com filhos ganha `.has-children` (cursor de clique, contorno em destaque no hover/foco),
  `role="button"`/`tabindex="0"` e uma marca `.org-box-toggle` (▸ recolhido / ▾ expandido) ao lado do
  ID — clicar (ou Enter/Espaço) alterna o mesmo `organogramaCollapsed` já usado pela lista do painel
  (`RN-ORGANOGRAMA-010`), então os dois lugares ficam sempre sincronizados. Como o estado nasce com
  todo cartão-com-filhos recolhido, a área abre mostrando só o(s) cartão(ões)-raiz — centralizado(s)
  na área visível via `scrollIntoView({block:'nearest',inline:'center'})` sobre a primeira caixa
  raiz, sem animação — e cresce em altura/largura só conforme o próprio usuário expande ramos.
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
  título/descrição/busca centralizado por cima. Cartões de **tamanho padronizado** (`.org-card`,
  largura/altura fixas, texto truncado com `-webkit-line-clamp` + tooltip nativo para o texto
  completo) — diferente do cartão da pré-visualização do painel (`.org-box`, só o ID em cascata).
- Busca que destaca em vez de esconder (Organograma): diferente da busca de Avisos
  (`RN-AVISO-018`, que filtra a lista), a busca pública do Organograma mantém todos os cartões
  visíveis — destaca o(s) correspondente(s) (`.is-match`, contorno com `--detail-on-light`) e
  esmaece os demais (`.is-searching .org-card:not(.is-match)`), porque esconder quebraria a
  estrutura visual da árvore. Candidato a reaproveitar em qualquer busca sobre uma estrutura
  hierárquica/visual que não deva ser desmontada pelo filtro.
- Lista lateral alternada para filhos sem filhos (Organograma, experimental): alternativa ao
  layout de árvore horizontal (`.org-tree`) quando um cartão tem vários filhos-folha e o pai quer
  destacá-los como uma coluna lateral em vez de uma fileira larga — `.org-children-wrap` divide os
  filhos de um pai em dois grupos (árvore / lateral) e renderiza a lista lateral
  (`.org-lateral`/`.org-lateral-row`) com um tronco vertical único, alternando lado
  esquerda/direita pela ordem (sem escolha manual de lado). Usa uma variável CSS
  (`--org-lateral-col`) para o painel (cartões pequenos, `.org-box`) e a página pública (cartões
  grandes, `.org-card`) compartilharem a mesma estrutura com larguras de coluna diferentes, em vez
  de duplicar a regra de grid. Candidato a reaproveitar em qualquer árvore/hierarquia onde um nó
  tiver uma mistura de filhos "de linha" (com sub-árvore) e filhos "de staff" (sem filhos, que
  fariam a fileira horizontal ficar excessivamente larga). Pegadinha de CSS Grid encontrada aqui:
  quando dois itens da mesma linha têm `grid-column` explícito mas nenhum `grid-row`, o
  auto-posicionamento "esparso" do Grid só avança a coluna — nunca retrocede. Se os itens aparecem
  no DOM em ordem **decrescente** de coluna (ex.: item na coluna 3 antes do item na coluna 2, como
  acontecia em `.org-lateral-row.side-right`), o segundo item não cabe mais na linha já "andada" e
  cai sozinho numa linha implícita nova. Sempre que uma linha de grid tiver itens com `grid-column`
  fixo e a ordem de colunas não for necessariamente crescente, fixar `grid-row` explicitamente em
  todos eles (como em `.org-lateral-row`) em vez de confiar no auto-posicionamento.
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

## Acessibilidade

- Elementos interativos usam HTML semântico.
- Campos possuem rótulos associados.
- Mensagens importantes usam `role="alert"` ou `role="status"`.
- Menu móvel informa seu estado por `aria-expanded`.
- Contraste de texto e ações foi definido para fundos claros e escuros.
