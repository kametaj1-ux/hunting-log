import React, { useState, useEffect, useCallback } from 'react';
import type { CaptureLog } from '../types';
import { CaptureStatus } from '../types';
import { SEX_OPTIONS, WEIGHT_CLASS_OPTIONS, CAPTURE_STATUS_OPTIONS } from '../constants';

interface CaptureFormModalProps {
  onClose: () => void;
  onSave: (capture: CaptureLog) => void;
  initialData?: Partial<CaptureLog> | null;
}

const CaptureFormModal: React.FC<CaptureFormModalProps> = ({ onClose, onSave, initialData }) => {
  const [formData, setFormData] = useState<Partial<CaptureLog>>(() => ({
    ...initialData,
    captureTime: initialData?.captureTime || new Date().toISOString(),
  }));
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    document.body.classList.add('overflow-hidden');
    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = useCallback(() => {
    if (isSaving) return; // 連打防止

    // Basic validation
    if (
      !formData.captureTime ||
      !formData.location ||
      !formData.sex ||
      !formData.weight ||
      !formData.captureStatus
    ) {
      alert('必須項目を全て入力してください。');
      return;
    }

    const dataToSave: CaptureLog = {
      id: formData.id || crypto.randomUUID(),
      captureTime: formData.captureTime,
      location: formData.location,
      sex: formData.sex,
      weight: formData.weight,
      captureStatus: formData.captureStatus,
      remarks: formData.remarks,
      trapId: formData.trapId,
      trapNumber: formData.trapNumber,
    };

    // ここで即閉じてUIを止めない（同期は親でバックグラウンド）
    setIsSaving(true);
    onClose();

    try {
      onSave(dataToSave);
    } finally {
      // 親側が完了してもこの画面は閉じているので、念のため解除
      setTimeout(() => setIsSaving(false), 0);
    }
  }, [formData, isSaving, onClose, onSave]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg shadow-xl w-full max-w-md max-h-full flex flex-col">
        <div className="p-6 overflow-y-auto">
          <h2 className="text-2xl font-bold mb-6">捕獲ログ登録</h2>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-400">捕獲日</label>
              <input
                type="date"
                name="captureTime"
                value={
                  formData.captureTime
                    ? new Date(formData.captureTime).toISOString().slice(0, 10)
                    : ''
                }
                onChange={handleChange}
                className="w-full bg-gray-700 text-white rounded-md p-2 mt-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-400">捕獲場所</label>
              <input
                type="text"
                name="location"
                value={formData.location || ''}
                onChange={handleChange}
                className="w-full bg-gray-700 text-white rounded-md p-2 mt-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {formData.trapNumber && (
              <div>
                <label className="text-sm font-medium text-gray-400">関連する罠番号</label>
                <p className="text-white mt-1 p-2 bg-gray-700 rounded-md">
                  {formData.trapNumber}
                </p>
              </div>
            )}
            <div>
              <label className="text-sm font-medium text-gray-400">性別</label>
              <div className="flex space-x-2 mt-1">
                {SEX_OPTIONS.map(sex => (
                  <button
                    key={sex}
                    type="button"
                    onClick={() => setFormData(p => ({ ...p, sex }))}
                    className={`flex-1 py-2 rounded-md transition-colors text-sm ${
                      formData.sex === sex
                        ? 'bg-blue-600 font-bold'
                        : 'bg-gray-700 hover:bg-gray-600'
                    }`}
                  >
                    {sex}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-400">重量</label>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-1">
                {WEIGHT_CLASS_OPTIONS.map(weight => (
                  <button
                    key={weight}
                    type="button"
                    onClick={() => setFormData(p => ({ ...p, weight }))}
                    className={`py-2 px-1 rounded-md transition-colors text-xs ${
                      formData.weight === weight
                        ? 'bg-blue-600 font-bold'
                        : 'bg-gray-700 hover:bg-gray-600'
                    }`}
                  >
                    {weight}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-gray-400">捕獲後ステータス</label>
              <div className="grid grid-cols-2 gap-2 mt-1">
                {CAPTURE_STATUS_OPTIONS.map(status => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setFormData(p => ({ ...p, captureStatus: status }))}
                    className={`py-2 px-3 rounded-md transition-colors text-sm ${
                      formData.captureStatus === status
                        ? 'bg-blue-600 font-bold'
                        : 'bg-gray-700 hover:bg-gray-600'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
            {formData.captureStatus === CaptureStatus.Other && (
              <div>
                <label className="text-sm font-medium text-gray-400">備考</label>
                <textarea
                  name="remarks"
                  value={formData.remarks || ''}
                  onChange={handleChange}
                  rows={3}
                  className="w-full bg-gray-700 text-white rounded-md p-2 mt-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}
          </div>
        </div>

        <div className="bg-gray-900 mt-auto px-6 py-4 flex justify-end space-x-3">
          <button
            onClick={onClose}
            disabled={isSaving}
            className={`px-4 py-2 rounded-md text-white transition-colors ${isSaving ? 'bg-gray-700 cursor-not-allowed opacity-60' : 'bg-gray-600 hover:bg-gray-500'}`}
          >
            キャンセル
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className={`px-4 py-2 rounded-md text-white transition-colors ${isSaving ? 'bg-blue-800 cursor-not-allowed opacity-70' : 'bg-blue-600 hover:bg-blue-700'}`}
          >
            {isSaving ? '保存中…' : '登録'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CaptureFormModal;