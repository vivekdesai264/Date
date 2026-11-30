"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  Lock,
  PhoneCall,
  Snowflake,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  canFreezeEscrow,
  readAdminRoleFromCookie,
  type AdminRole,
} from "@/lib/roles";
import {
  fetchSosIncidents,
  toggleSosEscrowFreeze,
  type SosIncident,
} from "@/services/admin";

const LeafletDispatchMap = dynamic(
  () =>
    import("./LeafletDispatchMap").then((mod) => mod.LeafletDispatchMap),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[340px] sm:h-[400px] lg:h-[430px] rounded-xl border border-slate-200/80 bg-[#F8FAFC] flex items-center justify-center text-sm text-slate-500">
        Loading interactive street map...
      </div>
    ),
  }
);

export function SosDispatchMap() {
  const [incidents, setIncidents] = useState<SosIncident[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [role, setRole] = useState<AdminRole>("MODERATOR");
  const [audioEnabled, setAudioEnabled] = useState(false);

  const hasMapbox = Boolean(process.env.NEXT_PUBLIC_MAPBOX_TOKEN);

  useEffect(() => {
    setRole(readAdminRoleFromCookie());
    void fetchSosIncidents().then((list) => {
      setIncidents(list);
      setSelectedId(list[0]?.id ?? "");
    });
  }, []);

  const playAlertChime = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.18);
    } catch {
      // Ignore if audio context unavailable
    }
  };

  const handleEnableAudio = () => {
    setAudioEnabled((prev) => {
      const next = !prev;
      if (next) playAlertChime();
      return next;
    });
  };

  const selected = incidents.find((i) => i.id === selectedId) ?? incidents[0];
  const freezeAllowed = canFreezeEscrow(role);
  const activeSosCount = incidents.filter(
    (i) => i.status === "ACTIVE_SOS"
  ).length;

  const handleToggleEscrowFreeze = async (incidentId: string) => {
    if (!freezeAllowed) return;
    const updated = await toggleSosEscrowFreeze(incidentId, role);
    setIncidents(updated);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-slate-900">
            Live SOS Emergency Dispatch
          </h1>
          <p className="mt-1 text-sm font-normal text-slate-500">
            Active companion bookings, commercial POI boundaries, live GPS trails, and escrow controls.
          </p>
        </div>

        <button
          type="button"
          onClick={handleEnableAudio}
          className={`min-h-[44px] px-4 rounded-xl text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors ${
            audioEnabled
              ? "bg-emerald-50 text-emerald-700"
              : "bg-white border border-slate-200/80 text-slate-700 hover:bg-slate-50"
          }`}
        >
          {audioEnabled ? (
            <Volume2 className="w-4 h-4" />
          ) : (
            <VolumeX className="w-4 h-4" />
          )}
          {audioEnabled ? "Shift audio alerts active" : "Enable shift audio"}
        </button>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Active SOS alerts</p>
          <p className="mt-1 text-2xl font-medium text-rose-600">
            {activeSosCount}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">
            Monitored bookings
          </p>
          <p className="mt-1 text-2xl font-medium text-[#165CE0]">
            {incidents.length}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Map provider</p>
          <p className="mt-1 text-sm font-medium text-slate-900">
            {hasMapbox ? "Mapbox Light Streets" : "OpenStreetMap / Carto Light"}
          </p>
        </div>
      </div>

      {activeSosCount > 0 && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <p className="text-sm font-medium text-slate-900">
                {activeSosCount} active SOS alert requiring dispatch review
              </p>
              <p className="text-xs text-slate-600">
                Live GPS trail and POI geofence boundary active in Indiranagar.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-white text-rose-700 text-xs font-medium">
            Priority 1
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl bg-white border border-slate-200/80 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-700">
                Indiranagar, Bengaluru · POI &amp; GPS telemetry
              </span>
              <div className="flex items-center gap-3 font-medium">
                <span className="inline-flex items-center gap-1.5 text-rose-600">
                  <span className="w-2 h-2 rounded-full bg-rose-600" />
                  Active SOS
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#165CE0]">
                  <span className="w-2 h-2 rounded-full bg-[#165CE0]" />
                  Checked in
                </span>
              </div>
            </div>

            <LeafletDispatchMap
              incidents={incidents}
              selectedId={selected?.id ?? ""}
              onSelectIncident={setSelectedId}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {incidents.map((inc) => (
                <button
                  key={inc.id}
                  type="button"
                  onClick={() => setSelectedId(inc.id)}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    selected?.id === inc.id
                      ? "bg-[#EFEBF5]/70 border-[#165CE0]"
                      : "bg-[#F8FAFC] border-slate-200/80 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-900">
                      {inc.id} · {inc.bookingRef}
                    </span>
                    <span
                      className={
                        inc.status === "ACTIVE_SOS"
                          ? "text-rose-600"
                          : "text-emerald-600"
                      }
                    >
                      {inc.status}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-slate-900 truncate">
                    {inc.venueName}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {inc.checkInMethod} ({inc.checkInStatus}) · POI{" "}
                    {inc.poiRadiusMeters}m
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          {selected && (
            <div className="rounded-xl bg-white border border-slate-200/80 p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Escalation drawer
                  </p>
                  <h2 className="text-lg font-medium text-slate-900">
                    {selected.id} · {selected.bookingRef}
                  </h2>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#EFEBF5] text-[#165CE0] text-xs font-medium">
                  {selected.checkInMethod} check-in
                </span>
              </div>

              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-4 space-y-1">
                <p className="text-sm font-medium text-slate-900">
                  {selected.venueName}
                </p>
                <p className="text-xs text-slate-500">
                  POI geofence: {selected.poiRadiusMeters}m · Coords:{" "}
                  {selected.lat.toFixed(4)}, {selected.lng.toFixed(4)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 mb-2">
                  Live GPS trail
                </p>
                <div className="space-y-1.5">
                  {selected.gpsTrail.map((pt, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-lg bg-[#F8FAFC] px-3 py-2 text-xs"
                    >
                      <span className="font-mono text-slate-800">
                        {pt.lat.toFixed(4)}, {pt.lng.toFixed(4)}
                      </span>
                      <span className="text-slate-500">{pt.time}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-500 mb-2">
                  Emergency contacts
                </p>
                <div className="space-y-2">
                  {selected.emergencyContacts.map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-medium text-slate-900">
                        {c.relation}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#165CE0]">
                        <PhoneCall className="w-3.5 h-3.5" />
                        {c.maskedPhone}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={!freezeAllowed}
                onClick={() => void handleToggleEscrowFreeze(selected.id)}
                className={`w-full min-h-[44px] px-4 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 ${
                  !freezeAllowed
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                    : selected.escrowFrozen
                      ? "bg-emerald-50 text-emerald-700 cursor-pointer"
                      : "bg-rose-50 text-rose-700 cursor-pointer"
                }`}
              >
                {!freezeAllowed ? (
                  <Lock className="w-4 h-4" />
                ) : (
                  <Snowflake className="w-4 h-4" />
                )}
                {selected.escrowFrozen
                  ? `Escrow frozen (${selected.linkedTransactionId}) — Unfreeze`
                  : `Freeze escrow dispute (${selected.linkedTransactionId})`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
