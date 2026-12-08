# Visualização de dados — Observatório do Turismo

Os gráficos são o produto principal do Observatório. Eles devem parecer gráficos de
relatório oficial: limpos, legíveis e fáceis de comparar, não decorativos.

## Paleta

Use só `--srs-data-*` (ver `frontend/src/styles/tokens.css`), nesta ordem para séries categóricas:

1. roxo `#6C5CE0`
2. azul-céu `#27B7FD`
3. ciano `#5FE6E0`
4. amarelo `#FADA77`
5. lilás `#B986ED`
6. lilás claro `#F3B8F7`

- **Máximo de 6 séries.** Acima disso, agrupe o resto em "Outros" (`--srs-data-neutral`)
  ou troque o tipo de gráfico.
- **Uma série só:** use roxo `#6C5CE0`. Para destacar um item entre vários (ex.: o mês
  atual), destaque em roxo e o resto em `--srs-data-neutral`.
- **Sequencial** (mapa de calor, coroplético): rampa de um único tom (claro → `#6C5CE0`
  → `#0A4AAD`), nunca a paleta categórica.
- **Nunca use o gradiente da marca em gráfico** (nem em barras, nem em áreas).

## Contraste e acessibilidade

As cores de apoio são claras: ciano, amarelo e lilás claro têm menos de 1,6:1 contra o
fundo. Por isso:

- **Linhas** com espessura ≥ 2px, e não use ciano/amarelo/lilás claro como linha
  única sobre fundo claro; prefira roxo e azul-céu para linhas.
- **Barras e fatias** adjacentes separadas por um traço branco de 1–2px.
- **Cor nunca é o único canal.** Rotule as séries diretamente (no fim da linha, na
  barra) sempre que couber; caso contrário, legenda próxima e na mesma ordem das séries.
- Texto de rótulos, eixos e valores **sempre** em `--srs-ink` ou `--srs-ink-muted`,
  nunca na cor da série.

## Forma

- Escolha pelo que o usuário compara: evolução no tempo → linha; comparação entre
  categorias → barras horizontais ordenadas; parte de um todo com ≤ 4 partes → barra
  empilhada 100% (evite pizza/rosca; se usar, no máximo 4 fatias).
- Eixo Y de barras começa em zero.
- Grade horizontal leve (`--srs-border`), sem grade vertical, sem bordas no gráfico.
- Sem 3D, sem sombras, sem animações longas (entrada ≤ 300ms, e respeite
  `prefers-reduced-motion`).

## Texto e números

- Todo gráfico tem título que diz a conclusão ou o que mede, mais o período e a fonte:
  "Visitantes por mês · jan–jul/2025 · Fonte: SMCELT".
- Números em pt-BR (`Intl.NumberFormat('pt-BR')`): `1.240`, `12,5%`, `R$ 3,2 mil`.
- Cards de indicador (KPI): rótulo curto em `--srs-ink-muted`, valor grande em
  Montserrat com `tabular-nums`, variação com sinal e período de comparação
  ("+8,2% vs. jun/2025"). Variação nunca só em cor verde/vermelha: use sinal e seta.
- Tooltip mostra valor formatado, unidade e período.

## Estados

- Carregando: esqueleto com o formato do gráfico, não spinner solto.
- Sem dados: mensagem explicando o filtro/período sem resultados e como mudar.
- Erro: mensagem + ação de tentar de novo.
