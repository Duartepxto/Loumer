# Site do Loumer

Publicado em **<https://duartepxto.github.io/Loumer/>**. É HTML, CSS e JavaScript, sem bibliotecas nem passo de compilação.

| Ficheiro | O que tem |
| --- | --- |
| `index.html` | Página principal, com as demonstrações |
| `demo3d.js` | Descida em 3D da página principal, em WebGL2 sem bibliotecas |
| `inter-*.woff2` | Letra da app (Inter, licença OFL), só com os caracteres precisos, usada no painel dos tempos |
| `bolso3d.js` | "Como funciona": o telemóvel no bolso, com tecido simulado, em WebGL2 sem bibliotecas |
| `projeto/` | Como funciona a app e a deteção para experimentar |
| `download/` | Download da APK, instalação e perguntas |
| `instalar/` | Só reencaminha para `download/` |
| `marca/` | Identidade visual, com estilos próprios |
| `base.css` | Cores, botões, menu e rodapé |
| `base.js` | Menu, entradas suaves, peças do telemóvel e fundo de pontos |
| `shots/` | Capturas da app. As `-ios` têm o topo ajustado à moldura do site |
| `shots/gravar/` | Ecrãs da gravação usados em `bolso3d.js`, com a volta de exemplo "Linha do Vale" |
| `ceu/` | A chuva animada da meteorologia |

`index.html`, `projeto/` e `download/` usam `base.css` e `base.js`. O menu e o rodapé estão escritos em cada uma: se mudares um, muda os três.

## Ver no computador

```bash
python -m http.server 8092 --directory site
```

Corre este comando na raiz do repositório e abre <http://localhost:8092>.

## Publicar

Juntar uma mudança desta pasta à `main` publica o site pelo processo [`site.yml`](../.github/workflows/site.yml).

## Cuidados

- Os dados de demonstração têm a etiqueta "Exemplo".
- As animações param quando o sistema pede menos movimento.
- As regras de deteção em `projeto/` são uma cópia de `loumer-mobile/src/state/detect.ts`.
- A moldura do site é a de um iPhone 17, mas a app só existe para Android.
