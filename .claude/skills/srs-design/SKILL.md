---
name: srs-design
description: Identidade visual e regras de interface da Plataforma do Observatório do Turismo de Santa Rita do Sapucaí. Use SEMPRE antes de criar, alterar ou revisar qualquer tela, componente, estilo, gráfico ou texto de interface do frontend (React/Vite), mesmo em mudanças pequenas de CSS.
---

# SRS Design — identidade visual do Observatório do Turismo

Esta skill é a fonte de verdade visual do frontend. Ela vem da identidade já usada
nos relatórios publicados do Observatório (Relatório OT nº 004/2025). Não invente
outra paleta, outra fonte ou outro estilo. Se algo não estiver coberto aqui,
siga o espírito das regras e registre a dúvida no PR, sem improvisar um padrão novo.

## Antes de escrever código

1. Leia `frontend/src/styles/tokens.css` (fonte única dos tokens) e use **somente** os tokens. Nada de hex, `px` de
   espaçamento ou sombra soltos no código de componentes.
2. Se a tarefa tem gráfico, indicador ou tabela de dados, leia também
   `references/dataviz.md`.
3. Procure um componente existente antes de criar um novo. Variação de um componente
   é prop, não cópia.

## Direção visual

**Sóbrio, claro e institucional, com um único ponto de cor forte.** É um observatório
público: o produto são dados confiáveis sobre o turismo da cidade. A interface deve
parecer um relatório bem diagramado, não uma landing page de startup.

- **Fundo claro** em quase toda a interface (`--srs-bg`, `--srs-surface`).
- **O gradiente é o destaque, e só ele.** Uso permitido: capa/hero, faixa de cabeçalho
  de página ou seção principal, botão primário. Em nenhum outro lugar.
- **Limite por dobra (tela visível): no máximo uma área de hero/faixa com gradiente e
  no máximo um botão primário com gradiente.** Nada além disso. Os dois juntos na mesma
  dobra são permitidos; um segundo hero/faixa ou um segundo botão primário não.
- Hierarquia vem de **tipografia e espaço**, não de cor, borda ou sombra.
- O "eyebrow" (rótulo pequeno, maiúsculo, espaçado, em cor de destaque acima de um
  título) é um elemento da identidade: use em títulos de seção e de página.

### Proibido (são os vícios que deixam a interface com cara de genérica)

- Gradiente em texto, ícones, bordas, cards, fundos de seção inteiros ou sombras coloridas.
- Glassmorphism, blobs, "glow", fundos com malha/grade decorativa, emojis como ícone.
- Grade de cards idênticos com ícone + título + 2 linhas como solução padrão para tudo.
- Sombras grandes e difusas; bordas arredondadas exageradas (use os raios dos tokens).
- Cores da paleta de apoio na UI (botões, links, badges, fundos). Elas são **só** para
  gráficos.
- Texto genérico de marketing ("Descubra o melhor de…", "Transforme sua experiência").
  O tom é informativo e direto.

## Cor

| Papel | Token | Observação |
|---|---|---|
| Gradiente primário | `--srs-gradient` | `#0A4AAD → #6C5CE0 → #C750D6`, diagonal (135°) |
| Fundo da página | `--srs-bg` | |
| Superfície (cards, painéis) | `--srs-surface` | |
| Texto principal | `--srs-ink` | |
| Texto secundário | `--srs-ink-muted` | |
| Links, foco, ações secundárias | `--srs-primary` | `#4F40C4`: roxo da marca escurecido para passar contraste |
| Eyebrow / destaque em texto | `--srs-accent-text` | `#9E36AE`: magenta escurecido |

**Contraste (WCAG AA) — já medido, não ignore:**

- Texto branco sobre o gradiente, contraste com branco (WCAG 2.x): azul `#0A4AAD`
  **8,09:1**, roxo `#6C5CE0` **4,95:1**, magenta `#C750D6` **3,79:1**. Como o pior ponto
  (magenta) fica abaixo de 4,5:1, texto branco sobre o gradiente puro só em **texto
  grande** (≥ 24px, ou ≥ 18,66px em negrito; mínimo 3:1). Para qualquer texto menor,
  incluindo 16px semibold (que **não** é texto grande), aplique `--srs-gradient-scrim`
  por cima do gradiente (`background: var(--srs-gradient-scrim), var(--srs-gradient)`):
  o pior ponto passa a **6,95:1**.
- Regra geral: se o pior ponto do fundo ficar abaixo de 4,5:1 (3:1 para texto grande)
  para o tamanho do texto, escureça o fundo; não aumente só a fonte.
- `#6C5CE0` e `#C750D6` **não** servem como cor de texto pequeno em fundo claro. Use
  `--srs-primary` e `--srs-accent-text`.
- Nenhuma cor de apoio (ciano, azul-céu, lilás, rosa, amarelo) passa contraste como
  texto em fundo claro. Nunca use como cor de texto.

## Tipografia

- **Títulos:** Montserrat (700 para h1/h2, 600 para h3), visto no material oficial.
- **Corpo:** definido em `--srs-font-body`. ⚠️ A confirmar com o time; a proposta
  atual está no arquivo de tokens.
- **h1:** `--srs-text-3xl` só no hero da Home; o h1 das páginas internas (Indicadores,
  Relatórios, Sobre) usa `--srs-text-page`.
- Escala em `--srs-text-*`. Títulos grandes com `letter-spacing` levemente negativo;
  eyebrow em maiúsculas com `letter-spacing: 0.16em`.
- Números de indicadores (KPIs) em `font-variant-numeric: tabular-nums`.
- Comprimento de linha de texto corrido: máx. ~70 caracteres (`max-width: 65ch`).

## Layout e componentes

- Espaçamento só pela escala `--srs-space-*`. Respiro generoso entre seções.
- Raios: `--srs-radius-sm` em inputs e botões, `--srs-radius-md` em cards. Nada além disso.
- Cards: superfície clara + borda sutil `--srs-border`; sombra só `--srs-shadow-sm`, e só
  quando o card é clicável.
- Botão primário: fundo `--srs-gradient-scrim` sobre `--srs-gradient`
  (`background: var(--srs-gradient-scrim), var(--srs-gradient)`), texto branco ≥ 16px
  semibold. O escurecimento é obrigatório: sem ele o magenta dá 3,79:1. Secundário:
  contorno/texto `--srs-primary` em fundo claro. Nunca dois botões primários lado a lado.
- Foco visível em todo elemento interativo: `outline: 2px solid var(--srs-primary)`
  com `outline-offset: 2px`. Nunca `outline: none` sem substituto.
- Responsivo de verdade: testar em 375px, 768px e 1280px.

## Texto de interface

- Português do Brasil, tom institucional e direto. Frases curtas.
- Rótulos de botão com verbo: "Baixar relatório", "Filtrar por período".
- Todo número tem unidade e período: "1.240 visitantes · jul/2025".
- Formatação pt-BR: milhar com ponto, decimal com vírgula, datas `dd/mm/aaaa`
  (use `Intl.NumberFormat('pt-BR')` / `Intl.DateTimeFormat('pt-BR')`).
- Estados vazios e de erro dizem o que aconteceu e o que fazer.

## Antes de dar a tarefa por concluída

- [ ] Nenhum hex, sombra ou espaçamento solto fora de `frontend/src/styles/tokens.css`.
- [ ] Gradiente só nos três lugares permitidos, no máximo um hero/faixa e um botão
      primário por dobra.
- [ ] Texto branco sobre gradiente: escurecimento aplicado se o texto não for grande.
- [ ] Contraste conferido (regras acima); foco visível; navegação por teclado funciona.
- [ ] Imagens com `alt`; ícones decorativos com `aria-hidden`.
- [ ] Testado em 375px, 768px e 1280px. Se houver ferramenta de navegador disponível,
      abra a tela e tire screenshot nas três larguras antes de concluir.
- [ ] Gráficos seguem `references/dataviz.md`.
