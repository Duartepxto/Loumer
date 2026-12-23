# Loumer

**App Android para downhill e enduro.** Gravas a descida com o telemóvel no bolso. No fim, a app reconhece a pista, mede o tempo por setor e compara com o teu melhor e com os teus amigos.

**[Ver o site](https://duartepxto.github.io/Loumer/)** · **[Descarregar a APK](https://github.com/Duartepxto/Loumer/releases/latest/download/loumer.apk)** · [Como instalar](https://duartepxto.github.io/Loumer/instalar/) · [Experimentar a deteção de pistas](https://duartepxto.github.io/Loumer/projeto/#detecao) · [Identidade](https://duartepxto.github.io/Loumer/marca/)

| Início | Explorar | Pista | Descida |
| :---: | :---: | :---: | :---: |
| <img src="site/shots/home.webp" width="190" alt="Ecrã Início com o tempo e as descidas da semana"> | <img src="site/shots/explore.webp" width="190" alt="Ecrã Explorar com as pistas no mapa"> | <img src="site/shots/track.webp" width="190" alt="Página de uma pista com quatro setores"> | <img src="site/shots/ride.webp" width="190" alt="Análise de uma descida"> |

É um projeto de portfólio, não comercial, e uma versão de teste.

## O que faz

- **Gravar sem mexer no telemóvel.** O GPS continua em segundo plano, com o ecrã bloqueado. Durante a descida só vês o tempo, a distância e o desnível.
- **Reconhecer pistas.** A volta tem de passar pela partida, pelos setores e pela meta, e seguir o traçado. Se repetires um troço, esse setor recomeça.
- **Analisar.** Tempos por setor com as cores da Fórmula 1 e um fantasma contra o teu melhor ou contra um amigo.
- **Criar pistas.** Escolhes um troço de uma volta tua, dás-lhe nome e divides em setores.
- **Guardar o setup.** Cada volta lembra as pressões e a suspensão que a bike tinha nesse dia.
- **Partilhar.** Um cartão com o percurso, o tempo e os números.
- **Ver a meteorologia.** Previsão real, com um céu desenhado em shaders: nuvens, sol, lua e chuva no vidro.

## O que é real e o que é exemplo

| Real | Exemplo ou por fazer |
| --- | --- |
| O que gravas: GPS, tempos, setores e desnível | 2 pistas, 3 descidas e 2 amigos, com a etiqueta **Exemplo** |
| A previsão do tempo e os mapas | O assistente Lou: só tem perguntas prontas, sem IA |
| A garagem, o perfil e as pistas que crias | O ecrã Pro: é só design, não cobra nada |

Não há contas nem sincronização. As gravações, a garagem e o perfil ficam só no telemóvel, por isso **desinstalar a app apaga tudo**. Para o tempo e os mapas, a app pede dados à Open-Meteo e à Esri para a zona onde estás.

## Instalar

1. No telemóvel, descarrega [`loumer.apk`](https://github.com/Duartepxto/Loumer/releases/latest/download/loumer.apk) (cerca de 44 MB, para Android de 64 bits, ARM64).
2. Abre o ficheiro e aceita instalar apps de fora da Play Store.
3. Na primeira gravação, permite a localização exata e "sempre".

Não a uses como único registo de uma saída importante. Os limites estão no [README da app](loumer-mobile/README.md#estado-e-limites).

## Correr o código

Precisas do Node.js 24, a versão usada nas verificações automáticas.

```bash
git clone https://github.com/Duartepxto/Loumer.git
cd Loumer/loumer-mobile
npm install
npm run web
```

No navegador a gravação é simulada. Para o GPS real, segue as [instruções para Android](loumer-mobile/README.md#compilar-para-android).

## Tecnologia

React Native e Expo (SDK 58) com TypeScript. As animações usam Reanimated, os desenhos react-native-svg, o céu shaders WebGL com expo-gl, o GPS expo-location e os dados expo-sqlite. O site é HTML, CSS e JavaScript, sem bibliotecas.

## Onde está cada coisa

| Pasta ou ficheiro | O que tem |
| --- | --- |
| [`loumer-mobile/`](loumer-mobile/) | A app |
| [`site/`](site/) | O site, publicado no GitHub Pages |
| [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) | Como o código está organizado e como funciona a deteção |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Cores, letra, movimento e regras dos ecrãs |
| [`docs/PRODUCT.md`](docs/PRODUCT.md) | Para quem é e que decisões seguem daí |
| [`docs/PLANO.md`](docs/PLANO.md) | O que está feito e o que falta |
| [`CHANGELOG.md`](CHANGELOG.md) | O que mudou em cada versão |

## Créditos e licença

- Chuva no vidro: "Heartfelt", de Martijn Steinrucken (BigWings), [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/). Esta licença não permite uso comercial.
- Previsão: [Open-Meteo](https://open-meteo.com/).
- Mapas: Esri e OpenStreetMap, com a atribuição no próprio mapa.
- Letras: Inter e Chakra Petch.

O repositório ainda não tem uma licença própria. O ficheiro `loumer-mobile/LICENSE` veio com o modelo do Expo e diz respeito a esse modelo.
