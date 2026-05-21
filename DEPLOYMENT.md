# 🚀 Guia de Deploy

## GitHub

```bash
git init
git add .
git commit -m "feat: ImageFlow - otimizador de imagens AVIF e WebP"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
git push -u origin main
```

## Cloudflare Pages (Frontend)

1. Acesse [Cloudflare Dashboard](https://dash.cloudflare.com/)
2. Vá em **Workers & Pages** > **Pages** > **Connect to Git**
3. Selecione o repositório
4. Configurações:
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
5. Clique em **Save and Deploy**

## Render (Backend - Opcional)

1. Registre-se no [Render](https://render.com)
2. Clique em **New** > **Web Service**
3. Conecte o repositório
4. Configurações:
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run start`
   - **Plan**: Free

## Proxy API (Cloudflare)

Crie `public/_redirects` com:
```
/api/*  https://seu-backend.onrender.com/api/:splat  200