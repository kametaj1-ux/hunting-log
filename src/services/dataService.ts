// src/services/dataService.ts
import type { Trap, CaptureLog, Location, Settings } from '../types';
import { DEFAULT_SETTINGS } from '../constants';

// .env.local に設定した値を使う
// VITE_APP_ENDPOINT = Apps Script の Web アプリ URL
// VITE_APP_API_KEY  = スクリプトプロパティに入れた API_KEY
const API_URL = import.meta.env.VITE_APP_ENDPOINT;
const API_KEY = import.meta.env.VITE_APP_API_KEY;

type ApiBaseResponse = {
  ok: boolean;
  error?: string;
};

// 共通の呼び出しヘルパー
async function callApi<T>(
  action: string,
  data?: unknown
): Promise<T> {
  if (!API_URL) {
    throw new Error('API_URL(VITE_APP_ENDPOINT) が設定されていません');
  }
  if (!API_KEY) {
    throw new Error('API_KEY(VITE_APP_API_KEY) が設定されていません');
  }

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      // CORS プリフライトを避けるため text/plain
      'Content-Type': 'text/plain',
    },
    body: JSON.stringify({
      action,
      apiKey: API_KEY,
      data,
    }),
  });

  const json = (await res.json()) as ApiBaseResponse & T;

  if (!json.ok) {
    throw new Error(json.error || `API error: ${action}`);
  }

  return json;
}

// ここからが質問にあった関数群
// すべて callApi を通じて GAS(Code.gs) の action に対応

export async function getTraps(): Promise<Trap[]> {
  const res = await callApi<{ traps: Trap[] }>('getTraps');
  return res.traps;
}

export async function saveTrap(trap: Trap): Promise<Trap> {
  const res = await callApi<{ trap: Trap }>('saveTrap', { trap });
  return res.trap;
}

export async function getCaptures(): Promise<CaptureLog[]> {
  const res = await callApi<{ captures: CaptureLog[] }>('getCaptures');
  return res.captures;
}

export async function saveCapture(capture: CaptureLog): Promise<CaptureLog> {
  const res = await callApi<{ capture: CaptureLog }>('saveCapture', { capture });
  return res.capture;
}

export async function getLocations(): Promise<Location[]> {
  const res = await callApi<{ locations: Location[] }>('getLocations');
  return res.locations;
}

export async function addLocation(name: string): Promise<Location> {
  const res = await callApi<{ location: Location }>('addLocation', { name });
  return res.location;
}

export async function deleteLocation(id: string): Promise<void> {
  await callApi<{}>('deleteLocation', { id });
}

export async function getSettings(): Promise<Settings> {
  const res = await callApi<{ settings: Settings }>('getSettings');
  return res.settings ?? DEFAULT_SETTINGS;
}

export async function saveSettings(settings: Settings): Promise<Settings> {
  const res = await callApi<{ settings: Settings }>('saveSettings', { settings });
  return res.settings;
}