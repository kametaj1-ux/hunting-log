// src/lib/api.ts
export type AddLogPayload = {
  name: string;
  note: string;
};

const ENDPOINT = import.meta.env.VITE_APP_ENDPOINT as string | undefined;
// APIキーはヘッダではなくボディに同梱して送る（プリフライト回避）
const API_KEY  = import.meta.env.VITE_APP_API_KEY as string | undefined;

export async function addLog(payload: AddLogPayload) {
  if (!ENDPOINT) throw new Error('VITE_APP_ENDPOINTが未設定です（.env.local を確認）');

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    // ★ ここが重要：application/json をやめて text/plain にする
    //    また、カスタムヘッダは一切付けない（X-API-KEYも禁止）
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'addLog',
      apiKey: API_KEY ?? '',
      data: payload,
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status}: ${text}`);
  }
  // Apps Script から JSON 文字列が返るので parse する
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { ok: true, raw: text };
  }
}