# Design

As regras visuais da app. A história da marca, com o símbolo e o ícone, está na [página de identidade](https://duartepxto.github.io/Loumer/marca/).

## Ideia

O telemóvel vai no bolso. Por isso, não há dados a pedir atenção durante a descida: a app fala depois, com tempo para ler.

## Cor

Fundo quase preto com um toque de verde, texto cor de osso e **um só destaque**, o amarelo das balizas.

| Nome | Valor | Uso |
| --- | --- | --- |
| Pinhal | `#0B0F0C` | Fundo |
| Osso | `#EEF0E8` | Texto |
| Líquen | `#8C978E` | Texto secundário |
| Baliza | `#F2D13A` | Ações e seleção. O texto por cima é escuro |
| Verde, vermelho | `#3DDC84`, `#FF5A5A` | Sucesso e erro |
| Azul | `#4EA8FF` | Posição do GPS |

### Setores e tempos

São duas famílias de cor com sentidos diferentes.

- **Cor do setor:** diz qual é o setor, e é sempre a mesma. Não diz se foste rápido.
- **Cor do tempo:** como na Fórmula 1. Roxo é o mais rápido dos dois, verde é o teu melhor, vermelho é quando não melhoraste. O tempo com que comparas fica branco.

### Dificuldade

Cinco níveis, sempre com cor e forma, para não depender só da cor: verde (círculo), azul (quadrado), vermelha (triângulo), preta (losango) e pro (dois losangos). A "preta" é quase branca, porque o fundo é escuro.

## Letra

- **Inter** em toda a interface, com algarismos da mesma largura nos tempos.
- **Chakra Petch** em itálico, para a marca.

## Movimento

- Quatro molas: `snappy` para toques, `smooth` para painéis, `gentle` para o mapa e `pop` para sucesso.
- As entradas demoram 600 ms, com 60 ms entre linhas.
- Tudo respeita a opção "reduzir movimento" do sistema.
- Não se usam outras bibliotecas de animação além do Reanimated.

No Android, evita animar desenhos SVG grandes: obrigam a repintar tudo em cada imagem. Usa transformações e opacidade.

## Navegação

- Barra flutuante com cinco destinos: Início, Explorar, Gravar, Atividade e Perfil.
- Os separadores guardam o estado quando mudas. Os escondidos não são desenhados.

## Honestidade

- Tudo o que é inventado tem a etiqueta **Exemplo**.
- Um botão que não faz nada não fica no ecrã.
- Sem GPS, a app não finge uma posição no telemóvel.
- O que ainda não existe diz que não existe.

## Onde estão os valores

Em `loumer-mobile/src/theme/`: `tokens.ts` (cor, letra e espaço), `motion.ts` (movimento) e `sectors.ts` (setores e tempos).
