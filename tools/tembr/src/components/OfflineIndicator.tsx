import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      className="flex shrink-0 items-center justify-center gap-2 border-b border-white/20 bg-white px-4 py-1.5 text-xs font-medium text-black"
      role="status"
      aria-live="polite"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Нет подключения к сети — синтез недоступен, но история и плеер работают локально.</span>
    </div>
  );
};
