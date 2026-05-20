# 🚀 Guia de Implantação e Deploy: Squoosh Premium

Este guia orienta passo a passo sobre como publicar o seu otimizador de imagens de alta performance no **GitHub** e realizar o deploy de produção no **Cloudflare Pages** (com suporte opcional a backend dedicado).

---

## 🏗️ Visão Geral da Arquitetura

O aplicativo possui duas camadas de funcionamento inteligentes:

1. **Frontend Moderno (SPA)**: Desenvolvido em React, Tailwind CSS e Framer Motion. É extremamente rápido e seguro.
2. **Backend de Alta Densidade (Sharp Engine)**: Uma API em Express com `sharp` rodando processamento de alta performance para formatos modernos (**AVIF**, **WebP**, **JPEG**, **PNG**) com suporte a watermark dinâmico no canto inferior esquerdo.
3. **Mecanismo de Resiliência (Zero-Offline)**: Se o backend estiver indisponível ou em limite de cota (Status 429), **o app executa automaticamente a compressão local em tempo real via Canvas 2D diretamente no navegador do usuário**. Isso o torna perfeito para hospedagem 100% estática!

---

## 🛠️ Passo 1: Publicando seu Projeto no GitHub

Antes de fazer o deploy no Cloudflare Pages, seu código precisa estar em um repositório seguro no GitHub.

1. **Prepare as Credenciais e o Repositório**:
   - Crie uma conta ou faça login no [GitHub](https://github.com).
   - Clique em **New Repository** (Novo repositório).
   - Nomeie o repositório (ex: `otimizador-de-imagens`).
   - Mantenha-o como **Public** ou **Private** (ambos funcionam no Cloudflare Pages).
   - **Não** inicialize com README, `.gitignore` ou licença (o seu projeto já tem todos estes arquivos prontos!).

2. **Envie os Arquivos pelo Terminal**:
   No diretório do seu projeto local, execute os seguintes comandos:
   ```bash
   # Inicializar o repositório git local
   git init

   # Adicionar todos os arquivos ao controle de versão
   git add .

   # Salvar seu primeiro commit local
   git commit -m "feat: versão final estável com marca d'água e tratamento de 429"

   # Configurar branch principal como main
   git branch -M main

   # Conectar ao seu repositório no GitHub
   # (Substitua SEU-USUARIO e SEU-REPOSITORIO pelos seus dados reais do GitHub)
   git remote add origin https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git

   # Enviar os arquivos para o GitHub
   git push -u origin main
   ```

---

## ⚡ Passo 2: Implantando no Cloudflare Pages (Frontend)

O **Cloudflare Pages** é a melhor plataforma para hospedar o frontend estático do seu app com velocidade de CDN global ultra rápida e gratuita.

1. Acesse o painel da [Cloudflare](https://dash.cloudflare.com/) e vá em **Workers & Pages**.
2. Clique na aba **Pages** e depois em **Connect to Git** (Conectar ao Git).
3. Selecione o repositório que você acabou de subir no GitHub.
4. **Configurações do Build**:
   - **Framework Preset**: Selecione `Vite` (ou deixe em *None* e configure os campos abaixo).
   - **Build command** (Comando de build): `npm run build`
   - **Build output directory** (Diretório de saída): `dist`
5. **Configurar as Variáveis de Ambiente** (Opcional):
   - Não são necessárias variáveis específicas para o modo Client-Side básico.
6. Clique em **Save and Deploy** (Salvar e Realizar Deploy).
7. Em menos de 2 minutos, seu app estará ativo com um subdomínio gratuito `.pages.dev`!

---

## 🧠 Passo 3: Hospedando o Backend de Alta Performance (Opcional)

Se você deseja aproveitar a compressão nativa de nível profissional no servidor (usando o excelente codec do `sharp`), você pode hospedar o Express backend gratuitamente em plataformas modernas de containers como o **Render**, **Railway**, **Fly.io** ou **Google Cloud Run**.

No exemplo a seguir, usaremos o **Render** (simples e grátis):

1. Registre-se no [Render.com](https://render.com).
2. Clique em **New** > **Web Service**.
3. Conecte o mesmo repositório do GitHub.
4. Defina as seguintes configurações:
   - **Runtime**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run start`
   - **Plan**: `Free`
5. Adicione as seguintes variáveis de ambiente na aba **Environment**:
   - `NODE_ENV` = `production`
6. Clique em **Create Web Service**. O Render gerará uma URL automática (ex: `https://seu-backend.onrender.com`).

---

## 🔗 Passo 4: Conectando o Frontend e o Backend via Cloudflare _redirects

Por padrão, o frontend hospedado no Cloudflare Pages tentará disparar chamadas para `/api/optimize` localmente. Para conectá-lo facilmente ao seu backend hospedado no Render sem mudar uma única linha de código, use o poderoso recurso de redirecionamento nativo do Cloudflare Pages!

1. Na pasta `public/` do seu projeto, crie um arquivo chamado exatamente **`_redirects`**.
2. Escreva a seguinte linha direcionando todos os pedidos da API para a URL do seu backend no Render:
   ```text
   /api/*  https://seu-backend.onrender.com/api/:splat  200
   ```
   *(Substitua `https://seu-backend.onrender.com` pela URL real gerada pelo Render ou pela sua infraestrutura!)*

3. Salve, faça commit nas alterações e envie para o GitHub:
   ```bash
   git add public/_redirects
   git commit -m "chore: adicionar proxy de redirecionamento de produção do painel"
   git push origin main
   ```
4. O Cloudflare Pages detectará o commit e atualizará o deploy automaticamente. Agora, todo o processamento pesado de imagens passará com segurança pelo seu backend, aproveitando o máximo de desempenho com zero complexidade de CORS!

---

## 🔒 Segurança e Tratamento Inteligente

- **Auto-Escalonamento e Resiliência**: O código do frontend já está configurado com lógica de **Retry Exponencial** e **Controle Inteligente de Concorrência**. Em caso de limitação de taxa (Erro 429), o app espera o tempo seguro, tenta novamente e, se ainda assim falhar, migra sutilmente o processamento para o processador local via Canvas do navegador sem interromper o fluxo do designer.
- **Marca d'água Embarcada**: Todas as propriedades como texto, tamanho, fonte e opacidade inseridos pelo usuário são renderizados fielmente em altíssima qualidade tanto no modo Sharp do servidor quanto na compilação do canvas local.
