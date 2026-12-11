# Loumer

App Android para downhill e enduro. Gravas a descida com o telemóvel no bolso e, no fim, a app reconhece a pista, mede o tempo por setor e compara com o teu melhor e com os teus amigos.

Projeto de portfólio, não comercial.

## O que faz

- **Gravar sem mexer no telemóvel.** GPS em segundo plano, com o ecrã bloqueado. Durante a descida, só o tempo, a distância e o desnível.
- **Deteção de pistas.** A volta passa pelas portas de partida, setores e meta. Cada passagem pelo início de um setor recomeça esse setor. A volta conta o tempo todo e a *volta potencial* soma os melhores setores.
- **Análise.** Tempos por setor com as cores da F1 (roxo para o mais rápido, verde para o melhor pessoal, vermelho quando não melhoraste) e fantasma contra o teu melhor ou contra um amigo.
- **Guardar como no Strava.** Nome, descrição, bike, como correu e privacidade. A volta guarda uma cópia do setup que a bike tinha nesse dia.
- **Garagem.** As tuas bikes com pressões e suspensão (ar ou mola, SAG, retorno e compressão).
- **Partilhar.** Cartão com o percurso, o tempo e os números.
- **Meteorologia.** Previsão real (Open-Meteo), com um céu feito em shaders: nuvens volumétricas, sol, lua e chuva no vidro.

As 2 pistas, as 3 descidas e os 2 amigos que vêm com a app são exemplos e têm a etiqueta **Exemplo**. Tudo o que gravas fica só no telemóvel.

## Descarregar

A APK está nas [Releases](../../releases). É uma versão de teste: o Android vai pedir para permitires instalar apps de fora da Play Store.

## Tecnologia

React Native e Expo (SDK 58) com TypeScript, Reanimated 4, react-native-svg, expo-gl (shaders WebGL), expo-location (GPS em segundo plano) e expo-sqlite.

## Estrutura

| Pasta | O quê |
| --- | --- |
| [`loumer-mobile/`](loumer-mobile/) | A app. A entrada é `DesignApp.tsx`; os ecrãs estão em `src/screens`, o estado em `src/state` e os componentes em `src/ui`. |
| [`docs/`](docs/) | Produto, design e plano. |
| [`CHANGELOG.md`](CHANGELOG.md) | O que mudou em cada versão. |

Para correr e compilar, vê as [instruções da app](loumer-mobile/README.md).

## Créditos

- Chuva no vidro: "Heartfelt", de Martijn Steinrucken (BigWings), [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/).
- Previsão: [Open-Meteo](https://open-meteo.com/).
- Relevo dos mapas: Esri World Hillshade (Esri, USGS), com a atribuição no mapa.
