// ============================================================================
// FlowCare Global Application Context & State Management
// Integrates 4-layer queue mathematics, Supabase Realtime synchronization,
// 1000ms simulation ticker, and idempotent clinical operations.
// ============================================================================

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef
} from 'react';
import {
  DEFAULT_SETTINGS,
  INITIAL_HOSPITALS,
  DEFAULT_HOSPITAL_ID,
  INITIAL_DEPARTMENTS,
  INITIAL_DOCTORS,
  createInitialPatients,
  JOURNEY_STAGES,
  VISIT_WEIGHTS
} from '../config/constants.js';
import {
  loadStateFromStorage,
  saveStateToStorage,
  broadcastDoctorState,
  subscribeToDoctorStateBroadcast,
  syncTokenToDatabase,
  syncDoctorToDatabase,
  fetchTokensFromDatabase,
  subscribeToTokensRealtime
} from '../db/supabaseClient.js';
import {
  computeUpdatedEwmaPace,
  getDoctorRemainingMins,
  getVisitWeight,
  computeCushionTarget,
  formatReportingWindow,
  formatDurationMMSS,
  getDoorRemainingSec,
  evaluateLoadBalanceOpportunities,
  checkPatientFastTrackEligibility,
  isSurgeProtocolActive,
  shouldEmitMilestoneAlert
} from '../engine/queueEngine.js';

const FlowCareContext = createContext(null);

export function FlowCareProvider({ children }) {
  // Load initial persistent state
  const initial = useMemo(() => loadStateFromStorage(), []);

  const [hospitals] = useState(initial.hospitals || INITIAL_HOSPITALS);
  const [selectedHospitalId, setSelectedHospitalId] = useState(DEFAULT_HOSPITAL_ID);
  const [patients, setPatients] = useState(initial.patients || createInitialPatients());
  const [doctors, setDoctors] = useState(initial.doctors || INITIAL_DOCTORS);
  const [departments, setDepartments] = useState(initial.departments || INITIAL_DEPARTMENTS);
  const [settings, setSettings] = useState(initial.settings || DEFAULT_SETTINGS);

  const [authUser, setAuthUser] = useState(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toast, setToast] = useState(null);
  const [selectedTokenForTracking, setSelectedTokenForTracking] = useState('A-044');

  // Track previous notified wait times for deadband filtering
  const lastNotifiedWaitMap = useRef(new Map());

  // 1. Clock ticker
  useEffect(() => {
    const ticker = setInterval(() => {
      setNowMs(Date.now());
    }, settings.tickIntervalMs || 1000);
    return () => clearInterval(ticker);
  }, [settings.tickIntervalMs]);

  // 2. Persist state changes locally
  useEffect(() => {
    saveStateToStorage({
      hospitals,
      departments,
      doctors,
      patients,
      settings
    });
  }, [hospitals, departments, doctors, patients, settings]);

  // 2b. Supabase Initial Data Hydration & Realtime Tokens Listener
  useEffect(() => {
    let isSubscribed = true;

    async function hydrateFromSupabase() {
      const dbTokens = await fetchTokensFromDatabase(selectedHospitalId);
      if (isSubscribed && dbTokens && dbTokens.length > 0) {
        setPatients((prevLocal) => {
          // Merge database tokens, prioritizing database records
          const tokenMap = new Map();
          prevLocal.forEach((p) => tokenMap.set(p.id, p));
          dbTokens.forEach((p) => tokenMap.set(p.id, p));
          return Array.from(tokenMap.values());
        });
      }
    }

    hydrateFromSupabase();

    const unsubscribe = subscribeToTokensRealtime((syncedPatient) => {
      if (!isSubscribed || !syncedPatient) return;
      setPatients((prev) => {
        const index = prev.findIndex((p) => p.id === syncedPatient.id);
        if (index >= 0) {
          const next = [...prev];
          next[index] = { ...prev[index], ...syncedPatient };
          return next;
        }
        return [...prev, syncedPatient];
      });
    });

    return () => {
      isSubscribed = false;
      unsubscribe();
    };
  }, [selectedHospitalId]);

  // 3. Supabase Realtime Broadcast Subscriber
  useEffect(() => {
    const unsubscribe = subscribeToDoctorStateBroadcast((payload) => {
      if (!payload || !payload.d_id) return;

      // Update doctor pace & current token in local state immediately (<100ms)
      setDoctors((prevDocs) =>
        prevDocs.map((doc) => {
          if (doc.id !== payload.d_id) return doc;
          return {
            ...doc,
            paceFactor: payload.pf ?? doc.paceFactor,
            baseMins: payload.t_b ?? doc.baseMins
          };
        })
      );
    });

    return () => unsubscribe();
  }, []);

  // 4. Toast notification helper
  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 3500 ? null : prev));
    }, 3600);
  }, []);

  // ==========================================================================
  // 4-LAYER ENGINE COMPUTATION (MEMOIZED)
  // ==========================================================================
  const engineState = useMemo(() => {
    const doctorMetrics = {};
    const patientPredictions = {};
    const deptMetrics = {};

    doctors.forEach((doc) => {
      const activePatient = patients.find(
        (p) => p.doctorId === doc.id && p.status === 'In Consultation'
      );

      const waitingList = patients.filter(
        (p) =>
          p.doctorId === doc.id &&
          (p.status === 'Waiting' ||
            p.status === 'Registered' ||
            p.status === 'Transferred' ||
            p.status === 'HOLD_AT_DOOR')
      );

      const tRem = getDoctorRemainingMins(activePatient, doc, nowMs);
      const cushionTarget = computeCushionTarget(doc.baseMins, doc.paceFactor);

      let cumulativeWeightedMins = 0;

      waitingList.forEach((pat, idx) => {
        const waitMins = Math.max(
          1,
          Math.round(tRem + cumulativeWeightedMins + Number(settings.doctorBreakMins || 0))
        );
        const weight = getVisitWeight(pat.visitType, pat.triageCompleted);
        cumulativeWeightedMins += doc.baseMins * doc.paceFactor * weight;

        const isGreenBoardingPass = idx <= 2;
        const gateZone = isGreenBoardingPass ? 'Green Boarding Pass' : 'Virtual Waiting Zone';

        patientPredictions[pat.id] = {
          queuePosition: idx + 1,
          patientsAhead: idx,
          estimatedWaitMins: waitMins,
          reportingWindow: formatReportingWindow(nowMs, waitMins),
          expectedClockTime: new Date(nowMs + waitMins * 60000).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
          }),
          gateZone,
          isGreenBoardingPass,
          doctorName: doc.name,
          room: doc.room,
          paceLabel:
            doc.paceFactor < 0.94
              ? 'Moving faster than usual'
              : doc.paceFactor > 1.12
              ? 'High demand — pacing carefully'
              : 'Steady clinical pace',
          eligibleForAutoShift:
            !pat.specificDoctorRequested &&
            pat.visitType !== 'Report / Follow-up' &&
            idx >= 2
        };
      });

      if (activePatient) {
        patientPredictions[activePatient.id] = {
          queuePosition: 0,
          patientsAhead: 0,
          estimatedWaitMins: 0,
          reportingWindow: 'In cabin now',
          expectedClockTime: 'Serving now',
          gateZone: 'In Consultation',
          isGreenBoardingPass: true,
          doctorName: doc.name,
          room: doc.room,
          paceLabel: 'In progress',
          eligibleForAutoShift: false
        };
      }

      const activeWaitingMins = Math.round(tRem + cumulativeWeightedMins);
      const safeShift = Math.max(30, doc.remainingShiftMins || 180);
      const congestionIndex = Number((activeWaitingMins / safeShift).toFixed(2));

      doctorMetrics[doc.id] = {
        doctor: doc,
        activePatient,
        waitingList,
        waitingCount: waitingList.length,
        tRem: Math.round(tRem),
        activeWaitingMins,
        congestionIndex,
        cushionTarget,
        paceStatus:
          doc.paceFactor < 0.94
            ? 'Smooth & fast'
            : doc.paceFactor > 1.12
            ? 'Extended consults'
            : 'On schedule'
      };
    });

    const allDeptOpportunities = [];

    departments.forEach((dept) => {
      const deptDocs = doctors.filter((d) => d.department === dept.name);
      const deptDocMetrics = deptDocs.map((d) => doctorMetrics[d.id]).filter(Boolean);

      const totalWaiting = deptDocMetrics.reduce(
        (sum, dm) => sum + (dm.waitingCount || 0),
        0
      );

      const maxWait =
        deptDocMetrics.length > 0
          ? Math.max(...deptDocMetrics.map((dm) => dm.activeWaitingMins || 0))
          : 0;

      const avgWait =
        deptDocMetrics.length > 0
          ? Math.round(
              deptDocMetrics.reduce((sum, dm) => sum + (dm.activeWaitingMins || 0), 0) /
                deptDocMetrics.length
            )
          : 0;

      const surgeActive = isSurgeProtocolActive(maxWait, settings.surgeThresholdMins);

      let statusLevel = 'Smooth';
      if (surgeActive || totalWaiting >= 7) statusLevel = 'High Congestion';
      else if (maxWait >= 18 || totalWaiting >= 4) statusLevel = 'Moderate';

      deptMetrics[dept.name] = {
        dept,
        doctors: deptDocMetrics,
        totalWaiting,
        maxWait,
        avgWait,
        surgeActive,
        statusLevel
      };

      const deptOpps = evaluateLoadBalanceOpportunities(deptDocMetrics, patientPredictions);
      allDeptOpportunities.push(...deptOpps);
    });

    return {
      doctorMetrics,
      patientPredictions,
      deptMetrics,
      loadBalanceOpportunities: allDeptOpportunities
    };
  }, [patients, doctors, departments, settings, nowMs]);

  // Deadband alert check effect (runs when predictions change)
  useEffect(() => {
    patients.forEach((pat) => {
      const pred = engineState.patientPredictions[pat.id];
      if (!pred || pat.status === 'Completed') return;

      const lastNotified = lastNotifiedWaitMap.current.get(pat.id);
      const isGreen = pred.isGreenBoardingPass;
      const prevZone = pat.alerts?.[pat.alerts.length - 1]?.title || '';
      const newZoneTitle = isGreen
        ? 'Green boarding pass active'
        : 'Virtual waiting zone active';

      if (shouldEmitMilestoneAlert(pat.alerts, pred.estimatedWaitMins, lastNotified, prevZone, newZoneTitle)) {
        lastNotifiedWaitMap.current.set(pat.id, pred.estimatedWaitMins);

        // Append alert safely
        if (pat.alerts.length < 3 && !pat.alerts.some((a) => a.title === newZoneTitle)) {
          setPatients((prev) =>
            prev.map((p) =>
              p.id === pat.id
                ? {
                    ...p,
                    alerts: [
                      ...p.alerts,
                      {
                        title: newZoneTitle,
                        detail: isGreen
                          ? `Please wait near ${pred.room} — approx. ${pred.estimatedWaitMins} mins`
                          : `30-minute reporting window: ${pred.reportingWindow}`,
                        time: Date.now()
                      }
                    ]
                  }
                : p
            )
          );
        }
      }
    });
  }, [engineState.patientPredictions]);

  // ==========================================================================
  // CLINICAL & QUEUE OPERATIONAL ACTIONS
  // ==========================================================================

  /**
   * Registers a new patient token with intelligent doctor balancing.
   */
  const registerPatient = useCallback(
    ({
      name,
      age,
      phone,
      department,
      visitType,
      services,
      specificDoctorRequested,
      preferredDoctorId,
      notes
    }) => {
      const deptObj = departments.find((d) => d.name === department) || departments[0];
      const deptDocs = doctors.filter((d) => d.department === deptObj.name);

      let assignedDoc = deptDocs[0] || doctors[0];
      if (specificDoctorRequested && preferredDoctorId) {
        assignedDoc = deptDocs.find((d) => d.id === preferredDoctorId) || assignedDoc;
      } else if (deptDocs.length > 1) {
        assignedDoc = [...deptDocs].sort(
          (a, b) =>
            (engineState.doctorMetrics[a.id]?.activeWaitingMins || 0) -
            (engineState.doctorMetrics[b.id]?.activeWaitingMins || 0)
        )[0];
      }

      const prefix = deptObj.code || 'A';
      const existingNums = patients
        .filter((p) => p.token.startsWith(`${prefix}-`))
        .map((p) => parseInt(p.token.split('-')[1], 10))
        .filter((n) => !isNaN(n));
      const nextNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : 48;
      const token = `${prefix}-${String(nextNum).padStart(3, '0')}`;

      const initialStage =
        department === 'Laboratory'
          ? 'Laboratory'
          : department === 'Pharmacy'
          ? 'Pharmacy'
          : 'Consultation';

      const newPatient = {
        id: `pat-${Date.now()}`,
        hospital_id: selectedHospitalId,
        token,
        name: name.trim(),
        age: age ? Number(age) : 32,
        phone: phone?.trim() || '9800000000',
        department: deptObj.name,
        doctorId: assignedDoc.id,
        doctorName: assignedDoc.name,
        specificDoctorRequested: Boolean(specificDoctorRequested),
        visitType: visitType || 'New Consultation',
        services: services && services.length > 0 ? services : ['Consultation'],
        status: 'Waiting',
        currentStage: initialStage,
        completedStages: ['Registration'],
        registeredAt: Date.now(),
        consultationStartTime: null,
        doorTimerStart: null,
        triageCompleted: false,
        parallelLabDone: false,
        hasSwitched: false,
        notes: notes?.trim() || 'Standard outpatient consultation.',
        alerts: [
          {
            title: 'Registration confirmed',
            detail: `Token ${token} assigned to ${assignedDoc.name} (${assignedDoc.room})`,
            time: Date.now()
          }
        ],
        history: [
          {
            stage: 'Registration',
            time: Date.now(),
            note: `Token ${token} issued for ${deptObj.name} (${assignedDoc.name})`
          }
        ]
      };

      setPatients((prev) => [...prev, newPatient]);
      setSelectedTokenForTracking(token);
      syncTokenToDatabase(newPatient);
      showToast(`Welcome ${newPatient.name}. Token ${token} generated.`);
      return newPatient;
    },
    [departments, doctors, patients, engineState.doctorMetrics, selectedHospitalId, showToast]
  );

  /**
   * Calls the next patient in line and starts the 90-second door countdown.
   */
  const callNextPatient = useCallback(
    (doctorId) => {
      const docMetric = engineState.doctorMetrics[doctorId];
      if (!docMetric) return;

      if (docMetric.activePatient) {
        showToast(
          `Please complete or transfer token ${docMetric.activePatient.token} before calling next.`,
          'error'
        );
        return;
      }

      const nextPat = docMetric.waitingList[0];
      if (!nextPat) {
        showToast(`No patients currently waiting for ${docMetric.doctor.name}.`, 'error');
        return;
      }

      const now = Date.now();
      const updatedPat = {
        ...nextPat,
        status: 'In Consultation',
        consultationStartTime: null,
        doorTimerStart: now,
        alerts: [
          ...nextPat.alerts.slice(-2),
          {
            title: 'Up next — please enter cabin',
            detail: `Called to ${docMetric.doctor.room} (${docMetric.doctor.name})`,
            time: now
          }
        ],
        history: [
          ...nextPat.history,
          {
            stage: nextPat.currentStage,
            time: now,
            note: `Called to ${docMetric.doctor.room} (90s anti-idle door window active)`
          }
        ]
      };

      setPatients((prev) => prev.map((p) => (p.id === nextPat.id ? updatedPat : p)));
      syncTokenToDatabase(updatedPat);

      // Broadcast lightweight state to other tabs
      broadcastDoctorState({
        hospital_id: selectedHospitalId,
        doctor_id: doctorId,
        pace_factor: docMetric.doctor.paceFactor,
        current_token_id: nextPat.id,
        t_start: null,
        t_base: docMetric.doctor.baseMins,
        break_mins: settings.doctorBreakMins,
        updated_at: now
      });

      showToast(`Called Token ${nextPat.token} (${nextPat.name}) to ${docMetric.doctor.room}.`);
    },
    [engineState.doctorMetrics, selectedHospitalId, settings.doctorBreakMins, showToast]
  );

  /**
   * 90-Second Anti-Idle Door Swap:
   * Moves delayed patient to HOLD_AT_DOOR and immediately brings in the next cushion patient.
   */
  const triggerDoorHoldSwap = useCallback(
    (doctorId) => {
      const docMetric = engineState.doctorMetrics[doctorId];
      const delayedPat = docMetric?.activePatient;
      if (!delayedPat) return;

      const nextCushionPat = docMetric.waitingList[0];
      const now = Date.now();

      setPatients((prev) =>
        prev.map((p) => {
          if (p.id === delayedPat.id) {
            const updated = {
              ...p,
              status: 'HOLD_AT_DOOR',
              consultationStartTime: null,
              doorTimerStart: null,
              history: [
                ...p.history,
                {
                  stage: p.currentStage,
                  time: now,
                  note: 'Door timer exceeded: Moved to HOLD_AT_DOOR — priority reserved upon arrival'
                }
              ]
            };
            syncTokenToDatabase(updated);
            return updated;
          }
          if (nextCushionPat && p.id === nextCushionPat.id) {
            const updated = {
              ...p,
              status: 'In Consultation',
              consultationStartTime: now,
              doorTimerStart: null,
              history: [
                ...p.history,
                {
                  stage: p.currentStage,
                  time: now,
                  note: `Zero-Idle Auto-Swap: Stepped into ${docMetric.doctor.room} immediately`
                }
              ]
            };
            syncTokenToDatabase(updated);
            return updated;
          }
          return p;
        })
      );

      broadcastDoctorState({
        hospital_id: selectedHospitalId,
        doctor_id: doctorId,
        pace_factor: docMetric.doctor.paceFactor,
        current_token_id: nextCushionPat?.id || null,
        t_start: nextCushionPat ? now : null,
        t_base: docMetric.doctor.baseMins,
        break_mins: settings.doctorBreakMins,
        updated_at: now
      });

      showToast(
        nextCushionPat
          ? `${delayedPat.token} held at door; ${nextCushionPat.token} admitted (0s doctor idle).`
          : `${delayedPat.token} placed on door hold.`
      );
    },
    [engineState.doctorMetrics, selectedHospitalId, settings.doctorBreakMins, showToast]
  );

  /**
   * Check in a HOLD_AT_DOOR patient when they physically arrive at the door.
   */
  const checkInHoldPatient = useCallback(
    (patientId) => {
      const target = patients.find((p) => p.id === patientId);
      if (!target || target.status !== 'HOLD_AT_DOOR') return;

      const now = Date.now();
      const updated = {
        ...target,
        status: 'Waiting',
        history: [
          ...target.history,
          {
            stage: target.currentStage,
            time: now,
            note: 'Patient checked in at door — restored to head of waiting queue'
          }
        ]
      };

      setPatients((prev) => {
        const others = prev.filter((p) => p.id !== patientId);
        return [updated, ...others];
      });

      syncTokenToDatabase(updated);
      showToast(`Token ${target.token} checked in and restored to priority waiting.`);
    },
    [patients, showToast]
  );

  /**
   * Clinician starts the consultation timer.
   */
  const startConsultation = useCallback(
    (patientId) => {
      const target = patients.find((p) => p.id === patientId);
      if (!target || target.status !== 'In Consultation') {
        showToast('Call a patient to the cabin first.', 'error');
        return;
      }

      const now = Date.now();
      const updated = {
        ...target,
        consultationStartTime: now,
        doorTimerStart: null,
        history: [
          ...target.history,
          {
            stage: target.currentStage,
            time: now,
            note: `Consultation in progress with ${target.doctorName}`
          }
        ]
      };

      setPatients((prev) => prev.map((p) => (p.id === patientId ? updated : p)));
      syncTokenToDatabase(updated);

      broadcastDoctorState({
        hospital_id: selectedHospitalId,
        doctor_id: target.doctorId,
        pace_factor: engineState.doctorMetrics[target.doctorId]?.doctor.paceFactor || 1.0,
        current_token_id: patientId,
        t_start: now,
        t_base: engineState.doctorMetrics[target.doctorId]?.doctor.baseMins || 10,
        break_mins: settings.doctorBreakMins,
        updated_at: now
      });

      showToast(`Consultation timer started for ${target.token}.`);
    },
    [patients, selectedHospitalId, engineState.doctorMetrics, settings.doctorBreakMins, showToast]
  );

  /**
   * Completes consultation, calculates EWMA Pf, and routes patient to next stage.
   */
  const completeConsultation = useCallback(
    (patientId) => {
      const target = patients.find((p) => p.id === patientId);
      if (!target || target.status !== 'In Consultation') {
        showToast('No active consultation to complete.', 'error');
        return;
      }
      if (!target.consultationStartTime) {
        showToast('Click "Start consultation" before completing.', 'error');
        return;
      }

      const elapsedMins = Math.max(
        1,
        Number(((Date.now() - target.consultationStartTime) / 60000).toFixed(1))
      );

      // 1. Update Doctor's EWMA Pace Factor
      let updatedPace = 1.0;
      setDoctors((prev) =>
        prev.map((d) => {
          if (d.id !== target.doctorId) return d;
          updatedPace = computeUpdatedEwmaPace(
            d.paceFactor,
            elapsedMins,
            d.baseMins,
            settings.alphaEwma
          );
          const updatedDoc = {
            ...d,
            paceFactor: updatedPace,
            recentDurations: [...(d.recentDurations || []).slice(-4), elapsedMins]
          };
          syncDoctorToDatabase(updatedDoc);
          return updatedDoc;
        })
      );

      // 2. Multi-stage routing logic
      const needsLab =
        target.services.includes('Laboratory') &&
        !target.completedStages.includes('Laboratory') &&
        !target.parallelLabDone &&
        target.department !== 'Laboratory';

      const needsPharm =
        target.services.includes('Pharmacy') &&
        !target.completedStages.includes('Pharmacy') &&
        target.department !== 'Pharmacy';

      let nextDept = target.department;
      let nextDocId = target.doctorId;
      let nextDocName = target.doctorName;
      let nextStage = 'Discharge';
      let nextStatus = 'Completed';
      let updatedCompleted = Array.from(new Set([...target.completedStages, target.currentStage]));

      if (needsLab) {
        nextDept = 'Laboratory';
        nextDocId = 'doc-8';
        nextDocName = 'Diagnostics Wing B';
        nextStage = 'Laboratory';
        nextStatus = 'Transferred';
      } else if (needsPharm) {
        nextDept = 'Pharmacy';
        nextDocId = 'doc-9';
        nextDocName = 'Central Dispensary';
        nextStage = 'Pharmacy';
        nextStatus = 'Transferred';
      } else {
        updatedCompleted = [...JOURNEY_STAGES];
      }

      const now = Date.now();
      const updatedPat = {
        ...target,
        department: nextDept,
        doctorId: nextDocId,
        doctorName: nextDocName,
        status: nextStatus,
        currentStage: nextStage,
        completedStages: updatedCompleted,
        consultationStartTime: null,
        doorTimerStart: null,
        history: [
          ...target.history,
          {
            stage: target.currentStage,
            time: now,
            note:
              nextStatus === 'Completed'
                ? `Completed in ${elapsedMins}m & Discharged`
                : `Completed in ${elapsedMins}m → Transferred to ${nextDept}`
          }
        ]
      };

      setPatients((prev) => prev.map((p) => (p.id === patientId ? updatedPat : p)));
      syncTokenToDatabase(updatedPat);

      broadcastDoctorState({
        hospital_id: selectedHospitalId,
        doctor_id: target.doctorId,
        pace_factor: updatedPace,
        current_token_id: null,
        t_start: null,
        t_base: 10,
        break_mins: settings.doctorBreakMins,
        updated_at: now
      });

      showToast(
        nextStatus === 'Completed'
          ? `Consultation complete (${elapsedMins}m). ${target.token} discharged.`
          : `Consultation complete (${elapsedMins}m). ${target.token} routed to ${nextDept}.`
      );
    },
    [patients, settings.alphaEwma, settings.doctorBreakMins, selectedHospitalId, showToast]
  );

  /**
   * Shifts a token to another doctor (Manual or Auto-Split).
   */
  const shiftTokenToDoctor = useCallback(
    (patientId, targetDoctorId, reason = 'Smart Load Balancer') => {
      const targetDoc = doctors.find((d) => d.id === targetDoctorId);
      const pat = patients.find((p) => p.id === patientId);
      if (!targetDoc || !pat) return;

      const now = Date.now();
      const updated = {
        ...pat,
        department: targetDoc.department,
        doctorId: targetDoc.id,
        doctorName: targetDoc.name,
        hasSwitched: true,
        status: 'Waiting',
        consultationStartTime: null,
        alerts: [
          ...pat.alerts.slice(-2),
          {
            title: 'Faster doctor assigned',
            detail: `Shifted to ${targetDoc.name} (${targetDoc.room}) to cut waiting time`,
            time: now
          }
        ],
        history: [
          ...pat.history,
          {
            stage: pat.currentStage,
            time: now,
            note: `${reason}: Shifted from ${pat.doctorName} to ${targetDoc.name} (${targetDoc.room})`
          }
        ]
      };

      setPatients((prev) => prev.map((p) => (p.id === patientId ? updated : p)));
      syncTokenToDatabase(updated);
      showToast(`Token ${pat.token} shifted to ${targetDoc.name} (${targetDoc.room}).`);
    },
    [doctors, patients, showToast]
  );

  /**
   * Executes automatic cross-doctor equilibrium load balance.
   */
  const runAutomaticLoadBalance = useCallback(() => {
    const opps = engineState.loadBalanceOpportunities;
    if (opps.length === 0) {
      showToast('All clinician queues are currently balanced within equilibrium.', 'info');
      return;
    }

    let count = 0;
    opps.forEach((opp) => {
      opp.eligibleTokens.forEach((tok) => {
        shiftTokenToDoctor(tok.id, opp.toDoctor.id, 'Automatic Overload Rebalance');
        count += 1;
      });
    });

    showToast(`Auto-balanced ${count} eligible walk-in token(s) across cabins.`);
  }, [engineState.loadBalanceOpportunities, shiftTokenToDoctor, showToast]);

  /**
   * Transfers a patient directly to another department.
   */
  const transferPatientDepartment = useCallback(
    (patientId, targetDeptName) => {
      const target = patients.find((p) => p.id === patientId);
      const targetDoc = doctors.find((d) => d.department === targetDeptName) || doctors[0];
      if (!target) return;

      const nextStage =
        targetDeptName === 'Laboratory'
          ? 'Laboratory'
          : targetDeptName === 'Pharmacy'
          ? 'Pharmacy'
          : 'Consultation';

      const now = Date.now();
      const updated = {
        ...target,
        department: targetDeptName,
        doctorId: targetDoc.id,
        doctorName: targetDoc.name,
        status: 'Transferred',
        currentStage: nextStage,
        completedStages: Array.from(new Set([...target.completedStages, target.currentStage])),
        consultationStartTime: null,
        history: [
          ...target.history,
          {
            stage: nextStage,
            time: now,
            note: `Transferred from ${target.department} to ${targetDeptName} (${targetDoc.name})`
          }
        ]
      };

      setPatients((prev) => prev.map((p) => (p.id === patientId ? updated : p)));
      syncTokenToDatabase(updated);
      showToast(`Token ${target.token} transferred to ${targetDeptName}.`);
    },
    [patients, doctors, showToast]
  );

  /**
   * Skips a no-show patient to the end of the queue line.
   */
  const skipPatient = useCallback(
    (patientId) => {
      const target = patients.find((p) => p.id === patientId);
      if (!target) return;

      const now = Date.now();
      const updated = {
        ...target,
        status: 'Waiting',
        consultationStartTime: null,
        history: [
          ...target.history,
          {
            stage: target.currentStage,
            time: now,
            note: 'Token stepped back to queue end by desk staff'
          }
        ]
      };

      setPatients((prev) => {
        const others = prev.filter((p) => p.id !== patientId);
        return [...others, updated];
      });

      syncTokenToDatabase(updated);
      showToast(`Token ${target.token} moved to back of queue.`, 'info');
    },
    [patients, showToast]
  );

  /**
   * Submits 60-second pre-consult triage notes (saving 35% clinical exam time).
   */
  const submitPreConsultTriage = useCallback(
    (patientId, summaryText) => {
      const now = Date.now();
      const updated = patients.map((p) => {
        if (p.id !== patientId) return p;
        const modified = {
          ...p,
          triageCompleted: true,
          notes: summaryText ? `${p.notes} | Pre-Triage: ${summaryText}` : p.notes,
          history: [
            ...p.history,
            {
              stage: 'Pre-Consult Triage',
              time: now,
              note: '60-second symptoms & vitals submitted to nursing station (-35% exam time applied)'
            }
          ]
        };
        syncTokenToDatabase(modified);
        return modified;
      });

      setPatients(updated);
      showToast('Pre-consult triage note saved. Clinical pace optimized.');
    },
    [patients, showToast]
  );

  /**
   * Activates Parallel Diagnostic Sequencing:
   * Patient undergoes routine lab test while holding their consultation queue spot!
   */
  const triggerParallelLab = useCallback(
    (patientId) => {
      const now = Date.now();
      const updated = patients.map((p) => {
        if (p.id !== patientId) return p;
        const modified = {
          ...p,
          parallelLabDone: true,
          completedStages: Array.from(new Set([...p.completedStages, 'Laboratory'])),
          history: [
            ...p.history,
            {
              stage: 'Laboratory',
              time: now,
              note: 'Parallel Diagnostic Sequencing: Completed routine lab tests while holding OPD queue spot'
            }
          ]
        };
        syncTokenToDatabase(modified);
        return modified;
      });

      setPatients(updated);
      showToast('Parallel lab sequencing activated — OPD queue position preserved.');
    },
    [patients, showToast]
  );

  /**
   * Claims a Deferred Priority Evening Slot for non-urgent waiting patients during peak surge.
   */
  const claimDeferredEveningSlot = useCallback(
    (patientId) => {
      const now = Date.now();
      const updated = patients.map((p) => {
        if (p.id !== patientId) return p;
        const modified = {
          ...p,
          status: 'Completed',
          currentStage: 'Discharge',
          completedStages: [...JOURNEY_STAGES],
          notes: `${p.notes} | Deferred to Priority Evening Slot (5:30 PM)`,
          history: [
            ...p.history,
            {
              stage: 'Surge Protocol',
              time: now,
              note: 'Claimed Deferred Priority Evening Slot (5:30 PM) — queue pressure relieved'
            }
          ]
        };
        syncTokenToDatabase(modified);
        return modified;
      });

      setPatients(updated);
      showToast('Priority evening slot confirmed. You may proceed without waiting.');
    },
    [patients, showToast]
  );

  /**
   * Adds or updates a hospital department.
   */
  const addOrUpdateDepartment = useCallback(
    (deptData, isEdit = false) => {
      if (isEdit) {
        setDepartments((prev) =>
          prev.map((d) => (d.id === deptData.id ? { ...d, ...deptData } : d))
        );
        showToast(`Updated department ${deptData.name}.`);
      } else {
        const newDept = {
          ...deptData,
          id: `dept-${Date.now()}`,
          hospital_id: selectedHospitalId
        };
        setDepartments((prev) => [...prev, newDept]);

        // Auto-create assigned clinician for this department
        const newDoc = {
          id: `doc-${Date.now()}`,
          hospital_id: selectedHospitalId,
          name: deptData.doctor || `${deptData.name} Specialist`,
          department: deptData.name,
          room: deptData.room || 'Cabin 118',
          baseMins: Number(deptData.baseMins) || 10,
          paceFactor: 1.0,
          remainingShiftMins: 180,
          recentDurations: [10, 10, 10, 10, 10]
        };

        setDoctors((prev) => [...prev, newDoc]);
        syncDoctorToDatabase(newDoc);
        showToast(`Added department ${deptData.name} with clinician ${newDoc.name}.`);
      }
    },
    [selectedHospitalId, showToast]
  );

  /**
   * Resets demo data to initial pristine hospital seed state.
   */
  const resetDemoData = useCallback(() => {
    localStorage.removeItem('flowcare_4layer_v2');
    setPatients(createInitialPatients());
    setDoctors(INITIAL_DOCTORS);
    setDepartments(INITIAL_DEPARTMENTS);
    setSettings(DEFAULT_SETTINGS);
    setSelectedTokenForTracking('A-044');
    lastNotifiedWaitMap.current.clear();
    showToast('Demo hospital records restored to default state.');
  }, [showToast]);

  return (
    <FlowCareContext.Provider
      value={{
        hospitals,
        selectedHospitalId,
        setSelectedHospitalId,
        patients,
        doctors,
        departments,
        settings,
        setSettings,
        authUser,
        setAuthUser,
        nowMs,
        toast,
        showToast,
        engineState,
        selectedTokenForTracking,
        setSelectedTokenForTracking,
        registerPatient,
        callNextPatient,
        triggerDoorHoldSwap,
        checkInHoldPatient,
        startConsultation,
        completeConsultation,
        shiftTokenToDoctor,
        runAutomaticLoadBalance,
        transferPatientDepartment,
        skipPatient,
        submitPreConsultTriage,
        triggerParallelLab,
        claimDeferredEveningSlot,
        addOrUpdateDepartment,
        resetDemoData
      }}
    >
      <div className="fc-app-root font-sans text-[#1F3B3B] bg-[#F4F5F0]">
        {children}
      </div>
    </FlowCareContext.Provider>
  );
}

export const useFlowCare = () => {
  const ctx = useContext(FlowCareContext);
  if (!ctx) {
    throw new Error('useFlowCare must be used within a FlowCareProvider');
  }
  return ctx;
};
