// ============================================================================
// FlowCare Staff Queue Operations View
// Manages cabin consultations, 90-second anti-idle door swaps,
// zero-idle cushioning, and department transfers.
// ============================================================================

import React, { useState, useMemo } from 'react';
import {
  Play,
  Clock,
  CheckCircle2,
  PauseCircle,
  ArrowRightLeft,
  SkipForward,
  Timer,
  Eye,
  X,
  Stethoscope,
  UserCheck,
  AlertCircle
} from 'lucide-react';
import { useFlowCare } from '../context/FlowCareContext.jsx';
import { StatusBadge } from '../components/CommonUI.jsx';
import { formatDurationMMSS, getDoorRemainingSec } from '../engine/queueEngine.js';

export default function StaffQueueView() {
  const {
    doctors,
    departments,
    engineState,
    nowMs,
    callNextPatient,
    triggerDoorHoldSwap,
    checkInHoldPatient,
    startConsultation,
    completeConsultation,
    transferPatientDepartment,
    skipPatient
  } = useFlowCare();

  const [selectedDoctorId, setSelectedDoctorId] = useState(doctors[0]?.id || 'doc-1');
  const [transferPat, setTransferPat] = useState(null);
  const [targetDept, setTargetDept] = useState('Laboratory');
  const [detailPat, setDetailPat] = useState(null);

  const docMetric =
    engineState.doctorMetrics[selectedDoctorId] || Object.values(engineState.doctorMetrics)[0];
  const activePatient = docMetric?.activePatient;
  const waitingList = docMetric?.waitingList || [];

  const consultElapsedMs =
    activePatient?.consultationStartTime ? nowMs - activePatient.consultationStartTime : 0;

  // 90-second door entry countdown
  const doorRemainingSec = useMemo(() => {
    return getDoorRemainingSec(activePatient?.doorTimerStart, nowMs, 90);
  }, [activePatient?.doorTimerStart, nowMs]);

  return (
    <div className="space-y-6">
      {/* Header and Clinician Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold text-[#1F3B3B]">
            Staff Queue Operations
          </h1>
          <p className="text-[15px] text-[#5C6F6F]">
            Manage active consultations, 90-second door timers, and department transfers.
          </p>
        </div>

        <select
          value={selectedDoctorId}
          onChange={(e) => setSelectedDoctorId(e.target.value)}
          className="px-4 py-2.5 rounded-[10px] bg-white border border-[#DCE3E0] text-[15px] font-bold text-[#1F3B3B] shadow-xs cursor-pointer focus:outline-none focus:border-[#386868]"
        >
          {doctors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.department} — {d.name} ({d.room})
            </option>
          ))}
        </select>
      </div>

      {/* Main Cabin Live Operations Banner */}
      <div className="bg-[#386868] text-white rounded-[16px] p-6 sm:p-8 shadow-md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Active Serving Patient Info */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-[10px] text-[13px] font-bold bg-white/15 text-white">
                Now Serving
              </span>
              <span className="px-3 py-1 rounded-[10px] text-[13px] font-semibold bg-white/10 text-white/90">
                {docMetric?.paceStatus}
              </span>
            </div>

            {activePatient ? (
              <div>
                <div className="text-4xl sm:text-5xl font-extrabold tracking-tight fc-tabular">
                  {activePatient.token}
                </div>
                <div className="text-[20px] font-bold text-white mt-1">
                  {activePatient.name}{' '}
                  <span className="text-[15px] font-normal text-white/80">
                    ({activePatient.age}y — {activePatient.visitType})
                  </span>
                </div>

                {/* 90-Second Door Timer Bar */}
                {doorRemainingSec !== null && (
                  <div className="mt-3 space-y-1.5 bg-black/20 p-3 rounded-[10px] border border-white/15">
                    <div className="flex justify-between items-center text-xs font-bold text-white">
                      <span className="flex items-center gap-1.5">
                        <Timer className="w-4 h-4 text-amber-300" />
                        <span>Door Entry Countdown:</span>
                      </span>
                      <span className="text-amber-300 font-extrabold fc-tabular">
                        {doorRemainingSec}s remaining
                      </span>
                    </div>
                    <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ${
                          doorRemainingSec <= 20 ? 'bg-rose-400' : 'bg-amber-300'
                        }`}
                        style={{ width: `${(doorRemainingSec / 90) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="text-[28px] font-bold text-white">Cabin Ready</div>
                <p className="text-[14px] text-white/85 mt-1 leading-relaxed">
                  Doctor is ready. Click "Call next patient" to call the first token from the inner
                  cushion.
                </p>
              </div>
            )}

            <div className="text-[14px] text-white/90 pt-1 font-semibold flex items-center gap-2">
              <Stethoscope className="w-4 h-4" />
              <span>
                {docMetric?.doctor.name} — {docMetric?.doctor.room} ({docMetric?.doctor.department})
              </span>
            </div>
          </div>

          {/* Metric Badges */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-3">
            <div className="bg-white/10 border border-white/15 rounded-[12px] p-3.5">
              <div className="text-xs text-white/80 font-semibold">Active Timer</div>
              <div className="text-[22px] font-bold text-white mt-1 fc-tabular">
                {activePatient?.consultationStartTime
                  ? formatDurationMMSS(consultElapsedMs)
                  : '00:00'}
              </div>
            </div>

            <div className="bg-white/10 border border-white/15 rounded-[12px] p-3.5">
              <div className="text-xs text-white/80 font-semibold">Patients Waiting</div>
              <div className="text-[22px] font-bold mt-1">{docMetric?.waitingCount ?? 0}</div>
            </div>

            <div className="bg-white/10 border border-white/15 rounded-[12px] p-3.5">
              <div className="text-xs text-white/80 font-semibold">Est. Total Queue</div>
              <div className="text-[22px] font-bold text-white mt-1">
                {docMetric?.activeWaitingMins ?? 0}m
              </div>
            </div>

            <div className="bg-white/10 border border-white/15 rounded-[12px] p-3.5">
              <div className="text-xs text-white/80 font-semibold">Cushion Target</div>
              <div className="text-[22px] font-bold text-white mt-1">
                {docMetric?.cushionTarget ?? 2} tokens
              </div>
            </div>
          </div>

          {/* Operational Action Buttons */}
          <div className="lg:col-span-3 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => callNextPatient(selectedDoctorId)}
              className="w-full py-2.5 px-4 rounded-[12px] bg-white text-[#1F3B3B] hover:bg-[#F4F5F0] font-bold text-[14px] flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Call Next Patient</span>
            </button>

            <button
              type="button"
              onClick={() => activePatient && startConsultation(activePatient.id)}
              disabled={!activePatient || Boolean(activePatient.consultationStartTime)}
              className="w-full py-2.5 px-4 rounded-[12px] bg-white/15 text-white hover:bg-white/25 disabled:opacity-40 font-bold text-[14px] flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Clock className="w-4 h-4" />
              <span>Start Consultation</span>
            </button>

            <button
              type="button"
              onClick={() => activePatient && completeConsultation(activePatient.id)}
              disabled={!activePatient || !activePatient.consultationStartTime}
              className="w-full py-2.5 px-4 rounded-[12px] bg-[#1F3B3B] hover:bg-[#2C5252] disabled:opacity-40 text-white font-bold text-[14px] flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Complete & Next</span>
            </button>

            {/* Door Hold Swap Button (Zero-Idle Anti-Door Delay) */}
            {activePatient && !activePatient.consultationStartTime && (
              <button
                type="button"
                onClick={() => triggerDoorHoldSwap(selectedDoctorId)}
                className="w-full py-2 px-3 rounded-[12px] bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold text-[13px] flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <PauseCircle className="w-4 h-4" />
                <span>Door Hold Swap (0s Idle)</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!activePatient) return;
                  setTargetDept('Laboratory');
                  setTransferPat(activePatient);
                }}
                disabled={!activePatient}
                className="py-2 px-3 rounded-[10px] bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white font-semibold text-[13px] flex items-center justify-center gap-1 cursor-pointer"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>Transfer</span>
              </button>
              <button
                type="button"
                onClick={() => activePatient && skipPatient(activePatient.id)}
                disabled={!activePatient}
                className="py-2 px-3 rounded-[10px] bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white font-semibold text-[13px] flex items-center justify-center gap-1 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
                <span>Skip</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Waiting Queue Table */}
      <div className="bg-white rounded-[16px] border border-[#DCE3E0] overflow-hidden shadow-xs">
        <div className="p-5 border-b border-[#E5E9E6] flex items-center justify-between">
          <div>
            <h2 className="text-[20px] font-bold text-[#1F3B3B]">
              Waiting Queue for {docMetric?.doctor.name}
            </h2>
            <p className="text-[14px] text-[#5C6F6F]">
              Top 3 patients hold Green Boarding Passes in the inner cabin corridor.
            </p>
          </div>
          <span className="text-[13px] font-bold px-3 py-1 rounded-[10px] bg-[#F4F5F0] text-[#1F3B3B]">
            {waitingList.length} in queue
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F4F5F0] text-[13px] font-bold text-[#1F3B3B] border-b border-[#DCE3E0]">
                <th className="py-3 px-4">Pos</th>
                <th className="py-3 px-4">Token</th>
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4">Visit Type</th>
                <th className="py-3 px-4">Gate Zone</th>
                <th className="py-3 px-4">Est. Wait</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E9E6] text-[14px]">
              {waitingList.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#5C6F6F]">
                    No patients currently waiting for this clinician.
                  </td>
                </tr>
              ) : (
                waitingList.map((p, idx) => {
                  const pred = engineState.patientPredictions[p.id];
                  const isHold = p.status === 'HOLD_AT_DOOR';

                  return (
                    <tr key={p.id} className="hover:bg-[#F4F5F0]/60 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-[#5C6F6F]">#{idx + 1}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-[8px] bg-[#386868] text-white font-extrabold text-xs fc-tabular">
                          {p.token}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#1F3B3B]">{p.name}</div>
                        <div className="text-[12px] text-[#5C6F6F]">{p.services.join(' → ')}</div>
                      </td>
                      <td className="py-3.5 px-4 text-[#1F3B3B]">{p.visitType}</td>
                      <td className="py-3.5 px-4">
                        {isHold ? (
                          <StatusBadge status="HOLD_AT_DOOR" />
                        ) : pred?.isGreenBoardingPass ? (
                          <span className="px-2.5 py-1 rounded-[10px] bg-[#E3F0F5] text-[#386868] border border-[#80B0B0] font-bold text-xs">
                            Green Pass
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-[10px] bg-[#F4F5F0] text-[#5C6F6F] text-xs">
                            Virtual Zone
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-[#386868] fc-tabular">
                        {pred?.estimatedWaitMins ?? 0}m
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex gap-1.5">
                          {isHold && (
                            <button
                              type="button"
                              onClick={() => checkInHoldPatient(p.id)}
                              className="px-2.5 py-1 rounded-[8px] bg-[#386868] hover:bg-[#509090] text-white text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                              title="Check in at door"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Check In</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDetailPat(p)}
                            className="p-1.5 rounded-[8px] border border-[#DCE3E0] hover:bg-[#F4F5F0] text-[#1F3B3B] cursor-pointer"
                            title="Inspect history"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTargetDept('Laboratory');
                              setTransferPat(p);
                            }}
                            className="p-1.5 rounded-[8px] border border-[#DCE3E0] hover:bg-[#F4F5F0] text-[#1F3B3B] cursor-pointer"
                            title="Transfer department"
                          >
                            <ArrowRightLeft className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Department Transfer Modal */}
      {transferPat && (
        <div className="fixed inset-0 z-50 bg-[#1F3B3B]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[16px] border border-[#DCE3E0] max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-[20px] font-bold text-[#1F3B3B]">
              Transfer Token {transferPat.token} ({transferPat.name})
            </h3>
            <p className="text-[14px] text-[#5C6F6F]">
              Select the destination hospital service or department:
            </p>
            <select
              value={targetDept}
              onChange={(e) => setTargetDept(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#DCE3E0] text-[15px] bg-white cursor-pointer"
            >
              {departments
                .filter((d) => d.name !== transferPat.department)
                .map((d) => (
                  <option key={d.id} value={d.name}>
                    {d.name} ({d.room})
                  </option>
                ))}
            </select>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setTransferPat(null)}
                className="px-4 py-2 rounded-[10px] text-[14px] font-semibold bg-[#F4F5F0] text-[#1F3B3B] hover:bg-[#E5E9E6]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  transferPatientDepartment(transferPat.id, targetDept);
                  setTransferPat(null);
                }}
                className="px-4 py-2 rounded-[10px] text-[14px] font-bold bg-[#386868] text-white hover:bg-[#509090]"
              >
                Confirm Transfer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Patient Detail / History Modal */}
      {detailPat && (
        <div className="fixed inset-0 z-50 bg-[#1F3B3B]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[16px] border border-[#DCE3E0] max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-3">
              <h3 className="text-[20px] font-bold text-[#1F3B3B]">
                Patient Record — {detailPat.token}
              </h3>
              <button
                type="button"
                onClick={() => setDetailPat(null)}
                className="p-1 rounded-full text-[#5C6F6F] hover:bg-[#F4F5F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#F4F5F0] p-3.5 rounded-[12px] space-y-1 text-[14px]">
              <div><strong>Name:</strong> {detailPat.name} ({detailPat.age} years)</div>
              <div><strong>Visit Type:</strong> {detailPat.visitType}</div>
              <div><strong>Notes:</strong> {detailPat.notes || 'None recorded'}</div>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto text-[13px]">
              <div className="font-bold text-[#1F3B3B]">Audit Timeline:</div>
              {detailPat.history.map((h, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-[10px] bg-[#F4F5F0] border border-[#E3E7E4] flex justify-between gap-2"
                >
                  <span>
                    <strong className="text-[#386868]">[{h.stage}]</strong> {h.note}
                  </span>
                  <span className="text-[#5C6F6F] shrink-0 fc-tabular">
                    {new Date(h.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
