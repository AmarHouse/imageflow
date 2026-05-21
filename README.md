# ImageFlow - Otimizador Inteligente de Imagens

> 🖼️ Compressão AVIF & WebP de alta performance, 100% local e segura.

ImageFlow é uma plataforma moderna de otimização de imagens que combina o poder do **Sharp** (backend) com a flexibilidade do **Canvas API** (fallback client-side) para oferecer a melhor compressão possível nos formatos AVIF e WebP.

## ✨ Funcionalidades

- **🚀 Compressão AVIF & WebP** - Formatos de última geração para máxima economia
- **🔄 Fallback inteligente** - Quando o servidor Sharp não está disponível, o Canvas do navegador assume
- **📊 Comparação visual** - Slider interativo para comparar original vs otimizado
- **📦 Exportação em lote** - Download de todas as imagens em um arquivo ZIP
- **🔒 100% local** - Suas imagens nunca saem do seu computador
- **🎯 Compressão adaptativa** - Encontra o equilíbrio perfeito entre qualidade e tamanho
- **✏️ Renomeação em lote** - Padrões personalizados para nomes de arquivos

## 🛠️ Tecnologias

- **Frontend**: React 19, TypeScript, Tailwind CSS, Lucide Icons
- **Backend**: Node.js, Express, Sharp
- **Build**: Vite, esbuild
- **Ícones**: Lucide React
- **Fontes**: Inter (sans), JetBrains Mono (mono)

## 🚀 Começando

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

## 📁 Estrutura

```
src/
├── components/     # Componentes React
│   ├── CompressionPanel.tsx
│   ├── ImageCard.tsx
│   ├── ImageGrid.tsx
│   ├── PreviewModal.tsx
│   ├── SquooshWorkspace.tsx
│   ├── StatsPanel.tsx
│   ├── UploadZone.tsx
│   └── ZipExporter.tsx
├── store/          # Estado global (Context API)
│   └── ImageStoreContext.tsx
├── utils/          # Utilitários
│   └── imageProcess.ts
├── types.ts        # Tipos TypeScript
├── App.tsx         # Componente principal
├── main.tsx        # Entry point
└── index.css       # Estilos globais
server.ts           # Servidor Express + Sharp
```

## 🌐 SEO & Open Graph

O projeto já inclui meta tags completas para:
- **SEO**: Título, descrição, keywords, autor, robots
- **Open Graph**: Título, descrição, imagem, URL
- **Twitter Cards**: Card grande com imagem
- **PWA**: Manifest, tema, ícones

## 📄 Licença

Desenvolvido por [Pedro Luz](https://resende.com.br/lp/pedroluz/)