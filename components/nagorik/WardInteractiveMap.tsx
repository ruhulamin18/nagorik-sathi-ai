'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  MapPin,
  Layers,
  ChevronRight,
  ArrowLeft,
  RotateCcw,
  CheckCircle2,
  Clock,
  AlertCircle,
  Navigation,
} from 'lucide-react';
import 'leaflet/dist/leaflet.css';

interface WardInteractiveMapProps {
  wards: any[];
  assets: any[];
  cases: any[];
  selectedWardId?: string;
  pickedLocation?: { lat: number; lng: number } | null;
  onSelectWard?: (wardId: string) => void;
  onSelectAsset?: (asset: any) => void;
  onSelectCase?: (caseNumber: string) => void;
  onPickCoordinates?: (lat: number, lng: number, wardId: string) => void;
  interactivePicker?: boolean;
}

const STATUS_BN: Record<string, string> = {
  Submitted: 'জমা হয়েছে',
  'Under review': 'যাচাই চলছে',
  Assigned: 'কর্মকর্তা নিযুক্ত',
  'In progress': 'সমাধানের কাজ চলছে',
  Blocked: 'পূর্ববর্তী কাজের অপেক্ষায়',
  'Resolution submitted': 'কাজ শেষ (যাচাইয়ের অপেক্ষায়)',
  Resolved: 'সমাধান সম্পন্ন',
  Reopened: 'পুনরায় চালু',
  Closed: 'চূড়ান্তভাবে নিষ্পত্তি',
};

const DEFAULT_CENTER: [number, number] = [23.805, 90.371];

function getStatusMeta(status: string): {
  color: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  labelShort: string;
} {
  if (status === 'Closed' || status === 'Resolved') {
    return {
      color: '#16A34A',
      bgClass: 'bg-emerald-50',
      textClass: 'text-emerald-800',
      borderClass: 'border-emerald-200',
      labelShort: STATUS_BN[status] || 'সমাধান সম্পন্ন',
    };
  }
  if (status === 'Reopened') {
    return {
      color: '#DC2626',
      bgClass: 'bg-red-50',
      textClass: 'text-red-800',
      borderClass: 'border-red-200',
      labelShort: STATUS_BN[status] || 'পুনরায় চালু',
    };
  }
  return {
    color: '#D97706',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-800',
    borderClass: 'border-amber-200',
    labelShort: STATUS_BN[status] || 'প্রক্রিয়াধীন',
  };
}

function getCleanWardName(ward: any): string {
  if (!ward?.nameBn) return ward?.wardId || '';
  return ward.nameBn.replace('(পাইলট)', '').split('—')[1]?.trim() || ward.nameBn;
}

export default function WardInteractiveMap({
  wards,
  cases,
  selectedWardId = 'ALL',
  pickedLocation = null,
  onSelectWard,
  onSelectCase,
  onPickCoordinates,
  interactivePicker = false,
}: WardInteractiveMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<any | null>(null);
  const mapInstanceRef = useRef<any | null>(null);
  const wardLayerRef = useRef<any | null>(null);
  const caseLayerRef = useRef<any | null>(null);
  const pickedMarkerRef = useRef<any | null>(null);

  const [selectedItem, setSelectedItem] = useState<any | null>(null);
  const [panelTab, setPanelTab] = useState<'wards' | 'cases'>('wards');
  const [mapReady, setMapReady] = useState(false);

  const filteredCases = useMemo(
    () => (selectedWardId === 'ALL' ? cases : cases.filter((c) => c.wardId === selectedWardId)),
    [cases, selectedWardId]
  );

  const stats = useMemo(() => {
    let resolved = 0;
    let reopened = 0;
    let inProgress = 0;
    for (const c of filteredCases) {
      if (c.status === 'Closed' || c.status === 'Resolved') resolved += 1;
      else if (c.status === 'Reopened') reopened += 1;
      else inProgress += 1;
    }
    return { total: filteredCases.length, resolved, reopened, inProgress };
  }, [filteredCases]);

  const selectedWard = useMemo(
    () => wards.find((w) => w.wardId === selectedWardId) || null,
    [wards, selectedWardId]
  );

  const mapCenter = useMemo<[number, number]>(() => {
    if (pickedLocation && Number.isFinite(pickedLocation.lat) && Number.isFinite(pickedLocation.lng)) {
      return [pickedLocation.lat, pickedLocation.lng];
    }
    if (selectedWard && Number.isFinite(selectedWard.centerLat) && Number.isFinite(selectedWard.centerLng)) {
      return [selectedWard.centerLat, selectedWard.centerLng];
    }
    if (
      filteredCases.length > 0 &&
      Number.isFinite(filteredCases[0].latitude) &&
      Number.isFinite(filteredCases[0].longitude)
    ) {
      return [filteredCases[0].latitude, filteredCases[0].longitude];
    }
    return DEFAULT_CENTER;
  }, [pickedLocation, selectedWard, filteredCases]);

  const mapZoom = selectedWardId === 'ALL' && !pickedLocation ? 12 : 14;

  // Capture initial center/zoom in refs so Leaflet initializes once without re-creating the map
  const initialCenterRef = useRef<[number, number]>(mapCenter);
  const initialZoomRef = useRef<number>(mapZoom);

  // Initialize Leaflet map on client only
  useEffect(() => {
    let active = true;
    const container = mapContainerRef.current;
    if (!container) return;

    import('leaflet').then((mod) => {
      if (!active || !mapContainerRef.current || mapInstanceRef.current) return;
      const L = mod.default || mod;
      leafletRef.current = L;

      const map = L.map(mapContainerRef.current, {
        center: initialCenterRef.current,
        zoom: initialZoomRef.current,
        zoomControl: true,
        scrollWheelZoom: true,
      });

      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);

      wardLayerRef.current = L.layerGroup().addTo(map);
      caseLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;

      setTimeout(() => {
        if (active && mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize();
        }
      }, 120);

      setMapReady(true);
    });

    return () => {
      active = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      wardLayerRef.current = null;
      caseLayerRef.current = null;
      pickedMarkerRef.current = null;
    };
  }, []);

  // Recenter when ward or picked location changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady) return;
    map.setView(mapCenter, mapZoom, { animate: true });
  }, [mapCenter, mapZoom, mapReady]);

  // Handle click-to-pick coordinates in intake form
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !mapReady || !interactivePicker || !onPickCoordinates) return;

    const handleClick = (e: any) => {
      const lat = Number(e.latlng.lat.toFixed(5));
      const lng = Number(e.latlng.lng.toFixed(5));

      let closestWard = wards[0]?.wardId || 'WARD-03';
      let minDist = Infinity;
      for (const w of wards) {
        const d = Math.hypot((w.centerLat ?? 0) - lat, (w.centerLng ?? 0) - lng);
        if (d < minDist) {
          minDist = d;
          closestWard = w.wardId;
        }
      }
      onPickCoordinates(lat, lng, closestWard);
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [mapReady, interactivePicker, onPickCoordinates, wards]);

  // Draw ward boundary circles
  useEffect(() => {
    const L = leafletRef.current;
    const layer = wardLayerRef.current;
    if (!L || !layer || !mapReady) return;

    layer.clearLayers();
    for (const w of wards) {
      if (!Number.isFinite(w.centerLat) || !Number.isFinite(w.centerLng)) continue;
      const isSelected = selectedWardId === w.wardId;
      const cleanName = getCleanWardName(w);
      const circle = L.circle([w.centerLat, w.centerLng], {
        radius: 650,
        color: isSelected ? '#0284C7' : '#005b32',
        weight: isSelected ? 2.5 : 1.4,
        dashArray: isSelected ? undefined : '5 5',
        opacity: isSelected ? 0.95 : 0.45,
        fillColor: isSelected ? '#0EA5E9' : '#005b32',
        fillOpacity: isSelected ? 0.14 : 0.05,
      });
      circle.bindTooltip(`ওয়ার্ড ${w.wardNumber} · ${cleanName}`, { direction: 'top' });
      circle.on('click', () => {
        onSelectWard?.(w.wardId);
      });
      circle.addTo(layer);
    }
  }, [wards, selectedWardId, onSelectWard, mapReady]);

  // Draw polished halo case markers at exact coordinates
  useEffect(() => {
    const L = leafletRef.current;
    const layer = caseLayerRef.current;
    if (!L || !layer || !mapReady) return;

    layer.clearLayers();
    for (const c of filteredCases) {
      if (!Number.isFinite(c.latitude) || !Number.isFinite(c.longitude)) continue;
      const meta = getStatusMeta(c.status);
      const isActive = selectedItem?.caseNumber === c.caseNumber;
      const dotSize = isActive ? 18 : 14;
      const haloSize = isActive ? 30 : 24;

      const markerIcon = L.divIcon({
        className: '',
        html: `<div style="position:relative;width:${haloSize}px;height:${haloSize}px;display:flex;align-items:center;justify-content:center;">
          <span style="position:absolute;inset:0;border-radius:9999px;background:${meta.color};opacity:${isActive ? '0.32' : '0.18'};"></span>
          <span style="position:relative;width:${dotSize}px;height:${dotSize}px;border-radius:9999px;background:${meta.color};border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(15,23,42,0.35);"></span>
        </div>`,
        iconSize: [haloSize, haloSize],
        iconAnchor: [haloSize / 2, haloSize / 2],
      });

      const marker = L.marker([c.latitude, c.longitude], {
        icon: markerIcon,
        zIndexOffset: isActive ? 800 : 200,
      });
      marker.bindTooltip(`${c.caseNumber}: ${c.title}`, { direction: 'top', offset: [0, -10] });
      marker.on('click', (e: any) => {
        if (e?.originalEvent) {
          e.originalEvent.stopPropagation();
        }
        setSelectedItem(c);
      });
      marker.addTo(layer);
    }
  }, [filteredCases, selectedItem, mapReady]);

  // Draw picked coordinate pin in intake form
  useEffect(() => {
    const L = leafletRef.current;
    const map = mapInstanceRef.current;
    if (!L || !map || !mapReady) return;

    if (pickedMarkerRef.current) {
      pickedMarkerRef.current.remove();
      pickedMarkerRef.current = null;
    }

    if (
      interactivePicker &&
      pickedLocation &&
      Number.isFinite(pickedLocation.lat) &&
      Number.isFinite(pickedLocation.lng)
    ) {
      const pinIcon = L.divIcon({
        className: '',
        html: `<div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
          <span style="position:absolute;inset:0;border-radius:9999px;background:#0284C7;opacity:0.25;"></span>
          <span style="position:relative;width:16px;height:16px;border-radius:9999px;background:#0284C7;border:3px solid #FFFFFF;box-shadow:0 2px 8px rgba(2,132,199,0.5);"></span>
        </div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      pickedMarkerRef.current = L.marker([pickedLocation.lat, pickedLocation.lng], {
        icon: pinIcon,
        zIndexOffset: 1000,
      })
        .bindTooltip('নির্বাচিত সমস্যার স্থান', { direction: 'top', offset: [0, -10] })
        .addTo(map);
    }
  }, [interactivePicker, pickedLocation, mapReady]);

  const handleResetView = () => {
    onSelectWard?.('ALL');
    setSelectedItem(null);
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView(DEFAULT_CENTER, 12, { animate: true });
    }
  };

  const selectedItemWard = selectedItem
    ? wards.find((w) => w.wardId === selectedItem.wardId)
    : null;

  return (
    <div className="bg-white border border-slate-200/90 rounded-xl shadow-sm overflow-hidden">
      {/* Polished Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-gradient-to-r from-[#F8FAFC] to-white">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#005b32]/10 text-[#005b32] flex items-center justify-center shrink-0">
            <MapPin className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#0F172A] leading-tight">
              এলাকা ও ওয়ার্ড ম্যাপ
              {interactivePicker && (
                <span className="ml-2 text-xs font-medium text-[#0284C7]">
                  (ম্যাপে ক্লিক করে স্থান চিহ্নিত করুন)
                </span>
              )}
            </h3>
            <p className="text-[11px] text-slate-500 mt-0.5">
              ঢাকা উত্তর সিটি কর্পোরেশন · লাইভ অভিযোগ ও ওয়ার্ড সীমানা
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700">
            <span className="w-1.5 h-1.5 rounded-full bg-[#005b32]" />
            {selectedWard ? `ওয়ার্ড ${selectedWard.wardNumber}` : 'সব ওয়ার্ড'} · {stats.total}টি অভিযোগ
          </span>
          {selectedWardId !== 'ALL' && (
            <button
              type="button"
              onClick={handleResetView}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-medium text-slate-600 transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>রিসেট</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Map Column */}
        <div className="lg:col-span-8 relative flex flex-col bg-slate-100 min-w-0">
          <div className="relative flex-1 min-h-[360px] lg:min-h-[450px]">
            <div
              ref={mapContainerRef}
              className="w-full h-full min-h-[360px] lg:min-h-[450px] z-0"
              aria-label="OpenStreetMap Interactive Ward Map"
            />

            {/* Floating Recenter Control */}
            <button
              type="button"
              onClick={handleResetView}
              title="সব ওয়ার্ড একসাথে দেখুন"
              className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 backdrop-blur border border-slate-200 shadow-sm text-xs font-semibold text-[#0F172A] hover:bg-slate-50 transition cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5 text-[#005b32]" />
              <span className="hidden sm:inline">সব ওয়ার্ড</span>
            </button>

            {interactivePicker && pickedLocation && (
              <div className="absolute bottom-3 left-3 z-[400] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/85 backdrop-blur text-white text-[11px] font-mono shadow">
                <MapPin className="w-3.5 h-3.5 text-sky-400" />
                <span>
                  নির্বাচিত পিন: {pickedLocation.lat.toFixed(4)}, {pickedLocation.lng.toFixed(4)}
                </span>
              </div>
            )}
          </div>

          {/* Clean Light Legend Bar */}
          <div className="px-4 py-2.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D97706] ring-2 ring-amber-100 inline-block" />
                প্রক্রিয়াধীন ({stats.inProgress})
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] ring-2 ring-emerald-100 inline-block" />
                সমাধান সম্পন্ন ({stats.resolved})
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] ring-2 ring-red-100 inline-block" />
                পুনরায় চালু ({stats.reopened})
              </span>
            </div>
            <span className="text-[10px] text-slate-400 hidden sm:inline">
              মার্কার বা ওয়ার্ডে ক্লিক করে বিস্তারিত দেখুন
            </span>
          </div>
        </div>

        {/* Right-Side Professional Panel */}
        <aside className="lg:col-span-4 bg-[#F8FAFC] border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col lg:h-[494px] min-w-0">
          {selectedItem ? (
            /* Selected Case Dossier Card */
            <div className="flex flex-col h-full bg-white">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#005b32] transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>তালিকায় ফিরে যান</span>
                </button>
                <span className="font-mono text-[11px] font-bold text-[#0284C7] bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-full">
                  {selectedItem.caseNumber}
                </span>
              </div>

              <div className="p-4 flex-1 overflow-y-auto space-y-4">
                {(() => {
                  const meta = getStatusMeta(selectedItem.status);
                  return (
                    <div
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-semibold ${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      <span>{meta.labelShort}</span>
                    </div>
                  );
                })()}

                <h4 className="text-[15px] font-bold text-[#0F172A] leading-snug">
                  {selectedItem.title}
                </h4>

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 divide-y divide-slate-200/80 text-xs">
                  <div className="px-3 py-2.5 flex items-start gap-2.5">
                    <MapPin className="w-3.5 h-3.5 text-[#005b32] shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[10px] font-semibold text-slate-400 uppercase">
                        অবস্থান / ল্যান্ডমার্ক
                      </div>
                      <div className="text-slate-700 font-medium mt-0.5">
                        {selectedItem.landmark || 'উল্লেখ নেই'}
                      </div>
                    </div>
                  </div>
                  {selectedItemWard && (
                    <div className="px-3 py-2.5 flex items-start gap-2.5">
                      <Layers className="w-3.5 h-3.5 text-[#0284C7] shrink-0 mt-0.5" />
                      <div>
                        <div className="text-[10px] font-semibold text-slate-400 uppercase">
                          ওয়ার্ড
                        </div>
                        <div className="text-slate-700 font-medium mt-0.5">
                          ওয়ার্ড {selectedItemWard.wardNumber} · {getCleanWardName(selectedItemWard)}
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="px-3 py-2.5 flex items-start gap-2.5">
                    <Navigation className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="text-[10px] font-semibold text-slate-400 uppercase">
                        ভৌগোলিক স্থানাঙ্ক
                      </div>
                      <div className="font-mono text-[11px] text-slate-600 mt-0.5">
                        {Number(selectedItem.latitude).toFixed(4)},{' '}
                        {Number(selectedItem.longitude).toFixed(4)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {onSelectCase && (
                <div className="p-4 border-t border-slate-200 bg-slate-50/70">
                  <button
                    type="button"
                    onClick={() => onSelectCase(selectedItem.caseNumber)}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#005b32] hover:bg-[#004425] text-white text-xs font-bold shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>বিস্তারিত অগ্রগতি ও কর্মকর্তা দেখুন</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Overview & Filterable Ward/Case Panel */
            <>
              {/* Mini KPI Summary Strip */}
              <div className="p-3.5 bg-white border-b border-slate-200 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg bg-amber-50/80 border border-amber-200/70 px-2 py-2 text-center">
                    <div className="flex items-center justify-center gap-1 text-amber-700 text-[10px] font-semibold">
                      <Clock className="w-3 h-3" />
                      <span>চলমান</span>
                    </div>
                    <div className="text-base font-bold text-amber-900 font-mono leading-tight mt-0.5">
                      {stats.inProgress}
                    </div>
                  </div>
                  <div className="rounded-lg bg-emerald-50/80 border border-emerald-200/70 px-2 py-2 text-center">
                    <div className="flex items-center justify-center gap-1 text-emerald-700 text-[10px] font-semibold">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>সমাধান</span>
                    </div>
                    <div className="text-base font-bold text-emerald-900 font-mono leading-tight mt-0.5">
                      {stats.resolved}
                    </div>
                  </div>
                  <div className="rounded-lg bg-red-50/80 border border-red-200/70 px-2 py-2 text-center">
                    <div className="flex items-center justify-center gap-1 text-red-700 text-[10px] font-semibold">
                      <AlertCircle className="w-3 h-3" />
                      <span>পুনরায়</span>
                    </div>
                    <div className="text-base font-bold text-red-900 font-mono leading-tight mt-0.5">
                      {stats.reopened}
                    </div>
                  </div>
                </div>

                {/* Segmented Tab Switch */}
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => setPanelTab('wards')}
                    className={`py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                      panelTab === 'wards'
                        ? 'bg-white text-[#005b32] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    ওয়ার্ডসমূহ ({wards.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanelTab('cases')}
                    className={`py-1.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                      panelTab === 'cases'
                        ? 'bg-white text-[#005b32] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    অভিযোগ ({filteredCases.length})
                  </button>
                </div>
              </div>

              {/* Scrollable List Body */}
              <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                {panelTab === 'wards' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onSelectWard?.('ALL')}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-left transition cursor-pointer ${
                        selectedWardId === 'ALL'
                          ? 'bg-[#005b32] border-[#005b32] text-white shadow-xs'
                          : 'bg-white border-slate-200 text-slate-800 hover:border-[#005b32]/40 hover:bg-emerald-50/30'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Layers
                          className={`w-3.5 h-3.5 shrink-0 ${
                            selectedWardId === 'ALL' ? 'text-emerald-200' : 'text-[#005b32]'
                          }`}
                        />
                        <span className="text-xs font-semibold truncate">সকল ওয়ার্ড (সমগ্র এলাকা)</span>
                      </div>
                      <span
                        className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ml-2 ${
                          selectedWardId === 'ALL'
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-[#005b32]'
                        }`}
                      >
                        {cases.length}টি
                      </span>
                    </button>

                    {wards.map((w) => {
                      const cnt = cases.filter((c) => c.wardId === w.wardId).length;
                      const cleanName = getCleanWardName(w);
                      const isActive = selectedWardId === w.wardId;
                      return (
                        <button
                          key={w.wardId}
                          type="button"
                          onClick={() => {
                            onSelectWard?.(w.wardId);
                            setSelectedItem(null);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-left transition cursor-pointer ${
                            isActive
                              ? 'bg-sky-50 border-[#0284C7] shadow-2xs ring-1 ring-[#0284C7]/20'
                              : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <div
                              className={`text-[11px] font-bold ${
                                isActive ? 'text-[#0284C7]' : 'text-[#005b32]'
                              }`}
                            >
                              ওয়ার্ড {w.wardNumber}
                            </div>
                            <div className="text-xs text-slate-700 font-medium truncate mt-0.5">
                              {cleanName}
                            </div>
                          </div>
                          <span
                            className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ml-2 ${
                              isActive
                                ? 'bg-[#0284C7] text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {cnt}টি
                          </span>
                        </button>
                      );
                    })}
                  </>
                ) : filteredCases.length > 0 ? (
                  filteredCases.map((c) => {
                    const meta = getStatusMeta(c.status);
                    return (
                      <button
                        key={c.caseNumber}
                        type="button"
                        onClick={() => setSelectedItem(c)}
                        className="w-full text-left p-3 rounded-lg bg-white border border-slate-200/90 hover:border-[#005b32]/50 hover:shadow-2xs transition flex items-start gap-2.5 cursor-pointer group"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0 mt-1 ring-2 ring-slate-100"
                          style={{ backgroundColor: meta.color }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[10px] font-bold text-[#0284C7]">
                              {c.caseNumber}
                            </span>
                            <span className={`text-[10px] font-semibold ${meta.textClass}`}>
                              {meta.labelShort}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-slate-800 line-clamp-2 mt-0.5 leading-snug group-hover:text-[#005b32] transition-colors">
                            {c.title}
                          </p>
                          {c.landmark && (
                            <p className="text-[11px] text-slate-500 truncate mt-1 flex items-center gap-1">
                              <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                              <span className="truncate">{c.landmark}</span>
                            </p>
                          )}
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#005b32] shrink-0 self-center transition-colors" />
                      </button>
                    );
                  })
                ) : (
                  <div className="py-10 text-center text-xs text-slate-500">
                    এই ওয়ার্ডে বর্তমানে কোনো অভিযোগ নেই।
                  </div>
                )}
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
