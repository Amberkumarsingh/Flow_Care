// ============================================================================
// FlowCare Root Application Router & Workspace Shell
// Manages authentication state, responsive collapsible sidebar, and multi-view routing.
// ============================================================================

import React, { useState } from 'react';
import {
  LayoutDashboard,
  Stethoscope,
  Clock,
  UserCheck,
  ClipboardList,
  Building2,
  Settings as SettingsIcon,
  Menu,
  X,
  LogOut,
  HeartPulse
} from 'lucide-react';
import { FlowCareProvider, useFlowCare } from './context/FlowCareContext.jsx';
import { FlowCareLogo, ToastBanner } from './components/CommonUI.jsx';

// Import all segregated views
import LandingPage from './views/LandingPage.jsx';
import PatientLoginPage from './views/PatientLoginPage.jsx';
import StaffLoginPage from './views/StaffLoginPage.jsx';
import PatientPortalView from './views/PatientPortalView.jsx';
import StaffQueueView from './views/StaffQueueView.jsx';
import DynamicEtaDepartmentView from './views/DynamicEtaDepartmentView.jsx';
import PatientHistoryJourneyView from './views/PatientHistoryJourneyView.jsx';
import DepartmentsView from './views/DepartmentsView.jsx';
import AdminOverviewView from './views/AdminOverviewView.jsx';
import SettingsView from './views/SettingsView.jsx';

function FlowCareRouter() {
  const { authUser, setAuthUser } = useFlowCare();
  const [screen, setScreen] = useState('landing'); // 'landing' | 'patient-login' | 'staff-login' | 'workspace'
  const [patientLoginMode, setPatientLoginMode] = useState('login'); // 'login' | 'register' | 'track'
  const [workspaceTab, setWorkspaceTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavigateFromLanding = (target, subMode = 'login') => {
    if (target === 'patient-login') {
      setPatientLoginMode(subMode);
      setScreen('patient-login');
    } else if (target === 'staff-login') {
      setScreen('staff-login');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthSuccess = (userObj) => {
    setAuthUser(userObj);
    setScreen('workspace');
    if (userObj.role === 'patient') {
      setWorkspaceTab('patient-portal');
    } else if (userObj.role === 'staff') {
      setWorkspaceTab('staff-queue');
    } else {
      setWorkspaceTab('dashboard');
    }
  };

  const handleSignOut = () => {
    setAuthUser(null);
    setScreen('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 1. Landing View
  if (screen === 'landing') {
    return (
      <>
        <LandingPage onNavigate={handleNavigateFromLanding} />
        <ToastBanner />
      </>
    );
  }

  // 2. Patient Sign In & Registration View
  if (screen === 'patient-login') {
    return (
      <>
        <PatientLoginPage
          initialMode={patientLoginMode}
          onBackHome={() => setScreen('landing')}
          onSuccessLogin={handleAuthSuccess}
        />
        <ToastBanner />
      </>
    );
  }

  // 3. Staff & Admin Sign In View
  if (screen === 'staff-login') {
    return (
      <>
        <StaffLoginPage
          onBackHome={() => setScreen('landing')}
          onSuccessLogin={handleAuthSuccess}
        />
        <ToastBanner />
      </>
    );
  }

  // 4. Authenticated Workspace Navigation Items
  const navItems =
    authUser?.role === 'patient'
      ? [
          { id: 'patient-portal', label: 'My Token & Pass', icon: UserCheck },
          { id: 'patient-journey', label: 'Recorded History', icon: ClipboardList },
          { id: 'dynamic-eta', label: 'Department Wait Check', icon: Clock }
        ]
      : [
          { id: 'dashboard', label: 'Overview Dashboard', icon: LayoutDashboard },
          { id: 'staff-queue', label: 'Queue Management', icon: Stethoscope },
          { id: 'dynamic-eta', label: 'Dynamic ETA & Shift', icon: Clock },
          { id: 'patient-portal', label: 'Patient Token View', icon: UserCheck },
          { id: 'patient-journey', label: 'Patient History Track', icon: ClipboardList },
          { id: 'departments', label: 'Departments', icon: Building2 },
          { id: 'settings', label: 'Settings', icon: SettingsIcon }
        ];

  return (
    <div className="min-h-screen bg-[#F4F5F0] text-[#1F3B3B] flex font-sans">
      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-[#1F3B3B]/50 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen bg-[#386868] text-white flex flex-col transition-all duration-300 shrink-0 ${
          sidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
        } ${
          mobileMenuOpen
            ? 'translate-x-0 w-64 shadow-2xl'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Sidebar Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/15">
          {!sidebarCollapsed ? (
            <FlowCareLogo darkText={false} size="sm" />
          ) : (
            <div className="w-9 h-9 rounded-[12px] bg-white/15 flex items-center justify-center mx-auto shadow-xs">
              <HeartPulse className="w-5 h-5 text-white" strokeWidth={1.8} />
            </div>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-white hover:bg-white/10 rounded cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Sidebar Nav Items */}
        <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = workspaceTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setWorkspaceTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-[14px] font-bold transition cursor-pointer ${
                  active
                    ? 'bg-white text-[#1F3B3B] shadow-xs'
                    : 'text-white/90 hover:bg-white/10 hover:text-white'
                }`}
                title={sidebarCollapsed ? item.label : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.8} />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer Controls */}
        <div className="p-3 border-t border-white/15 space-y-2">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:flex w-full py-2 px-3 rounded-[10px] bg-white/10 hover:bg-white/20 text-[13px] font-semibold text-white items-center justify-center gap-2 cursor-pointer transition"
          >
            <Menu className="w-4 h-4" strokeWidth={1.75} />
            {!sidebarCollapsed && <span>Collapse Sidebar</span>}
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="w-full py-2 px-3 rounded-[10px] bg-white/15 hover:bg-white/25 text-white text-[13px] font-bold flex items-center justify-center gap-2 cursor-pointer transition shadow-xs"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.75} />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Workspace Body */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E3E7E4] px-4 sm:px-8 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-[10px] border border-[#DCE3E0] text-[#1F3B3B] hover:bg-[#F4F5F0] cursor-pointer"
            >
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            </button>
            <div className="text-[14px] text-[#5C6F6F]">
              Active Console:{' '}
              <strong className="text-[#1F3B3B] font-bold">{authUser?.name}</strong>{' '}
              <span className="text-xs px-2 py-0.5 rounded bg-[#E3F0F5] text-[#386868] font-bold uppercase ml-1">
                {authUser?.role}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSignOut}
              className="text-[14px] font-bold text-[#1F3B3B] hover:text-[#386868] px-3.5 py-1.5 rounded-[10px] hover:bg-[#F4F5F0] transition cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </header>

        {/* View Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {workspaceTab === 'dashboard' && <AdminOverviewView onNavigate={setWorkspaceTab} />}
          {workspaceTab === 'staff-queue' && <StaffQueueView />}
          {workspaceTab === 'dynamic-eta' && <DynamicEtaDepartmentView />}
          {workspaceTab === 'patient-portal' && <PatientPortalView />}
          {workspaceTab === 'patient-journey' && <PatientHistoryJourneyView />}
          {workspaceTab === 'departments' && <DepartmentsView />}
          {workspaceTab === 'settings' && <SettingsView />}
        </main>
      </div>

      <ToastBanner />
    </div>
  );
}

export default function App() {
  return (
    <FlowCareProvider>
      <FlowCareRouter />
    </FlowCareProvider>
  );
}
