# Loumer: a app

App em React Native e Expo (SDK 58). No telemóvel grava com GPS real em segundo plano e guarda tudo em SQLite. No navegador a gravação é simulada.

Para saber o que a app faz, vê o [README principal](../README.md). Para perceber o código, vê a [arquitetura](../docs/ARQUITETURA.md).

## Comandos

Corre-os dentro de `loumer-mobile/`, depois de `npm install`.

| Comando | O que faz |
| --- | --- |
| `npm run web` | Abre a app no navegador, com os exemplos |
| `npm run typecheck` | Verifica os tipos, como nas pull requests |
| `npm run android` | Compila e abre num Android ligado ou no emulador |
| `npm start` | Liga só o servidor de desenvolvimento |

## Ver no navegador

`npm run web` mostra os cinco separadores, os detalhes e as animações. A garagem e o perfil ficam no `localStorage`. Usa a vista de dispositivo do navegador, com cerca de 390 × 850.

O GPS, a gravação em segundo plano e a base de dados só se testam na APK.

## Compilar para Android

Precisas de Node.js, JDK e Android Studio com o Android SDK. No Windows, define `JAVA_HOME` com a pasta do JDK do Android Studio e `ANDROID_HOME` com a do SDK.

```bash
npm install
npx expo prebuild --platform android
cd android
./gradlew assembleRelease
```

No Windows, o último comando é `.\gradlew.bat assembleRelease`. A APK fica em `android/app/build/outputs/apk/release/app-release.apk`. É assinada com a chave de debug: serve para testar, não para publicar numa loja.

O Expo Go não serve, porque a localização em segundo plano precisa de uma compilação própria.

## Lançar uma versão

1. Muda `version` e `android.versionCode` em `app.json`.
2. Acrescenta a versão ao [`CHANGELOG.md`](../CHANGELOG.md).
3. Depois de juntar à `main`, cria a tag, por exemplo `v0.2.4`, e envia-a.

A tag arranca o processo [`release.yml`](../.github/workflows/release.yml), que compila a APK e cria a Release. O botão do site aponta sempre para a última.

## Estado e limites

Versão de teste. Foi aberta e usada num Android real, mas ainda falta validar:

- gravações longas com o ecrã bloqueado;
- perdas de GPS;
- gasto e poupança de bateria.

Não uses a app como único registo de uma atividade importante. Não dá navegação nem deteta acidentes.

- **Guardado no telemóvel:** gravações, pistas, detalhes de cada volta, garagem e perfil. Desinstalar a app apaga tudo.
- **Localização:** enquanto grava há uma notificação. Se o Android parar o serviço, a gravação pode ficar incompleta.
- **Ainda não existe:** contas, sincronização, IA no assistente e pagamentos.
