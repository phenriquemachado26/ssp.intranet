# Organograma (fluxo de módulos)

Atualizado em: 12/12/2026.

Protótipo estático: não há mais camada de servidor/banco de dados. O "backend" é simulado dentro
do próprio navegador.

```mermaid
flowchart TD
    Visitante((Visitante / Administrador))

    subgraph Navegador [Navegador do visitante]
        Paginas[Páginas HTML\nindex · admin · painel · avisos · organograma · resolucoes]
        Mock[assets/js/mock-backend.js\nintercepta fetch('/api/...')]
        LS[(localStorage\nusuários · perfis · perfis de acesso · menu · avisos · fila · logs de auditoria)]
        Paginas -- fetch('/api/...') --> Mock
        Mock -- lê/grava --> LS
        Mock -- Response simulada --> Paginas
    end

    Visitante --> Paginas
    GH[GitHub Pages\nhospedagem estática] --> Paginas
```

## Leitura do diagrama

- Não existe comunicação de rede para `/api/*`: é uma interceptação local de `fetch`.
- `localStorage` não é compartilhado entre visitantes — cada navegador tem sua própria cópia.
- O GitHub Pages serve apenas arquivos estáticos (HTML/CSS/JS/imagens); não executa nenhuma
  lógica de servidor.
- `resolucoes.html` (Resoluções/ Convênios, `RN-RESOLUCONV-001`) é só-leitura: consome
  `GET /api/resolucoes`/`GET /api/convenios`, mas esses dois nunca gravam em `localStorage` — o
  conteúdo vem de constantes fixas em `mock-backend.js`, sem passar pela fila de validação nem por
  nenhuma tela de gestão no painel.
