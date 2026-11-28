"use client";
import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { useEffect, useRef } from "react";

/** A small map with one pin; the full Map opens focused on this job. */
export function MiniMap({ lat, lng, label, precise, href, directions }: { lat: number; lng: number; label: string; precise: boolean; href: string; directions?: string | null }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let map: import("leaflet").Map | null = null;
    (async () => {
      const L = (await import("leaflet")).default;
      if (!box.current) return;
      map = L.map(box.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, dragging: !L.Browser.mobile }).setView([lat, lng], precise ? 12 : 6);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, className: "jm-tiles", attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
      L.marker([lat, lng], { icon: L.divIcon({ className: "", iconSize: [26, 26], iconAnchor: [13, 13], html: `<div class="jm-pin jm-on" style="--c:#e11d2e;width:26px;height:26px">📍</div>` }) }).addTo(map);
      setTimeout(() => map?.invalidateSize(), 200);
    })();
    return () => { map?.remove(); };
  }, [lat, lng, precise]);
  return (
    <div className="space-y-2">
      <div ref={box} className="relative isolate rounded-xl overflow-hidden border border-line jm" style={{ height: 190 }} aria-label={`Map: ${label}`} />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="flex-1 min-w-0 truncate">📍 {label}{precise ? "" : " (approximate)"}</span>
        {directions && <a href={directions} target="_blank" rel="noopener noreferrer" className="btn btn-ghost !py-1.5 !text-xs">Directions ↗</a>}
        <Link href={href} className="btn btn-primary !py-1.5 !text-xs">Open in Map</Link>
      </div>
    </div>
  );
}
