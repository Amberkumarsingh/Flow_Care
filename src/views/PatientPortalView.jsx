// ============================================================================
// FlowCare Patient Portal & Live Queue Tracker View
// Displays live boarding pass, two-tier gatekeeping, fast-track switches,
// 30-minute surge protocol options, milestone alerts, and care journey.
// ============================================================================

import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Clock,
  Bell,
  FileText,
  Check,
  Zap,
  QrCode,
  ArrowRightLeft,
  CalendarClock,
  FlaskConical,
  AlertTriangle,
  Stethoscope
} from 'lucide-react';
import { useFlowCare } from '../context/FlowCareContext.jsx';
import { StatusBadge, TokenBoardingPassModal } from '../components/CommonUI.jsx';
import { checkPatientFastTrackEligibility } from '../engine/queueEngine.js';
import { JOURNEY_STAGES } from '../config/constants.js';

export default function PatientPortalView() {
  const {
    patients,
    doctors,
    engineState,
    selectedTokenForTracking,
    setSelectedTokenForTracking,
    shiftTokenToDoctor,
    submitPreConsultTriage,
    triggerParallelLab,
    claimDeferredEveningSlot
  } = useFlowCare();

  const [searchInput, setSearchInput] = useState(selectedTokenForTracking || 'A-044');
  const [triageNote, setTriageNote] = useState('');
  const [showQrModal, setShowQrModal] = useState(false);

  useEffect(() => {
    if (selectedTokenForTracking) setSearchInput(selectedTokenForTracking);
  }, [selectedTokenForTracking]);

  const trackedPatient = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    return (
      patients.find((p) => p.token.toLowerCase() === q) ||
      patients.find((p) => p.name.toLowerCase().includes(q)) ||
      patients[1] ||
      patients[0]
    );
  }, [patients, searchInput]);

  const pred = trackedPatient ? engineState.patientPredictions[trackedPatient.id] : null;
  const deptInfo = trackedPatient ? engineState.deptMetrics[trackedPatient.department] : null;

  // Fast-track doctor switch eligibility (Layer 4)
  const fasterDoctorOption = useMemo(() => {
    return checkPatientFastTrackEligibility(
      trackedPatient,
      pred,
      doctors,
      engineState.doctorMetrics
    );
  }, [trackedPatient, pred, doctors, engineState.doctorMetrics]);

  // Queue visual progress percentage
  const progressPct = useMemo(() => {
    if (!trackedPatient) return 0;
    if (trackedPatient.status === 'Completed') return 100;
    if (trackedPatient.status === 'In Consultation') return 50;
    const ahead = pred?.patientsAhead ?? 3;
    return Math.max(15, Math.min(90, 90 - ahead * 14));
  }, [trackedPatient, pred]);

  return (
    <div className="space-y-6">
      {/* Search & Quick Token Selector Bar */}
      <div className="bg-white rounded-[16px] p-4 sm:p-5 border border-[#DCE3E0] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#509090] absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search token ID (e.g. A-042, A-044) or patient name..."
            className="w-full pl-10 pr-4 py-2.5 rounded-[10px] border border-[#DCE3E0] text-[15px] focus:outline-none focus:border-[#386868]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-bold text-[#5C6F6F]">Quick Tokens:</span>
          {patients.slice(0, 7).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSearchInput(p.token);
                setSelectedTokenForTracking(p.token);
              }}
              className={`px-3 py-1 rounded-[8px] text-[13px] font-bold border transition cursor-pointer ${
                trackedPatient?.id === p.id
                  ? 'bg-[#386868] text-white border-[#386868]'
                  : 'bg-[#F4F5F0] text-[#1F3B3B] border-[#DCE3E0] hover:border-[#386868]'
              }`}
            >
              {p.token}
            </button>
          ))}
        </div>
      </div>

      {trackedPatient && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Patient Card & Actions */}
          <div className="lg:col-span-7 space-y-5">
            {/* Live Boarding Pass Card */}
            <div
              className={`rounded-[16px] p-6 sm:p-8 border shadow-sm transition-all relative overflow-hidden ${
                pred?.isGreenBoardingPass
                  ? 'bg-[#386868] text-white border-[#386868]'
                  : 'bg-[#1F3B3B] text-white border-[#1F3B3B]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[10px] text-[13px] font-bold bg-white/15 text-white backdrop-blur-xs">
                    {pred?.isGreenBoardingPass
                      ? 'Green Boarding Pass — Inner Waiting Zone'
                      : 'Virtual Waiting Zone — Main Lounge'}
                  </span>
                  <div className="text-4xl sm:text-5xl font-extrabold mt-3 tracking-tight fc-tabular">
                    {trackedPatient.token}
                  </div>
                  <p className="text-[16px] text-white/90 mt-1 font-semibold">
                    {trackedPatient.name}{' '}
                    <span className="text-white/70 font-normal">
                      ({trackedPatient.age}y — {trackedPatient.visitType})
                    </span>
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <StatusBadge status={trackedPatient.status} />
                  <button
                    type="button"
                    onClick={() => setShowQrModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Digital Pass</span>
                  </button>
                </div>
              </div>

              {/* Dynamic Wait Box */}
              <div className="mt-6 bg-white/10 rounded-[14px] p-4 sm:p-5 space-y-3.5 border border-white/15">
                {trackedPatient.status === 'Completed' ? (
                  <div className="text-[16px] font-bold text-white">
                    Visit Complete. Full clinical summary recorded below.
                  </div>
                ) : trackedPatient.status === 'In Consultation' ? (
                  <div>
                    <div className="text-[13px] font-semibold text-white/80">Active In Cabin</div>
                    <div className="text-[22px] font-bold mt-0.5">
                      Currently consulting with {pred?.doctorName} in {pred?.room}
                    </div>
                  </div>
                ) : pred?.isGreenBoardingPass ? (
                  <div>
                    <div className="text-[13px] font-semibold text-white/85 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Top of Line ({pred.patientsAhead} ahead)</span>
                    </div>
                    <div className="text-[24px] font-extrabold mt-0.5">
                      Please wait near {pred.room} — approx. {pred.estimatedWaitMins} mins
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="text-[13px] font-semibold text-white/85">
                      30-Minute Reporting Window
                    </div>
                    <div className="text-[24px] font-extrabold mt-0.5 tracking-tight fc-tabular">
                      {pred?.reportingWindow}
                    </div>
                    <p className="text-[14px] text-white/85 mt-1 leading-relaxed">
                      {pred?.patientsAhead} patients ahead. Your status will switch to Green Boarding
                      Pass when 2 patients remain.
                    </p>
                  </div>
                )}

                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-[13px] text-white/90">
                    <span>Clinician: <strong>{pred?.doctorName}</strong></span>
                    <span>{pred?.paceLabel}</span>
                  </div>
                  <div className="w-full h-2.5 bg-black/25 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-white rounded-full transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Layer 4: Patient Fast-Track Switch (With Guardrails) */}
            {fasterDoctorOption && (
              <div className="bg-[#F3F1DC] border border-[#D8D3A8] rounded-[14px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[#386868] font-bold text-[15px]">
                    <Zap className="w-4 h-4 fill-current" />
                    <span>Faster Clinician Available in {trackedPatient.department}</span>
                  </div>
                  <p className="text-[14px] text-[#1F3B3B] leading-relaxed">
                    Save approx. <strong>{fasterDoctorOption.savedMins} minutes</strong> by switching to{' '}
                    <strong>{fasterDoctorOption.doctor.name}</strong> ({fasterDoctorOption.doctor.room}).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    shiftTokenToDoctor(
                      trackedPatient.id,
                      fasterDoctorOption.doctor.id,
                      'Patient Fast-Track 1-Tap Switch'
                    )
                  }
                  className="px-4 py-2.5 rounded-[12px] bg-[#386868] hover:bg-[#509090] text-white text-[14px] font-bold transition shrink-0 cursor-pointer shadow-xs flex items-center justify-center gap-2"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                  <span>Switch & Save {fasterDoctorOption.savedMins}m</span>
                </button>
              </div>
            )}

            {/* Layer 4: 30-Minute Surge Protocol Actions */}
            {deptInfo?.surgeActive && trackedPatient.status === 'Waiting' && (
              <div className="bg-white rounded-[16px] p-5 border border-[#80B0B0] shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-3">
                  <div className="flex items-center gap-2 text-[#386868] font-bold text-[16px]">
                    <AlertTriangle className="w-5 h-5" />
                    <span>30-Minute Surge Protocol Active</span>
                  </div>
                  <span className="text-[12px] font-bold px-2 py-0.5 rounded bg-[#E3F0F5] text-[#386868]">
                    Saves Cabin Time
                  </span>
                </div>

                {/* 1. 60-Second Pre-Consult Triage */}
                {!trackedPatient.triageCompleted ? (
                  <div className="space-y-2">
                    <p className="text-[14px] text-[#1F3B3B] font-semibold">
                      Submit 60-second vitals & symptoms to reduce clinical examination time by 35%:
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={triageNote}
                        onChange={(e) => setTriageNote(e.target.value)}
                        placeholder="e.g. BP 120/80, mild fever 99.2F since yesterday..."
                        className="flex-1 px-3 py-2 rounded-[8px] border border-[#DCE3E0] text-[14px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (triageNote.trim()) {
                            submitPreConsultTriage(trackedPatient.id, triageNote);
                            setTriageNote('');
                          }
                        }}
                        className="px-4 py-2 rounded-[10px] bg-[#386868] hover:bg-[#509090] text-white text-[13px] font-bold shrink-0 cursor-pointer"
                      >
                        Submit Triage Note
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-[13px] font-bold text-[#386868] bg-[#E3F0F5] p-2.5 rounded-[10px] flex items-center gap-2">
                    <Check className="w-4 h-4" />
                    <span>Pre-consult triage submitted. 35% time reduction applied.</span>
                  </div>
                )}

                {/* 2. Parallel Diagnostic / Lab Sequencing */}
                {trackedPatient.services.includes('Laboratory') &&
                  !trackedPatient.parallelLabDone && (
                    <div className="pt-2 border-t border-[#E5E9E6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-[14px] font-bold text-[#1F3B3B] flex items-center gap-1.5">
                          <FlaskConical className="w-4 h-4 text-[#386868]" />
                          <span>Parallel Diagnostic Sequencing</span>
                        </div>
                        <p className="text-xs text-[#5C6F6F]">
                          Complete routine blood/lab tests right now while holding your OPD queue spot.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => triggerParallelLab(trackedPatient.id)}
                        className="px-3.5 py-2 rounded-[10px] bg-[#386868] hover:bg-[#509090] text-white text-[13px] font-bold shrink-0 cursor-pointer"
                      >
                        Start Routine Lab Tests
                      </button>
                    </div>
                  )}

                {/* 3. Deferred Priority Evening Slot Option */}
                <div className="pt-2 border-t border-[#E5E9E6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[14px] font-bold text-[#1F3B3B] flex items-center gap-1.5">
                      <CalendarClock className="w-4 h-4 text-[#386868]" />
                      <span>Prefer to Avoid Peak Hours?</span>
                    </div>
                    <p className="text-xs text-[#5C6F6F]">
                      Exchange your current wait for an Evening Priority Slot (5:30 PM).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => claimDeferredEveningSlot(trackedPatient.id)}
                    className="px-3.5 py-2 rounded-[10px] bg-[#F4F5F0] hover:bg-[#E5E9E6] border border-[#DCE3E0] text-[#1F3B3B] text-[13px] font-bold shrink-0 cursor-pointer"
                  >
                    Claim Evening Slot (5:30 PM)
                  </button>
                </div>
              </div>
            )}

            {/* Milestone Alerts Feed (Deadband Filtered) */}
            <div className="bg-white rounded-[16px] p-5 border border-[#DCE3E0] shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-3">
                <h3 className="text-[18px] font-bold text-[#1F3B3B] flex items-center gap-2">
                  <Bell className="w-5 h-5 text-[#386868]" strokeWidth={1.75} />
                  <span>Milestone Alerts</span>
                </h3>
                <span className="text-[12px] text-[#5C6F6F] font-semibold">
                  Anti-fatigue deadband active
                </span>
              </div>
              <div className="space-y-2">
                {trackedPatient.alerts.map((al, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-[12px] bg-[#F4F5F0] border border-[#E3E7E4] flex items-start justify-between gap-3 text-[14px]"
                  >
                    <div>
                      <div className="font-bold text-[#1F3B3B]">{al.title}</div>
                      <div className="text-[#5C6F6F] mt-0.5 text-xs">{al.detail}</div>
                    </div>
                    <span className="text-[12px] text-[#5C6F6F] shrink-0 fc-tabular">
                      {new Date(al.time).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Clinical Journey & Recorded History */}
          <div className="lg:col-span-5 space-y-5">
            {/* 5-Stage Patient Care Journey */}
            <div className="bg-white rounded-[16px] p-6 border border-[#DCE3E0] shadow-xs">
              <h3 className="text-[20px] font-bold text-[#1F3B3B]">Clinical Care Journey</h3>
              <p className="text-[14px] text-[#5C6F6F] mt-0.5">
                Stage progression for {trackedPatient.token}.
              </p>

              <div className="mt-5 space-y-4">
                {JOURNEY_STAGES.map((stage, idx) => {
                  const done = trackedPatient.completedStages.includes(stage);
                  const current =
                    trackedPatient.currentStage === stage &&
                    trackedPatient.status !== 'Completed';

                  return (
                    <div key={stage} className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-[13px] font-bold shrink-0 transition-colors ${
                          done
                            ? 'bg-[#386868] text-white shadow-xs'
                            : current
                            ? 'bg-[#509090] text-white shadow-xs animate-pulse'
                            : 'bg-[#F4F5F0] text-[#5C6F6F]'
                        }`}
                      >
                        {done ? <Check className="w-4 h-4" strokeWidth={2} /> : idx + 1}
                      </div>
                      <div className="flex-1">
                        <div className="text-[15px] font-bold text-[#1F3B3B]">{stage}</div>
                        <div className="text-[13px] text-[#5C6F6F]">
                          {done
                            ? 'Completed'
                            : current
                            ? `Active (${trackedPatient.department})`
                            : 'Pending'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Visit Event Log */}
            <div className="bg-white rounded-[16px] p-6 border border-[#DCE3E0] shadow-xs">
              <h3 className="text-[20px] font-bold text-[#1F3B3B] mb-3 flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#386868]" strokeWidth={1.75} />
                <span>Visit Audit Log ({trackedPatient.token})</span>
              </h3>
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {trackedPatient.history.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-[12px] bg-[#F4F5F0] border border-[#E3E7E4] text-[13px] space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#386868]">[{item.stage}]</span>
                      <span className="text-[12px] text-[#5C6F6F] fc-tabular">
                        {new Date(item.time).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    <p className="text-[#1F3B3B] leading-relaxed">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR Boarding Pass Modal */}
      {showQrModal && (
        <TokenBoardingPassModal
          patient={trackedPatient}
          prediction={pred}
          onClose={() => setShowQrModal(false)}
        />
      )}
    </div>
  );
}
