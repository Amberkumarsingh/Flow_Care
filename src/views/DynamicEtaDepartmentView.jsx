// ============================================================================
// FlowCare Dynamic ETA & Department Load Balancing View
// Department-scoped wait inspection, clinician EWMA pacing, and equilibrium shifts.
// ============================================================================

import React, { useState } from 'react';
import {
  Clock,
  Shuffle,
  Stethoscope,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  Check
} from 'lucide-react';
import { useFlowCare } from '../context/FlowCareContext.jsx';
import { StatusBadge } from '../components/CommonUI.jsx';

export default function DynamicEtaDepartmentView() {
  const {
    departments,
    engineState,
    runAutomaticLoadBalance,
    shiftTokenToDoctor
  } = useFlowCare();

  const [selectedDeptName, setSelectedDeptName] = useState(
    departments[0]?.name || 'General OPD'
  );

  const deptInfo =
    engineState.deptMetrics[selectedDeptName] || Object.values(engineState.deptMetrics)[0];

  const deptOpportunities = engineState.loadBalanceOpportunities.filter(
    (o) => o.department === selectedDeptName
  );

  return (
    <div className="space-y-6">
      {/* Header & Department Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold text-[#1F3B3B]">
            Dynamic Waiting-Time & Shift Check
          </h1>
          <p className="text-[15px] text-[#5C6F6F]">
            Inspect live wait times, clinician pace factor (Pf), and token balancing in one department.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label className="text-[14px] font-bold text-[#1F3B3B]">Department:</label>
          <select
            value={selectedDeptName}
            onChange={(e) => setSelectedDeptName(e.target.value)}
            className="px-4 py-2.5 rounded-[10px] bg-white border border-[#DCE3E0] text-[15px] font-bold text-[#1F3B3B] shadow-xs cursor-pointer focus:outline-none focus:border-[#386868]"
          >
            {departments.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {deptInfo && (
        <>
          {/* Department Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white rounded-[16px] p-6 border border-[#DCE3E0] shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#5C6F6F]">
                  Department Load
                </span>
                <StatusBadge status={deptInfo.statusLevel} />
              </div>
              <div className="text-[24px] font-extrabold text-[#1F3B3B]">{deptInfo.dept.name}</div>
              <p className="text-[14px] text-[#5C6F6F]">
                {deptInfo.totalWaiting} waiting across {deptInfo.doctors.length} clinician desk(s).
              </p>
            </div>

            <div className="bg-white rounded-[16px] p-6 border border-[#DCE3E0] shadow-xs space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5C6F6F]">
                Current Wait Range
              </span>
              <div className="text-[28px] font-extrabold text-[#386868] fc-tabular">
                {deptInfo.avgWait} – {deptInfo.maxWait} mins
              </div>
              <p className="text-[14px] text-[#5C6F6F]">
                Continuously adapted via EWMA clinician pacing and visit weights.
              </p>
            </div>

            <div
              className={`rounded-[16px] p-6 shadow-xs space-y-2 ${
                deptInfo.surgeActive
                  ? 'bg-[#B91C1C] text-white'
                  : 'bg-[#386868] text-white'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-white/80">
                  Surge Protocol
                </span>
                {deptInfo.surgeActive && <AlertTriangle className="w-4 h-4 text-white" />}
              </div>
              <div className="text-[22px] font-bold">
                {deptInfo.surgeActive ? '30-Min Surge Active' : 'Normal Flow Mode'}
              </div>
              <p className="text-[14px] text-white/90">
                {deptInfo.surgeActive
                  ? 'Pre-consult triage, parallel lab sequencing, and evening slots enabled.'
                  : 'Queues moving within predicted clinical boundaries.'}
              </p>
            </div>
          </div>

          {/* Clinician Pace Factor Grid */}
          <div className="bg-white rounded-[16px] p-6 border border-[#DCE3E0] shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-3">
              <h2 className="text-[20px] font-bold text-[#1F3B3B] flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-[#386868]" />
                <span>Clinician Pace in {deptInfo.dept.name}</span>
              </h2>
              <span className="text-xs font-semibold text-[#5C6F6F]">
                EWMA α = 0.35 Smoothing Factor
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {deptInfo.doctors.map((dm) => (
                <div
                  key={dm.doctor.id}
                  className="p-5 rounded-[14px] bg-[#F4F5F0] border border-[#E3E7E4] space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[18px] font-bold text-[#1F3B3B]">
                        {dm.doctor.name}
                      </div>
                      <div className="text-[14px] text-[#5C6F6F]">
                        {dm.doctor.room} — Base: {dm.doctor.baseMins}m | Pf: {dm.doctor.paceFactor}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-[10px] text-xs font-bold bg-[#E3F0F5] text-[#386868] border border-[#80B0B0]">
                      {dm.paceStatus}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 pt-2 text-center">
                    <div className="bg-white p-2.5 rounded-[10px] border border-[#DCE3E0]">
                      <div className="text-xs text-[#5C6F6F] font-semibold">Now Serving</div>
                      <div className="text-[16px] font-extrabold text-[#1F3B3B] mt-0.5">
                        {dm.activePatient ? dm.activePatient.token : 'Ready'}
                      </div>
                    </div>
                    <div className="bg-white p-2.5 rounded-[10px] border border-[#DCE3E0]">
                      <div className="text-xs text-[#5C6F6F] font-semibold">In Line</div>
                      <div className="text-[16px] font-extrabold text-[#1F3B3B] mt-0.5">
                        {dm.waitingCount}
                      </div>
                    </div>
                    <div className="bg-white p-2.5 rounded-[10px] border border-[#DCE3E0]">
                      <div className="text-xs text-[#5C6F6F] font-semibold">Est. Wait</div>
                      <div className="text-[16px] font-extrabold text-[#386868] mt-0.5 fc-tabular">
                        {dm.activeWaitingMins}m
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cross-Doctor Equilibrium Load Balancer Section */}
          <div className="bg-white rounded-[16px] p-6 border border-[#DCE3E0] shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E5E9E6]">
              <div>
                <h2 className="text-[20px] font-bold text-[#1F3B3B] flex items-center gap-2">
                  <Shuffle className="w-5 h-5 text-[#386868]" />
                  <span>Automatic Walk-In Overload Shifting</span>
                </h2>
                <p className="text-[14px] text-[#5C6F6F] mt-0.5 leading-relaxed">
                  Equilibrium balancer moves eligible walk-in tokens from congested clinicians to
                  faster doctors in <strong>{deptInfo.dept.name}</strong>, while preserving specific doctor
                  requests and report follow-up continuity.
                </p>
              </div>

              <button
                type="button"
                onClick={runAutomaticLoadBalance}
                className="px-4 py-2.5 rounded-[12px] bg-[#386868] hover:bg-[#509090] text-white text-[14px] font-bold shrink-0 transition cursor-pointer shadow-xs flex items-center gap-2"
              >
                <Shuffle className="w-4 h-4" />
                <span>Run Auto-Balance Now</span>
              </button>
            </div>

            {deptOpportunities.length === 0 ? (
              <div className="p-4 rounded-[12px] bg-[#E3F0F5] text-[14px] text-[#1F3B3B] font-semibold flex items-center gap-2">
                <Check className="w-5 h-5 text-[#386868]" />
                <span>
                  All clinicians in {deptInfo.dept.name} are currently balanced within the 15-minute
                  equilibrium threshold.
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                {deptOpportunities.map((opp, idx) => (
                  <div
                    key={idx}
                    className="p-4 sm:p-5 rounded-[14px] bg-[#F3F1DC] border border-[#D8D3A8] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
                  >
                    <div className="space-y-1">
                      <div className="text-[16px] font-bold text-[#1F3B3B] flex items-center gap-2">
                        <span>{opp.fromDoctor.name}</span>
                        <ArrowRight className="w-4 h-4 text-[#386868]" />
                        <span>{opp.toDoctor.name}</span>
                      </div>
                      <p className="text-[14px] text-[#1F3B3B] leading-relaxed">
                        Eligible tokens to shift:{' '}
                        <strong>{opp.eligibleTokens.map((t) => t.token).join(', ')}</strong> —
                        estimated patient wait time savings: <strong>~{opp.timeSavedMins} minutes</strong>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        opp.eligibleTokens.forEach((t) =>
                          shiftTokenToDoctor(t.id, opp.toDoctor.id, 'Department Overload Auto-Shift')
                        )
                      }
                      className="px-4 py-2 rounded-[10px] bg-[#386868] hover:bg-[#509090] text-white text-[14px] font-bold shrink-0 transition cursor-pointer shadow-xs"
                    >
                      Shift Eligible Tokens
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
