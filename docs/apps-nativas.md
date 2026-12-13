# Apps nativas (iPhone e Android)

A app é feita com **Capacitor** (pasta `mobile/`): uma app nativa que mostra o apostamelhor.pt/app e acrescenta
o que só uma app tem — notificações nativas, partilha do telemóvel, vibração, botão "voltar" do Android, links que abrem
dentro da app e ecrã próprio quando não há rede. O conteúdo vem do site, por isso **as novidades chegam à app sem nova
versão nas lojas**.

A compilação é automática no GitHub (workflow **Apps nativas**), sempre que algo muda em `mobile/`.

## O que falta criar (contas em nome da Sunset Jungle – Unipessoal, Lda)

1. **Google Play Console** — https://play.google.com/console · 25 $ (uma vez). Conta de organização: precisa do NIPC e de um
   número D-U-N-S (gratuito, pede-se na própria consola ou em dnb.com).
2. **Apple Developer Program** — https://developer.apple.com/programs/enroll · 99 $/ano. Conta de organização: precisa
   do D-U-N-S e de um site com o nome da empresa.
3. **Firebase** (grátis) — https://console.firebase.google.com · projeto "apostamelhor" com uma app Android
   (`pt.apostamelhor.app`) e uma app iOS (mesmo ID). Daí saem três ficheiros, que entram como segredos no GitHub
   (Settings → Secrets and variables → Actions):
   - `GOOGLE_SERVICES_JSON` — conteúdo do google-services.json
   - `GOOGLE_SERVICE_INFO_PLIST` — conteúdo do GoogleService-Info.plist
   - e, na Cloudflare (Pages → Settings → Variables, tipo segredo), `FCM_SERVICE_ACCOUNT` — o JSON de uma conta de serviço
     (Firebase → Definições do projeto → Contas de serviço → Gerar nova chave privada).
   No iPhone, carregar também a chave APNs (.p8 da conta Apple) em Firebase → Cloud Messaging.
4. **Segredo `ANDROID_KEYSTORE_PASSWORD`** no GitHub: uma palavra-passe longa (20+ caracteres, guardada num gestor de
   palavras-passe). A primeira compilação cria a chave de assinatura. Na Google Play ativar a **Play App Signing**.

## Publicar
- **Android:** o APK assinado fica em apostamelhor.pt/downloads/apostamelhor.apk; o AAB (para a Play) fica nos artefactos
  da compilação no GitHub (Actions → Apps nativas → apostamelhor-android).
- **iPhone:** com a conta Apple, acrescenta-se ao workflow a assinatura (certificado de distribuição + perfil) e o envio
  automático para o TestFlight. Até lá a compilação para o simulador confirma que o projeto está bom.

## Regras das lojas a ter em conta
- Classificação 18+ (Apple: 17+ com "Simulated Gambling"/"Gambling" assinalado; Google: questionário de conteúdo).
- A app não aceita apostas nem pagamentos de apostas; encaminha para operadores licenciados pelo SRIJ. Disponível só em Portugal.
- Google Play: apps com publicidade/ligações a jogo a dinheiro precisam de cumprir a política "Jogos de azar com dinheiro real"
  (formulário de candidatura e licença do operador quando aplicável). A Apple (diretriz 5.3) também exige restrição
  geográfica a Portugal.
- Textos das lojas: docs/lojas-apps.md.
