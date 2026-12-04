# Design do Loumer

A primeira proposta de cinco ecrãs usa um fundo castanho profundo, fotografia de trilho e amarelo esverdeado para ações e traçados. A navegação tem uma única pílula preta com cinco destinos rotulados e seleção visível.

| Ecrã | Tarefa principal | Conteúdo |
| --- | --- | --- |
| Início | Começar uma descida | Ação principal e acesso à última atividade |
| Explorar | Encontrar uma pista | Pesquisa, dificuldade, mapa ilustrativo e condições |
| Gravar | Iniciar ou terminar uma descida | Traçado, duração e estatísticas legíveis |
| Atividade | Interpretar uma descida | Mapa, métricas, elevação e setores |
| Perfil | Rever atividade pessoal e bicicleta | Totais, garagem e setup |

## Referências analisadas

- [Revolut 10](https://www.revolut.com/blog/post/revolut-10/) reúne o essencial na entrada e dá acesso direto às ações frequentes. No Loumer, essa prioridade é gravar e voltar à última descida.
- [Strava: consulta de atividades](https://support.strava.com/en-us/articles/15401943-viewing-activities) associa mapa, análise e segmentos. A atividade do Loumer aproxima o traçado do resumo e reserva um separador para os tempos por setor.
- [Trailforks: ficha de pista](https://help.trailforks.com/hc/en-us/articles/45128663329815-Viewing-Trail-Details-in-the-Trailforks-App) aproxima dificuldade, estado e traçado. O Loumer coloca essa informação na lista e no mapa de Explorar.
- [Apple: barras de separadores](https://developer.apple.com/design/human-interface-guidelines/tab-bars) recomenda destinos estáveis, com rótulos e estado selecionado. A forma flutuante escura segue a referência de navegação do Instagram indicada pelo utilizador. O separador Gravar abre o ecrã correspondente e o botão dentro desse ecrã inicia a demonstração.

## Imagens

- [Mountain bike in downhill race](https://commons.wikimedia.org/wiki/File:Mountain_bike_in_downhill_race.jpg), Paul Jerry, [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/). O enquadramento adapta-se ao espaço disponível e a app sobrepõe um sombreado para ler o texto.
- [DownhillMountainBike 2010 Commencal Supreme DH v2](https://commons.wikimedia.org/wiki/File:DownhillMountainBike_2010_Commencal_Supreme_DH_v2.jpg), Victorvandenberg, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Imagem original com enquadramento adaptado à ficha.

O protótipo usa dados de exemplo e não representa condições reais das pistas. Nesta branch, a entrada é o protótipo navegável. A implementação de gravação existente pode ser aberta com `EXPO_PUBLIC_RECORDING_BUILD=1`.
