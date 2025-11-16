// src/App.tsx
import React, { useState, useCallback, useEffect } from 'react';
// 型だけ import
import type { Trap, CaptureLog, Location, Settings } from './types';
// enum は実行時に使うので通常 import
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

const App: React.FC = () => {
  const [view, setView] = useState<View>(View.Traps);
  const [traps, setTraps] = useState<Trap[]>([]);
  const [captures, setCaptures] = useState<CaptureLog[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedTrap, setSelectedTrap] = useState<Trap | null>(null);
  const [showCaptureForm, setShowCaptureForm] = useState(false);
  const [prefilledCapture, setPrefilledCapture] = useState<Partial<CaptureLog> | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // --- データ読み込み（GAS 経由） ---
  const loadData = useCallback(async () => {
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
    } catch (err: any) {
      console.error('Failed to load data', err);
      const msg =
        err?.message ||
        err?.error ||
        'データの読み込みに失敗しました。（ネットワーク・GASのURL・API_KEY を確認してください）';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 初回マウント時にデータ読み込み
  useEffect(() => {
    loadData();
  }, [loadData]);

  // --- 罠の選択・編集 ---
  const handleSelectTrap = useCallback((trap: Trap) => {
    setSelectedTrap(trap);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setSelectedTrap(null);
  }, []);

  const handleAddTrap = useCallback(() => {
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

  // --- 罠の保存（楽観的更新＋バックグラウンド同期） ---
  const handleSaveTrap = useCallback(
    (trapToSave: Trap) => {
      const dataToSave: Trap = {
        ...trapToSave,
        id: trapToSave.id || crypto.randomUUID(),
      };

      // 1) 先にフロント側一覧を更新（瞬時に反映）
      setTraps((prev) => {
        const index = prev.findIndex((t) => t.id === dataToSave.id);
        if (index === -1) {
          return [...prev, dataToSave];
        }
        const next = [...prev];
        next[index] = dataToSave;
        return next;
      });

      // 2) モーダルをすぐ閉じる
      handleCloseDetail();

      // 3) 保存＆再同期はバックグラウンドで実行
      (async () => {
        try {
          await api.saveTrap(dataToSave);
          await loadData();
        } catch (err) {
          console.error('Failed to save trap', err);
          setError((prev) => prev ?? '罠情報の保存に失敗しました。（ネットワークやGASの設定を確認してください）');
        }
      })();
    },
    [handleCloseDetail, loadData]
  );

  // --- ステータス Hit → 捕獲フォーム起動（楽観的更新） ---
  const handleStatusChangeToHit = useCallback(
    (trap: Trap) => {
      const updatedTrap: Trap = { ...trap, status: TrapStatus.Hit };

      // 1) 一覧を即時更新
      setTraps((prev) => {
        const index = prev.findIndex((t) => t.id === updatedTrap.id);
        if (index === -1) {
          return [...prev, updatedTrap];
        }
        const next = [...prev];
        next[index] = updatedTrap;
        return next;
      });

      // 2) 捕獲フォームをすぐ開く
      const now = new Date();
      setPrefilledCapture({
        trapId: updatedTrap.id,
        trapNumber: updatedTrap.trapNumber,
        location: updatedTrap.location,
        captureTime: now.toISOString(),
      });
      setShowCaptureForm(true);

      // 3) 詳細モーダルを閉じる
      handleCloseDetail();

      // 4) バックグラウンドで保存＆再同期
      (async () => {
        try {
          await api.saveTrap(updatedTrap);
          await loadData();
        } catch (err) {
          console.error('Failed to update trap status', err);
          setError((prev) => prev ?? '罠ステータスの更新に失敗しました。');
        }
      })();
    },
    [handleCloseDetail, loadData]
  );

  // --- 捕獲ログ ---
  const handleAddNewCapture = useCallback(() => {
    setPrefilledCapture({});
    setShowCaptureForm(true);
  }, []);

  const handleSaveCapture = useCallback(
    (captureToSave: CaptureLog) => {
      // 1) 一覧を即時更新
      setCaptures((prev) => {
        const index = prev.findIndex((c) => c.id === captureToSave.id);
        if (index === -1) {
          return [...prev, captureToSave];
        }
        const next = [...prev];
        next[index] = captureToSave;
        return next;
      });

      // 2) モーダルをすぐ閉じる
      setShowCaptureForm(false);
      setPrefilledCapture(null);

      // 3) バックグラウンドで保存＆再同期
      (async () => {
        try {
          await api.saveCapture(captureToSave);
          await loadData();
        } catch (err) {
          console.error('Failed to save capture', err);
          setError((prev) => prev ?? '捕獲ログの保存に失敗しました。');
        }
      })();
    },
    [loadData]
  );

  const handleCloseCaptureForm = useCallback(() => {
    setShowCaptureForm(false);
    setPrefilledCapture(null);
  }, []);

  // --- 設定 ---
  const handleSaveSettings = useCallback(
    async (newSettings: Settings) => {
      const saved = await api.saveSettings(newSettings);
      setSettings(saved);
      setShowSettingsModal(false);
    },
    []
  );

  // --- 場所管理 ---
  const handleAddLocation = async (name: string) => {
    await api.addLocation(name);
    await loadData();
  };

  const handleDeleteLocation = async (id: string) => {
    if (window.confirm('この場所を削除してもよろしいですか？関連する罠の情報は削除されません。')) {
      await api.deleteLocation(id);
      await loadData();
    }
  };

  // --- ヘッダー表示 ---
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
  const renderView = () => {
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
        return (
          <CaptureLogScreen
            captures={captures}
            onAddCapture={handleAddNewCapture}
          />
        );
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

  // --- 初回だけフルスクリーンのローディング ---
  if (isLoading && !traps.length && !captures.length && !locations.length) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center font-sans max-w-md mx-auto bg-black text-white">
        <svg
          className="animate-spin -ml-1 mr-3 h-10 w-10 text-white"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          ></circle>
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042
             1.135 5.824 3 7.938l3-2.647z"
          ></path>
        </svg>
        <p className="mt-4 text-lg">データを読み込み中...</p>
      </div>
    );
  }

  // --- 通常画面 ---
  return (
    <div className="h-screen w-screen flex flex-col font-sans max-w-md mx-auto bg-black text-white shadow-2xl">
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

      {view !== View.Locations && (
        <BottomNav currentView={view} setView={setView} />
      )}
    </div>
  );
};

export default App;