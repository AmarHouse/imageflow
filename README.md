# ✨ Squoosh Premium: Otimizador Inteligente de Imagens

Uma plataforma de otimização de imagens corporativas de alta performance, projetada para designers, fotógrafos e produtores de conteúdo. Desenvolvido para oferecer máxima compactação visual sem perda perceptível de qualidade, combinando uma interface elegante com processamento em tempo real extremamente robusto.

> **Desenvolvido por Pedro Luz**  
> Saiba mais em: [resende.com.br/lp/pedroluz/](https://resende.com.br/lp/pedroluz/)

---

## 🎨 Principais Recursos

- **⚡ Compressão Duo-Engine (Híbrida)**: Processamento ultrarápido no backend utilizando o motor nativo `sharp` para codificação de alta densidade em formatos de nova geração (**AVIF**, **WebP**, **JPEG**, **PNG**). Caso a API esteja ausente ou saturada, o app faz uma transição transparente para um motor local baseado em Canvas 2D diretamente no navegador do usuário.
- **✍️ Assinatura/Marca d'água Dinâmica**: Adicione marcas d'água ou assinaturas no **canto inferior esquerdo** das suas imagens instantaneamente.
  - Seleção tipográfica: Arial (Sans), Times New Roman (Serif), Courier New (Mono) e Georgia (Serif).
  - Controle preciso de escala (tamanho em pixels).
  - Opacidade ajustável para blend suave sobre tons claros e escuros.
  - Seletor rápido de paleta de cores de alto contraste com sombra projetada (*drop-shadow* inteligente) para garantir legibilidade perfeita sobre qualquer foto.
- **🚨 Resiliência Contra Taxas Limites (Resiliência a Erro 429)**: Algoritmo de **Retry com Backoff Exponencial** inteligente para contornar gargalos de rede ou saturação na API sem travar a fila de processamento da sua máquina.
- **🏎️ Concorrência Otimizada**: Fila inteligente com processamento paralelo inteligente limitado, eliminando gargalos de hardware no cliente e preservando a responsividade geral do navegador.
- **📊 Comparador Visual Lado a Lado**: Controle de amplitude dinâmico com Slider comparador em tela cheia para auditar o antes e o depois de cada compressão em tempo real.
- **♻️ Configurações em Lote**: Ajuste uma imagem perfeitamente e propague todas as configurações de redimensionamento, qualidade, formato e marca d'água para todas as outras fotos da fila com apenas 1 clique (*"Aplicar esta config a todas"*).

---

## 🛠️ Tecnologias Utilizadas

- **Frontend**: React (Hooks), TypeScript, Tailwind CSS, Lucide Icons, Framer Motion (para transições físicas suaves).
- **Backend (API)**: Node.js, Express, Sharp (poderosa biblioteca de processamento de imagem em C/C++).
- **Compilação**: Vite (para velocidade e resolução de assets instantânea) e esbuild (para bundle monolítico do servidor em produção).

---

## 🚀 Como Começar (Desenvolvimento Local)

### Pré-requisitos
Certifique-se de ter o [Node.js](https://nodejs.org) (versão 18 ou superior) instalado em sua máquina.

### Passos de Instalação:

1. **Instale as dependências corporativas**:
   ```bash
   npm install
   ```

2. **Execute o ambiente sincronizado de desenvolvimento (Frontend + API Backend)**:
   ```bash
   npm run dev
   ```
   *O aplicativo iniciará de forma unificada e estará disponível em `http://localhost:3000`.*

3. **Verifique por possíveis inconformidades (Linting)**:
   ```bash
   npm run lint
   ```

4. **Gerar a pasta de produção compilada**:
   ```bash
   npm run build
   ```

---

## 🌐 Publicação e Deploy de Produção

As instruções mais detalhadas e estruturadas para realizar o deploy gratuito e robusto do aplicativo estão centralizadas em nosso guia dedicado de infraestrutura:

👉 [**Acesse o Guia de Implantação e Deploy completo no DEPLOYMENT.md**](./DEPLOYMENT.md)

Nele você aprenderá:
1. Como subir este repositório no **GitHub**.
2. Hospedar a interface de forma estática no **Cloudflare Pages**.
3. Hospedar o servidor Express e Sharp de forma gratuita no **Render**.
4. Interconectar ambos de forma transparente e livre de erros utilizando redirecionamentos proxy (`_redirects`) nativos da Cloudflare.

---

### 📄 Licença e Créditos

Desenvolvido com excelência por **Pedro Luz** como uma solução integrada de compressão inteligente de imagens. Para outras iniciativas, portfólio completo e contatos comerciais, visite [Pedro Luz](https://resende.com.br/lp/pedroluz/).
