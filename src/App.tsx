// src/App.tsx
import React, { useState, useCallback, useEffect } from 'react';

// 👇 型だけ import type
import type { Trap, CaptureLog, Location, Settings } from './types';
// 👇 enum は実行時に使うので通常 import
import { View, TrapStatus } from './types';

import * as api from './services/dataService';
import TrapListScreen from './components/TrapListScreen';
import CaptureLogScreen from './components/CaptureLogScreen';
import SummaryScreen from './components/SummaryScreen';
import BottomNav from './components/BottomNav';
import CaptureFormModal from './components/CaptureFormModal';
import TrapDetailModal from './components/TrapDetailModal';
import LocationManagementScreen from './components/LocationManagementScreen';
import SettingsModal from './components/SettingsModal';
import { DEFAULT_SETTINGS } from './constants';

// randomUUID が無い環境向けの安全なID生成
const makeId = () => {
  try {
    return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
  } catch {
    return `${Date.now()}-${Math.random()}`;
  }
};

const App: React.FC = () => {
  const [view, setView] = useState<View>(View.Traps);
  const [traps, setTraps] = useState<Trap[]>([]);
  const [captures, setCaptures] = useState<CaptureLog[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  // 初回ロードの全画面ローディングだけに使う
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedTrap, setSelectedTrap] = useState<Trap | null>(null);
  const [showCaptureForm, setShowCaptureForm] = useState(false);
  const [prefilledCapture, setPrefilledCapture] = useState<Partial<CaptureLog> | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // --- 初回データ読み込み（ローディングあり） ---
  const loadData = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      const [trapsData, capturesData, locationsData, settingsData] = await Promise.all([
        api.getTraps(),
        api.getCaptures(),
        api.getLocations(),
        api.getSettings(),
      ]);
      setTraps(trapsData);
      setCaptures(capturesData);
      setLocations(locationsData);
      setSettings(settingsData ?? DEFAULT_SETTINGS);
    } catch (err: unknown) {
      console.error('Failed to load data', err);
      const msg = (err as any)?.message || (err as any)?.error ||
        'データの読み込みに失敗しました。（ネットワーク・GASのURL・API_KEY を確認してください）';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // --- 裏同期（ローディング無し） ---
  const refreshDataSilently = useCallback(async (): Promise<void> => {
    try {
      const [trapsData, capturesData, locationsData, settingsData] = await Promise.all([
        api.getTraps(),
        api.getCaptures(),
        api.getLocations(),
        api.getSettings(),
      ]);
      setTraps(trapsData);
      setCaptures(capturesData);
      setLocations(locationsData);
      setSettings(settingsData ?? DEFAULT_SETTINGS);
    } catch (err: unknown) {
      console.error('Failed to refresh data', err);
      const msg = (err as any)?.message || (err as any)?.error || 'バックグラウンド同期に失敗しました';
      setError(msg);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // --- 楽観的(optimistic)更新 ---
  const upsertTrapLocal = useCallback((t: Trap): void => {
    setTraps(prev => {
      const idx = prev.findIndex(p => p.id === t.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = t;
        return next;
      }
      return [...prev, t];
    });
  }, []);

  const upsertCaptureLocal = useCallback((c: CaptureLog): void => {
    setCaptures(prev => {
      const idx = prev.findIndex(p => p.id === c.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = c;
        return next;
      }
      // 新規は先頭に追加
      return [c, ...prev];
    });
  }, []);

  // --- 罠の選択・編集 ---
  const handleSelectTrap = useCallback((trap: Trap): void => {
    setSelectedTrap(trap);
  }, []);

  const handleCloseDetail = useCallback((): void => {
    setSelectedTrap(null);
  }, []);

  const handleAddTrap = useCallback((): void => {
    const maxTrapNumber = traps.reduce((max, trap) => {
      const currentNum = parseInt(trap.trapNumber, 10);
      return !isNaN(currentNum) && currentNum > max ? currentNum : max;
    }, 0);
    const newTrapNumber = (maxTrapNumber + 1).toString();

    const newTrap: Partial<Trap> = {
      trapNumber: newTrapNumber,
      status: TrapStatus.Live,
    };
    setSelectedTrap(newTrap as Trap);
  }, [traps]);

  const handleSaveTrap = useCallback((trapToSave: Trap): void => {
    const dataToSave: Trap = {
      ...trapToSave,
      id: trapToSave.id || makeId(),
    };

    // ① UI即時反映
    handleCloseDetail();
    upsertTrapLocal(dataToSave);

    // ② 裏で同期
    void (async () => {
      try {
        await api.saveTrap(dataToSave);
        await refreshDataSilently();
      } catch (err: unknown) {
        console.error('Failed to save trap', err);
        const msg = (err as any)?.message || (err as any)?.error || '罠の保存に失敗しました';
        setError(msg);
        await refreshDataSilently();
      }
    })();
  }, [handleCloseDetail, upsertTrapLocal, refreshDataSilently]);

  const handleStatusChangeToHit = useCallback((trap: Trap): void => {
    const updatedTrap: Trap = { ...trap, status: TrapStatus.Hit };

    // ① UI即時反映
    handleCloseDetail();
    upsertTrapLocal(updatedTrap);

    // ② 捕獲フォーム即時オープン
    const now = new Date();
    setPrefilledCapture({
      trapId: trap.id,
      trapNumber: trap.trapNumber,
      location: trap.location,
      captureTime: now.toISOString(),
    });
    setShowCaptureForm(true);

    // ③ 裏で同期
    void (async () => {
      try {
        await api.saveTrap(updatedTrap);
        await refreshDataSilently();
      } catch (err: unknown) {
        console.error('Failed to update trap status', err);
        const msg = (err as any)?.message || (err as any)?.error || '罠ステータス更新に失敗しました';
        setError(msg);
        await refreshDataSilently();
      }
    })();
  }, [handleCloseDetail, upsertTrapLocal, refreshDataSilently]);

  // --- 捕獲ログ ---
  const handleAddNewCapture = useCallback((): void => {
    setPrefilledCapture({});
    setShowCaptureForm(true);
  }, []);

  const handleSaveCapture = useCallback((captureToSave: CaptureLog): void => {
    // ① UI即時反映
    setShowCaptureForm(false);
    setPrefilledCapture(null);
    upsertCaptureLocal(captureToSave);

    // ② 裏で同期
    void (async () => {
      try {
        await api.saveCapture(captureToSave);
        await refreshDataSilently();
      } catch (err: unknown) {
        console.error('Failed to save capture', err);
        const msg = (err as any)?.message || (err as any)?.error || '捕獲ログの保存に失敗しました';
        setError(msg);
        await refreshDataSilently();
      }
    })();
  }, [upsertCaptureLocal, refreshDataSilently]);

  const handleCloseCaptureForm = useCallback((): void => {
    setShowCaptureForm(false);
    setPrefilledCapture(null);
  }, []);

  // --- 設定 ---
  const handleSaveSettings = useCallback((newSettings: Settings): void => {
    // ① UI即時反映
    setSettings(newSettings);
    setShowSettingsModal(false);

    // ② 裏で同期
    void (async () => {
      try {
        const saved = await api.saveSettings(newSettings);
        setSettings(saved);
        await refreshDataSilently();
      } catch (err: unknown) {
        console.error('Failed to save settings', err);
        const msg = (err as any)?.message || (err as any)?.error || '設定の保存に失敗しました';
        setError(msg);
        await refreshDataSilently();
      }
    })();
  }, [refreshDataSilently]);

  // --- 場所管理 ---
  const handleAddLocation = useCallback(async (name: string): Promise<void> => {
    try {
      await api.addLocation(name);
      await refreshDataSilently();
    } catch (err: unknown) {
      console.error('Failed to add location', err);
      const msg = (err as any)?.message || (err as any)?.error || '場所の追加に失敗しました';
      setError(msg);
    }
  }, [refreshDataSilently]);

  const handleDeleteLocation = useCallback(async (id: string): Promise<void> => {
    if (!window.confirm('この場所を削除してもよろしいですか？関連する罠の情報は削除されません。')) {
      return;
    }
    try {
      await api.deleteLocation(id);
      await refreshDataSilently();
    } catch (err: unknown) {
      console.error('Failed to delete location', err);
      const msg = (err as any)?.message || (err as any)?.error || '場所の削除に失敗しました';
      setError(msg);
    }
  }, [refreshDataSilently]);

  // --- ヘッダー ---
  const MainHeader: React.FC = () => (
    <div className="p-4 flex justify-between items-center">
      <h1 className="text-2xl font-bold">
        {view === View.Traps && '罠設置情報'}
        {view === View.Captures && '捕獲ログ'}
        {view === View.Summary && `${new Date().getFullYear()}年サマリー`}
        {view === View.Locations && '場所管理'}
      </h1>
    </div>
  );

  // --- メインビュー切り替え ---
  const renderView = (): React.ReactNode => {
    if (error && !isLoading) {
      return (
        <div className="px-4 pb-4">
          <p className="text-red-400 text-sm whitespace-pre-line">{error}</p>
          <button
            onClick={loadData}
            className="mt-4 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors"
          >
            再読み込み
          </button>
        </div>
      );
    }

    switch (view) {
      case View.Traps:
        return (
          <TrapListScreen
            traps={traps}
            onSelectTrap={handleSelectTrap}
            onAddTrap={handleAddTrap}
            onManageLocations={() => setView(View.Locations)}
          />
        );
      case View.Captures:
        return <CaptureLogScreen captures={captures} onAddCapture={handleAddNewCapture} />;
      case View.Summary:
        return (
          <SummaryScreen
            captures={captures}
            traps={traps}
            settings={settings}
            onEditSettings={() => setShowSettingsModal(true)}
          />
        );
      case View.Locations:
        return (
          <LocationManagementScreen
            locations={locations}
            onAddLocation={handleAddLocation}
            onDeleteLocation={handleDeleteLocation}
            onBack={() => setView(View.Traps)}
          />
        );
      default:
        return (
          <TrapListScreen
            traps={traps}
            onSelectTrap={handleSelectTrap}
            onAddTrap={handleAddTrap}
            onManageLocations={() => setView(View.Locations)}
          />
        );
    }
  };

  // --- ローディング画面 ---
  if (isLoading && !traps.length && !captures.length && !locations.length) {
    return (
      <div className="min-h-[100dvh] w-full flex flex-col items-center justify-center font-sans max-w-md mx-auto bg-black text-white">
        <svg
          className="animate-spin -ml-1 mr-3 h-10 w-10 text-white"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
        <p className="mt-4 text-lg">データを読み込み中...</p>
      </div>
    );
  }

  // --- 通常画面 ---
  return (
    <div className="min-h-[100dvh] w-full flex flex-col font-sans max-w-md mx-auto bg-black text-white shadow-2xl">
      <main className="flex-1 overflow-y-auto pb-20">
        <MainHeader />
        {renderView()}
      </main>

      {selectedTrap && (
        <TrapDetailModal
          trap={selectedTrap}
          locations={locations}
          onClose={handleCloseDetail}
          onSave={handleSaveTrap}
          onStatusChangeToHit={handleStatusChangeToHit}
        />
      )}

      {showCaptureForm && (
        <CaptureFormModal
          onClose={handleCloseCaptureForm}
          onSave={handleSaveCapture}
          initialData={prefilledCapture}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onClose={() => setShowSettingsModal(false)}
          onSave={handleSaveSettings}
        />
      )}

      {view !== View.Locations && <BottomNav currentView={view} setView={setView} />}
    </div>
  );
};

export default App;