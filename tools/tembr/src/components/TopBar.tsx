import React from 'react';
import type { TabId } from '../types';

interface TopBarProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  isSynthesizing: boolean;
  onSynthesize: () => void;
  canSynthesize: boolean;
}

const TABS: { id: TabId; label: string }[] = [
  { id: 'studio', label: 'Студия' },
  { id: 'voices', label: 'Голоса' },
  { id: 'dialogue', label: 'Диалог' },
  { id: 'tags', label: 'Теги' },
  { id: 'casting', label: 'Кастинг голосов' },
  { id: 'history', label: 'История' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  isSynthesizing,
  onSynthesize,
  canSynthesize,
}) => {
  return (
    <header className="flex min-h-14 shrink-0 flex-wrap items-center justify-between gap-x-4 border-b border-white/10 bg-[#050505] px-4 py-1.5 md:flex-nowrap md:gap-8 md:px-6 md:py-0">
      {/* Zone 1: Wordmark */}
      <button
        type="button"
        onClick={() => onSelectTab('studio')}
        className="text-lg font-bold tracking-[-0.02em] text-white whitespace-nowrap shrink-0 cursor-pointer"
      >
        Тембр
      </button>

      {/* Zone 2: single-line tabs */}
      <nav
        aria-label="Разделы студии"
        className="order-last flex h-10 w-full min-w-0 items-center gap-4 overflow-x-auto md:order-none md:h-14 md:w-auto md:gap-5 xl:gap-7"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              data-tab={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex h-full items-center text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'text-white' : 'text-[#A1A1AA] hover:text-white'
              }`}
            >
              {tab.label}
              {active && (
                <span
                  className="absolute right-0 bottom-0 left-0 h-[1.5px] bg-white"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action */}
      <button
        type="button"
        onClick={onSynthesize}
        disabled={isSynthesizing || !canSynthesize}
        className="inline-flex h-8 min-w-[124px] items-center justify-center gap-2 rounded-sm bg-white px-4 text-xs font-semibold text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
      >
        {isSynthesizing ? (
          <>
            <span className="inline-flex h-3 items-end gap-[2px]" aria-hidden="true">
              <span className="eq-bar-1 h-full w-[2px] bg-black" />
              <span className="eq-bar-2 h-full w-[2px] bg-black" />
              <span className="eq-bar-3 h-full w-[2px] bg-black" />
            </span>
            <span>Синтез…</span>
          </>
        ) : (
          <span>Синтезировать</span>
        )}
      </button>
    </header>
  );
};
