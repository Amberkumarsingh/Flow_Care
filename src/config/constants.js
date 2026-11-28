// ============================================================================
// FlowCare Global Constants, Seed Data & Configuration
// ============================================================================

export const STORAGE_KEY = 'flowcare_4layer_v2';
export const DEFAULT_HOSPITAL_ID = 'hosp-blr-01';

export const DEFAULT_SETTINGS = {
  alphaEwma: 0.35, // EWMA smoothing factor (35% current, 65% history)
  doctorBreakMins: 0, // Optional doctor break buffer (mins)
  autoShiftEnabled: true, // Layer 3 Cross-doctor Auto-Split toggle
  surgeThresholdMins: 30, // Layer 4 Surge trigger (mins)
  doorTimeoutSec: 90, // Layer 2 90-second door hold countdown
  tickIntervalMs: 1000 // Realtime clock simulation ticker
};

export const INITIAL_HOSPITALS = [
  {
    id: 'hosp-blr-01',
    name: 'FlowCare Fortis Medical City',
    code: 'FC-BLR',
    city: 'Bengaluru',
    address: '14 Bannerghatta Main Road, Bengaluru',
    emergencyPhone: '1800-102-4222'
  },
  {
    id: 'hosp-bom-01',
    name: 'FlowCare Central Hospital',
    code: 'FC-BOM',
    city: 'Mumbai',
    address: 'Dr. E Moses Road, Worli, Mumbai',
    emergencyPhone: '1800-102-4222'
  },
  {
    id: 'hosp-del-01',
    name: 'FlowCare National Heart Institute',
    code: 'FC-DEL',
    city: 'Delhi NCR',
    address: 'Okhla Road, Sukhdev Vihar, New Delhi',
    emergencyPhone: '1800-102-4222'
  }
];

export const INITIAL_DEPARTMENTS = [
  { id: 'dept-opd', name: 'General OPD', code: 'A', room: 'Ground Wing A', capacity: 8, baseMins: 10 },
  { id: 'dept-cardio', name: 'Cardiology', code: 'C', room: '2nd Floor Heart Center', capacity: 6, baseMins: 12 },
  { id: 'dept-ortho', name: 'Orthopedics', code: 'O', room: '1st Floor Bone & Joint', capacity: 5, baseMins: 10 },
  { id: 'dept-derm', name: 'Dermatology', code: 'D', room: '1st Floor Skin Clinic', capacity: 6, baseMins: 8 },
  { id: 'dept-neuro', name: 'Neurology', code: 'N', room: '3rd Floor Neuro Sciences', capacity: 4, baseMins: 15 },
  { id: 'dept-lab', name: 'Laboratory', code: 'L', room: 'Diagnostics Wing B', capacity: 10, baseMins: 6 },
  { id: 'dept-pharm', name: 'Pharmacy', code: 'P', room: 'Main Atrium Dispensary', capacity: 12, baseMins: 5 }
];

export const INITIAL_DOCTORS = [
  {
    id: 'doc-1',
    name: 'Dr. Ananya Sharma',
    department: 'General OPD',
    room: 'Cabin 101',
    baseMins: 10,
    paceFactor: 1.35, // High demand pace -> candidate for load balancing
    remainingShiftMins: 180,
    recentDurations: [12.5, 14.0, 13.5, 13.0, 14.2]
  },
  {
    id: 'doc-2',
    name: 'Dr. Rohan Kulkarni',
    department: 'General OPD',
    room: 'Cabin 102',
    baseMins: 10,
    paceFactor: 0.85, // Fast pace -> can absorb overflow walk-ins
    remainingShiftMins: 210,
    recentDurations: [8.0, 8.5, 9.0, 8.2, 8.8]
  },
  {
    id: 'doc-3',
    name: 'Dr. Vikram Mehta',
    department: 'Cardiology',
    room: 'Cabin 204',
    baseMins: 12,
    paceFactor: 1.15,
    remainingShiftMins: 160,
    recentDurations: [13.5, 14.0, 13.0, 14.5, 13.8]
  },
  {
    id: 'doc-4',
    name: 'Dr. Meenakshi Iyer',
    department: 'Cardiology',
    room: 'Cabin 205',
    baseMins: 12,
    paceFactor: 0.90,
    remainingShiftMins: 200,
    recentDurations: [10.5, 11.0, 10.8, 11.2, 10.5]
  },
  {
    id: 'doc-5',
    name: 'Dr. Kabir Deshmukh',
    department: 'Orthopedics',
    room: 'Cabin 108',
    baseMins: 10,
    paceFactor: 1.00,
    remainingShiftMins: 190,
    recentDurations: [10.0, 10.5, 9.5, 10.0, 10.2]
  },
  {
    id: 'doc-6',
    name: 'Dr. Priya Nair',
    department: 'Dermatology',
    room: 'Cabin 112',
    baseMins: 8,
    paceFactor: 0.88,
    remainingShiftMins: 180,
    recentDurations: [7.0, 7.2, 6.8, 7.5, 7.0]
  },
  {
    id: 'doc-7',
    name: 'Dr. Siddharth Rao',
    department: 'Neurology',
    room: 'Cabin 302',
    baseMins: 15,
    paceFactor: 1.10,
    remainingShiftMins: 150,
    recentDurations: [16.0, 17.0, 16.5, 16.0, 17.0]
  },
  {
    id: 'doc-8',
    name: 'Diagnostics Wing B',
    department: 'Laboratory',
    room: 'Lab Bay 1-3',
    baseMins: 6,
    paceFactor: 0.92,
    remainingShiftMins: 240,
    recentDurations: [5.5, 5.8, 5.2, 5.5, 5.6]
  },
  {
    id: 'doc-9',
    name: 'Central Dispensary',
    department: 'Pharmacy',
    room: 'Counter 1-4',
    baseMins: 5,
    paceFactor: 0.90,
    remainingShiftMins: 240,
    recentDurations: [4.5, 4.8, 4.2, 4.5, 4.6]
  }
];

export const JOURNEY_STAGES = [
  'Registration',
  'Consultation',
  'Laboratory',
  'Pharmacy',
  'Discharge'
];

// Visit type weighting multipliers (formula Wv)
export const VISIT_WEIGHTS = {
  'Report / Follow-up': 0.6,
  'New Consultation': 1.0,
  'Complex / Procedure': 1.6
};

// Seed patients
export const createInitialPatients = () => {
  const now = Date.now();
  return [
    {
      id: 'pat-101',
      token: 'A-041',
      name: 'Aarav Patel',
      age: 34,
      phone: '9820144120',
      department: 'General OPD',
      doctorId: 'doc-1',
      doctorName: 'Dr. Ananya Sharma',
      specificDoctorRequested: false,
      visitType: 'New Consultation',
      services: ['Consultation', 'Pharmacy'],
      status: 'In Consultation',
      currentStage: 'Consultation',
      completedStages: ['Registration'],
      registeredAt: now - 32 * 60000,
      consultationStartTime: now - 5 * 60000,
      doorTimerStart: null,
      triageCompleted: true,
      parallelLabDone: false,
      hasSwitched: false,
      notes: 'Mild fever and seasonal fatigue for 2 days.',
      alerts: [
        { title: 'Registration confirmed', detail: 'Token A-041 issued for General OPD', time: now - 32 * 60000 },
        { title: 'Green boarding pass active', detail: 'Invited to inner cabin waiting zone', time: now - 14 * 60000 },
        { title: 'Up next — called to cabin', detail: 'Entered Cabin 101 with Dr. Ananya Sharma', time: now - 5 * 60000 }
      ],
      history: [
        { stage: 'Registration', time: now - 32 * 60000, note: 'Token A-041 registered for General OPD (Dr. Ananya Sharma)' },
        { stage: 'Consultation', time: now - 5 * 60000, note: 'Consultation started in Cabin 101' }
      ]
    },
    {
      id: 'pat-102',
      token: 'A-042',
      name: 'Meera Krishnan',
      age: 29,
      phone: '9811277391',
      department: 'General OPD',
      doctorId: 'doc-1',
      doctorName: 'Dr. Ananya Sharma',
      specificDoctorRequested: true,
      visitType: 'Report / Follow-up',
      services: ['Consultation', 'Laboratory', 'Pharmacy'],
      status: 'Waiting',
      currentStage: 'Consultation',
      completedStages: ['Registration'],
      registeredAt: now - 26 * 60000,
      consultationStartTime: null,
      doorTimerStart: null,
      triageCompleted: false,
      parallelLabDone: false,
      hasSwitched: false,
      notes: 'Follow-up on blood work and vitamin levels.',
      alerts: [
        { title: 'Registration confirmed', detail: 'Token A-042 issued (Follow-up priority)', time: now - 26 * 60000 },
        { title: 'Green boarding pass active', detail: 'You are #1 in line — please wait near Cabin 101', time: now - 6 * 60000 }
      ],
      history: [
        { stage: 'Registration', time: now - 26 * 60000, note: 'Checked in via FlowCare Patient Portal' },
        { stage: 'Gatekeeping', time: now - 6 * 60000, note: 'Moved into Inner Green Boarding Zone (Position #1)' }
      ]
    },
    {
      id: 'pat-103',
      token: 'A-043',
      name: 'Kabir Verma',
      age: 46,
      phone: '9920411890',
      department: 'General OPD',
      doctorId: 'doc-1',
      doctorName: 'Dr. Ananya Sharma',
      specificDoctorRequested: false,
      visitType: 'Complex / Procedure',
      services: ['Consultation', 'Laboratory'],
      status: 'Waiting',
      currentStage: 'Consultation',
      completedStages: ['Registration'],
      registeredAt: now - 21 * 60000,
      consultationStartTime: null,
      doorTimerStart: null,
      triageCompleted: false,
      parallelLabDone: false,
      hasSwitched: false,
      notes: 'Persistent migraine & blood pressure evaluation.',
      alerts: [
        { title: 'Registration confirmed', detail: 'Token A-043 issued for General OPD', time: now - 21 * 60000 },
        { title: 'Green boarding pass active', detail: 'Please proceed toward Cabin 101 waiting area', time: now - 4 * 60000 }
      ],
      history: [
        { stage: 'Registration', time: now - 21 * 60000, note: 'Registered at Outpatient Desk' }
      ]
    },
    {
      id: 'pat-104',
      token: 'A-044',
      name: 'Sneha Reddy',
      age: 38,
      phone: '9845066213',
      department: 'General OPD',
      doctorId: 'doc-1',
      doctorName: 'Dr. Ananya Sharma',
      specificDoctorRequested: false,
      visitType: 'New Consultation',
      services: ['Consultation', 'Pharmacy'],
      status: 'Waiting',
      currentStage: 'Consultation',
      completedStages: ['Registration'],
      registeredAt: now - 16 * 60000,
      consultationStartTime: null,
      doorTimerStart: null,
      triageCompleted: false,
      parallelLabDone: false,
      hasSwitched: false,
      notes: 'Seasonal allergy and throat irritation.',
      alerts: [
        { title: 'Registration confirmed', detail: 'Token A-044 issued — Virtual Waiting Zone active', time: now - 16 * 60000 }
      ],
      history: [
        { stage: 'Registration', time: now - 16 * 60000, note: 'Registered online via Patient Portal' }
      ]
    },
    {
      id: 'pat-105',
      token: 'A-045',
      name: 'Devansh Malhotra',
      age: 41,
      phone: '9818890211',
      department: 'General OPD',
      doctorId: 'doc-1',
      doctorName: 'Dr. Ananya Sharma',
      specificDoctorRequested: false,
      visitType: 'New Consultation',
      services: ['Consultation', 'Laboratory', 'Pharmacy'],
      status: 'Waiting',
      currentStage: 'Consultation',
      completedStages: ['Registration'],
      registeredAt: now - 11 * 60000,
      consultationStartTime: null,
      doorTimerStart: null,
      triageCompleted: false,
      parallelLabDone: false,
      hasSwitched: false,
      notes: 'General wellness checkup and fatigue.',
      alerts: [
        { title: 'Registration confirmed', detail: 'Token A-045 issued — Virtual Waiting Zone active', time: now - 11 * 60000 }
      ],
      history: [
        { stage: 'Registration', time: now - 11 * 60000, note: 'Registered via Kiosk' }
      ]
    },
    {
      id: 'pat-106',
      token: 'A-046',
      name: 'Nandini Joshi',
      age: 33,
      phone: '9823088712',
      department: 'General OPD',
      doctorId: 'doc-1',
      doctorName: 'Dr. Ananya Sharma',
      specificDoctorRequested: false,
      visitType: 'New Consultation',
      services: ['Consultation', 'Pharmacy'],
      status: 'Waiting',
      currentStage: 'Consultation',
      completedStages: ['Registration'],
      registeredAt: now - 7 * 60000,
      consultationStartTime: null,
      doorTimerStart: null,
      triageCompleted: false,
      parallelLabDone: false,
      hasSwitched: false,
      notes: 'Routine consultation.',
      alerts: [
        { title: 'Registration confirmed', detail: 'Token A-046 issued — Virtual Waiting Zone active', time: now - 7 * 60000 }
      ],
      history: [
        { stage: 'Registration', time: now - 7 * 60000, note: 'Registered via Patient Portal' }
      ]
    },
    {
      id: 'pat-107',
      token: 'A-047',
      name: 'Rohan Sengupta',
      age: 27,
      phone: '9830122987',
      department: 'General OPD',
      doctorId: 'doc-2',
      doctorName: 'Dr. Rohan Kulkarni',
      specificDoctorRequested: false,
      visitType: 'Report / Follow-up',
      services: ['Consultation'],
      status: 'Waiting',
      currentStage: 'Consultation',
      completedStages: ['Registration'],
      registeredAt: now - 10 * 60000,
      consultationStartTime: null,
      doorTimerStart: null,
      triageCompleted: true,
      parallelLabDone: false,
      hasSwitched: false,
      notes: 'Lab report review.',
      alerts: [
        { title: 'Registration confirmed', detail: 'Token A-047 assigned to Dr. Rohan Kulkarni', time: now - 10 * 60000 }
      ],
      history: [
        { stage: 'Registration', time: now - 10 * 60000, note: 'Registered for Dr. Rohan Kulkarni (Cabin 102)' }
      ]
    },
    {
      id: 'pat-108',
      token: 'C-018',
      name: 'Rajeshwari Iyer',
      age: 61,
      phone: '9871033098',
      department: 'Cardiology',
      doctorId: 'doc-3',
      doctorName: 'Dr. Vikram Mehta',
      specificDoctorRequested: true,
      visitType: 'Report / Follow-up',
      services: ['Consultation', 'Laboratory', 'Pharmacy'],
      status: 'In Consultation',
      currentStage: 'Consultation',
      completedStages: ['Registration'],
      registeredAt: now - 35 * 60000,
      consultationStartTime: now - 6 * 60000,
      doorTimerStart: null,
      triageCompleted: true,
      parallelLabDone: false,
      hasSwitched: false,
      notes: 'Routine ECG review and hypertension check.',
      alerts: [
        { title: 'Registration confirmed', detail: 'Token C-018 issued for Cardiology', time: now - 35 * 60000 }
      ],
      history: [
        { stage: 'Registration', time: now - 35 * 60000, note: 'Checked in at Heart Center' },
        { stage: 'Consultation', time: now - 6 * 60000, note: 'Started consultation with Dr. Vikram Mehta' }
      ]
    },
    {
      id: 'pat-109',
      token: 'L-029',
      name: 'Harishankar Menon',
      age: 67,
      phone: '9847011223',
      department: 'Laboratory',
      doctorId: 'doc-8',
      doctorName: 'Diagnostics Wing B',
      specificDoctorRequested: false,
      visitType: 'Report / Follow-up',
      services: ['Consultation', 'Laboratory', 'Pharmacy'],
      status: 'Waiting',
      currentStage: 'Laboratory',
      completedStages: ['Registration', 'Consultation'],
      registeredAt: now - 50 * 60000,
      consultationStartTime: null,
      doorTimerStart: null,
      triageCompleted: true,
      parallelLabDone: false,
      hasSwitched: false,
      notes: 'Fasting blood panel & lipid profile.',
      alerts: [
        { title: 'Transferred to Laboratory', detail: 'Routed to Diagnostics Wing B', time: now - 15 * 60000 }
      ],
      history: [
        { stage: 'Registration', time: now - 50 * 60000, note: 'Registered at Front Desk' },
        { stage: 'Consultation', time: now - 30 * 60000, note: 'Consulted Dr. Vikram Mehta (11.5 mins)' },
        { stage: 'Laboratory', time: now - 15 * 60000, note: 'Transferred to Diagnostics Wing B' }
      ]
    },
    {
      id: 'pat-110',
      token: 'A-040',
      name: 'Zoya Siddiqui',
      age: 31,
      phone: '9810044321',
      department: 'General OPD',
      doctorId: 'doc-1',
      doctorName: 'Dr. Ananya Sharma',
      specificDoctorRequested: false,
      visitType: 'New Consultation',
      services: ['Consultation', 'Pharmacy'],
      status: 'Completed',
      currentStage: 'Discharge',
      completedStages: ['Registration', 'Consultation', 'Laboratory', 'Pharmacy', 'Discharge'],
      registeredAt: now - 80 * 60000,
      consultationStartTime: null,
      doorTimerStart: null,
      triageCompleted: true,
      parallelLabDone: false,
      hasSwitched: false,
      notes: 'Discharged with prescription and care summary.',
      alerts: [
        { title: 'Visit completed', detail: 'Thank you for visiting FlowCare', time: now - 40 * 60000 }
      ],
      history: [
        { stage: 'Registration', time: now - 80 * 60000, note: 'Token A-040 issued' },
        { stage: 'Consultation', time: now - 62 * 60000, note: 'Consultation completed in 9.0 mins' },
        { stage: 'Pharmacy', time: now - 48 * 60000, note: 'Medicines dispensed at Main Atrium' },
        { stage: 'Discharge', time: now - 40 * 60000, note: 'Discharged smoothly' }
      ]
    }
  ];
};

export const LANDING_NAV_ITEMS = [
  {
    key: 'departments',
    label: 'Departments',
    links: [
      { label: 'General OPD', action: 'patient-login', subMode: 'register' },
      { label: 'Cardiology & Neurology', action: 'patient-login', subMode: 'register' },
      { label: 'Orthopedics & Dermatology', action: 'patient-login', subMode: 'register' },
      { label: 'All hospital departments', action: 'staff-login', subMode: 'login' }
    ]
  },
  {
    key: 'doctors',
    label: 'Doctors',
    links: [
      { label: 'Find a doctor', action: 'patient-login', subMode: 'register' },
      { label: 'Specialist queue status', action: 'patient-login', subMode: 'track' },
      { label: 'Request specific doctor', action: 'patient-login', subMode: 'register' }
    ]
  },
  {
    key: 'services',
    label: 'Services',
    links: [
      { label: 'Live queue status', action: 'patient-login', subMode: 'track' },
      { label: 'Lab reports & diagnostics', action: 'patient-login', subMode: 'track' },
      { label: 'Pharmacy dispensing', action: 'patient-login', subMode: 'track' },
      { label: 'Discharge summary', action: 'patient-login', subMode: 'track' }
    ]
  },
  {
    key: 'patient-corner',
    label: 'Patient corner',
    links: [
      { label: 'Get token', action: 'patient-login', subMode: 'register' },
      { label: 'Track my queue', action: 'patient-login', subMode: 'track' },
      { label: 'Patient portal sign in', action: 'patient-login', subMode: 'login' }
    ]
  },
  {
    key: 'for-staff',
    label: 'For staff',
    links: [
      { label: 'Staff & admin sign in', action: 'staff-login', subMode: 'login' },
      { label: 'Queue & cabin operations', action: 'staff-login', subMode: 'login' },
      { label: 'Hospital settings', action: 'staff-login', subMode: 'login' }
    ]
  }
];
