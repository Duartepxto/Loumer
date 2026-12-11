# Plano — Loumer completo

Objetivo: o protótipo (`loumer-mobile/DesignApp.tsx`) passa a mostrar a app inteira como seria a sério: todas as páginas, mapas reais, análise das descidas, subscrição Pro. Cada fase é uma PR pequena para rever. `App.tsx` (a versão com GPS real) não muda.

## Regras que se mantêm

- **Dados de demonstração sempre marcados.** Mapas reais por baixo, sim. Mas pistas, tempos, riders, preços e relatos são exemplos e a interface diz isso ("Demonstração").
- **"Esconder 200 m"** aparece como intenção de design e o texto diz que ainda não está ativo.
- **Pagamentos:** o ecrã Pro é só design. Nenhum botão cobra nada; os preços dizem "exemplo".
- **Sem bibliotecas novas** (nem de animação nem de mapas) e sem atualizar pacotes.

## Decisões que tomei

| Tema | Escolha | Porquê |
| --- | --- | --- |
| Símbolo | **L itálico** (miniatura 15) + nome "loumer" em itálico pesado | Simples, lê-se a 16 px, sai do nome, tem direção (rápido). |
| Cor | Grafite + o coral atual (`#FF7F5C`), sem mudança | Pensei puxá-lo para vermelho, mas isso aproximava-o do vermelho de erro da app (`#FF5F57`) e do laranja-avermelhado da Strava (`#FC4C02`). O coral claro já se distingue dos dois. |
| Mapas | Tiles reais (imagens 256×256) em grelha com `Image`, traçado SVG por cima | Já temos tudo isto: não precisa de biblioteca. Funciona na web e no telemóvel. |
| Fornecedor dos tiles | OpenTopoMap (relevo e curvas de nível) para o protótipo, com atribuição | É o mais bonito para montanha. Para lançar a app a sério é preciso um fornecedor com chave (MapTiler ou Stadia), porque os servidores gratuitos não aceitam uso intenso. |
| Pistas de demonstração | Colocadas nos montes de Braga (Bom Jesus, Sameiro, Monte Frio), com nomes inventados | Pedido do Duarte. O mapa é verdadeiro, o traçado é exemplo e diz isso. Altitudes lidas das curvas de nível do mapa (aproximadas). |
| Análise | Calculada a partir dos pontos (velocidade, inclinação, setores, comparação) | A mesma conta servirá para gravações reais depois. |

## O que vale a pena guardar em cada pista e descida

**Pista**
- Dificuldade em 5 níveis, como nos bike parks europeus: verde, azul, vermelha, preta, pro (só profissionais).
- Disciplina (downhill / enduro), comprimento, desnível, inclinação média e máxima.
- Elementos por setor: pedras, raízes, saltos, drops, bermas, curvas apertadas, lama.
- Condições recentes: relatos dos riders com data e "ainda válido?", e risco de lama a partir da chuva das últimas 48 h.
- Acesso: subida a pedal, shuttle ou estrada. Ponto de partida no mapa.
- Recorde, classificação geral e entre amigos, número de riders.

**Descida**
- Tempo só dentro da pista, tempo total, setores com diferença para o teu melhor.
- Velocidade máxima e média, mapa de velocidade colorido no traçado, zonas de travagem.
- Perfil de altitude com o ponto onde estavas.
- Comparar com o teu melhor ou com um amigo: "fantasma" no mapa e diferença setor a setor.
- Notas: pressão dos pneus, setup da suspensão, tempo (seco/lama), queda marcada ("ups").

**Coisas engraçadas (e úteis)**
- Conquistas: primeira preta, 100 descidas, madrugador (antes das 8h), 7 fins de semana seguidos, "rei da serra" (recorde de uma pista).
- Série de fins de semana a descer.
- Manutenção da bike: horas desde a última revisão da suspensão e da troca de pastilhas, com aviso.
- Cartão de partilha da descida (imagem com mapa, tempo e setores).
- Mapa de calor das tuas descidas.
- Desafio do mês ("desce a Linha do Vale abaixo de 3:30").

## Mapa de ecrãs

Existentes: Início, Explorar, Gravar, Atividade, Perfil, Pista, Descida, Setup.

Novos:
1. **Boas-vindas** (3 passos) + pedido de localização explicado.
2. **Mapa** em Explorar com filtros de dificuldade e disciplina.
3. **Classificação** de uma pista (geral, amigos, esta semana).
4. **Comparar descidas** (fantasma + setores). ✅
5. **Criar pista**: marcar partida, meta e setores numa gravação.
6. **Reportar condição** (folha rápida: árvore, lama, pedra, tudo bem).
7. **Conquistas** e **série**.
8. **Garagem**: várias bikes, manutenção, setup.
9. **Loumer Pro**: ecrã de subscrição, e **Gerir subscrição**.
10. **Definições**: unidades, privacidade, notificações, dados, sobre.
11. **Notificações** (recorde batido, amigo bateu o teu tempo, pista com relato novo).
12. **Mapas offline** (Pro).
13. **Partilhar descida**.

## O que é Pro (para o design)

- **Grátis:** gravar, ver as tuas descidas, setores, condições e relatos, classificações.
- **Pro:** comparar com fantasma, mapa de velocidade e travagem, mapas offline, análise de linha, histórico ilimitado, desafios.
- Decidimos de propósito que gravar e condições ficam grátis. O Trailforks faz o mesmo e é o que dá confiança à comunidade.
- Ecrã: 2 planos (anual pré-escolhido, mensal), 14 dias grátis, lista curta de benefícios com imagens reais da app, botão "Começar 14 dias grátis", e "Restaurar compras" e termos visíveis.

## Fases (uma PR cada)

1. **Marca:** símbolo L itálico no código, ecrã de arranque, ícone. ✅
2. **Mapa real (Braga):** componente `MapTiles` + coordenadas reais das pistas de demonstração + atribuição. ✅
3. **Explorar:** mapa a ecrã inteiro, filtros, folha com a pista selecionada. ✅
4. **Pista:** dificuldade de 5 níveis, perfil de altitude, condições, acesso, classificação.
5. **Gravar:** antes / durante / fim. O telemóvel vai no bolso: nada de dados ao vivo; as pistas e os setores encontram-se depois de guardar. ✅
6. **Análise da descida + comparar:** mapa de velocidade, travagem, fantasma.
7. **Perfil, garagem, manutenção, conquistas, série.**
8. **Pro:** subscrição e gerir subscrição.
9. **Boas-vindas, definições, notificações, privacidade, mapas offline.**
10. **Criar pista, reportar condição, partilhar.**
11. **Polimento:** consistência, `DESIGN.md`, capturas e lista do que não foi testado num telemóvel.

## Riscos

- **Tiles na web:** algumas redes bloqueiam pedidos sem `Referer`. Se falhar, mostramos o relevo SVG atual como reserva.
- **Desempenho:** muitos tiles e animações em Android antigo. Limitamos o zoom e a quantidade de tiles.
- **Tamanho:** são muitas páginas. Cada fase fica utilizável sozinha, por isso podemos parar em qualquer uma.
