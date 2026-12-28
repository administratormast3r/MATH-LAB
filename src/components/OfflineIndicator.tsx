import React, { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  getLocalSyncState,
  subscribeLocalSyncState,
  type LocalSyncState,
} from '../services/localIndexedDb';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [syncState, setSyncState] = useState<LocalSyncState>(() => getLocalSyncState());

  useEffect(() => {
    return subscribeLocalSyncState(setSyncState);
  }, []);

  if (!isOnline) {
    return (
      <div
        role="status"
        className="fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 shadow-lg md:bottom-4 md:left-4 md:right-auto dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
      >
        <WifiOff className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
        <span>
          Mode Offline — Data tersimpan di IndexedDB
          {syncState.pendingCount > 0 ? ` (${syncState.pendingCount} antrean)` : ''} dan akan
          disinkronkan otomatis saat online.
        </span>
      </div>
    );
  }

  if (syncState.phase === 'syncing' && syncState.pendingCount > 0) {
    return (
      <div
        role="status"
        className="fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center gap-2.5 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-900 shadow-lg md:bottom-4 md:left-4 md:right-auto dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-100"
      >
        <RefreshCw className="h-3.5 w-3.5 shrink-0 animate-spin text-emerald-700 dark:text-emerald-300" />
        <span>
          Menyinkronkan {syncState.pendingCount} perubahan lokal ke Google Sheets...
        </span>
      </div>
    );
  }

  return null;
};
