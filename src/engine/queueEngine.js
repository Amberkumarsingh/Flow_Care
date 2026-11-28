// ============================================================================
// FlowCare 4-Layer Queue Intelligence Pure Mathematical Engine
// All calculations are pure, side-effect-free, and deterministic.
// ============================================================================

import { VISIT_WEIGHTS } from '../config/constants.js';

/**
 * Clamps a numerical value within bounds [min, max].
 */
export const clamp = (val, min, max) => Math.min(Math.max(val, min), max);

/**
 * Layer 1: Exponentially Weighted Moving Average (EWMA) Pace Factor (Pf).
 * Pf_new = clamp(alpha * clamp(T_actual / T_base, 0.5, 2.2) + (1 - alpha) * Pf_old, 0.5, 2.2)
 *
 * @param {number} oldPace - Current pace factor (e.g. 1.0)
 * @param {number} actualMins - Elapsed consultation duration in minutes
 * @param {number} baseMins - Baseline allocated minutes (e.g. 10)
 * @param {number} alpha - Smoothing factor (default 0.35)
 * @returns {number} Updated pace factor rounded to 2 decimals
 */
export function computeUpdatedEwmaPace(oldPace, actualMins, baseMins, alpha = 0.35) {
  const safeBase = Math.max(1, Number(baseMins) || 10);
  const ratio = clamp(actualMins / safeBase, 0.5, 2.2);
  const next = alpha * ratio + (1 - alpha) * (Number(oldPace) || 1.0);
  const clamped = clamp(next, 0.5, 2.2);
  return Math.round((clamped + Number.EPSILON) * 100) / 100;
}

/**
 * Calculates effective visit weight multiplier Wv.
 * If pre-consult triage note is completed, applies 0.65x multiplier (saving 35% clinical exam time).
 *
 * @param {string} visitType - 'New Consultation' | 'Report / Follow-up' | 'Complex / Procedure'
 * @param {boolean} triageCompleted - Whether 60s pre-consult triage is submitted
 * @returns {number}
 */
export function getVisitWeight(visitType, triageCompleted = false) {
  const baseWeight = VISIT_WEIGHTS[visitType] ?? 1.0;
  return triageCompleted ? baseWeight * 0.65 : baseWeight;
}

/**
 * Layer 1: Live Remaining Cabin Time (T_rem) for an active consultation.
 * T_rem = Math.max(2, (T_base * Pf * Wv) - elapsedMins)
 *
 * @param {object|null} activePatient
 * @param {object} doctor
 * @param {number} nowMs
 * @returns {number} Remaining minutes
 */
export function getDoctorRemainingMins(activePatient, doctor, nowMs) {
  if (!activePatient) return 0;
  const weight = getVisitWeight(activePatient.visitType, activePatient.triageCompleted);
  const expectedTotal = doctor.baseMins * doctor.paceFactor * weight;

  if (!activePatient.consultationStartTime) {
    return Math.max(2, Math.round(expectedTotal));
  }

  const elapsedMins = Math.max(0, (nowMs - activePatient.consultationStartTime) / 60000);
  return Math.max(2, Math.round(expectedTotal - elapsedMins));
}

/**
 * Layer 2: Rolling Cushion Target Buffer (B_target).
 * B_target = Math.max(1, Math.ceil(15 / Math.max(2, T_base * Pf)))
 *
 * @param {number} baseMins
 * @param {number} paceFactor
 * @returns {number} Target patient count for inner corridor cushion
 */
export function computeCushionTarget(baseMins, paceFactor) {
  const expectedSlot = Math.max(2, (Number(baseMins) || 10) * (Number(paceFactor) || 1.0));
  return Math.max(1, Math.ceil(15 / expectedSlot));
}

/**
 * Formats a 30-minute reporting window for the Virtual Waiting Zone.
 *
 * @param {number} nowMs
 * @param {number} waitMins
 * @returns {string} E.g. "10:15 AM – 10:45 AM"
 */
export function formatReportingWindow(nowMs, waitMins) {
  const start = new Date(nowMs + Math.max(5, waitMins - 10) * 60000);
  const end = new Date(start.getTime() + 30 * 60000);
  const fmt = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return `${fmt(start)} – ${fmt(end)}`;
}

/**
 * Formats milliseconds into MM:SS format with tabular numerals.
 *
 * @param {number} ms
 * @returns {string} E.g. "04:32"
 */
export function formatDurationMMSS(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Calculates remaining seconds in the 90-second anti-idle door countdown.
 *
 * @param {number|null} doorTimerStart
 * @param {number} nowMs
 * @param {number} timeoutSec - Default 90 seconds
 * @returns {number|null} Remaining seconds or null if not running
 */
export function getDoorRemainingSec(doorTimerStart, nowMs, timeoutSec = 90) {
  if (!doorTimerStart) return null;
  const elapsedSec = Math.floor((nowMs - doorTimerStart) / 1000);
  return Math.max(0, timeoutSec - elapsedSec);
}

/**
 * Layer 3: Deadband Alert Filter (Anti-Alert-Fatigue).
 * Milestone alerts are permitted ONLY when:
 * 1. A lifecycle transition occurs (Registration, Green Boarding Pass, Called, Completed), OR
 * 2. |newWaitMins - lastNotifiedWait| >= 7 minutes AND pingCount < 3.
 *
 * @param {Array} currentAlerts
 * @param {number} newWaitMins
 * @param {number|null} lastNotifiedWait
 * @param {string} prevStageOrZone
 * @param {string} newStageOrZone
 * @returns {boolean} Whether an alert should be emitted
 */
export function shouldEmitMilestoneAlert(
  currentAlerts,
  newWaitMins,
  lastNotifiedWait,
  prevStageOrZone,
  newStageOrZone
) {
  const pingCount = currentAlerts ? currentAlerts.length : 0;
  if (pingCount >= 3) return false;

  // Lifecycle transition always fires
  if (prevStageOrZone !== newStageOrZone) return true;

  // Deadband 7-minute filter
  if (lastNotifiedWait === null || lastNotifiedWait === undefined) return true;
  return Math.abs(newWaitMins - lastNotifiedWait) >= 7;
}

/**
 * Layer 3: Computes Doctor Congestion Index & Effective Queue Load.
 * CongestionIndex = activeWaitingMins / Math.max(30, remainingShiftMins)
 * EffectiveLoad = T_rem + queueWeightedMins
 *
 * @param {number} tRem
 * @param {number} queueWeightedMins
 * @param {number} remainingShiftMins
 * @returns {{ activeWaitingMins: number, congestionIndex: number, effectiveLoad: number }}
 */
export function computeDoctorLoadMetrics(tRem, queueWeightedMins, remainingShiftMins) {
  const activeWaitingMins = Math.round(tRem + queueWeightedMins);
  const safeShift = Math.max(30, remainingShiftMins || 180);
  const congestionIndex = Number((activeWaitingMins / safeShift).toFixed(2));
  const effectiveLoad = Number((tRem + queueWeightedMins).toFixed(1));
  return { activeWaitingMins, congestionIndex, effectiveLoad };
}

/**
 * Layer 3: Cross-Doctor Equilibrium Load Balancer.
 * Identifies overload shifts between doctors in the same department.
 *
 * Guardrails enforced:
 * - Locks: specificDoctorRequested === true, 'Report / Follow-up' (continuity),
 *   active 'In Consultation', and immediate top 2 waiting patients (idx < 2).
 * - Equilibrium transfer count K:
 *   K = Math.max(1, Math.min(eligible.length, Math.floor((Load_A - Load_B) / Math.max(5, (T_base_A * Pf_A) + (T_base_B * Pf_B))))))
 *
 * @param {Array} deptDocs - Array of doctor metrics objects in one department
 * @param {Object} patientPredictions - Map of patient predictions
 * @returns {Array} Opportunities for load balancing
 */
export function evaluateLoadBalanceOpportunities(deptDocs, patientPredictions) {
  const opportunities = [];
  if (!deptDocs || deptDocs.length < 2) return opportunities;

  const sorted = [...deptDocs].sort(
    (a, b) => (b.activeWaitingMins || 0) - (a.activeWaitingMins || 0)
  );

  const busiest = sorted[0];
  const lightest = sorted[sorted.length - 1];
  const waitDiff = (busiest.activeWaitingMins || 0) - (lightest.activeWaitingMins || 0);

  if (waitDiff < 15) return opportunities;

  // Filter eligible tokens from busiest doctor
  const eligibleTokens = (busiest.waitingList || []).filter((pat, idx) => {
    if (idx < 2) return false; // Lock top 2 immediate patients
    if (pat.specificDoctorRequested) return false; // Patient requested specific clinician
    if (pat.visitType === 'Report / Follow-up') return false; // Continuity case
    if (pat.status !== 'Waiting') return false;
    return true;
  });

  if (eligibleTokens.length === 0) return opportunities;

  const docA = busiest.doctor;
  const docB = lightest.doctor;
  const sumSlots = (docA.baseMins * docA.paceFactor) + (docB.baseMins * docB.paceFactor);
  const divisor = Math.max(5, sumSlots);
  const recommendedMoves = Math.max(
    1,
    Math.min(eligibleTokens.length, Math.floor(waitDiff / divisor))
  );

  opportunities.push({
    department: docA.department,
    fromDoctor: docA,
    toDoctor: docB,
    waitDiffMins: waitDiff,
    timeSavedMins: Math.round(waitDiff * 0.65),
    eligibleTokens: eligibleTokens.slice(0, recommendedMoves)
  });

  return opportunities;
}

/**
 * Layer 4: Patient-Triggered Fast-Track Switch Guardrail.
 * Validates whether a patient qualifies to self-switch to a faster doctor.
 *
 * Guardrails:
 * - status === 'Waiting'
 * - estimatedWaitMins > 25
 * - patientsAhead >= 3
 * - hasSwitched === false
 * - specificDoctorRequested === false
 * - An alternative doctor in the same department saves >= 15 minutes.
 *
 * @param {object} patient
 * @param {object} prediction
 * @param {Array} allDoctors
 * @param {object} doctorMetrics
 * @returns {{ doctor: object, savedMins: number } | null}
 */
export function checkPatientFastTrackEligibility(patient, prediction, allDoctors, doctorMetrics) {
  if (!patient || !prediction) return null;
  if (patient.status !== 'Waiting') return null;
  if (patient.hasSwitched) return null;
  if (patient.specificDoctorRequested) return null;
  if (patient.visitType === 'Report / Follow-up') return null;
  if (prediction.estimatedWaitMins <= 25) return null;
  if (prediction.patientsAhead < 3) return null;

  const currentMetric = doctorMetrics[patient.doctorId];
  if (!currentMetric) return null;

  const peerDocs = allDoctors.filter(
    (d) => d.department === patient.department && d.id !== patient.doctorId
  );

  for (const altDoc of peerDocs) {
    const altMetric = doctorMetrics[altDoc.id];
    if (!altMetric) continue;
    const diff = (currentMetric.activeWaitingMins || 0) - (altMetric.activeWaitingMins || 0);
    if (diff >= 15) {
      return {
        doctor: altDoc,
        savedMins: Math.round(diff * 0.65)
      };
    }
  }

  return null;
}

/**
 * Layer 4: 30-Minute Surge Protocol Evaluation.
 * Triggered when a department's max wait time reaches or exceeds surgeThresholdMins.
 *
 * @param {number} maxWaitMins
 * @param {number} surgeThresholdMins (default 30)
 * @returns {boolean}
 */
export function isSurgeProtocolActive(maxWaitMins, surgeThresholdMins = 30) {
  return (maxWaitMins || 0) >= (surgeThresholdMins || 30);
}
