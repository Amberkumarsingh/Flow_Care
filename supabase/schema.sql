-- ============================================================================
-- FlowCare Hospital OPD Patient Flow & Real-Time Queue Intelligence Database Schema
-- Scoped for Multi-Hospital Deployments with Supabase Realtime & RLS Policies
-- ============================================================================

-- 1. HOSPITALS TABLE
CREATE TABLE IF NOT EXISTS hospitals (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    city TEXT NOT NULL,
    address TEXT,
    emergency_phone TEXT DEFAULT '1800-102-4222',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. DEPARTMENTS TABLE
CREATE TABLE IF NOT EXISTS departments (
    id TEXT PRIMARY KEY,
    hospital_id TEXT REFERENCES hospitals(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    code TEXT NOT NULL,
    room TEXT NOT NULL,
    capacity INTEGER DEFAULT 8,
    base_mins NUMERIC DEFAULT 10,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_hospital_dept UNIQUE (hospital_id, name)
);

-- 3. DOCTORS TABLE
CREATE TABLE IF NOT EXISTS doctors (
    id TEXT PRIMARY KEY,
    hospital_id TEXT REFERENCES hospitals(id) ON DELETE CASCADE,
    department_name TEXT NOT NULL,
    name TEXT NOT NULL,
    room TEXT NOT NULL,
    base_mins NUMERIC DEFAULT 10,
    pace_factor NUMERIC DEFAULT 1.0,
    remaining_shift_mins INTEGER DEFAULT 180,
    recent_durations JSONB DEFAULT '[]'::JSONB,
    status TEXT DEFAULT 'Available',
    current_token_id TEXT,
    door_timer_start BIGINT,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TOKENS (PATIENTS / QUEUE ITEMS) TABLE
CREATE TABLE IF NOT EXISTS tokens (
    id TEXT PRIMARY KEY,
    hospital_id TEXT REFERENCES hospitals(id) ON DELETE CASCADE,
    token_number TEXT NOT NULL,
    patient_name TEXT NOT NULL,
    age INTEGER,
    phone TEXT,
    department_name TEXT NOT NULL,
    doctor_id TEXT REFERENCES doctors(id) ON DELETE SET NULL,
    doctor_name TEXT,
    specific_doctor_requested BOOLEAN DEFAULT FALSE,
    visit_type TEXT DEFAULT 'New Consultation',
    services JSONB DEFAULT '["Consultation"]'::JSONB,
    status TEXT DEFAULT 'Waiting',
    current_stage TEXT DEFAULT 'Consultation',
    completed_stages JSONB DEFAULT '["Registration"]'::JSONB,
    registered_at BIGINT NOT NULL,
    consultation_start_time BIGINT,
    door_timer_start BIGINT,
    triage_completed BOOLEAN DEFAULT FALSE,
    parallel_lab_done BOOLEAN DEFAULT FALSE,
    has_switched BOOLEAN DEFAULT FALSE,
    notes TEXT,
    alerts JSONB DEFAULT '[]'::JSONB,
    history JSONB DEFAULT '[]'::JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_hospital_token UNIQUE (hospital_id, token_number)
);

-- 5. PERFORMANCE INDEXES
CREATE INDEX IF NOT EXISTS idx_tokens_hospital_status ON tokens(hospital_id, status);
CREATE INDEX IF NOT EXISTS idx_tokens_doctor_id ON tokens(doctor_id);
CREATE INDEX IF NOT EXISTS idx_tokens_token_number ON tokens(token_number);
CREATE INDEX IF NOT EXISTS idx_doctors_hospital_dept ON doctors(hospital_id, department_name);

-- 6. ENABLE ROW LEVEL SECURITY (RLS)
ALTER TABLE hospitals ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE tokens ENABLE ROW LEVEL SECURITY;

-- Permissive public policies for authenticated and anon demonstration users
CREATE POLICY "Public read hospitals" ON hospitals FOR SELECT USING (true);
CREATE POLICY "Public write hospitals" ON hospitals FOR ALL USING (true);

CREATE POLICY "Public read departments" ON departments FOR SELECT USING (true);
CREATE POLICY "Public write departments" ON departments FOR ALL USING (true);

CREATE POLICY "Public read doctors" ON doctors FOR SELECT USING (true);
CREATE POLICY "Public write doctors" ON doctors FOR ALL USING (true);

CREATE POLICY "Public read tokens" ON tokens FOR SELECT USING (true);
CREATE POLICY "Public write tokens" ON tokens FOR ALL USING (true);

-- 7. ENABLE SUPABASE REALTIME ON DOCTORS AND TOKENS
-- Allows live WebSocket synchronization across hospital staff and patient portal views
ALTER PUBLICATION supabase_realtime ADD TABLE doctors, tokens;

-- 8. INITIAL SEED DATA FOR DEMO & TESTING
INSERT INTO hospitals (id, name, code, city, address, emergency_phone)
VALUES
    ('hosp-blr-01', 'FlowCare Fortis Medical City', 'FC-BLR', 'Bengaluru', '14 Bannerghatta Main Road, Bengaluru', '1800-102-4222'),
    ('hosp-bom-01', 'FlowCare Central Hospital', 'FC-BOM', 'Mumbai', 'Dr. E Moses Road, Worli, Mumbai', '1800-102-4222'),
    ('hosp-del-01', 'FlowCare National Heart Institute', 'FC-DEL', 'Delhi NCR', 'Okhla Road, Sukhdev Vihar, New Delhi', '1800-102-4222')
ON CONFLICT (id) DO NOTHING;

INSERT INTO departments (id, hospital_id, name, code, room, capacity, base_mins)
VALUES
    ('dept-opd', 'hosp-blr-01', 'General OPD', 'A', 'Ground Wing A', 8, 10),
    ('dept-cardio', 'hosp-blr-01', 'Cardiology', 'C', '2nd Floor Heart Center', 6, 12),
    ('dept-ortho', 'hosp-blr-01', 'Orthopedics', 'O', '1st Floor Bone & Joint', 5, 10),
    ('dept-derm', 'hosp-blr-01', 'Dermatology', 'D', '1st Floor Skin Clinic', 6, 8),
    ('dept-neuro', 'hosp-blr-01', 'Neurology', 'N', '3rd Floor Neuro Sciences', 4, 15),
    ('dept-lab', 'hosp-blr-01', 'Laboratory', 'L', 'Diagnostics Wing B', 10, 6),
    ('dept-pharm', 'hosp-blr-01', 'Pharmacy', 'P', 'Main Atrium Dispensary', 12, 5)
ON CONFLICT (id) DO NOTHING;

INSERT INTO doctors (id, hospital_id, department_name, name, room, base_mins, pace_factor, remaining_shift_mins, recent_durations)
VALUES
    ('doc-1', 'hosp-blr-01', 'General OPD', 'Dr. Ananya Sharma', 'Cabin 101', 10, 1.35, 180, '[12.5, 14.0, 13.5, 13.0, 14.2]'::JSONB),
    ('doc-2', 'hosp-blr-01', 'General OPD', 'Dr. Rohan Kulkarni', 'Cabin 102', 10, 0.85, 210, '[8.0, 8.5, 9.0, 8.2, 8.8]'::JSONB),
    ('doc-3', 'hosp-blr-01', 'Cardiology', 'Dr. Vikram Mehta', 'Cabin 204', 12, 1.15, 160, '[13.5, 14.0, 13.0, 14.5, 13.8]'::JSONB),
    ('doc-4', 'hosp-blr-01', 'Cardiology', 'Dr. Meenakshi Iyer', 'Cabin 205', 12, 0.90, 200, '[10.5, 11.0, 10.8, 11.2, 10.5]'::JSONB),
    ('doc-5', 'hosp-blr-01', 'Orthopedics', 'Dr. Kabir Deshmukh', 'Cabin 108', 10, 1.00, 190, '[10.0, 10.5, 9.5, 10.0, 10.2]'::JSONB),
    ('doc-6', 'hosp-blr-01', 'Dermatology', 'Dr. Priya Nair', 'Cabin 112', 8, 0.88, 180, '[7.0, 7.2, 6.8, 7.5, 7.0]'::JSONB),
    ('doc-7', 'hosp-blr-01', 'Neurology', 'Dr. Siddharth Rao', 'Cabin 302', 15, 1.10, 150, '[16.0, 17.0, 16.5, 16.0, 17.0]'::JSONB),
    ('doc-8', 'hosp-blr-01', 'Laboratory', 'Diagnostics Wing B', 'Lab Bay 1-3', 6, 0.92, 240, '[5.5, 5.8, 5.2, 5.5, 5.6]'::JSONB),
    ('doc-9', 'hosp-blr-01', 'Pharmacy', 'Central Dispensary', 'Counter 1-4', 5, 0.90, 240, '[4.5, 4.8, 4.2, 4.5, 4.6]'::JSONB)
ON CONFLICT (id) DO NOTHING;
