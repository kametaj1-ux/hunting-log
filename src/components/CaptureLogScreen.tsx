
import React from 'react';
import type { CaptureLog } from '../types';

interface CaptureLogScreenProps {
  captures: CaptureLog[];
  onAddCapture: () => void;
}

const CaptureCard: React.FC<{ capture: CaptureLog }> = ({ capture }) => (
  <div className="bg-gray-800 p-4 rounded-lg shadow-md mb-3">
    <div className="flex justify-between items-start">
      <div>
        <p className="text-lg font-bold">{capture.location}</p>
        <p className="text-sm text-gray-400">{new Date(capture.captureTime).toLocaleDateString('ja-JP')}</p>
      </div>
      <div className="text-right">
        <p className="font-semibold">{capture.sex}</p>
        <p className="text-sm text-gray-300">{capture.weight}</p>
      </div>
    </div>
    <div className="mt-2 pt-2 border-t border-gray-700">
      <p className="text-xs text-gray-400">ステータス: {capture.captureStatus}</p>
      {capture.remarks && <p className="text-xs text-gray-400 mt-1">備考: {capture.remarks}</p>}
    </div>
  </div>
);

const CaptureLogScreen: React.FC<CaptureLogScreenProps> = ({ captures, onAddCapture }) => {
  const sortedCaptures = [...captures].sort((a, b) => new Date(b.captureTime).getTime() - new Date(a.captureTime).getTime());

  return (
    <div className="px-4">
       <div className="flex justify-end items-center mb-4">
        <button onClick={onAddCapture} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded-lg transition-colors">
          新規追加
        </button>
      </div>
      {sortedCaptures.length > 0 ? (
        sortedCaptures.map(capture => <CaptureCard key={capture.id} capture={capture} />)
      ) : (
        <p className="text-gray-500 text-center py-8">捕獲記録はまだありません。</p>
      )}
    </div>
  );
};

export default CaptureLogScreen;