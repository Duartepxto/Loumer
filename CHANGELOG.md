# Changelog

## Em desenvolvimento

- Gravar pensado para o telemóvel no bolso: sem velocidade nem setores ao vivo; tempo grande, distância, desnível e o percurso no mapa real. As pistas e os tempos só aparecem depois de guardar. Posição de demonstração no parque do Sameiro.
- Página da pista: condições de hoje com risco de lama, inclinação máxima, classificação (geral, amigos, esta semana) com a diferença para o 1.º, e secção de acesso (como subir, onde estacionar, coordenadas da partida e direções). Tudo de demonstração.
- Explorar: ficha da pista mais curta (o mapa fica visível), com distância até ti, inclinação, recorde e condições; botão Direções abre a app de mapas na partida. Lista ordenável (perto de ti, dificuldade, populares).
- Dificuldade em 5 níveis, pela ordem europeia: verde, azul, vermelha, preta e pro.
- Mapa real dos montes de Braga (tiles do OpenTopoMap) no Explorar, nos cartões e nos cabeçalhos, com atribuição. As cinco pistas de demonstração passam para o Bom Jesus, o Sameiro e o Monte Frio; os traçados continuam inventados e marcados como demonstração.
- Perfis de altitude a partir das curvas de nível do mapa real (aproximados).
- Início sem repetições: saem o avatar (já há o separador Perfil) e os botões Gravar e Explorar (já estão na barra de baixo). O título passa a dizer o estado da serra.
- Explorar: o mapa abre com as cinco pistas e os nomes inteiros num ecrã de 375 px.
- Marca nova: sinal em L itálico e nome "loumer" em itálico pesado; ecrã de arranque animado no protótipo; ícone da app, ícone adaptativo de Android e favicon.
- Profundidade: níveis de elevação, luz de rebordo e luz ambiente com parallax.
- Menos cartões: última descida a toda a largura no Início, semana sem caixa, Atividade em linhas, métricas da descida sem caixas; carrossel de pistas com profundidade 3D.
- Transições entre páginas: os separadores deslizam no sentido da pílula e os detalhes crescem a partir do cartão tocado (e voltam para lá), com o ecrã de trás a recuar.
- Novo design do protótipo: tokens, sistema de movimento, componentes partilhados e sete ecrãs (Início, Explorar, Gravar, Atividade, Perfil, Pista, Setup).
- Pílula de navegação com bolha deslizante e tempo de gravação; detalhes com entrada lateral e gesto de voltar.
- Botão de estado e folha de passos para ações com espera, com sucesso e erro.
- Mapa topográfico de demonstração sem rede, com arrastar, zoom e câmara animada.
- Animações com Reanimated e Gesture Handler; vibração com expo-haptics.
- Criar uma pista local a partir de uma descida guardada, com partida, meta e divisões de setor.
- Consultar tempo entre os marcadores e avisos quando faltam amostras GPS num setor.
- Aplicar a identidade em castanho profundo à gravação, ao histórico e ao editor da pista.

## 0.1.0 em preparação

- Projeto móvel novo em React Native e Expo, com Android como primeira plataforma de teste.
- Início e fim de gravação GPS com serviço em segundo plano durante a descida.
- Armazenamento local e histórico com vista do traçado registado.
- Verificação de TypeScript nas pull requests.
