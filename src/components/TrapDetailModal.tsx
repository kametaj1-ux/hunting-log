// src/components/TrapDetailModal.tsx
import React, { useState, useEffect } from 'react';
import type { Trap, Location } from '../types';
import { TrapStatus } from '../types';
import { TRAP_STATUS_OPTIONS } from '../constants';
import MapPinModal from './MapPinModal';

interface TrapDetailModalProps {
  trap: Trap;
  locations: Location[];
  onClose: () => void;
  onSave: (trap: Trap) => void;
  onStatusChangeToHit: (trap: Trap) => void;
}

const TrapDetailModal: React.FC<TrapDetailModalProps> = ({
  trap,
  locations,
  onClose,
  onSave,
  onStatusChangeToHit,
}) => {
  // 罠データ（台地域フラグを補完）
  const [formData, setFormData] = useState<Trap>({
    ...trap,
    isDaiRegion: trap.isDaiRegion ?? false,
  });

  // 地図モーダルの開閉
  const [isMapOpen, setIsMapOpen] = useState(false);
  const isNew = !trap.id;

  // trap が切り替わったときにフォームを更新
  useEffect(() => {
    setFormData({
      ...trap,
      isDaiRegion: trap.isDaiRegion ?? false,
    });
  }, [trap]);

  // モーダル表示中は body スクロール禁止
  useEffect(() => {
    document.body.classList.add('overflow-hidden');
    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, []);

  // テキスト入力の共通ハンドラ
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  // 場所ボタンを押したとき
  const handleLocationSelect = (locationName: string) => {
    setFormData((prev) => ({ ...prev, location: locationName }));
  };

  // 地図モーダルを開く
  const handleOpenMap = () => {
    setIsMapOpen(true);
  };

  // 地図モーダルを閉じる
  const handleCloseMap = () => {
    setIsMapOpen(false);
  };

  // 地図で位置決定したときに呼ばれる
  const handleMapConfirm = (lat: number, lng: number) => {
    setFormData((prev) => ({
      ...prev,
      latitude: lat,
      longitude: lng,
    }));
    setIsMapOpen(false);
  };

  // 保存ボタン
  const handleSave = () => {
    if (!formData.trapNumber || !formData.location) {
      alert('罠番号と場所は必須です。');
      return;
    }

    const dataToSave: Trap = {
      ...formData,
      id: formData.id || crypto.randomUUID(),
      setupTime: isNew ? new Date().toISOString() : formData.setupTime,
      status: formData.status || TrapStatus.Live,
    };

    // ステータスが Hit に変わったときは捕獲フォームを開くフローへ
    if (formData.status === TrapStatus.Hit && trap.status !== TrapStatus.Hit) {
      onStatusChangeToHit(dataToSave);
    } else {
      onSave(dataToSave);
    }
  };

  return (
    <>
      {/* 罠詳細モーダル */}
      <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
        <div className="bg-gray-800 rounded-lg shadow-xl w-full max-w-md max-h-full overflow-y-auto">
          <div className="p-6">
            <h2 className="text-2xl font-bold mb-6">
              {isNew ? '新規罠登録' : '罠情報詳細'}
            </h2>

            <div className="space-y-4">
              {/* 罠番号 */}
              <div>
                <label className="text-sm font-medium text-gray-400">
                  罠番号
                </label>
                <input
                  type="text"
                  name="trapNumber"
                  value={formData.trapNumber || ''}
                  onChange={handleChange}
                  readOnly={!isNew}
                  className={`w-full bg-gray-700 text-white rounded-md p-2 mt-1 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    !isNew ? 'bg-gray-600 cursor-not-allowed' : ''
                  }`}
                />
              </div>

              {/* 場所（ボタン選択）＋ 地図で位置設定 */}
              <div>
                <label className="text-sm font-medium text-gray-400">
                  場所
                </label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {locations.map((loc) => (
                    <button
                      key={loc.id}
                      onClick={() => handleLocationSelect(loc.name)}
                      className={`py-2 px-3 rounded-md transition-colors text-sm ${
                        formData.location === loc.name
                          ? 'bg-blue-600 font-bold'
                          : 'bg-gray-700 hover:bg-gray-600'
                      }`}
                    >
                      {loc.name}
                    </button>
                  ))}
                </div>
                {locations.length === 0 && (
                  <p className="text-sm text-gray-500 mt-2">
                    場所が登録されていません。「場所管理」画面から追加してください。
                  </p>
                )}

                {/* 地図で位置を設定するボタン（任意） */}
                <div className="mt-3">
                  <button
                    type="button"
                    onClick={handleOpenMap}
                    className="text-xs px-3 py-1 rounded bg-gray-700 hover:bg-gray-600"
                  >
                    地図で位置を設定
                  </button>
                  {(formData.latitude != null ||
                    formData.longitude != null) && (
                    <p className="text-xs text-gray-400 mt-1">
                      緯度: {formData.latitude?.toFixed(5)} / 経度:{' '}
                      {formData.longitude?.toFixed(5)}
                    </p>
                  )}
                </div>
              </div>

              {/* 台地域 */}
              <div>
                <label className="text-sm font-medium text-gray-400">
                  台地域
                </label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <button
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, isDaiRegion: true }))
                    }
                    className={`py-2 px-3 rounded-md transition-colors text-sm ${
                      formData.isDaiRegion === true
                        ? 'bg-blue-600 font-bold'
                        : 'bg-gray-700 hover:bg-gray-600'
                    }`}
                  >
                    YES
                  </button>
                  <button
                    onClick={() =>
                      setFormData((prev) => ({ ...prev, isDaiRegion: false }))
                    }
                    className={`py-2 px-3 rounded-md transition-colors text-sm ${
                      formData.isDaiRegion === false
                        ? 'bg-blue-600 font-bold'
                        : 'bg-gray-700 hover:bg-gray-600'
                    }`}
                  >
                    NO
                  </button>
                </div>
              </div>

              {/* ステータス */}
              <div>
                <label className="text-sm font-medium text-gray-400">
                  ステータス
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                  {TRAP_STATUS_OPTIONS.map((status) => (
                    <button
                      key={status}
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, status }))
                      }
                      className={`py-2 px-3 rounded-md transition-colors text-sm ${
                        formData.status === status
                          ? 'bg-blue-600 font-bold'
                          : 'bg-gray-700 hover:bg-gray-600'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {/* センサー番号 */}
              <div>
                <label className="text-sm font-medium text-gray-400">
                  センサー番号 (任意)
                </label>
                <input
                  type="text"
                  name="sensorNumber"
                  value={formData.sensorNumber || ''}
                  onChange={handleChange}
                  className="w-full bg-gray-700 text-white rounded-md p-2 mt-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* 設置状況 */}
              <div>
                <label className="text-sm font-medium text-gray-400">
                  設置状況 (任意)
                </label>
                <input
                  type="text"
                  name="trapSettingStatus"
                  value={formData.trapSettingStatus || ''}
                  onChange={handleChange}
                  className="w-full bg-gray-700 text-white rounded-md p-2 mt-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* 設置日時（既存のみ表示） */}
              {!isNew && formData.setupTime && (
                <div>
                  <label className="text-sm font-medium text-gray-400">
                    設置日時
                  </label>
                  <p className="text-white mt-1">
                    {new Date(formData.setupTime).toLocaleString('ja-JP')}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="bg-gray-900 px-6 py-4 flex justify-end space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-md text-white bg-gray-600 hover:bg-gray-500 transition-colors"
            >
              キャンセル
            </button>
            <button
              onClick={handleSave}
              className="px-4 py-2 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
            >
              {isNew ? '登録' : '保存'}
            </button>
          </div>
        </div>
      </div>

      {/* 地図モーダル：ボタンを押したときだけ表示 */}
      {isMapOpen && (
        <MapPinModal
          initialLatitude={
            typeof formData.latitude === 'number'
              ? formData.latitude
              : undefined
          }
          initialLongitude={
            typeof formData.longitude === 'number'
              ? formData.longitude
              : undefined
          }
          onConfirm={handleMapConfirm}
          onClose={handleCloseMap}
        />
      )}
    </>
  );
};

export default TrapDetailModal;