import React from 'react';
import { ImageStoreProvider, useImageStore } from './store/ImageStoreContext';
import { UploadZone } from './components/UploadZone';
import { SquooshWorkspace } from './components/SquooshWorkspace';
import { Image, Sparkles, Shield, Layers, Github, Palette } from 'lucide-react';

function DashboardContent() {
  const { images } = useImageStore();

  if (images.length > 0) {
    return <SquooshWorkspace />;
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 font-sans flex flex-col">
      {/* Simplified navigation */}
      <header className="border-b border-zinc-800/30 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-indigo-600/90 rounded-lg flex items-center justify-center">
            <Image className="w-4 h-4 text-white" />
          </div>
          <span className="text-sm font-semibold text-zinc-100 tracking-tight">ImageFlow</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[11px] text-zinc-500 font-medium">v1.0</span>
          <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="text-zinc-500 hover:text-zinc-300 transition-colors">
            <Github className="w-4 h-4" />
          </a>
        </div>
      </header>

      {/* Main content - centered, clean, image-first */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12 max-w-2xl mx-auto w-full">
        {/* Hero section */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-[11px] text-indigo-400 font-medium mb-6">
            <Sparkles className="w-3 h-3" />
            100% local & seguro
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-3">
            Compressão de imagens<br />
            <span className="text-indigo-400">inteligente e moderna</span>
          </h1>
          <p className="text-sm text-zinc-400 max-w-md mx-auto leading-relaxed">
            Arraste suas imagens para otimizar em AVIF ou WebP com qualidade perceptual. 
            Processamento 100% local — nada sai do seu computador.
          </p>
        </div>

        {/* Upload zone */}
        <div className="w-full mb-12">
          <UploadZone />
        </div>

        {/* Feature cards - clean, minimal */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
          <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800/30">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center mb-3">
              <Shield className="w-4 h-4 text-indigo-400" />
            </div>
            <h3 className="text-[11px] font-semibold text-zinc-300 uppercase tracking-wider mb-1">Privacidade total</h3>
            <p className="text-[12px] text-zinc-500 leading-relaxed">Processamento 100% local. Suas imagens nunca saem do navegador.</p>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800/30">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center mb-3">
              <Layers className="w-4 h-4 text-emerald-400" />
            </div>
            <h3 className="text-[11px] font-semibold text-zinc-300 uppercase tracking-wider mb-1">AVIF & WebP</h3>
            <p className="text-[12px] text-zinc-500 leading-relaxed">Compressão de última geração com qualidade perceptual adaptativa.</p>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900/50 border border-zinc-800/30">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center mb-3">
              <Palette className="w-4 h-4 text-amber-400" />
            </div>
            <h3 className="text-[11px] font-semibold text-zinc-300 uppercase tracking-wider mb-1">Comparação visual</h3>
            <p className="text-[12px] text-zinc-500 leading-relaxed">Compare original e otimizado em tempo real com slider interativo.</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-zinc-800/20 py-4 px-6">
        <div className="max-w-2xl mx-auto flex items-center justify-between text-[11px] text-zinc-600">
          <span>© 2026 ImageFlow</span>
          <a 
            href="https://resende.com.br/lp/pedroluz/" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="hover:text-zinc-400 transition-colors"
          >
            Pedro Luz
          </a>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ImageStoreProvider>
      <DashboardContent />
    </ImageStoreProvider>
  );
}