# Arquitetura

Como o código da app está organizado e o que acontece entre carregar em Gravar e ver os tempos.

## Pastas

Tudo dentro de `loumer-mobile/`.

| Sítio | O que tem |
| --- | --- |
| `DesignApp.tsx` | Entrada da app |
| `recording.ts` | GPS em segundo plano e base de dados das gravações |
| `src/screens/` | Um ficheiro por ecrã |
| `src/nav/` | Barra de baixo, separadores e páginas de detalhe |
| `src/state/` | Gravação, deteção, garagem, perfil, pistas criadas e relatos |
| `src/data/` | Exemplos, geometria, mapas e meteorologia |
| `src/ui/` | Componentes usados em vários ecrãs |
| `src/theme/` | Cores, letra, movimento e vibração |
| `src/bike/` | Bicicleta em 3D |

Os ficheiros `.web.ts` e `.web.tsx` substituem os outros no navegador. Por exemplo, `recording.web.ts` simula a gravação.

`App.tsx` é a primeira versão, só de gravação. Continua no repositório e abre com `EXPO_PUBLIC_RECORDING_BUILD=1`.

## Da gravação aos tempos

1. **Gravar.** `recording.ts` pede ao GPS um ponto por segundo, desde que te tenhas mexido pelo menos um metro, com a melhor precisão. Cada ponto vai logo para a base de dados.
2. **Medir.** No fim, `src/state/measure.ts` calcula os números da volta.
3. **Detetar.** `src/state/detect.ts` procura as pistas conhecidas dentro da volta.
4. **Guardar.** `src/state/rideDetails.ts` junta o nome, a descrição, a bike e uma cópia do setup desse dia.

Quando crias ou apagas uma pista, todas as voltas são analisadas outra vez.

## Deteção de pistas

Cada pista tem portas: a partida, o fim de cada setor e a meta.

- Passar a menos de **35 m** conta como passar na porta.
- Chegar ao início de um setor faz esse setor **recomeçar**.
- Voltar à partida começa uma volta nova.
- A volta só conta com todos os setores completos e com **80 %** do traçado seguido, a menos de **30 m**.
- O tempo da volta inclui tudo: paragens, voltas atrás e repetições.
- A **volta potencial** soma os teus melhores setores. Só aparece quando fica pelo menos meio segundo abaixo do tempo da volta.

Podes [experimentar estas regras no site](https://duartepxto.github.io/Loumer/projeto/#detecao). A página tem uma cópia delas em JavaScript, em `site/projeto/index.html`. Se mudares `detect.ts`, muda também essa cópia.

## Serviços externos

| Serviço | Para quê | O que recebe |
| --- | --- | --- |
| Open-Meteo | Previsão do tempo | Coordenadas arredondadas a três casas decimais |
| Esri | Imagens dos mapas | A zona do mapa que estás a ver |
| Localização do Android | Nome da cidade na meteorologia | A tua posição |

Nenhum precisa de chave.

## Processos automáticos

| Ficheiro | Quando corre | O que faz |
| --- | --- | --- |
| [`mobile.yml`](../.github/workflows/mobile.yml) | Em cada pull request | Verifica os tipos e compila a APK |
| [`release.yml`](../.github/workflows/release.yml) | Numa tag `v*` | Compila a APK e cria a Release |
| [`site.yml`](../.github/workflows/site.yml) | Quando `site/` muda na `main` | Publica o site |

## Dois cuidados no Android

- `src/polyfills.ts` tem de ser o primeiro ficheiro a carregar. O motor 3D chama uma função que não existe no telemóvel e, sem isto, a app fecha ao abrir.
- `plugins/semMinificacao.js` desliga a minificação do código nativo. Com ela ligada, a app fechava depois da introdução.
