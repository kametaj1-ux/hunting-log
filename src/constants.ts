
import type { Settings } from './types';
import { TrapStatus, WeightClass, Sex, CaptureStatus } from './types';

export const TRAP_STATUS_OPTIONS: TrapStatus[] = [
  TrapStatus.Live,
  TrapStatus.Sleeping,
  TrapStatus.Hit,
  TrapStatus.Removed,
];

export const ACTIVE_TRAP_STATUSES: TrapStatus[] = [TrapStatus.Live, TrapStatus.Sleeping];
export const FINISHED_TRAP_STATUSES: TrapStatus[] = [TrapStatus.Hit, TrapStatus.Removed];

export const SEX_OPTIONS: Sex[] = [Sex.Male, Sex.Female, Sex.Unknown];

export const WEIGHT_CLASS_OPTIONS: WeightClass[] = [
  WeightClass.Juvenile,
  WeightClass.Under20,
  WeightClass.C20_30,
  WeightClass.C30_40,
  WeightClass.C40_50,
  WeightClass.C50_60,
  WeightClass.C60_70,
  WeightClass.C70_80,
  WeightClass.C80_90,
  WeightClass.Over90,
];

export const CAPTURE_STATUS_OPTIONS: CaptureStatus[] = [
  CaptureStatus.Transferred,
  CaptureStatus.SelfConsumed,
  CaptureStatus.Buried,
  CaptureStatus.Other,
];

export const DEFAULT_SETTINGS: Settings = {
  bountyPeriodJuvenile: 11000,
  bountyPeriodAdult: 18000,
  bountyOffPeriodJuvenile: 8000,
  bountyOffPeriodAdult: 16000,
  bountyDaiRegionAdultBonus: 3000,
  bountyDaiRegionJuvenileBonus: 1000,
  periodStartMonth: 3, // March
  periodStartDay: 15,
  periodEndMonth: 10, // October
  periodEndDay: 31,
  pricePerKg: 250,
  weightClassMap: {
    [WeightClass.Juvenile]: 10,
    [WeightClass.Under20]: 15,
    [WeightClass.C20_30]: 25,
    [WeightClass.C30_40]: 35,
    [WeightClass.C40_50]: 45,
    [WeightClass.C50_60]: 55,
    [WeightClass.C60_70]: 65,
    [WeightClass.C70_80]: 75,
    [WeightClass.C80_90]: 85,
    [WeightClass.Over90]: 95,
  },
};