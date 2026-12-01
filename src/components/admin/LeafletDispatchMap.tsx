"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { SosIncident } from "@/services/admin";

interface LeafletDispatchMapProps {
  incidents: SosIncident[];
  selectedId: string;
  onSelectIncident: (id: string) => void;
}

export function LeafletDispatchMap({
  incidents,
  selectedId,
  onSelectIncident,
}: LeafletDispatchMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  // Initialize Leaflet map once on client mount
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [12.9712, 77.6402],
      zoom: 16,
      zoomControl: true,
    });

    const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    const tileUrl = mapboxToken
      ? `https://api.mapbox.com/styles/v1/mapbox/light-v11/tiles/{z}/{x}/{y}?access_token=${mapboxToken}`
      : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png";

    L.tileLayer(tileUrl, {
      attribution: mapboxToken
        ? "&copy; Mapbox &copy; OpenStreetMap"
        : "&copy; OpenStreetMap contributors &copy; CARTO",
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Render POI geofences, clickable pins, and selected GPS trail
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    for (const inc of incidents) {
      const isActiveSos = inc.status === "ACTIVE_SOS";
      const isSelected = inc.id === selectedId;
      const strokeColor = isActiveSos ? "#E11D48" : "#165CE0";
      const fillColor = isActiveSos ? "#F087A8" : "#165CE0";

      // Commercial POI Geofence Circle
      L.circle([inc.lat, inc.lng], {
        radius: inc.poiRadiusMeters,
        color: strokeColor,
        weight: isSelected ? 2.5 : 1.5,
        dashArray: "6 5",
        fillColor,
        fillOpacity: isSelected ? 0.16 : 0.08,
      }).addTo(group);

      // Selected Booking Live GPS Telemetry Trail
      if (isSelected && inc.gpsTrail.length > 0) {
        const latLngs: L.LatLngExpression[] = inc.gpsTrail.map((pt) => [
          pt.lat,
          pt.lng,
        ]);

        if (latLngs.length > 1) {
          L.polyline(latLngs, {
            color: isActiveSos ? "#E11D48" : "#165CE0",
            weight: 3.5,
            opacity: 0.9,
          }).addTo(group);
        }

        inc.gpsTrail.forEach((pt, idx) => {
          const isLatest = idx === inc.gpsTrail.length - 1;
          L.circleMarker([pt.lat, pt.lng], {
            radius: isLatest ? 6 : 4,
            color: "#FFFFFF",
            weight: 2,
            fillColor: isActiveSos ? "#E11D48" : "#165CE0",
            fillOpacity: 1,
          })
            .bindTooltip(`${pt.time} (${pt.lat.toFixed(4)}, ${pt.lng.toFixed(4)})`, {
              direction: "top",
            })
            .addTo(group);
        });
      }

      // High-contrast Pin Marker
      const badgeHtml = `
        <div style="position:relative;display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:9999px;background:${
          isActiveSos ? "#E11D48" : "#165CE0"
        };color:#FFFFFF;font-family:Inter,sans-serif;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 4px 12px rgba(15,23,42,0.22);border:2px solid ${
          isSelected ? "#302436" : "#FFFFFF"
        };cursor:pointer;">
          <span style="width:7px;height:7px;border-radius:9999px;background:#FFFFFF;display:inline-block;"></span>
          <span>${inc.id}</span>
        </div>
      `;

      const icon = L.divIcon({
        html: badgeHtml,
        className: "date2-sos-pin",
        iconSize: [86, 30],
        iconAnchor: [43, 15],
      });

      const marker = L.marker([inc.lat, inc.lng], { icon }).addTo(group);
      marker.on("click", () => onSelectIncident(inc.id));
      marker.bindTooltip(`${inc.venueName} (${inc.bookingRef})`, {
        direction: "bottom",
        offset: [0, 12],
      });
    }

    const selected = incidents.find((i) => i.id === selectedId);
    if (selected) {
      map.panTo([selected.lat, selected.lng], { animate: true });
    }
  }, [incidents, selectedId, onSelectIncident]);

  return (
    <div
      ref={containerRef}
      aria-label="Interactive Bengaluru SOS Dispatch Street Map"
      className="w-full h-[340px] sm:h-[400px] lg:h-[430px] rounded-[14px] overflow-hidden border border-[#E6E8F0] bg-[#F7F8FC] z-0"
    />
  );
}
