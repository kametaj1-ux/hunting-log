
import React, { useState, useEffect } from 'react';
import type { Settings, WeightClass, WeightClassMap } from '../types';
import { WEIGHT_CLASS_OPTIONS } from '../constants';

interface SettingsModalProps {
  settings: Settings;
  onClose: () => void;
  onSave: (settings: Settings) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onClose, onSave }) => {
  const [formData, setFormData] = useState<Settings>(settings);

  useEffect(() => {
    document.body.classList.add('overflow-hidden');
    return () => {
      document.body.classList.remove('overflow-hidden');
    };
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'number' ? parseFloat(value) || 0 : value }));
  };

  const handleWeightMapChange = (weightClass: WeightClass, value: string) => {
    const newWeightMap: WeightClassMap = {
      ...formData.weightClassMap,
      [weightClass]: parseFloat(value) || 0,
    };
    setFormData(prev => ({ ...prev, weightClassMap: newWeightMap }));
  };
  
  const handleSave = () => {
    onSave(formData);
  };

  const InputField: React.FC<{label: string, name: keyof Settings, type?: string, className?: string}> = ({label, name, type = 'number', className}) => (
     <div className={className}>
      <label className="text-sm font-medium text-gray-400">{label}</label>
      <input 
        type={type} 
        name={name} 
        value={formData[name] as any}
        onChange={handleChange} 
        className="w-full bg-gray-700 text-white rounded-md p-2 mt-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  )

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg shadow-xl w-full max-w-md max-h-full flex flex-col">
        <div className="p-6 overflow-y-auto">
          <h2 className="text-2xl font-bold mb-6">計算設定の編集</h2>
          
          <div className="space-y-6">
            {/* Bounty Settings */}
            <section className="space-y-4 p-4 bg-gray-900/50 rounded-lg">
                <h3 className="text-lg font-semibold text-blue-300">報奨金設定</h3>
                <div className="grid grid-cols-2 gap-4">
                    <InputField label="駆除期間中 (幼獣)" name="bountyPeriodJuvenile" />
                    <InputField label="駆除期間中 (成獣)" name="bountyPeriodAdult" />
                    <InputField label="期間外 (幼獣)" name="bountyOffPeriodJuvenile" />
                    <InputField label="期間外 (成獣)" name="bountyOffPeriodAdult" />
                </div>
                 <div className="grid grid-cols-2 gap-4">
                    <InputField label="台地域ボーナス (幼獣)" name="bountyDaiRegionJuvenileBonus" />
                    <InputField label="台地域ボーナス (成獣)" name="bountyDaiRegionAdultBonus" />
                 </div>
                 <div>
                    <label className="text-sm font-medium text-gray-400">駆除期間</label>
                    <div className="grid grid-cols-2 gap-4 mt-1">
                        <div className="flex items-center gap-2">
                            <InputField label="開始月" name="periodStartMonth" />
                            <InputField label="日" name="periodStartDay" />
                        </div>
                         <div className="flex items-center gap-2">
                            <InputField label="終了月" name="periodEndMonth" />
                            <InputField label="日" name="periodEndDay" />
                        </div>
                    </div>
                 </div>
            </section>
            
            {/* Transferred Price Settings */}
            <section className="space-y-4 p-4 bg-gray-900/50 rounded-lg">
                <h3 className="text-lg font-semibold text-purple-300">搬入金概算設定</h3>
                <InputField label="単価 (円/kg)" name="pricePerKg" />
                <div>
                    <label className="text-sm font-medium text-gray-400">各クラスの推定重量 (kg)</label>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 mt-2">
                        {WEIGHT_CLASS_OPTIONS.map(wc => (
                            <div key={wc} className="flex items-center justify-between">
                                <label className="text-xs text-gray-300">{wc}</label>
                                <input 
                                    type="number"
                                    value={formData.weightClassMap[wc]}
                                    onChange={(e) => handleWeightMapChange(wc, e.target.value)}
                                    className="w-20 bg-gray-700 text-white rounded-md p-1 text-sm text-right focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </section>
          </div>
        </div>
        
        <div className="bg-gray-900 mt-auto px-6 py-4 flex justify-end space-x-3">
          <button onClick={onClose} className="px-4 py-2 rounded-md text-white bg-gray-600 hover:bg-gray-500 transition-colors">キャンセル</button>
          <button onClick={handleSave} className="px-4 py-2 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors">保存</button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;