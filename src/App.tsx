import React from 'react';
import { ImageStoreProvider, useImageStore } from './store/ImageStoreContext';
import { UploadZone } from './components/UploadZone';
import { SquooshWorkspace } from './components/SquooshWorkspace';
import { ShieldCheck, Layers, Cpu, Compass, HardDrive } from 'lucide-react';

function DashboardContent() {
  const { images } = useImageStore();

  // If we have loaded files, transition immediately to the immersive Squoosh-like workspace!
  if (images.length > 0) {
    return <SquooshWorkspace />;
  }

  // Otherwise, present the elegant, centered Squoosh-inspired portal landing page
  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-150 selection:bg-indigo-500/20 selection:text-indigo-400 font-sans flex flex-col justify-between">
      
      {/* Navigation header bar */}
      <header className="border-b border-zinc-900 bg-zinc-950/20 backdrop-blur-md sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(79,70,229,0.4)]">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-black tracking-tight text-white uppercase font-sans">
              ImageFlow
            </h1>
            <span className="text-[9px] font-mono font-bold text-indigo-400 uppercase tracking-widest block leading-none">
              Squoosh Browser Engine
            </span>
          </div>
        </div>

        <div className="flex items-center gap-4 text-[10px] font-mono text-zinc-500">
          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 bg-zinc-900/60 border border-zinc-800 rounded-md text-zinc-400">
            <Cpu className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
            <span>Sharp Web Assembly</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
            <span className="text-zinc-300">Offline optimized</span>
          </div>
        </div>
      </header>

      {/* Main Sandbox Panel Workspace */}
      <main className="flex-1 overflow-y-auto flex flex-col justify-center max-w-4xl w-full mx-auto p-6 md:p-10 space-y-8">
        
        {/* Welcome Banner Card */}
        <div className="space-y-3 text-center relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">
            ⚡ 100% Secure Local Sandbox
          </div>
          <h2 className="text-3xl md:text-4xl font-sans font-black tracking-tight text-white leading-none">
            AVIF & WebP Batch Compression.
          </h2>
          <p className="text-xs md:text-sm text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Drag your assets below to enter of Squoosh-inspired split comparer workspace. Compare, optimize size ratios perceptually, and bulk download cleanly.
          </p>
        </div>

        {/* Sandbox drop zone */}
        <div className="w-full">
          <UploadZone />
        </div>

        {/* Informational columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-zinc-900">
          <div className="space-y-2">
            <div className="w-8 h-8 rounded-lg bg-zinc-900/60 border border-zinc-800 flex items-center justify-center text-indigo-400 shadow">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <h3 className="text-[11px] uppercase font-bold tracking-widest text-zinc-300">
              Zero Telemetry
            </h3>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Calculations are executed purely inside your browser sandbox and memory segments. No image data ever leaves your computer.
            </p>
          </div>

          <div className="space-y-2">
            <div className="w-8 h-8 rounded-lg bg-zinc-900/60 border border-zinc-800 flex items-center justify-center text-indigo-400 shadow">
              <Layers className="w-4 h-4" />
            </div>
            <h3 className="text-[11px] uppercase font-bold tracking-widest text-zinc-300">
              Bulk Exporter
            </h3>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Batch convert dozens of graphics, customize standard output patterns, and load production ZIP files in seconds.
            </p>
          </div>

          <div className="space-y-2">
            <div className="w-8 h-8 rounded-lg bg-zinc-900/60 border border-zinc-800 flex items-center justify-center text-indigo-400 shadow">
              <Compass className="w-4 h-4" />
            </div>
            <h3 className="text-[11px] uppercase font-bold tracking-widest text-zinc-300">
              Perceptual Tuning
            </h3>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Toggle our adaptive search engine which finds the optimal sweet spot between image sizes and visual fidelity ratings.
            </p>
          </div>
        </div>

      </main>

      {/* Footer bar */}
      <footer className="border-t border-zinc-905 py-5 bg-zinc-950/20 text-center text-[10px] font-mono text-zinc-600">
        <div className="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 ImageFlow. Sandboxed offline browser optimizer.</p>
          <div className="flex items-center gap-4">
            <span className="text-zinc-550 flex items-center gap-1">
              <HardDrive className="w-3.5 h-3.5 text-indigo-500" />
              Tailwind CSS & WebAssembly WASI Sandbox
            </span>
            <span className="text-zinc-500">|</span>
            <a 
              href="https://resende.com.br/lp/pedroluz/" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-zinc-500 hover:text-indigo-400 underline decoration-indigo-500/30 transition-colors"
            >
              Desenvolvido por Pedro Luz
            </a>
          </div>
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