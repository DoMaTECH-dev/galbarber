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
- `images/fotos/` — as 4 fotos limpas, separadas.

## Como publicar (GitHub Pages)

O repositório já tem `.github/workflows/static.yml`: a cada push na
branch principal o GitHub publica a raiz do repositório. Depois do
deploy, o site fica em `https://DoMaTECH-dev.github.io/galbarber/` e o
painel em `https://DoMaTECH-dev.github.io/galbarber/admin/`.

## Limites (importante)

- **Pix de teste:** o QR Code e o código copia-e-cola são de demonstração,
  sem cobrança real. Para cobrar de verdade é preciso uma conta num
  provedor de pagamento Pix.
- **Dados no navegador:** agendamentos, clientes e catálogo ficam salvos
  em `localStorage`, ou seja, só neste navegador/dispositivo. Uma reserva
  feita no celular do cliente não aparece no celular do dono — para isso
  seria preciso um banco de dados compartilhado (ex.: Firebase).
- **Notificações:** a reserva nova dispara notificação do sistema + som
  quando a página do painel (`/admin`) está aberta neste aparelho. Com o
  app fechado, não chega notificação sem um backend.
- **PIN:** troque o PIN padrão `1234` em Painel do dono → Configurações
  no primeiro acesso.
