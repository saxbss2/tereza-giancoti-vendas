# Site Tereza Giancoti · Corretora de Imóveis

Site estático (HTML, CSS e JavaScript puro, sem build). Funciona em qualquer hospedagem de arquivos estáticos (Vercel, Netlify, GitHub Pages, Hostinger etc.).

- **Site:** `/` (`index.html`)
- **Painel da corretora:** `/admin/` (protegido por login)

## Estrutura

```
index.html            site público
admin/index.html      painel administrativo
css/styles.css        visual (um só arquivo, claro e responsivo)
js/config.js          dados da corretora, canais, agenda padrão e acesso ao painel
js/store.js           armazenamento (imóveis, perfumes, agenda, leads, pedidos, métricas)
js/calendar.js        calendário acessível (site e painel)
js/charts.js          gráficos de linhas e colunas (SVG, sem biblioteca)
js/site.js            lógica do site público
js/admin.js           lógica do painel
```

## Antes de publicar

1. Em `js/config.js`, troque `DADOS_EXEMPLO` para `false`. Assim os imóveis e perfumes de exemplo não aparecem.
2. Troque a senha do painel. Gere o hash e cole em `admin.senhaHash`:
   ```
   node -e "console.log(require('crypto').createHash('sha256').update('SUA_SENHA').digest('hex'))"
   ```
   A senha provisória atual é `Betim-2026-troque`. Troque antes de publicar.
3. Confira `whatsapp.numero` e `instagram.url`.

## Como usar o painel

- **Painel:** agendamentos, pedidos e contatos (WhatsApp e Instagram), com gráfico de linhas ou colunas e período de 7, 30 ou 90 dias.
- **Imóveis:** adicionar, editar, pausar (some do site sem apagar) ou remover. Fotos entram por link `https://`.
- **Perfumes:** cadastro, preço, estoque e pausa. Produto sem estoque aparece como esgotado.
- **Agenda:** clique em um dia e escolha **Liberar** (verde) ou **Bloquear** (vermelho). Em **Voltar ao padrão** o dia segue a regra da semana (`diasPadrao`).
- **Agendamentos:** lista de clientes com e-mail, telefone, imóvel e dia escolhido. Dá para exportar CSV.
- **Pedidos:** marque como pago ou cancelado.

## Fluxo de agendamento (cliente)

1. Clica em **Agendar sua Consultoria** no imóvel.
2. Informa e-mail e WhatsApp.
3. Escolhe um dia verde no calendário.
4. Confirma. O agendamento vai para o painel e o cliente é levado ao WhatsApp da Tereza com mensagem pronta (imóvel, dia, e-mail e telefone).

## Limitações atuais (importante)

Esta versão é a **base do site com a interface completa**. Para ir ao ar de verdade, faltam estas partes:

- **Dados ficam no navegador.** Hoje imóveis, agenda, agendamentos e pedidos são salvos no `localStorage` de cada navegador. Um cliente que agenda no celular não aparece no painel da Tereza no computador. Para dados compartilhados é preciso um backend com banco de dados (ex.: Supabase, Firebase ou um banco próprio). O ponto de troca é `js/store.js`.
- **Login é só do lado do cliente.** Serve para barrar curiosos, não é segurança de verdade. Para produção, a autenticação deve ficar em servidor.
- **Pagamentos ainda não são cobrados.** PIX, cartão de crédito, cartão de débito e boleto são registrados como pedido, e a Tereza confirma pelo WhatsApp. Para cobrar de verdade é preciso ligar um gateway de pagamento (por exemplo Mercado Pago, Pagar.me, Asaas ou Cakto), com chaves de API e webhook de confirmação. Nunca guarde número de cartão no site: use o campo seguro do gateway.
- **Notificação no painel** aparece quando o painel está aberto no mesmo navegador. Notificação por e-mail ou push depende do backend.

## Canais oficiais

Os únicos canais oficiais da corretora são:

- Instagram: https://www.instagram.com/terezagiancoti/
- WhatsApp: +55 31 9997-2533

Esse aviso aparece no topo, no cabeçalho, nas seções de contato, no rodapé e no painel.

## Registro

CRECI-MG 41464 · Tereza Giancoti · Betim – MG
