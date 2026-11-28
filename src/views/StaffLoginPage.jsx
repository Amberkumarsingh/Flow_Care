// ============================================================================
// FlowCare Staff & Admin Login View
// Clinician and operational administrator portal authentication.
// ============================================================================

import React, { useState } from 'react';
import { FlowCareLogo } from '../components/CommonUI.jsx';
import { ArrowLeft, ShieldCheck, Stethoscope, LayoutDashboard } from 'lucide-react';

export default function StaffLoginPage({ onBackHome, onSuccessLogin }) {
  const [role, setRole] = useState('staff'); // 'staff' | 'admin'
  const [staffId, setStaffId] = useState('NURSE-OPD-01');
  const [passcode, setPasscode] = useState('••••••');

  const handleLogin = (e) => {
    e.preventDefault();
    onSuccessLogin({
      role,
      name:
        role === 'admin'
          ? 'Dr. S. Raghavan (Medical Director)'
          : 'Sister Kavita (OPD Queue Lead)'
    });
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

      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white rounded-[16px] p-8 border border-[#DCE3E0] shadow-md space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-[14px] bg-[#386868] text-white flex items-center justify-center mx-auto mb-2 shadow-xs">
              <ShieldCheck className="w-6 h-6" strokeWidth={1.75} />
            </div>
            <h1 className="text-[22px] font-bold text-[#1F3B3B]">
              Hospital Staff & Admin Console
            </h1>
            <p className="text-[14px] text-[#5C6F6F]">
              Authorized clinical operations and queue management access.
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 bg-[#F4F5F0] rounded-[12px]">
            <button
              type="button"
              onClick={() => {
                setRole('staff');
                setStaffId('NURSE-OPD-01');
              }}
              className={`py-2 rounded-[10px] text-[14px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                role === 'staff'
                  ? 'bg-[#386868] text-white shadow-xs'
                  : 'text-[#1F3B3B] hover:bg-white/60'
              }`}
            >
              <Stethoscope className="w-4 h-4" />
              <span>Queue Staff</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('admin');
                setStaffId('ADMIN-CMD-01');
              }}
              className={`py-2 rounded-[10px] text-[14px] font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                role === 'admin'
                  ? 'bg-[#386868] text-white shadow-xs'
                  : 'text-[#1F3B3B] hover:bg-white/60'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Hospital Admin</span>
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-[14px] font-semibold text-[#1F3B3B] mb-1">
                Employee or Clinician ID
              </label>
              <input
                type="text"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px] focus:outline-none focus:border-[#386868]"
              />
            </div>

            <div>
              <label className="block text-[14px] font-semibold text-[#1F3B3B] mb-1">
                Security PIN / Passcode
              </label>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px] focus:outline-none focus:border-[#386868]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-[12px] bg-[#386868] hover:bg-[#509090] text-white font-bold text-[15px] transition cursor-pointer shadow-xs"
            >
              Sign In to {role === 'admin' ? 'Admin Overview' : 'Queue Console'}
            </button>
          </form>

          <div className="text-center text-xs text-[#5C6F6F] border-t border-[#E5E9E6] pt-3">
            Simulated demonstration environment with instant access.
          </div>
        </div>
      </div>
    </div>
  );
}
