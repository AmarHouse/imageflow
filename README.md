# ImageFlow — A Revolução na Compressão de Imagens

> 🖼️ Compressão AVIF & WebP de alta performance, 100% local e segura.

**Chega de imagens pesadas, lentas e sem qualidade. O futuro da otimização visual chegou.**

---

## 🧠 O QUE É O IMAGEFLOW?

ImageFlow é a plataforma definitiva de compressão inteligente de imagens. Mais rápido. Mais moderno. 100% seguro.

Uma engine híbrida que combina o poder do **Sharp (servidor)** com o **Canvas API (navegador)** para entregar o melhor resultado possível — sempre.

---

## ⚡ FUNCIONALIDADES QUE TRANSFORMAM

### 1. 🖼️ Compressão de Última Geração — AVIF & WebP
Escolha entre os formatos mais avançados do mercado. **AVIF** para máxima compactação com qualidade impressionante. **WebP** para compatibilidade universal. E ainda **JPEG** e **PNG** para necessidades específicas. Uma redução de tamanho que chega a **70%+** sem perder qualidade perceptível.

### 2. 🧠 Compressão Adaptativa Inteligente
O ImageFlow **analisa cada imagem individualmente** e ajusta os parâmetros de compressão automaticamente. Fotos, ilustrações, logos, UI — ele entende o conteúdo e aplica a melhor estratégia para cada caso.

### 3. 🎨 Ajustes Avançados de Imagem
Um estúdio completo na palma da sua mão:
- **Brilho, Contraste e Saturação** — ajuste fino com sliders em tempo real
- **Desfoque** — suavize backgrounds ou crie efeitos artísticos
- **Super Nitidez (Sharpen)** — recupere detalhes cristalinos
- **Preto e Branco** — efeito monocromático instantâneo
- **Rotação** — 0°, 90°, 180°, 270° com um clique
- **Espelhamento Horizontal e Vertical** — inverta imagens em segundos

### 4. 📐 Redimensionamento Inteligente
Defina a largura máxima com presets prontos (320, 640, 800, 1080, 1920px) ou valor personalizado. Escolha o **modo de ajuste**:
- **Ajustar (inside)** — mantém a proporção dentro dos limites
- **Cobrir (cover)** — preenche exatamente o espaço
- **Conter (contain)** — encaixa sem cortes

### 5. 🔍 Comparação Visual com Slider
Veja **original vs otimizado lado a lado** com um slider interativo deslizante. Arraste para esquerda e direita e comprove a qualidade com seus próprios olhos. **Zoom de até 1000%** com suporte a scroll e pan para inspecionar cada pixel.

### 6. 📊 Painel de Estatísticas em Tempo Real
Métricas que impressionam:
- **Tamanho original total**
- **Tamanho otimizado total**
- **Percentual de redução médio**
- **Velocidade de processamento por imagem**
Tudo exibido de forma clara e elegante.

### 7. 📦 Exportação em Lote via ZIP
Com um clique, baixe **todas as imagens otimizadas em um único arquivo ZIP**. Perfeito para fluxos de trabalho que exigem agilidade. O sistema também gera **variantes automáticas** em múltiplos tamanhos (320, 640, 1280, 1920px) para responsividade.

### 8. ✏️ Renomeação em Lote com Padrões Inteligentes
Cansado de nomes genéricos? Use padrões personalizados como `optim-[name]`, `[index]-[width]x[format]`. O ImageFlow renomeia automaticamente todas as imagens de uma só vez.

### 9. 🖥️ Processamento Híbrido com Fallback Inteligente
Primeiro, tenta o processamento via **Sharp (servidor Node.js)** — a engine mais poderosa para conversão de imagens. Se o servidor estiver indisponível, o sistema **cai graciosamente para o Canvas API do navegador** sem interromper seu trabalho. Zero downtime.

### 10. 🧹 Remoção de Metadados
Exclua automaticamente dados EXIF, GPS e outros metadados das imagens otimizadas — **privacidade extra e redução adicional de tamanho**.

### 11. 💧 Marca d'Água Integrada
Adicione texto personalizado com marca d'água diretamente no servidor Sharp: escolha **fonte, tamanho, cor e opacidade**. Proteja suas imagens automaticamente.

### 12. 🔎 Categorização Automática por Conteúdo
O sistema **detecta automaticamente** se a imagem é:
- **📷 Foto** — compressão otimizada para preservar detalhes
- **🖥️ UI** — tratamento especial para interfaces
- **🎨 Logo** — máxima nitidez para elementos gráficos

### 13. 🗂️ Upload por Arrastar, Selecionar, Pasta ou Ctrl+V
Quatro formas de importar:
- **Drag & drop** — arraste e solte
- **Selecionar arquivos** — clique para escolher
- **Pasta inteira** — importe diretórios completos com estrutura preservada
- **Ctrl+V** — cole imagens diretamente do clipboard

### 14. ⚡ Processamento Paralelo com Workers
Aproveita ao máximo o hardware disponível usando **workers paralelos** (CPU - 1 core) para processar múltiplas imagens simultaneamente. Velocidade máxima sem travar o navegador.

### 15. 🔒 100% Local e Seguro
Nada sai do seu computador. **Privacidade total**. Ideal para designers, agências e empresas que lidam com materiais confidenciais.

### 16. 📱 Interface Responsiva estilo Photoshop
Layout profissional com **painel lateral configurável**, grid adaptativo e filtros de busca por nome e status (todos, pendentes, otimizados). Uma experiência digna de software profissional.

---

## 🎯 PARA QUEM É O IMAGEFLOW?

- **Desenvolvedores Web** — otimize imagens para performance de sites e apps
- **Designers Gráficos** — prepare assets com qualidade profissional
- **Profissionais de Marketing** — imagens leves para campanhas e anúncios
- **E-commerce** — reduza o peso dos produtos sem perder qualidade
- **Bloggers e Criadores de Conteúdo** — imagens que carregam num piscar de olhos
- **Agências** — processamento em lote para fluxos de trabalho intensos

---

## 🚀 RESULTADOS REAIS

- **Redução de até 80%** no tamanho das imagens
- **Qualidade perceptual preservada** — você mal nota a diferença
- **Processamento em segundos** — imagens otimizadas em fração do tempo tradicional
- **Zero dependência de serviços externos** — tudo roda localmente

---

## 🛠️ TECNOLOGIA

- **Frontend**: React 19, TypeScript, Tailwind CSS, Lucide Icons
- **Backend**: Node.js, Express, Sharp
- **Build**: Vite, esbuild
- **Ícones**: Lucide React
- **Fontes**: Inter (sans), JetBrains Mono (mono)

---

## 🚀 COMEÇANDO

```bash
# Instalar dependências
npm install

# Desenvolvimento (frontend + backend)
npm run dev

# Build produção
npm run build

# Iniciar produção
npm run start
```

---

## 🌐 SEO & Open Graph

O projeto já inclui meta tags completas para:
- **SEO**: Título, descrição, keywords, autor, robots
- **Open Graph**: Título, descrição, imagem, URL
- **Twitter Cards**: Card grande com imagem
- **PWA Manifest**: Tema, ícones

---

## 📄 LICENÇA

Desenvolvido por [Pedro Luz](https://resende.com.br/lp/pedroluz/)

---

**ImageFlow. Porque suas imagens merecem o melhor.**