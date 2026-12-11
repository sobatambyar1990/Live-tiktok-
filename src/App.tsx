import React, { useEffect, useState } from 'react';
import {
  MicVocal,
  Sparkles,
  Film,
  Server,
  Terminal,
  BookOpen,
  Download,
  Sun,
  Moon,
  Pin,
} from 'lucide-react';
import { VideoPlayerModal } from './components/StudioComponents';
import { BridgeConfigScreen } from './screens/BridgeConfigScreen';
import { GuideScreen } from './screens/GuideScreen';
import { LiveHostScreen } from './screens/LiveHostScreen';
import { LogsScreen } from './screens/LogsScreen';
import { RendersScreen } from './screens/RendersScreen';
import { StudioScreen } from './screens/StudioScreen';
import { useBridgeController } from './state/useBridgeController';
import type { NavRoute } from './types/bridge';

const APP_ICON_URL = '/src/assets/images/musetalk_win_icon_1796790508378.jpg';

const NAV_ITEMS: {
  id: NavRoute;
  label: string;
  shortcut: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'live_host', label: 'Live Host', shortcut: 'Ctrl+1', icon: MicVocal },
  { id: 'studio', label: 'Studio', shortcut: 'Ctrl+2', icon: Sparkles },
  { id: 'renders', label: 'Renders', shortcut: 'Ctrl+3', icon: Film },
  { id: 'bridge', label: 'Bridge', shortcut: 'Ctrl+4', icon: Server },
  { id: 'logs', label: 'Logs', shortcut: 'Ctrl+5', icon: Terminal },
  { id: 'guide', label: 'Panduan', shortcut: 'Ctrl+6', icon: BookOpen },
];

export default function App() {
  const ctrl = useBridgeController();
  const [route, setRoute] = useState<NavRoute>('live_host');
  const [isCleanStage, setIsCleanStage] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('stage') === 'clean';
  });
  const [isAlwaysOnTop, setIsAlwaysOnTop] = useState(false);

  const toggleCleanStage = () => {
    setIsCleanStage((prev) => {
      const next = !prev;
      if (window.windowsBridge) {
        void window.windowsBridge.toggleFullscreen();
      }
      return next;
    });
  };

  const toggleAlwaysOnTop = async () => {
    if (window.windowsBridge) {
      const result = await window.windowsBridge.setAlwaysOnTop(!isAlwaysOnTop);
      setIsAlwaysOnTop(result);
    } else {
      setIsAlwaysOnTop((v) => !v);
    }
  };

  // Windows Keyboard Shortcuts (Ctrl+1..6, F11, Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isCleanStage) {
        e.preventDefault();
        setIsCleanStage(false);
        return;
      }
      if (e.key === 'F11' && route === 'live_host') {
        e.preventDefault();
        setIsCleanStage((s) => !s);
        return;
      }
      if (e.ctrlKey && !e.shiftKey && !e.altKey) {
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < NAV_ITEMS.length) {
          e.preventDefault();
          setIsCleanStage(false);
          setRoute(NAV_ITEMS[idx].id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCleanStage, route]);

  const completedRenders = ctrl.jobs.filter((j) => j.status === 'COMPLETED').length;
  const activeNav = NAV_ITEMS.find((n) => n.id === route) || NAV_ITEMS[0];

  if (isCleanStage) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100">
        <LiveHostScreen
          ctrl={ctrl}
          isCleanStage={true}
          onToggleCleanStage={toggleCleanStage}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Top Header */}
      <header className="h-14 px-5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/95 flex items-center justify-between gap-8 shrink-0">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <img
            src={APP_ICON_URL}
            alt="MuseTalk Bridge icon"
            className="w-7 h-7 rounded-lg object-cover border border-slate-200 dark:border-slate-700"
          />
          <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
            MuseTalk Bridge
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={() => setRoute('live_host')}
            className={`hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
              route === 'live_host' ? 'text-slate-900 dark:text-cyan-400 font-semibold' : ''
            }`}
          >
            Live Host
          </button>
          <button
            type="button"
            onClick={() => setRoute('studio')}
            className={`hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
              route === 'studio' ? 'text-slate-900 dark:text-cyan-400 font-semibold' : ''
            }`}
          >
            Studio
          </button>
          <button
            type="button"
            onClick={() => setRoute('renders')}
            className={`hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
              route === 'renders' ? 'text-slate-900 dark:text-cyan-400 font-semibold' : ''
            }`}
          >
            Renders
          </button>
          <button
            type="button"
            onClick={() => setRoute('bridge')}
            className={`hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
              route === 'bridge' ? 'text-slate-900 dark:text-cyan-400 font-semibold' : ''
            }`}
          >
            Bridge
          </button>
          <button
            type="button"
            onClick={() => setRoute('guide')}
            className={`hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 ${
              route === 'guide' ? 'text-slate-900 dark:text-cyan-400 font-semibold' : ''
            }`}
          >
            Panduan
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <a
            href="/api/windows/download-kit"
            download="musetalk-bridge-windows-kit.zip"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Paket Windows (.exe)
          </a>
        </div>
      </header>

      {/* Desktop Body: Sidebar Rail + Main Workspace */}
      <div className="flex-1 flex min-h-0">
        <aside className="hidden md:flex w-60 flex-col justify-between border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 p-3 shrink-0">
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setRoute(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                    active
                      ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2.5 whitespace-nowrap">
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                    {item.id === 'renders' && completedRenders > 0
                      ? completedRenders
                      : item.shortcut}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
            {window.windowsBridge && (
              <button
                type="button"
                onClick={() => void toggleAlwaysOnTop()}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors ${
                  isAlwaysOnTop
                    ? 'bg-cyan-500/15 text-cyan-400 font-medium'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Pin className="w-3.5 h-3.5" />
                  Selalu di Atas
                </span>
                <span>{isAlwaysOnTop ? 'Aktif' : 'Nonaktif'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                ctrl.setConfig((c) => ({ ...c, darkThemeEnabled: !c.darkThemeEnabled }))
              }
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <span className="flex items-center gap-2">
                {ctrl.config.darkThemeEnabled ? (
                  <Moon className="w-3.5 h-3.5 text-cyan-400" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                )}
                Tema Tampilan
              </span>
              <span>{ctrl.config.darkThemeEnabled ? 'Gelap' : 'Terang'}</span>
            </button>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="flex-1 overflow-y-auto p-5 lg:p-6 pb-24 md:pb-6">
          <div className="max-w-7xl mx-auto space-y-5">
            {/* Workspace Breadcrumb Header */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>MuseTalk Bridge Windows</span>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {activeNav.label}
                </span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {ctrl.config.baseUrl}
              </div>
            </div>

            {route === 'live_host' && (
              <LiveHostScreen
                ctrl={ctrl}
                isCleanStage={false}
                onToggleCleanStage={toggleCleanStage}
              />
            )}
            {route === 'studio' && (
              <StudioScreen
                ctrl={ctrl}
                onOpenConfig={() => setRoute('bridge')}
                onOpenRenders={() => setRoute('renders')}
              />
            )}
            {route === 'renders' && (
              <RendersScreen ctrl={ctrl} onGoToStudio={() => setRoute('studio')} />
            )}
            {route === 'bridge' && (
              <BridgeConfigScreen ctrl={ctrl} onOpenGuide={() => setRoute('guide')} />
            )}
            {route === 'logs' && <LogsScreen ctrl={ctrl} />}
            {route === 'guide' && <GuideScreen />}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-around px-1 py-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setRoute(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium ${
                active
                  ? 'text-cyan-600 dark:text-cyan-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <VideoPlayerModal
        job={ctrl.activePlayerJob}
        onClose={() => ctrl.setActivePlayerJob(null)}
      />
    </div>
  );
}
