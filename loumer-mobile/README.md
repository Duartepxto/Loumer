# Loumer — a app

App em React Native e Expo. A entrada é `DesignApp.tsx`: no telemóvel grava com GPS real em segundo plano e guarda tudo em SQLite; no browser a gravação é simulada.

## Estado e limites

Versão de teste. Ainda falta validar num Android real com o ecrã bloqueado, perdas de GPS, poupança de bateria e gravações longas. Não uses a app como único registo de uma atividade importante. Não oferece navegação, segurança nem deteção de acidentes.

- **Guardado no telemóvel:** as gravações (pontos GPS), as pistas detetadas, os detalhes de cada volta (nome, descrição, bike e setup desse dia), a garagem e o perfil. Desinstalar a app apaga tudo.
- **Exemplos:** 2 pistas, 3 descidas e 2 amigos, marcados com "Exemplo". As classificações e os recordes são calculados a partir deles.
- **Ainda não existe:** contas, sincronização, IA no assistente e pagamentos (o ecrã Pro é só design).

O serviço de localização mostra uma notificação enquanto grava. Se a localização for negada ou o sistema parar o serviço, a gravação pode ficar incompleta. No Android pode ser preciso permitir a localização "sempre" nas definições.

## Desenvolvimento Android

Instalar Node.js, Android Studio, Android SDK e JDK. Em Windows, configurar `JAVA_HOME` para o JDK do Android Studio e `ANDROID_HOME` para o SDK. Instalar dependências com `npm install`. Gerar o projeto nativo com `npx expo prebuild --platform android` e compilar com `android\gradlew.bat assembleRelease` a partir da pasta `android`.

Esta compilação local é uma versão de teste assinada com a chave de debug do projeto, não uma versão para publicação. Background location requer uma build própria; Expo Go não é adequado para este teste.

## Pré-visualização no navegador

Executa `npm run web` na pasta `loumer-mobile`. Abre a app com os exemplos: os cinco separadores, os detalhes e as animações. A gravação é simulada; a garagem e o perfil ficam no `localStorage` do browser. Para ver como num telemóvel, usa a vista de dispositivo do navegador com cerca de 390 × 850.

O GPS real, a localização em segundo plano e o armazenamento permanente testam-se na APK Android. A versão antiga, só de gravação, ainda existe em `App.tsx` e entra com `EXPO_PUBLIC_RECORDING_BUILD=1`. Detalhes do design em [`../docs/DESIGN.md`](../docs/DESIGN.md).
