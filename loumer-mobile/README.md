# Loumer — primeira versão experimental

Projeto novo em React Native e Expo. Objetivo atual: registar uma descida com localização em segundo plano, guardar pontos GPS localmente e reabrir um desenho do percurso.

## Estado e limites

Esta versão é experimental e ainda exige validação em Android real, incluindo ecrã bloqueado, perda de GPS, poupança de bateria, interrupções e gravações longas. Não usar como único registo de uma atividade importante até esses testes passarem. A aplicação não oferece segurança, navegação ou deteção de acidentes.

Cada ponto é guardado em SQLite com instante, latitude, longitude e, quando disponíveis, precisão, altitude e velocidade. A vista é um desenho dos pontos e não um mapa. Numa descida guardada, podes nomear uma pista, marcar partida, meta e divisões de setor no traçado e consultar os tempos entre marcadores. As paragens dentro dos marcadores contam para o tempo de pista. Tempo em movimento, deteção automática de pistas e sincronização entre dispositivos estão por implementar. Os dados ficam só no dispositivo: desinstalar a app pode apagá-los.

O serviço de localização apresenta uma notificação durante a gravação. Se a localização for negada, desligada ou o sistema interromper o serviço, a gravação pode falhar ou ficar incompleta. Android pode exigir que a permissão de localização seja alterada nas definições para permitir localização contínua.

## Desenvolvimento Android

Instalar Node.js, Android Studio, Android SDK e JDK. Em Windows, configurar `JAVA_HOME` para o JDK do Android Studio e `ANDROID_HOME` para o SDK. Instalar dependências com `npm install`. Gerar o projeto nativo com `npx expo prebuild --platform android` e compilar com `android\gradlew.bat assembleRelease` a partir da pasta `android`.

Esta compilação local é uma versão de teste assinada com a chave de debug do projeto, não uma versão para publicação. Background location requer uma build própria; Expo Go não é adequado para este teste.

## Pré-visualização no navegador

Executa `npm run web` na pasta `loumer-mobile`. Abre o protótipo de design com dados de demonstração: os cinco separadores, os detalhes e as animações. A gravação é simulada e nada fica guardado. Para ver como num telemóvel, usa a vista de dispositivo do navegador com cerca de 390 × 850.

O teste de GPS real, localização em segundo plano e armazenamento permanente continua a ser feito no APK Android, com `EXPO_PUBLIC_RECORDING_BUILD=1`. Detalhes do design em `../DESIGN.md`.
