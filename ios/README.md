# App iPhone (Capacitor)

A app abre https://apostamelhor.pt/app dentro de uma vista web nativa. Tudo o que muda no site aparece na app sem nova submissão.

Para compilar é preciso um Mac com Xcode (ou um serviço de compilação na nuvem) e a conta Apple Developer da Sunset Jungle, Lda:

1. `cd ios && npm install && npm run prepare-ios`
2. `npx cap open ios` → no Xcode: Signing & Capabilities → Team da Sunset Jungle; Bundle ID `pt.apostamelhor.app`; ativar Push Notifications.
3. Product → Archive → Distribute App → App Store Connect.

Notificações no iPhone: a app nativa usa o APNs (chave .p8 da conta Apple); o envio a partir do site será ligado quando a conta Apple existir.
