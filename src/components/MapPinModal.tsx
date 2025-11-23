// src/components/MapPinModal.tsx
import React, { useEffect, useRef, useState } from 'react';

type MapPinModalProps = {
  initialLatitude?: number | null;
  initialLongitude?: number | null;
  onConfirm: (lat: number, lng: number) => void;
  onClose: () => void;
};

type LatLng = { lat: number; lng: number };

const DEFAULT_CENTER: LatLng = { lat: 34.25, lng: 133.0 }; // 大三島付近

const MapPinModal: React.FC<MapPinModalProps> = ({
  initialLatitude,
  initialLongitude,
  onConfirm,
  onClose,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ① 初期中心を決める（保存済みlat/lngがあれば最優先）
  const resolveInitialCenter = (): Promise<LatLng> => {
    if (typeof initialLatitude === 'number' && typeof initialLongitude === 'number') {
      return Promise.resolve({ lat: initialLatitude, lng: initialLongitude });
    }

    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(DEFAULT_CENTER);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        () => {
          // 許可しない/取れない場合はデフォルトへ
          resolve(DEFAULT_CENTER);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    });
  };

  useEffect(() => {
    let cancelled = false;

    const apiKey = import.meta.env.VITE_APP_GOOGLE_MAPS_API_KEY;
    // Map ID（AdvancedMarker の警告回避用。設定していれば自動で使う）
    const MAP_ID =
      import.meta.env.VITE_APP_GOOGLE_MAPS_MAP_ID ||
      import.meta.env.VITE_APP_GOOGLE_MAP_ID ||
      '';
    if (!apiKey) {
      setError('VITE_APP_GOOGLE_MAPS_API_KEY が設定されていません');
      setIsLoading(false);
      return;
    }

    const initMap = async () => {
      try {
        const g = (window as any).google;
        if (!g?.maps || !mapContainerRef.current) {
          throw new Error('Google Maps を初期化できませんでした');
        }

        const center = await resolveInitialCenter();
        if (cancelled) return;

        const map = new g.maps.Map(mapContainerRef.current, {
          center,
          zoom: 16,
          mapId: MAP_ID || undefined,
          mapTypeId: 'hybrid', // 航空写真＋道路名
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          clickableIcons: false,
          gestureHandling: 'greedy',
        });

        mapRef.current = map;

        // AdvancedMarker が使えるなら使う／なければ従来Marker
        const AdvancedMarker = g.maps?.marker?.AdvancedMarkerElement;

        if (AdvancedMarker) {
          markerRef.current = new AdvancedMarker({
            map,
            position: center,
            gmpDraggable: true,
          });

          map.addListener('click', (e: any) => {
            if (!markerRef.current) return;
            markerRef.current.position = e.latLng;
          });

          markerRef.current.addListener('dragend', () => {
            // 何もしない（位置は markerRef から取る）
          });
        } else {
          markerRef.current = new g.maps.Marker({
            map,
            position: center,
            draggable: true,
          });

          map.addListener('click', (e: any) => {
            if (!markerRef.current) return;
            markerRef.current.setPosition(e.latLng);
          });
        }

        setIsLoading(false);
      } catch (err: any) {
        if (cancelled) return;
        setError(err?.message || 'Google Maps を初期化できませんでした');
        setIsLoading(false);
      }
    };

    // ② 既に読み込み済みなら即初期化
    if ((window as any).google?.maps) {
      initMap();
      return () => {
        cancelled = true;
      };
    }

    // ③ scriptが既にある場合：読み込み待ち
    const existingScript = document.getElementById('google-maps-script') as HTMLScriptElement | null;
    if (existingScript) {
      const timer = setInterval(() => {
        if ((window as any).google?.maps) {
          clearInterval(timer);
          initMap();
        }
      }, 200);
      return () => {
        cancelled = true;
        clearInterval(timer);
      };
    }

    // ④ 初回読み込み：async/deferでscript追加
    const script = document.createElement('script');
    script.id = 'google-maps-script';
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&language=ja&libraries=marker`;
    script.async = true;
    script.defer = true;
    script.onload = () => initMap();
    script.onerror = () => {
      if (cancelled) return;
      setError('Google Maps の読み込みに失敗しました');
      setIsLoading(false);
    };
    document.head.appendChild(script);

    return () => {
      cancelled = true;
    };
  }, [initialLatitude, initialLongitude]);

  const handleConfirm = () => {
    const g = (window as any).google;
    if (!markerRef.current || !g?.maps) {
      onClose();
      return;
    }

    let lat: number;
    let lng: number;

    // AdvancedMarker と Marker のどちらでも取れるように
    if (markerRef.current.position) {
      const pos = markerRef.current.position;
      lat = typeof pos.lat === 'function' ? pos.lat() : pos.lat;
      lng = typeof pos.lng === 'function' ? pos.lng() : pos.lng;
    } else {
      const pos = markerRef.current.getPosition();
      lat = pos.lat();
      lng = pos.lng();
    }

    onConfirm(lat, lng);
  };

  return (
    <div className="absolute inset-0 min-h-[100dvh] bg-black bg-opacity-80 z-[60]">
      <div className="bg-gray-900 w-full h-[100dvh] flex flex-col relative">
        {/* ヘッダー（セーフエリア込み） */}
        <div className="pt-[calc(env(safe-area-inset-top)+12px)] px-4 pb-3 border-b border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-bold">地図で位置を設定</h2>
          <button
            onClick={onClose}
            className="text-gray-300 hover:text-white text-sm"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="p-4 text-sm text-red-400">
            {error}
          </div>
        )}

        {/* 地図本体：残り全部 */}
        <div className="flex-1 relative">
          <div ref={mapContainerRef} className="w-full h-full" />
          {isLoading && !error && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="bg-black bg-opacity-50 px-4 py-2 rounded text-sm">
                地図を読み込み中...
              </div>
            </div>
          )}
        </div>

        {/* フッター（セーフエリア込み） */}
        <div className="px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+12px)] border-t border-gray-700 flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-3 py-2 rounded bg-gray-600 hover:bg-gray-500 text-sm"
          >
            キャンセル
          </button>
          <button
            onClick={handleConfirm}
            className="px-3 py-2 rounded bg-blue-600 hover:bg-blue-700 text-sm"
          >
            この位置に決定
          </button>
        </div>
      </div>
    </div>
  );
};

export default MapPinModal;