# Gal Barber — site de agendamento

Site da barbearia do **Wilian Gal** (@o_galbarber): o cliente agenda
horário (serviço, barbeiro, dia, hora, nome e WhatsApp) e paga só por Pix.
O painel do dono fica em site separado, em `admin/`, com PIN.

## Páginas

- `index.html` — site do cliente (agendamento + Pix).
- `admin/index.html` — painel do dono (PIN padrão **1234**, trocável em
  Configurações): Agenda, Clientes, Financeiro, Catálogo e Configurações.
- `images/logo.png` — logotipo da barbearia.
- `images/fundo.jpg` — imagem única feita com as 4 fotos do Instagram.
- `firebase-config.js` — config pública do Firebase (projeto Gal Barber).
- `firebase-sync.js` — sincronização com o Firestore (usado pelas 2 páginas).
- `firebase-messaging-sw.js` — service worker do FCM (push com o app fechado).
- `firestore.rules` — regras do Firestore (publicar no console do Firebase).

## Como publicar (GitHub Pages)

O repositório já tem `.github/workflows/static.yml`: a cada push na
branch principal o GitHub publica a raiz do repositório. Depois do
deploy, o site fica em `https://DoMaTECH-dev.github.io/galbarber/` e o
painel em `https://DoMaTECH-dev.github.io/galbarber/admin/`.

## Dados (Firebase)

Agendamentos, serviços, barbeiros e configurações ficam no **Firestore**
(projeto `gal-barber-cfb2d`, coleções `bookings`, `services`, `barbers` e
`settings`). A reserva feita no celular do cliente aparece na agenda do
`/admin` ao vivo, em qualquer aparelho. Sem internet, o site continua
funcionando com os dados do `localStorage` deste navegador e sincroniza
quando a conexão voltar (sem duplicar). O PIN do dono continua só no
navegador e nunca vai para o Firebase. Na primeira abertura, se o
Firestore estiver vazio, o site cria os 3 serviços padrão e as 2 reservas
de exemplo. As regras do Firestore estão abertas por enquanto
(`firestore.rules`) — quando o login do dono for separado, elas serão
restringidas. **Depois de subir os arquivos, publique o `firestore.rules`
no console do Firebase** (Firestore > Regras), senão as coleções novas
(`barbers`, `notifications`, `adminTokens`) ficam bloqueadas.

## Limites (importante)

- **Pix de teste:** o QR Code e o código copia-e-cola são de demonstração,
  sem cobrança real. Se o dono configurar o CNPJ em Configurações, o
  código vira um BR Code Pix real. Para receber de verdade é preciso uma
  conta num provedor de pagamento Pix.
- **Notificações:** a reserva nova dispara notificação do sistema + som
  quando a página do painel (`/admin`) está aberta neste aparelho. Para
  notificação com o app fechado, o aparelho do dono precisa ser inscrito
  (botão “Ativar notificações” no painel, que registra o service worker
  e salva o token FCM em `adminTokens`) e ainda falta um backend
  (Cloud Function) para disparar o push — a cada reserva, o site já
  escreve o gatilho na coleção `notifications`.
- **PIN:** troque o PIN padrão `1234` em Painel do dono → Configurações
  no primeiro acesso.
