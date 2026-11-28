// ============================================================================
// FlowCare Supabase Client & Resilient Realtime Offline Fallback
// Provides seamless PostgreSQL + Realtime connectivity with automatic
// localStorage & local BroadcastChannel fallback when offline or unconfigured.
// ============================================================================

import { createClient } from '@supabase/supabase-js';
import {
  STORAGE_KEY,
  DEFAULT_HOSPITAL_ID,
  INITIAL_HOSPITALS,
  INITIAL_DEPARTMENTS,
  INITIAL_DOCTORS,
  createInitialPatients,
  DEFAULT_SETTINGS
} from '../config/constants.js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseKey &&
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('your-project')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      realtime: {
        params: {
          eventsPerSecond: 10
        }
      }
    })
  : null;

// Local multi-tab broadcast channel for offline simulation
const localBroadcast = typeof window !== 'undefined' && 'BroadcastChannel' in window
  ? new BroadcastChannel('flowcare_local_broadcast')
  : null;

// In-flight deduplication set for double-click and race condition safety
const inFlightOperations = new Set();

/**
 * Loads application state from localStorage or initial defaults.
 */
export function loadStateFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        hospitals: parsed.hospitals || INITIAL_HOSPITALS,
        departments: parsed.departments || INITIAL_DEPARTMENTS,
        doctors: parsed.doctors || INITIAL_DOCTORS,
        patients: parsed.patients || createInitialPatients(),
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) }
      };
    }
  } catch (err) {
    console.warn('FlowCare: Error reading localStorage state, reverting to defaults:', err);
  }

  return {
    hospitals: INITIAL_HOSPITALS,
    departments: INITIAL_DEPARTMENTS,
    doctors: INITIAL_DOCTORS,
    patients: createInitialPatients(),
    settings: DEFAULT_SETTINGS
  };
}

/**
 * Persists application state to localStorage.
 */
export function saveStateToStorage(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('FlowCare: Error persisting state to localStorage:', err);
  }
}

/**
 * Broadcasts compact ~120-byte doctor_state payload across open tabs and phones.
 * Payload: { hospital_id, doctor_id, pace_factor, current_token_id, t_start, t_base, break_mins, updated_at }
 *
 * @param {object} payload
 */
export function broadcastDoctorState(payload) {
  const compactPayload = {
    h_id: payload.hospital_id || DEFAULT_HOSPITAL_ID,
    d_id: payload.doctor_id,
    pf: Number(payload.pace_factor || 1.0),
    tok: payload.current_token_id || null,
    t_s: payload.t_start || null,
    t_b: Number(payload.t_base || 10),
    brk: Number(payload.break_mins || 0),
    ts: payload.updated_at || Date.now()
  };

  // 1. Broadcast via Supabase if configured
  if (isSupabaseConfigured && supabase) {
    try {
      const channel = supabase.channel('flowcare_doctor_state', {
        config: { broadcast: { self: false } }
      });
      channel.send({
        type: 'broadcast',
        event: 'doctor_state',
        payload: compactPayload
      });
    } catch (err) {
      console.warn('FlowCare Supabase broadcast error:', err);
    }
  }

  // 2. Broadcast via local browser channel for multi-tab synchronization
  if (localBroadcast) {
    try {
      localBroadcast.postMessage({
        type: 'doctor_state',
        payload: compactPayload
      });
    } catch (err) {
      console.warn('FlowCare local broadcast error:', err);
    }
  }
}

/**
 * Subscribes to doctor_state broadcasts with clean unmount cleanup.
 *
 * @param {Function} onDoctorStateReceived
 * @returns {Function} unsubscribe cleanup function
 */
export function subscribeToDoctorStateBroadcast(onDoctorStateReceived) {
  let supabaseChannel = null;

  // Supabase Realtime Broadcast Listener
  if (isSupabaseConfigured && supabase) {
    try {
      supabaseChannel = supabase
        .channel('flowcare_doctor_state', { config: { broadcast: { self: false } } })
        .on('broadcast', { event: 'doctor_state' }, ({ payload }) => {
          if (payload && onDoctorStateReceived) {
            onDoctorStateReceived(payload);
          }
        })
        .subscribe();
    } catch (err) {
      console.warn('FlowCare: Error creating Supabase channel:', err);
    }
  }

  // Local BroadcastChannel Listener
  const handleLocalMessage = (event) => {
    if (event?.data?.type === 'doctor_state' && onDoctorStateReceived) {
      onDoctorStateReceived(event.data.payload);
    }
  };

  if (localBroadcast) {
    localBroadcast.addEventListener('message', handleLocalMessage);
  }

  // Cleanup handler
  return () => {
    if (supabaseChannel && supabase) {
      supabase.removeChannel(supabaseChannel);
    }
    if (localBroadcast) {
      localBroadcast.removeEventListener('message', handleLocalMessage);
    }
  };
}

/**
 * Idempotent DB token insertion helper.
 */
export async function syncTokenToDatabase(token) {
  const opKey = `token-${token.id}-${token.status}`;
  if (inFlightOperations.has(opKey)) return;
  inFlightOperations.add(opKey);

  try {
    if (isSupabaseConfigured && supabase) {
      const dbPayload = {
        id: token.id,
        hospital_id: token.hospital_id || DEFAULT_HOSPITAL_ID,
        token_number: token.token,
        patient_name: token.name,
        age: token.age,
        phone: token.phone,
        department_name: token.department,
        doctor_id: token.doctorId,
        doctor_name: token.doctorName,
        specific_doctor_requested: Boolean(token.specificDoctorRequested),
        visit_type: token.visitType,
        services: token.services,
        status: token.status,
        current_stage: token.currentStage,
        completed_stages: token.completedStages,
        registered_at: token.registeredAt,
        consultation_start_time: token.consultationStartTime,
        door_timer_start: token.doorTimerStart,
        triage_completed: Boolean(token.triageCompleted),
        parallel_lab_done: Boolean(token.parallelLabDone),
        has_switched: Boolean(token.hasSwitched),
        notes: token.notes,
        alerts: token.alerts,
        history: token.history,
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('tokens')
        .upsert(dbPayload, { onConflict: 'id' });

      if (error) {
        console.warn('FlowCare: Supabase token sync error:', error.message);
      }
    }
  } catch (err) {
    console.warn('FlowCare: Supabase sync exception:', err);
  } finally {
    setTimeout(() => inFlightOperations.delete(opKey), 800);
  }
}

/**
 * Idempotent DB doctor update helper.
 */
export async function syncDoctorToDatabase(doctor) {
  const opKey = `doc-${doctor.id}-${doctor.paceFactor}`;
  if (inFlightOperations.has(opKey)) return;
  inFlightOperations.add(opKey);

  try {
    if (isSupabaseConfigured && supabase) {
      const dbPayload = {
        id: doctor.id,
        hospital_id: doctor.hospital_id || DEFAULT_HOSPITAL_ID,
        department_name: doctor.department,
        name: doctor.name,
        room: doctor.room,
        base_mins: doctor.baseMins,
        pace_factor: doctor.paceFactor,
        remaining_shift_mins: doctor.remainingShiftMins,
        recent_durations: doctor.recentDurations,
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('doctors')
        .upsert(dbPayload, { onConflict: 'id' });

      if (error) {
        console.warn('FlowCare: Supabase doctor sync error:', error.message);
      }
    }
  } catch (err) {
    console.warn('FlowCare: Doctor sync exception:', err);
  } finally {
    setTimeout(() => inFlightOperations.delete(opKey), 800);
  }
}

/**
 * Maps a database row from the `tokens` table to the frontend patient model.
 */
export function mapRowToPatient(row) {
  return {
    id: row.id,
    hospital_id: row.hospital_id,
    token: row.token_number,
    name: row.patient_name,
    age: row.age,
    phone: row.phone,
    department: row.department_name,
    doctorId: row.doctor_id,
    doctorName: row.doctor_name,
    specificDoctorRequested: Boolean(row.specific_doctor_requested),
    visitType: row.visit_type || 'New Consultation',
    services: Array.isArray(row.services) ? row.services : ['Consultation'],
    status: row.status || 'Waiting',
    currentStage: row.current_stage || 'Consultation',
    completedStages: Array.isArray(row.completed_stages) ? row.completed_stages : ['Registration'],
    registeredAt: Number(row.registered_at) || Date.now(),
    consultationStartTime: row.consultation_start_time ? Number(row.consultation_start_time) : null,
    doorTimerStart: row.door_timer_start ? Number(row.door_timer_start) : null,
    triageCompleted: Boolean(row.triage_completed),
    parallelLabDone: Boolean(row.parallel_lab_done),
    hasSwitched: Boolean(row.has_switched),
    notes: row.notes || '',
    alerts: Array.isArray(row.alerts) ? row.alerts : [],
    history: Array.isArray(row.history) ? row.history : []
  };
}

/**
 * Fetches all patient tokens from Supabase for a given hospital.
 */
export async function fetchTokensFromDatabase(hospitalId = DEFAULT_HOSPITAL_ID) {
  if (!isSupabaseConfigured || !supabase) return null;
  try {
    const { data, error } = await supabase
      .from('tokens')
      .select('*')
      .eq('hospital_id', hospitalId)
      .order('registered_at', { ascending: true });

    if (error) {
      console.warn('FlowCare: Error fetching tokens from Supabase:', error.message);
      return null;
    }
    return (data || []).map(mapRowToPatient);
  } catch (err) {
    console.warn('FlowCare: Exception fetching tokens from Supabase:', err);
    return null;
  }
}

/**
 * Subscribes to realtime Postgres changes on the `tokens` table.
 */
export function subscribeToTokensRealtime(onInsertOrUpdate) {
  if (!isSupabaseConfigured || !supabase) return () => {};
  try {
    const channel = supabase
      .channel('flowcare_tokens_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tokens' },
        (payload) => {
          if (payload.new && onInsertOrUpdate) {
            onInsertOrUpdate(mapRowToPatient(payload.new));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  } catch (err) {
    console.warn('FlowCare: Error subscribing to tokens realtime:', err);
    return () => {};
  }
}

