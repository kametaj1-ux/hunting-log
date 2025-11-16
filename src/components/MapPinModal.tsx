// src/components/MapPinModal.tsx
import React, { useEffect, useRef, useState } from 'react';

type MapPinModalProps = {
  initialLatitude?: number | null;
  initialLongitude?: number | null;
  onConfirm: (lat: number, lng: number) => void;
  onClose: () => void;
};

const MapPinModal: React.FC<MapPinModalProps> = ({
  initialLatitude,
  initialLongitude,
  onConfirm,
  onClose,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const markerRef = useRef<any>(null);
  const mapRef = useRef<any>(null);

  // 「今このモーダルで使う中心座標」を保持する
  const centerRef = useRef<{ lat: number; lng: number } | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const apiKey = import.meta.env.VITE_APP_GOOGLE_MAPS_API_KEY;
    const mapId = import.meta.env.VITE_APP_GOOGLE_MAPS_MAP_ID;

    if (!apiKey) {
      setError('VITE_APP_GOOGLE_MAPS_API_KEY が設定されていません');
      setIsLoading(false);
      return;
    }

    // 1️⃣ とりあえずの基準値（罠が座標を持っていればそれ、なければ大三島付近）
    const baseCenter = {
      lat:
        typeof initialLatitude === 'number'
          ? initialLatitude
          : 34.25, // 大三島あたり
      lng:
        typeof initialLongitude === 'number'
          ? initialLongitude
          : 133.0,
    };
    centerRef.current = baseCenter;

    // 2️⃣ 現在地取得を試みる（許可されたら centerRef を現在地に更新）
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          const newCenter = { lat: latitude, lng: longitude };
          centerRef.current = newCenter;

          // すでに地図が初期化済みなら、中心とピンも動かす
          const map = mapRef.current;
          const marker = markerRef.current;
          if (map && marker) {
            map.setCenter(newCenter);
            marker.position = newCenter;
          }
        },
        (geoErr) => {
          // 拒否された・失敗した場合は何もしない（baseCenter のまま）
          console.warn('geolocation error', geoErr);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
        }
      );
    }

    let intervalId: number | undefined;

    const initMap = () => {
      const g = (window as any).google;
      if (
        !g ||
        !g.maps ||
        !g.maps.marker ||
        !g.maps.marker.AdvancedMarkerElement ||
        !mapContainerRef.current
      ) {
        setError('Google Maps を初期化できませんでした');
        setIsLoading(false);
        return;
      }

      // geolocation で更新済みならその値、まだなら baseCenter
      const center = centerRef.current ?? baseCenter;

      const mapOptions: any = {
        center,
        zoom: 13,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      };

      if (mapId) {
        mapOptions.mapId = mapId;
      }

      const map = new g.maps.Map(mapContainerRef.current, mapOptions);
      mapRef.current = map;

      const marker = new g.maps.marker.AdvancedMarkerElement({
        map,
        position: center,
        gmpDraggable: true,
      });

      markerRef.current = marker;

      // 地図クリックでマーカー移動
      map.addListener('click', (event: any) => {
        if (!event.latLng) return;
        marker.position = event.latLng;
      });

      setIsLoading(false);
    };

    // すでに Google Maps が読み込まれている場合
    if ((window as any).google?.maps) {
      try {
        initMap();
      } catch (e) {
        console.error(e);
        setError('Google Maps の初期化中にエラーが発生しました');
        setIsLoading(false);
      }
      return;
    }

    const existingScript = document.getElementById(
      'google-maps-script'
    ) as HTMLScriptElement | null;

    if (existingScript) {
      // script 読み込み完了待ち
      intervalId = window.setInterval(() => {
        const g = (window as any).google;
        if (g?.maps && g.maps.marker && g.maps.marker.AdvancedMarkerElement) {
          if (intervalId) window.clearInterval(intervalId);
          try {
            initMap();
          } catch (e) {
            console.error(e);
            setError('Google Maps の初期化中にエラーが発生しました');
            setIsLoading(false);
          }
        }
      }, 300);
    } else {
      // 初回読み込み：公式推奨パラメータ
      const script = document.createElement('script');
      script.id = 'google-maps-script';
      script.src =
        `https://maps.googleapis.com/maps/api/js` +
        `?key=${apiKey}` +
        `&language=ja` +
        `&v=weekly` +
        `&loading=async` +
        `&libraries=marker`;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        try {
          initMap();
        } catch (e) {
          console.error(e);
          setError('Google Maps の初期化中にエラーが発生しました');
          setIsLoading(false);
        }
      };
      script.onerror = () => {
        setError('Google Maps の読み込みに失敗しました');
        setIsLoading(false);
      };
      document.head.appendChild(script);
    }

    return () => {
      if (intervalId) {
        window.clearInterval(intervalId);
      }
    };
  }, [initialLatitude, initialLongitude]);

  const handleConfirm = () => {
    const marker = markerRef.current;
    if (!marker || !marker.position) {
      onClose();
      return;
    }

    let lat: number | null = null;
    let lng: number | null = null;
    const pos = marker.position;

    if (pos && typeof pos.lat === 'function' && typeof pos.lng === 'function') {
      lat = pos.lat();
      lng = pos.lng();
    } else if (
      pos &&
      typeof pos.lat === 'number' &&
      typeof pos.lng === 'number'
    ) {
      lat = pos.lat;
      lng = pos.lng;
    }

    if (lat == null || lng == null) {
      onClose();
      return;
    }

    onConfirm(lat, lng);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-[60] p-4">
      <div className="bg-gray-900 rounded-lg shadow-xl w-full max-w-md h-[70vh] flex flex-col relative">
        <div className="p-4 border-b border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-bold">地図で位置を設定</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-sm"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="p-4 text-sm text-red-400">
            {error}
          </div>
        )}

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

        <div className="p-4 border-t border-gray-700 flex justify-end space-x-3">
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