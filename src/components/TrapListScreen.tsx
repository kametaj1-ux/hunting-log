import React, { useMemo, useState } from 'react';
import type { Trap } from '../types';
import { TrapStatus } from '../types';
import { ACTIVE_TRAP_STATUSES, FINISHED_TRAP_STATUSES } from '../constants';

interface TrapListScreenProps {
  traps: Trap[];
  onSelectTrap: (trap: Trap) => void;
  onAddTrap: () => void;
  onManageLocations: () => void;
}

const TrapStatusIndicator: React.FC<{ status: TrapStatus }> = ({ status }) => {
  const color = {
    [TrapStatus.Live]: 'bg-green-500',
    [TrapStatus.Sleeping]: 'bg-yellow-500',
    [TrapStatus.Hit]: 'bg-red-500',
    [TrapStatus.Removed]: 'bg-gray-500',
  }[status];
  return <span className={`px-2 py-1 text-xs font-semibold text-white rounded-full ${color}`}>{status}</span>;
};

const LOCATION_COLORS = [
  'border-red-500',
  'border-blue-500',
  'border-green-500',
  'border-yellow-500',
  'border-purple-500',
  'border-pink-500',
  'border-indigo-500',
  'border-teal-500',
  'border-orange-500',
];

const TrapCard: React.FC<{ trap: Trap; onClick: () => void; borderColorClass?: string }> = ({ trap, onClick, borderColorClass }) => {
  return (
    <div onClick={onClick} className={`bg-gray-800 p-4 rounded-lg shadow-md mb-3 active:bg-gray-700 transition-colors border-l-4 ${borderColorClass || 'border-transparent'}`}>
      <div className="flex justify-between items-center">
        <div className="flex-1">
          <p className="text-lg font-bold">罠番号: {trap.trapNumber}</p>
          <p className="text-sm text-gray-400">{trap.location}</p>
          <p className="text-xs text-gray-500 mt-1">設置日時: {new Date(trap.setupTime).toLocaleString('ja-JP')}</p>
        </div>
        <div className="flex flex-col items-end space-y-2">
            <TrapStatusIndicator status={trap.status} />
            {trap.sensorNumber && (
                <span className="px-2 py-1 text-xs font-semibold text-white rounded-full bg-cyan-600">
                    センサー: {trap.sensorNumber}
                </span>
            )}
        </div>
      </div>
    </div>
  );
};


const TrapListScreen: React.FC<TrapListScreenProps> = ({ traps, onSelectTrap, onAddTrap, onManageLocations }) => {
  const [showFinished, setShowFinished] = useState(false);
  
  const summary = useMemo(() => {
    return traps.reduce((acc, trap) => {
      acc[trap.status] = (acc[trap.status] || 0) + 1;
      return acc;
    }, {} as Record<TrapStatus, number>);
  }, [traps]);
  
  const locationColorMap = useMemo(() => {
    // FIX: Explicitly providing the generic type <string> to `new Set` ensures
    // that `uniqueLocations` is correctly inferred as `string[]`, resolving a
    // type error where `loc` was previously inferred as `unknown`.
    const uniqueLocations = [...new Set<string>(traps.map(t => t.location).filter(Boolean))];
    const map = new Map<string, string>();
    uniqueLocations.forEach((loc, index) => {
      map.set(loc, LOCATION_COLORS[index % LOCATION_COLORS.length]);
    });
    return map;
  }, [traps]);

  const activeTraps = useMemo(() => traps.filter(t => ACTIVE_TRAP_STATUSES.includes(t.status)), [traps]);
  const finishedTraps = useMemo(() => traps.filter(t => FINISHED_TRAP_STATUSES.includes(t.status)), [traps]);

  return (
    <div className="px-4">
      <div className="flex justify-end items-center mb-4 space-x-2">
        <button onClick={onManageLocations} className="bg-gray-600 hover:bg-gray-700 text-white font-bold py-2 px-3 rounded-lg transition-colors text-sm">
            場所管理
        </button>
        <button onClick={onAddTrap} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-3 rounded-lg transition-colors text-sm">
            新規追加
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 text-center mb-6">
        <div className="bg-green-600/20 p-3 rounded-lg"><p className="text-xl font-bold">{summary[TrapStatus.Live] || 0}</p><p className="text-xs">稼働中</p></div>
        <div className="bg-yellow-500/20 p-3 rounded-lg"><p className="text-xl font-bold">{summary[TrapStatus.Sleeping] || 0}</p><p className="text-xs">休眠中</p></div>
      </div>

      <h2 className="text-xl font-semibold mb-3">稼働中・休眠中の罠</h2>
      {activeTraps.length > 0 ? (
        activeTraps.map(trap => <TrapCard key={trap.id} trap={trap} onClick={() => onSelectTrap(trap)} borderColorClass={locationColorMap.get(trap.location)} />)
      ) : (
        <p className="text-gray-500 text-center py-4">アクティブな罠はありません。</p>
      )}

      <div className="mt-6">
        <button onClick={() => setShowFinished(!showFinished)} className="w-full text-left text-blue-400 font-semibold py-2">
          {showFinished ? '完了した罠を隠す' : '完了した罠を表示'}
        </button>
        {showFinished && (
          <div className="mt-3">
            <h2 className="text-xl font-semibold mb-3">完了した罠 (捕獲・撤去)</h2>
            {finishedTraps.length > 0 ? (
              finishedTraps.map(trap => <TrapCard key={trap.id} trap={trap} onClick={() => onSelectTrap(trap)} borderColorClass={locationColorMap.get(trap.location)} />)
            ) : (
              <p className="text-gray-500 text-center py-4">完了した罠はありません。</p>
            )}
          </div>
        )}
      </div>

    </div>
  );
};

export default TrapListScreen;