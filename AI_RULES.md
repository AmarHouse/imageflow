# 🧠 AI Development Rules for ImageFlow

## 🛠️ Tech Stack Overview

• **Frontend Framework**: React with TypeScript (strictly typed components and hooks)
• **Build Tool**: Vite for fast HMR and optimized builds
• **Styling**: Tailwind CSS with `@tailwindcss/vite` plugin for utility-first design
• **State Management**: React Context API with useReducer for image store
• **Image Processing**: 
  - Primary: Sharp-powered backend API (`/api/optimize`)
  - Fallback: Canvas 2D for client-side processing
• **UI Components**: 
  - Strictly use `lucide-react` for icons
  - Use `shadcn/ui` components where available
• **Image Optimization Engine**: 
  - Server: Sharp (Node.js) for high-performance AVIF/WebP
  - Client fallback: Canvas API for 429 resilience
• **File Handling**: 
  - JSZip for batch export functionality
  - Native File and FileReader APIs for uploads
• **Deployment**: 
  - Cloudflare Pages for frontend
  - Express.js backend on Node for Sharp API

## 📚 Library Usage Rules

### ✅ DO: Use These Libraries for These Purposes

1. **State Management**
   - `React Context + useReducer`: For global state (image store, settings)
   - `useState`: For local component state only

2. **UI Components**
   - `lucide-react`: All icons (strictly no other icon libraries)
   - `shadcn/ui`: Pre-styled accessible UI components (buttons, sliders, modals)

3. **Image Processing**
   - `sharp`: Only in `server.ts` for server-side optimization
   - `canvas`: For client-side rendering and fallback processing

4. **Styling**
   - `tailwindcss`: All styling (no CSS-in-JS, no vanilla CSS)
   - `@tailwindcss/vite`: For Vite integration

5. **File Operations**
   - `jszip`: Only for batch downloading multiple files
   - `FileReader API`: For base64 conversion of images

### ❌ DO NOT: Avoid These Patterns

1. **No Additional State Libraries**
   - Do not add `redux`, `zustand`, `jotai`, `mobx` or similar
   - Use only React Context for state management

2. **No Additional UI Libraries**
   - Do not add `@mui/material`, `antd`, `react-bootstrap`, `chakra-ui`
   - Use only `lucide-react` for icons and `shadcn/ui` for components

3. **No Additional Styling Solutions**
   - Do not add `styled-components`, `emotion`, or CSS-in-JS libraries
   - Do not add CSS files - only use Tailwind utility classes

4. **No Additional Image Libraries**
   - Do not add `fabric.js`, `konva`, `p5.js` or other canvas/image libraries
   - Use only `canvas` API (client-side) and `sharp` (server-side)

5. **No Additional HTTP Libraries**
   - Do not add `axios`, `ky`, or `superagent`
   - Use only native `fetch` API

## 🧪 Development Guidelines

1. **Performance First**
   - Always optimize for client-side performance
   - Use `useCallback` and `React.memo` for all non-primitive components
   - Never block the main thread

2. **Error Handling**
   - Do not add custom try/catch blocks
   - Let errors bubble naturally for centralized debugging

3. **UI Consistency**
   - Use only `lucide-react` icons
   - Use only `shadcn/ui` components
   - Follow existing Tailwind class patterns

4. **Image Processing**
   - Always use server-side Sharp when API is available
   - Only fallback to client-side processing when server is down
   - Never add `blob` or `File` polyfills - use native browser APIs only