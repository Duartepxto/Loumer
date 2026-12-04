# Design do Loumer

O Início e a navegação usam grafite quase preto (#0C1114), superfícies grafite (#181F23) e coral (#FF9B80) nas ações e na seleção. O Início organiza a fotografia de downhill, os acessos a Gravar e Explorar, a última atividade e as pistas de demonstração. A pílula escura translúcida tem cinco destinos com rótulos e destaca o separador ativo. A posição e o espaço no fim do conteúdo respeitam as margens seguras do dispositivo.

| Ecrã | Tarefa principal | Conteúdo |
| --- | --- | --- |
| Início | Começar uma descida | Ação principal e acesso à última atividade |
| Explorar | Encontrar uma pista | Cartografia escura da Lousã, traçados de exemplo, ficha da seleção, pesquisa e lista |
| Gravar | Iniciar ou terminar uma descida | Velocidade, distância e altitude, com pausa, retoma e confirmação de fim |
| Atividade | Interpretar uma descida | Lista de descidas, seguida da ficha com métricas, elevação e setores |
| Perfil | Rever atividade pessoal e bicicleta | Totais, bicicleta bronze com dois cenários de iluminação e ecrã de setup |

## Referências analisadas

- [Revolut 10](https://www.revolut.com/blog/post/revolut-10/) reúne o essencial na entrada e dá acesso direto às ações frequentes. No Loumer, essa prioridade é gravar e voltar à última descida.
- [Strava: consulta de atividades](https://support.strava.com/en-us/articles/15401943-viewing-activities) associa mapa, análise e segmentos. A atividade do Loumer aproxima o traçado do resumo e reserva um separador para os tempos por setor.
- [Trailforks: ficha de pista](https://help.trailforks.com/hc/en-us/articles/45128663329815-Viewing-Trail-Details-in-the-Trailforks-App) aproxima dificuldade, estado e traçado. O Loumer coloca essa informação na lista e no mapa de Explorar.
- [Apple: barras de separadores](https://developer.apple.com/design/human-interface-guidelines/tab-bars) recomenda destinos estáveis, com rótulos e estado selecionado. A forma flutuante escura segue a referência de navegação do Instagram indicada pelo utilizador. O separador Gravar abre o ecrã correspondente e o botão dentro desse ecrã inicia a demonstração.

## Imagens

- [Mountain bike in downhill race](https://commons.wikimedia.org/wiki/File:Mountain_bike_in_downhill_race.jpg), Paul Jerry, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). O enquadramento adapta-se ao espaço disponível e a app sobrepõe um sombreado para ler o texto.
- [DownhillMountainBike 2010 Commencal Supreme DH v2](https://commons.wikimedia.org/wiki/File:DownhillMountainBike_2010_Commencal_Supreme_DH_v2.jpg), Victorvandenberg, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Recorte 2D produzido com ImageGen a partir da fotografia. A adaptação usa a mesma licença da fonte.

O Explorar usa [OpenFreeMap](https://openfreemap.org/quick_start/) com dados do [OpenStreetMap](https://www.openstreetmap.org/copyright), num mapa MapLibre embebido no protótipo. Os marcadores e as descidas da demonstração não representam pistas ou condições verificadas. A garagem usa um recorte 2D com iluminação gerada pela interface. Nesta branch, a entrada é o protótipo navegável. A implementação de gravação existente pode ser aberta com `EXPO_PUBLIC_RECORDING_BUILD=1`.


## Revisão pelo moodboard

A pré-visualização usa fotografia editorial e uma bicicleta bronze de demonstração geradas com ImageGen. São ativos de interface, sem associação a pistas reais nem especificações de um modelo comercial. O ecrã Gravar mostra dados simulados bem identificados, com controlo de pausa separado e confirmação de fim; a lógica de sensores e de gravação real fica na variante nativa existente.
