
import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { CaptureLog, Settings, Trap } from '../types';
import { WeightClass, CaptureStatus } from '../types';

interface SummaryScreenProps {
  captures: CaptureLog[];
  traps: Trap[];
  settings: Settings;
  onEditSettings: () => void;
}

const SummaryScreen: React.FC<SummaryScreenProps> = ({ captures, traps, settings, onEditSettings }) => {
  const currentYear = new Date().getFullYear();

  const yearlyData = useMemo(() => {
    const yearlyCaptures = captures.filter(c => new Date(c.captureTime).getFullYear() === currentYear);
    
    const total = yearlyCaptures.length;
    const juveniles = yearlyCaptures.filter(c => c.weight === WeightClass.Juvenile).length;
    
    let totalBounty = 0;
    let transferredBounty = 0;

    const isWithinPeriod = (date: Date) => {
      const year = date.getFullYear();
      // Month is 0-indexed in JS Date, so subtract 1
      const startDate = new Date(year, settings.periodStartMonth - 1, settings.periodStartDay);
      const endDate = new Date(year, settings.periodEndMonth - 1, settings.periodEndDay, 23, 59, 59);
      return date >= startDate && date <= endDate;
    };

    yearlyCaptures.forEach(c => {
      const captureDate = new Date(c.captureTime);
      let bounty = 0;

      if (isWithinPeriod(captureDate)) {
        bounty = (c.weight === WeightClass.Juvenile) ? settings.bountyPeriodJuvenile : settings.bountyPeriodAdult;
      } else {
        bounty = (c.weight === WeightClass.Juvenile) ? settings.bountyOffPeriodJuvenile : settings.bountyOffPeriodAdult;
      }
      
      const trap = c.trapId ? traps.find(t => t.id === c.trapId) : null;
      if (trap?.isDaiRegion) {
        if (c.weight === WeightClass.Juvenile) {
          bounty += settings.bountyDaiRegionJuvenileBonus;
        } else {
          bounty += settings.bountyDaiRegionAdultBonus;
        }
      }
      
      totalBounty += bounty;

      if (c.captureStatus === CaptureStatus.Transferred) {
        transferredBounty += (settings.weightClassMap[c.weight] || 0) * settings.pricePerKg;
      }
    });

    return { total, juveniles, totalBounty, transferredBounty };
  }, [captures, traps, currentYear, settings]);

  const monthlyData = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, i) => ({
      name: `${i + 1}月`,
      count: 0,
    }));
    
    captures
      .filter(c => new Date(c.captureTime).getFullYear() === currentYear)
      .forEach(c => {
        const month = new Date(c.captureTime).getMonth();
        months[month].count++;
      });
      
    return months;
  }, [captures, currentYear]);

  const StatCard: React.FC<{ title: string; value: string; colorClass: string; onClick?: () => void }> = ({ title, value, colorClass, onClick }) => {
    const baseClasses = `p-4 rounded-lg shadow-lg w-full h-full flex flex-col justify-center ${colorClass}`;
    const buttonClasses = `${baseClasses} active:scale-95 transition-transform`;
    
    if (onClick) {
        return (
            <button onClick={onClick} className={buttonClasses}>
                <p className="text-sm text-white/80">{title}</p>
                <p className="text-3xl font-bold">{value}</p>
            </button>
        )
    }
    return (
        <div className={baseClasses}>
            <p className="text-sm text-white/80">{title}</p>
            <p className="text-3xl font-bold">{value}</p>
        </div>
    )
  };

  return (
    <div className="px-4">
      <div className="grid grid-cols-2 gap-4 mb-6">
        <StatCard title="年間捕獲数" value={`${yearlyData.total} 頭`} colorClass="bg-blue-600" />
        <StatCard title="幼獣捕獲数" value={`${yearlyData.juveniles} 頭`} colorClass="bg-teal-600" />
        <StatCard title="報奨金 合計" value={`¥${yearlyData.totalBounty.toLocaleString()}`} colorClass="bg-indigo-600" onClick={onEditSettings}/>
        <StatCard title="搬入金 概算" value={`¥${yearlyData.transferredBounty.toLocaleString()}`} colorClass="bg-purple-600" onClick={onEditSettings}/>
      </div>

      <div className="bg-gray-800 p-4 rounded-lg">
        <h2 className="text-xl font-semibold mb-4">月間捕獲数</h2>
        <div style={{ width: '100%', height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={monthlyData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#4A5568" />
              <XAxis dataKey="name" tick={{ fill: '#A0AEC0' }} />
              <YAxis allowDecimals={false} tick={{ fill: '#A0AEC0' }} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1A202C', border: '1px solid #4A5568' }}
                labelStyle={{ color: '#E2E8F0' }}
              />
              <Bar dataKey="count" name="捕獲数">
                {monthlyData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.count > 0 ? "#4299E1" : "#4A5568"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default SummaryScreen;