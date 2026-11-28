// ============================================================================
// FlowCare Patient Journey & Full Recorded History View
// Provides a complete timestamped audit trail of patient movements and stages.
// ============================================================================

import React, { useState } from 'react';
import {
  Search,
  Check,
  ClipboardList,
  Clock,
  User,
  Stethoscope,
  Building2,
  Calendar
} from 'lucide-react';
import { useFlowCare } from '../context/FlowCareContext.jsx';
import { StatusBadge } from '../components/CommonUI.jsx';
import { JOURNEY_STAGES } from '../config/constants.js';

export default function PatientHistoryJourneyView() {
  const { patients } = useFlowCare();
  const [selectedId, setSelectedId] = useState(patients[0]?.id);
  const [query, setQuery] = useState('');

  const filtered = patients.filter(
    (p) =>
      p.token.toLowerCase().includes(query.toLowerCase()) ||
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.phone?.toLowerCase().includes(query.toLowerCase())
  );

  const active = patients.find((p) => p.id === selectedId) || filtered[0] || patients[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] sm:text-[32px] font-bold text-[#1F3B3B]">
          Patient Journey & Audit History
        </h1>
        <p className="text-[15px] text-[#5C6F6F]">
          Timestamped clinical record of patient gatekeeping, consultations, and multi-stage transfers.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Searchable Patient Directory */}
        <div className="lg:col-span-4 bg-white rounded-[16px] p-4 border border-[#DCE3E0] shadow-xs space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#509090] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by token, name, or phone..."
              className="w-full pl-9 pr-3.5 py-2 rounded-[8px] border border-[#DCE3E0] text-[14px] focus:outline-none focus:border-[#386868]"
            />
          </div>

          <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
            {filtered.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`w-full text-left p-3.5 rounded-[12px] border transition cursor-pointer ${
                  active?.id === p.id
                    ? 'bg-[#386868] text-white border-[#386868] shadow-xs'
                    : 'bg-[#F4F5F0] hover:bg-[#E3F0F5] border-[#E3E7E4] text-[#1F3B3B]'
                }`}
              >
                <div className="flex justify-between items-center text-xs">
                  <span className="font-extrabold px-2 py-0.5 rounded bg-black/15 fc-tabular">
                    {p.token}
                  </span>
                  <span className={active?.id === p.id ? 'text-white/90' : 'text-[#5C6F6F]'}>
                    {p.status}
                  </span>
                </div>
                <div className="font-bold text-[15px] mt-1.5">{p.name}</div>
                <div
                  className={`text-xs mt-0.5 truncate ${
                    active?.id === p.id ? 'text-white/80' : 'text-[#5C6F6F]'
                  }`}
                >
                  {p.department} — {p.doctorName}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right Detail & Timeline Card */}
        {active && (
          <div className="lg:col-span-8 bg-white rounded-[16px] p-6 sm:p-8 border border-[#DCE3E0] shadow-xs space-y-6">
            {/* Header info */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#E5E9E6]">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="text-[26px] font-extrabold text-[#386868] fc-tabular">
                    {active.token}
                  </span>
                  <span className="text-[22px] font-bold text-[#1F3B3B]">— {active.name}</span>
                </div>
                <p className="text-[14px] text-[#5C6F6F] mt-1">
                  {active.age} years • {active.visitType} • Clinician:{' '}
                  <strong>{active.doctorName}</strong> ({active.department})
                </p>
              </div>
              <StatusBadge status={active.status} />
            </div>

            {/* 5-Stage Journey Progress Tracker */}
            <div>
              <div className="text-[14px] font-bold text-[#1F3B3B] mb-3">
                Clinical Workflow Stages
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {JOURNEY_STAGES.map((st, idx) => {
                  const done = active.completedStages.includes(st);
                  const curr = active.currentStage === st && active.status !== 'Completed';

                  return (
                    <div
                      key={st}
                      className={`p-3.5 rounded-[12px] border text-center transition-all ${
                        done
                          ? 'bg-[#E3F0F5] border-[#80B0B0]'
                          : curr
                          ? 'bg-[#F3F1DC] border-[#386868] shadow-xs'
                          : 'bg-[#F4F5F0] border-[#E3E7E4] opacity-70'
                      }`}
                    >
                      <div className="text-[13px] font-bold text-[#1F3B3B]">
                        {idx + 1}. {st}
                      </div>
                      <div className="text-[11px] mt-1 font-semibold text-[#5C6F6F]">
                        {done ? 'Completed' : curr ? 'Current Active' : 'Pending'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Clinical Notes */}
            <div className="bg-[#F4F5F0] rounded-[12px] p-4 text-[14px] space-y-1 border border-[#E3E7E4]">
              <div className="font-bold text-[#1F3B3B]">Clinical Notes & Complaint:</div>
              <p className="text-[#5C6F6F] leading-relaxed">
                {active.notes || 'Routine consultation check-in.'}
              </p>
            </div>

            {/* Full Chronological Event Timeline */}
            <div>
              <h3 className="text-[18px] font-bold text-[#1F3B3B] mb-3 flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#386868]" />
                <span>Timestamped Event Timeline</span>
              </h3>
              <div className="space-y-2.5">
                {active.history.map((h, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-[12px] bg-[#F4F5F0] border border-[#E3E7E4] flex items-start justify-between gap-4 text-[14px]"
                  >
                    <div>
                      <span className="font-bold text-[#386868] mr-2">[{h.stage}]</span>
                      <span className="text-[#1F3B3B] leading-relaxed">{h.note}</span>
                    </div>
                    <span className="text-xs text-[#5C6F6F] shrink-0 font-semibold fc-tabular">
                      {new Date(h.time).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
