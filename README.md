# Gal Barber — site de agendamento

Site da barbearia do **Wilian Gal** (@o_galbarber): o cliente agenda
horário (serviço, dia, hora, nome e WhatsApp) e confirma pelo WhatsApp
do Gal. Sem Pix no site — o pagamento é combinado com o Gal no WhatsApp.
O painel do dono fica em site separado, em `admin/`, com PIN.

## Páginas

- `index.html` — site do cliente (agendamento pelo WhatsApp).
- `admin/index.html` — painel do dono (PIN padrão **1234**, trocável em
  Configurações): Agenda, Clientes, Financeiro, Catálogo e Configurações.
- `previa-pedido/` — prévia compartilhável da confirmação, sem registrar
  agendamentos: https://DoMaTECH-dev.github.io/galbarber/previa-pedido/
- `entry-animation.css` e `entry-animation.js` — abertura animada antes do
  site do cliente e do painel; no agendamento, o fundo animado continua ativo.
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

- **WhatsApp do Gal:** já configurado em `index.html`, na constante
  `GAL_WA` = 5549991289378, tirado da bio do Instagram @o_galbarber
  em 2026-12-08. Se o número mudar, é só trocar nessa constante.
- **Preços — conferir com o Gal:** os preços no site (`index.html`,
  R$ 35 / R$ 25 / R$ 55) são diferentes dos serviços no Firestore
  (Corte de cabelo R$ 50, Barba R$ 35, Corte + Barba R$ 75). Confirmar
  qual tabela vale antes de apresentar.
- **Notificações:** a reserva nova dispara notificação do sistema + som
  quando a página do painel (`/admin`) está aberta neste aparelho. Para
  notificação com o app fechado, o aparelho do dono precisa ser inscrito
  (botão “Ativar notificações” no painel, que registra o service worker
  e salva o token FCM em `adminTokens`) e ainda falta um backend
  (Cloud Function) para disparar o push — a cada reserva, o site já
  escreve o gatilho na coleção `notifications`.
- **PIN:** troque o PIN padrão `1234` em Painel do dono → Configurações
  no primeiro acesso.
