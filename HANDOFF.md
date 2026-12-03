# Fast Lane — Brief de handoff para implementação

> **Como usar este documento:** cola este texto todo no Claude e pede:
> *"Com base neste brief e na pasta zip do protótipo em anexo, gera-me um prompt
> detalhado, passo-a-passo, para o Claude Code implementar a app Fast Lane do zero
> (ou a partir do protótipo HTML), com arquitetura, modelo de dados, ecrãs,
> componentes, navegação, animações e integração de mapas."*
> O zip contém o protótipo funcional (`Fast Lane.dc.html`) que é a **fonte de verdade visual e de interação**.

---

## 1. O produto

**Fast Lane** é uma app móvel para atletas de **downhill / enduro de BTT**. Não é uma rede social
— é um **instrumento de desempenho**. A velocidade e os dados são os heróis; tudo deve ler-se
num relance. Pensa "Strava encontra HUD de corrida".

Plataforma alvo: **iOS + Android** (recomendado **React Native + Expo**) ou PWA.
O protótipo em anexo está em HTML/React e serve de referência pixel-a-pixel.

## 2. Identidade visual (já definida — respeitar à risca)

- **Fundo:** preto/castanho profundo, terra de trilho à noite. `#13100c`, `#150f0a`, superfícies `#1a1510` / `#211c16`.
- **Texto:** `#f4efe7` (claro), secundário `#a89c8c`, mono/labels `#8a7f70`.
- **Azul elétrico** `#3d7bff` (claro `#4d8bff` / `#6699ff`): rotas, dados, ações primárias.
- **Verde** `#6fae5f`: início/origem, ganhos, PRs.
- **Laranja/clay** `#d07a43` / vermelho `#e0654a`: fim/destino, perdas, gravação, recordes.
- **Tipografia:** títulos e números em **Archivo** (700–900, condensado e desportivo);
  labels, tempos e dados técnicos em **Geist Mono**.
- **Princípios:** poucos cards, secções full-bleed, respiração generosa, máximo 3–4 elementos
  por ecrã, dados grandes e legíveis. Bordas subtis (`rgba(245,238,228,.07)`), raios 14–24px.

## 3. Mapas

- Tiles escuros **CartoDB dark_all** (`https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png`).
- Web: **Leaflet**. Mobile: **react-native-maps** (ou MapLibre) com o mesmo estilo escuro.
- Rota desenhada como polyline azul com **casing** (linha escura por baixo + linha clara por cima)
  e **animação de desenho** (stroke-dashoffset) ao abrir.
- Marcadores: início verde, fim laranja, checkpoints de sector em creme.
- Local de exemplo: Serra da Lousã, Portugal (~40.06, -8.22).

## 4. Modelo de dados (sugerido)

```
User { id, nome, avatar, cidade, totalDescidas, totalKm, velMax, koms, gMax, bikeAtivaId }
Bike { id, nome, tipo, curso, pneuF, pneuT, forqueta, sag, ativa }
Track { id, nome, local, distanciaKm, desnivelM, nSectores, sectores[], polyline[], elevacao[] }
Sector { id, nome, ordem, splitRef }
Run  { id, trackId?, bikeId, data, tempo, velMax, velMed, desnivel, gMax, distancia,
       polyline[], speedSeries[], sectorSplits[{sectorId, tempo, deltaVsPR}], rankPos, isPR }
LeaderboardEntry { userId, nome, avatar, bike, tempo, isKom }
Challenge { id, titulo, descricao, sectorId, progresso, prazoDias }
```

## 5. Ecrãs e interações (todos no protótipo)

**Navegação:** tab bar com 4 separadores + botão central de gravação (REC).
Separadores: **Início · Pistas · [REC] · Análise · Perfil**. Detalhes abrem como *push* (slide da
direita, parallax), com botão "voltar". Transições entre separadores: slide+fade.

1. **Início (Home Dashboard)** — saudação, **card hero da última descida** (mapa real + tempo
   2:14.8 + vel máx/desnível/distância), **CTA grande "Gravar descida"**, lista de descidas recentes
   ("Ver tudo" → lista completa).
2. **Gravação ao vivo (full-screen)** — indicador "A GRAVAR" a pulsar, tempo a correr, **velocidade
   gigante** a atualizar, máx/méd, sector atual + delta + barra de progresso, mini-mapa com ponto a
   mover-se e rota a desenhar-se. Controlos: pausa/retomar, **stop**, lap. Stop → celebração.
3. **Celebração de recorde** — flash full-screen, badge com raios animados, **contador de velocidade
   a rolar (0→54)**, tempo, "Ver análise". Após isto aparece o **pop-up de sugestão de pista**.
4. **Análise** — tempo gigante + badge "Novo recorde", chips (vel máx/desnível/G), **barra de ações
   (Partilhar / Comparar / Vídeo / +Pista)**, mapa com rota, gráfico de velocidade (toggle DIST/TEMPO),
   perfil de elevação, **card de insight de IA flutuante** ("bateste a máx na 3ª curva — 54 km/h")
   que abre o chat.
5. **Pistas** — lista limpa de **pistas guardadas** (nome, local, distância, sectores, o teu melhor +
   posição). CTA "Criar pista a partir de uma descida". Atividade dos amigos.
6. **Detalhe da pista** — hero com mapa, melhor tempo vs KOM, nº sectores, **segmento Leaderboard /
   As minhas descidas**, leaderboard, e a lista das tuas descidas nessa pista (com deltas).
7. **As minhas descidas** — histórico agrupado (esta semana / anteriores); cada uma abre a Análise.
8. **Criar/editar pista** — mapa com **marcadores de início e fim arrastáveis** sobre o traçado
   gravado, checkpoints de sector, readouts de altitude/distância em tempo real, nome da pista
   editável, **lista de sectores com nomes editáveis** (+ adicionar sector), guardar.
9. **Comparar lado a lado** — Tu (azul) vs outro atleta (clay): tempos, diferença total, **barras por
   sector** e nota da IA.
10. **Perfil & Garagem** — perfil, personal bests (vel máx, KOMs, G máx), **garagem de bikes** (cartões
    com setup: pneus, forqueta, sag; bike ativa selecionável), engrenagem → Definições.
11. **Definições** — listas agrupadas iOS: unidades (km/h), auto-pausa (toggle), sensores/GPS,
    privacidade (perfil público, esconder início/fim), exportar dados, terminar sessão.
12. **Overlay de vídeo** — pré-visualização do vídeo POV com overlay composto (mini-mapa+posição,
    velocidade, força G, sector); **toggles** para cada elemento; exportar.
13. **Card de partilha** — sheet com **card design-forward** (gradiente, rota, tempo gigante, stats,
    wordmark) + alvos: Stories, WhatsApp, Strava, Copiar link, Guardar imagem.
14. **Chat da IA** — sheet com análise, gráfico do sector, dica de setup e sugestões rápidas.

### Fluxos-chave a implementar
- **Adicionar descida a uma pista:** após uma descida, **pop-up automático** sugere a pista
  correspondente por **correspondência de GPS** ("Pena Negra · 97% match") → Adicionar / Criar nova /
  Agora não. Também manual via ação "+ Pista" na Análise (sheet com pistas + % de correspondência).
- **Criar pista** a partir de uma gravação: definir início/fim/sectores e guardar.
- **Bike ativa:** selecionar uma bike na garagem atualiza a ativa.

## 6. Animações (manter todas)
- Transições de ecrã slide+fade; push iOS-style (parallax) nos detalhes.
- Desenho da rota no mapa (stroke-dashoffset).
- Contador de velocidade a rolar no fim da descida (requestAnimationFrame, ease-out cubic).
- Flash + raios na celebração de recorde pessoal.
- Gravação ao vivo: número, ponto no mapa e barra a atualizar em tempo real.
- Micro-interações: toggles a deslizar, press states (scale ~.97), barras a crescer.
- Estados de loading: skeletons pulsantes, **nunca spinners**.

## 7. Notas técnicas
- Estado por ecrã: separador atual + stack de push; modais (chat, partilha, sugestão, adicionar,
  celebração) como camadas sobrepostas com z-index.
- Persistir posição/estado relevante; gravação com timer (setInterval ~100ms) e perfil de velocidade.
- O protótipo HTML em anexo (`Fast Lane.dc.html`) é totalmente funcional — usa-o como especificação
  exata de layout, cores, copy (em **português de Portugal**) e comportamento.

---

**Pedido final ao Claude:** a partir deste brief + do zip, produz um **prompt detalhado para o
Claude Code** que: (a) escolha e justifique a stack (Expo/React Native sugerido), (b) defina estrutura
de pastas e modelo de dados, (c) liste os ecrãs/componentes a criar com props e estado, (d) descreva
navegação e animações, (e) especifique a integração de mapas, e (f) inclua um plano de implementação
por fases com critérios de aceitação. Mantém a identidade visual e a copy em PT-PT.
