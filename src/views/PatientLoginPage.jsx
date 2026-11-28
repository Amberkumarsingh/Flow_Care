// ============================================================================
// FlowCare Patient Login & Registration View
// Provides immediate access via existing token/phone or new visit registration.
// ============================================================================

import React, { useState } from 'react';
import { FlowCareLogo } from '../components/CommonUI.jsx';
import { useFlowCare } from '../context/FlowCareContext.jsx';
import { ArrowLeft, UserPlus, LogIn, Check } from 'lucide-react';

export default function PatientLoginPage({ initialMode = 'login', onBackHome, onSuccessLogin }) {
  const { patients, departments, doctors, registerPatient, setSelectedTokenForTracking } =
    useFlowCare();

  const [mode, setMode] = useState(initialMode === 'register' ? 'register' : 'login');
  const [tokenOrPhone, setTokenOrPhone] = useState('A-044');
  const [loginError, setLoginError] = useState('');

  // Registration fields
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState(departments[0]?.name || 'General OPD');
  const [visitType, setVisitType] = useState('New Consultation');
  const [services, setServices] = useState(['Consultation']);
  const [specificDoc, setSpecificDoc] = useState(false);
  const [preferredDocId, setPreferredDocId] = useState('');
  const [notes, setNotes] = useState('');
  const [regError, setRegError] = useState('');

  const deptDoctors = doctors.filter((d) => d.department === department);

  const handlePatientSignIn = (e) => {
    e.preventDefault();
    const query = tokenOrPhone.trim().toLowerCase();
    if (!query) {
      setLoginError('Please enter your token number (e.g. A-044) or mobile number.');
      return;
    }

    const found = patients.find(
      (p) =>
        p.token.toLowerCase() === query ||
        p.phone?.toLowerCase().includes(query) ||
        p.name?.toLowerCase().includes(query)
    );

    if (!found) {
      setLoginError('No active record found for that token or phone. Try A-042, A-044, or register below.');
      return;
    }

    setLoginError('');
    setSelectedTokenForTracking(found.token);
    onSuccessLogin({ role: 'patient', name: found.name, token: found.token });
  };

  const handleRegister = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setRegError('Please enter the patient full name.');
      return;
    }
    if (services.length === 0) {
      setRegError('Please select at least one required service.');
      return;
    }

    setRegError('');
    const created = registerPatient({
      name,
      age,
      phone,
      department,
      visitType,
      services,
      specificDoctorRequested: specificDoc,
      preferredDoctorId: preferredDocId || deptDoctors[0]?.id,
      notes
    });

    onSuccessLogin({ role: 'patient', name: created.name, token: created.token });
  };

  const toggleService = (srv) => {
    setServices((prev) =>
      prev.includes(srv) ? prev.filter((s) => s !== srv) : [...prev, srv]
    );
  };

  return (
    <div className="min-h-screen bg-[#F4F5F0] flex flex-col font-sans">
      <header className="bg-white border-b border-[#E3E7E4] px-4 sm:px-8 h-16 flex items-center justify-between">
        <button type="button" onClick={onBackHome} className="flex items-center gap-2 cursor-pointer">
          <FlowCareLogo darkText={true} size="sm" />
        </button>
        <button
          type="button"
          onClick={onBackHome}
          className="text-[14px] font-semibold text-[#1F3B3B] hover:text-[#386868] px-3.5 py-2 rounded-[10px] hover:bg-[#F4F5F0] transition cursor-pointer flex items-center gap-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to home</span>
        </button>
      </header>

      <div className="flex-1 max-w-5xl w-full mx-auto px-4 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Informational Hero Banner */}
        <div className="lg:col-span-5 bg-[#386868] text-white rounded-[16px] p-8 space-y-6 shadow-md">
          <span className="inline-block px-3 py-1 rounded-[10px] bg-white/15 text-white text-[13px] font-bold">
            Patient Care Portal
          </span>
          <h1 className="text-[30px] sm:text-[34px] font-extrabold leading-tight">
            Your hospital visit, clear and on schedule.
          </h1>
          <p className="text-[15px] font-normal text-white/90 leading-relaxed">
            Enter your token ID to monitor your live boarding pass, estimated wait window, and
            completed stages, or register for an outpatient visit with instant queue allocation.
          </p>

          <div className="bg-white/10 border border-white/15 rounded-[12px] p-4 space-y-2.5 text-[14px]">
            <div className="font-bold text-white text-xs uppercase tracking-wider">
              Quick Test Tokens
            </div>
            <div className="flex flex-wrap gap-2">
              {['A-041', 'A-042', 'A-043', 'A-044', 'C-018'].map((tok) => (
                <button
                  key={tok}
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setTokenOrPhone(tok);
                  }}
                  className="px-3 py-1.5 rounded-[8px] bg-white/20 hover:bg-white/30 text-white font-bold text-xs transition cursor-pointer"
                >
                  {tok}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="lg:col-span-7 bg-white rounded-[16px] p-6 sm:p-8 border border-[#DCE3E0] shadow-md space-y-6">
          <div className="grid grid-cols-2 p-1 bg-[#F4F5F0] rounded-[12px]">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`py-2.5 rounded-[10px] text-[15px] font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                mode === 'login'
                  ? 'bg-white text-[#1F3B3B] shadow-xs border border-[#DCE3E0]'
                  : 'text-[#509090] hover:text-[#1F3B3B]'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>Sign in with token</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`py-2.5 rounded-[10px] text-[15px] font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#386868] text-white shadow-xs'
                  : 'text-[#509090] hover:text-[#1F3B3B]'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>New registration</span>
            </button>
          </div>

          {mode === 'login' ? (
            <form onSubmit={handlePatientSignIn} className="space-y-5">
              <div>
                <h2 className="text-[22px] font-bold text-[#1F3B3B]">Patient Sign In</h2>
                <p className="text-[14px] text-[#5C6F6F] mt-1">
                  Enter your FlowCare token number (e.g. A-044) or your registered mobile number.
                </p>
              </div>

              {loginError && (
                <div className="p-3.5 rounded-[12px] bg-[#F8EBE4] border border-[#E0BEB0] text-[#9E2A2B] text-[14px] font-semibold">
                  {loginError}
                </div>
              )}

              <div>
                <label className="block text-[14px] font-semibold text-[#1F3B3B] mb-1.5">
                  Token Number or Mobile Number
                </label>
                <input
                  type="text"
                  value={tokenOrPhone}
                  onChange={(e) => setTokenOrPhone(e.target.value)}
                  placeholder="e.g. A-044 or 9820144120"
                  className="w-full px-4 py-3 rounded-[10px] border border-[#DCE3E0] text-[16px] focus:outline-none focus:border-[#386868]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-[12px] bg-[#386868] hover:bg-[#509090] text-white font-bold text-[15px] transition cursor-pointer shadow-xs"
              >
                Open My Live Tracker
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h2 className="text-[22px] font-bold text-[#1F3B3B]">
                  Register Outpatient Visit
                </h2>
                <p className="text-[14px] text-[#5C6F6F] mt-0.5">
                  Receive an instant token with dynamic ETA guidance.
                </p>
              </div>

              {regError && (
                <div className="p-3.5 rounded-[12px] bg-[#F8EBE4] border border-[#E0BEB0] text-[#9E2A2B] text-[14px] font-semibold">
                  {regError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-[14px] font-semibold text-[#1F3B3B] mb-1">
                    Patient Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarti Deshpande"
                    className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px]"
                  />
                </div>

                <div>
                  <label className="block text-[14px] font-semibold text-[#1F3B3B] mb-1">Age</label>
                  <input
                    type="number"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g. 35"
                    className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px]"
                  />
                </div>

                <div>
                  <label className="block text-[14px] font-semibold text-[#1F3B3B] mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 9845012345"
                    className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px]"
                  />
                </div>

                <div>
                  <label className="block text-[14px] font-semibold text-[#1F3B3B] mb-1">
                    Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => {
                      setDepartment(e.target.value);
                      setPreferredDocId('');
                    }}
                    className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px] bg-white cursor-pointer"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[14px] font-semibold text-[#1F3B3B] mb-1">
                    Visit Type
                  </label>
                  <select
                    value={visitType}
                    onChange={(e) => setVisitType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px] bg-white cursor-pointer"
                  >
                    <option value="New Consultation">New Consultation (1.0x)</option>
                    <option value="Report / Follow-up">Report / Follow-up (0.6x)</option>
                    <option value="Complex / Procedure">Complex / Procedure (1.6x)</option>
                  </select>
                </div>
              </div>

              {/* Specific Doctor Preference */}
              <div className="bg-[#F4F5F0] p-3.5 rounded-[12px] border border-[#DCE3E0] space-y-2">
                <label className="flex items-center gap-2.5 text-[14px] font-semibold text-[#1F3B3B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={specificDoc}
                    onChange={(e) => setSpecificDoc(e.target.checked)}
                    className="rounded accent-[#386868]"
                  />
                  <span>Request a specific clinician (locks queue against auto-split)</span>
                </label>
                {specificDoc && deptDoctors.length > 0 && (
                  <select
                    value={preferredDocId || deptDoctors[0]?.id}
                    onChange={(e) => setPreferredDocId(e.target.value)}
                    className="w-full px-3 py-2 rounded-[8px] border border-[#DCE3E0] text-[14px] bg-white"
                  >
                    {deptDoctors.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.name} ({doc.room})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Services Multi-Select */}
              <div>
                <label className="block text-[14px] font-semibold text-[#1F3B3B] mb-1.5">
                  Required Clinical Services
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {['Consultation', 'Laboratory', 'Pharmacy'].map((srv) => {
                    const active = services.includes(srv);
                    return (
                      <button
                        type="button"
                        key={srv}
                        onClick={() => toggleService(srv)}
                        className={`py-2 px-3 rounded-[10px] border text-[13px] font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                          active
                            ? 'bg-[#E3F0F5] border-[#386868] text-[#1F3B3B]'
                            : 'bg-white border-[#DCE3E0] text-[#5C6F6F]'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5 text-[#386868]" />}
                        <span>{srv}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-[14px] font-semibold text-[#1F3B3B] mb-1">
                  Symptoms or Chief Complaint (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Mild fever, dry cough for 3 days"
                  className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px]"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-[12px] bg-[#386868] hover:bg-[#509090] text-white font-bold text-[15px] transition cursor-pointer shadow-xs"
              >
                Generate Token & View Boarding Pass
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
