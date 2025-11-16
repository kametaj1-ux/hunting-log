// src/types.ts

// ---------- 画面タブ種別 ----------
export const View = {
  Traps: 'traps',
  Captures: 'captures',
  Summary: 'summary',
  Locations: 'locations',
} as const;

export type View = (typeof View)[keyof typeof View];

// ---------- 罠ステータス ----------
export const TrapStatus = {
  Live: '稼働中',
  Sleeping: '休眠中',
  Hit: '捕獲',
  Removed: '撤去',
} as const;

export type TrapStatus = (typeof TrapStatus)[keyof typeof TrapStatus];

// ---------- 場所 ----------
export interface Location {
  id: string;
  name: string;
}

// ---------- 罠 ----------
export interface Trap {
  id: string;
  trapNumber: string;
  trapSettingStatus: string;
  sensorNumber?: string;
  location: string;
  setupTime: string;
  status: TrapStatus;
  isDaiRegion?: boolean;

    // 追加
  latitude?: number | null;
  longitude?: number | null;
}

// ---------- 性別 ----------
export const Sex = {
  Male: 'オス',
  Female: 'メス',
  Unknown: '不明',
} as const;

export type Sex = (typeof Sex)[keyof typeof Sex];

// ---------- 体重クラス ----------
export const WeightClass = {
  Juvenile: '幼獣',
  Under20: '〜20kg',
  C20_30: '20-30kg',
  C30_40: '30-40kg',
  C40_50: '40-50kg',
  C50_60: '50-60kg',
  C60_70: '60-70kg',
  C70_80: '70-80kg',
  C80_90: '80-90kg',
  Over90: '90kg〜',
} as const;

export type WeightClass = (typeof WeightClass)[keyof typeof WeightClass];

// ---------- 捕獲後ステータス ----------
export const CaptureStatus = {
  Transferred: '搬入',
  SelfConsumed: '自家消費',
  Buried: '埋設',
  Other: 'その他',
} as const;

export type CaptureStatus = (typeof CaptureStatus)[keyof typeof CaptureStatus];

// ---------- 捕獲ログ ----------
export interface CaptureLog {
  id: string;
  trapId?: string;
  trapNumber?: string;
  captureTime: string;
  location: string;
  sex: Sex;
  weight: WeightClass;
  captureStatus: CaptureStatus;
  remarks?: string;
}

// ---------- 設定 ----------
export type WeightClassMap = { [key in WeightClass]: number };

export interface Settings {
  bountyPeriodJuvenile: number;
  bountyPeriodAdult: number;
  bountyOffPeriodJuvenile: number;
  bountyOffPeriodAdult: number;
  bountyDaiRegionAdultBonus: number;
  bountyDaiRegionJuvenileBonus: number;
  periodStartMonth: number;
  periodStartDay: number;
  periodEndMonth: number;
  periodEndDay: number;
  pricePerKg: number;
  weightClassMap: WeightClassMap;
}