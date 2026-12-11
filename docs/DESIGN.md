# Design do Loumer

Protótipo navegável com cinco separadores e dados de demonstração. Serve para acertar ecrãs, botões, navegação e movimento antes de ligar as funcionalidades reais. Nada do que aparece nos ecrãs foi medido.

## Direção

- **Grafite quase preto**, texto claro e **um único coral** (`#FF7F5C`) para ações e seleção. Verde, âmbar e vermelho só para estado (sucesso, aviso, erro).
- **Hierarquia ao estilo Apple:** títulos grandes que se recolhem para uma barra translúcida, muito espaço e números grandes onde importam.
- **Materiais translúcidos** só no que flutua: pílula de navegação, pesquisa do mapa, botões sobre fotografias.
- **Uma família de ícones** desenhada para a app (grelha 24, traço 1,8). Números tabulares em tempos e velocidades, para não saltarem.

Os valores vivem em `loumer-mobile/src/theme/tokens.ts`. Nenhum ecrã define cores ou tamanhos soltos.

## Ecrãs

| Ecrã | Tarefa principal | O que tem |
| --- | --- | --- |
| Início | Começar | Fotografia com parallax, Gravar e Explorar, condições, última descida, semana, pistas para descobrir |
| Explorar | Encontrar uma pista | Mapa topográfico com arrastar e zoom, pesquisa, filtros, folha com três posições (resumo, ficha, lista) |
| Gravar | Gravar uma descida | Contagem, velocidade em destaque, pista e setor detetados, Pausar e Terminar separados, confirmação e gravação por passos |
| Atividade | Rever descidas | Lista com filtros; o detalhe tem traçado, os três tempos, gráfico com leitura por toque, setores e partilha |
| Perfil | Rever-se e a bicicleta | Totais, garagem com a bicicleta num cenário criado pela app, recordes, amigos, partilhados |
| Pista | Conhecer uma pista | Traçado, perfil de altitude, setores com o que se encontra, relatos recentes, clipes, classificação |
| Setup | Afinar a bicicleta | Luz que segue o dedo, pneus e suspensão com ajuste fino, validação ao guardar, assistente (em breve) |

## Navegação

- Pílula flutuante com cinco destinos. Uma bolha desliza para o separador ativo. Fica visível em todos os ecrãs, incluindo durante a gravação, e aí mostra o tempo a correr (vermelho a gravar, âmbar em pausa).
- Os separadores ficam montados: voltar a um separador mantém o scroll e o estado do mapa.
- Os detalhes entram da direita com parallax no ecrã de baixo e fecham com o botão, com o gesto a partir da margem esquerda ou com o botão Voltar do Android. Tocar no separador ativo volta à raiz.

## Movimento

Todo o movimento sai de `src/theme/motion.ts`: quatro molas (`snappy`, `smooth`, `gentle`, `pop`) e poucas durações. Todas respeitam a opção “reduzir movimento” do sistema.

| Onde | O quê | Porquê |
| --- | --- | --- |
| Qualquer toque | O elemento cede ao dedo e volta com mola, com vibração leve | Confirma o toque sem esperar pela ação |
| Ações com espera | Botão de estado: texto que muda a cada passo, barra de progresso, depois sucesso (verde, visto desenhado) ou erro (abana, mostra a razão, permite repetir) | Diz o que está a acontecer, como numa compra |
| Guardar descida | Folha com passos que vão ficando concluídos; termina em sucesso ou em erro com “Tentar de novo” | Processo mais longo, cada passo visível |
| Gravar | Contagem 3-2-1, algarismos da velocidade a rolar, ponto a pulsar, anéis que respiram no botão de começar | Legível em andamento e sem ruído |
| Explorar | A câmara viaja até à pista escolhida, o traçado desenha-se, as outras pistas esbatem | Liga a lista ao mapa |
| Atividade | Cartões em cascata, traçados que se desenham, números que contam, gráfico que se lê a arrastar | Dá ritmo à leitura |
| Garagem | Bicicleta entra com um ligeiro deslize, brilho que passa, luz e inclinação que seguem o dedo | Apresenta a bicicleta como objeto |

Para ver o estado de erro ao guardar uma descida, liga “Simular falha ao guardar” na confirmação. No setup, uma pressão fora do intervalo seguro dá erro de validação.

## Dados e honestidade

Pistas, descidas, relatos, classificações e setup estão em `src/data/demo.ts`. Os ecrãs com estes dados têm a etiqueta “Demonstração”. O mapa é um relevo fictício gerado no código, sem tiles nem rede; os nomes das pistas são inventados. O texto sobre esconder os primeiros e últimos 200 m é uma intenção de design: o recorte ainda não está implementado.

## Imagens

- `assets/home-hero.jpg`: fotografia editorial gerada com ImageGen para a interface, reduzida para 1200 px.
- `assets/bike-bronze.png`: bicicleta bronze gerada com ImageGen, recortada e reduzida. Não representa um modelo comercial.

## Onde está o código

```text
loumer-mobile/
  DesignApp.tsx        entrada do protótipo
  App.tsx              gravação GPS real (EXPO_PUBLIC_RECORDING_BUILD=1), sem alterações
  src/theme/           tokens, movimento, vibração
  src/ui/              componentes partilhados
  src/nav/             pílula, separadores e pilha de detalhes
  src/screens/         ecrãs
  src/state/           gravação simulada
  src/data/            dados de demonstração, relevo e geometria
```
