import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  PhoneCall,
  Clock,
  Ticket,
  ChevronDown,
  Building2,
  Award,
  Stethoscope,
  FlaskConical,
  Pill,
  FileCheck2,
  MessageSquare,
  X,
  Menu,
  Upload,
  MapPin
} from 'lucide-react';
import { useFlowCare } from '../context/FlowCareContext.jsx';
import { LANDING_NAV_ITEMS } from '../config/constants.js';

export default function LandingPage({ onNavigate }) {
  const [heroSearch, setHeroSearch] = useState('');
  const [selectedCampus, setSelectedCampus] = useState('Bengaluru');
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [videoSrc, setVideoSrc] = useState('/flowcare-hero.mp4');
  const [videoFailed, setVideoFailed] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [footerLogoError, setFooterLogoError] = useState(false);
  const [quickStripActive, setQuickStripActive] = useState('token');
  const [infoDrawer, setInfoDrawer] = useState(null); // null | 'callback' | 'emergency' | 'help' | 'about'
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const { setSelectedTokenForTracking } = useFlowCare();

  // Attempt immediate playback whenever videoSrc changes
  useEffect(() => {
    if (!videoFailed && videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  }, [videoSrc, videoFailed]);

  // Clean up any created blob URL on unmount or replacement
  useEffect(() => {
    return () => {
      if (videoSrc && videoSrc.startsWith('blob:')) {
        URL.revokeObjectURL(videoSrc);
      }
    };
  }, [videoSrc]);

  const handleVideoFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    setVideoSrc(blobUrl);
    setVideoFailed(false);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (heroSearch.trim()) {
      setSelectedTokenForTracking(heroSearch.trim().toUpperCase());
    }
    onNavigate('patient-login', 'track');
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: '#F4F5F0', color: '#1F3B3B' }}
    >
      {/* A) Top utility bar (44px, white, 14px text) */}
      <div className="bg-white border-b border-[#E5E9E6] text-[14px] font-normal text-[#1F3B3B]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[44px] flex items-center justify-end gap-4 sm:gap-6">
          <button
            type="button"
            onClick={() => onNavigate('patient-login', 'register')}
            className="hidden sm:inline-block hover:text-[#386868] transition cursor-pointer"
          >
            Find a doctor
          </button>
          <button
            type="button"
            onClick={() => setInfoDrawer('about')}
            className="hidden md:inline-block hover:text-[#386868] transition cursor-pointer"
          >
            About us
          </button>
          <button
            type="button"
            onClick={() => onNavigate('staff-login')}
            className="hidden md:inline-block hover:text-[#386868] transition cursor-pointer"
          >
            Careers
          </button>
          <button
            type="button"
            onClick={() => setInfoDrawer('callback')}
            className="hidden sm:inline-block hover:text-[#386868] transition cursor-pointer"
          >
            Contact us
          </button>

          {/* Location select dropdown */}
          <div className="relative flex items-center">
            <MapPin
              className="w-4 h-4 text-[#386868] mr-1.5 shrink-0 pointer-events-none"
              strokeWidth={1.75}
            />
            <select
              aria-label="Select hospital location"
              value={selectedCampus}
              onChange={(e) => setSelectedCampus(e.target.value)}
              className="bg-transparent text-[14px] font-semibold text-[#1F3B3B] pr-5 py-1 rounded-[8px] border border-[#D7DFDC] focus:outline-none focus:border-[#386868] cursor-pointer"
            >
              <option value="Bengaluru">Bengaluru</option>
              <option value="Mumbai">Mumbai</option>
              <option value="Delhi NCR">Delhi NCR</option>
            </select>
          </div>

          {/* Search icon */}
          <button
            type="button"
            aria-label="Quick search"
            onClick={() => onNavigate('patient-login', 'track')}
            className="p-1.5 rounded-full text-[#1F3B3B] hover:bg-[#F4F5F0] transition cursor-pointer"
          >
            <Search className="w-4 h-4" strokeWidth={1.75} />
          </button>

          {/* Round soft-red emergency icon button */}
          <button
            type="button"
            aria-label="Emergency care desk"
            onClick={() => setInfoDrawer('emergency')}
            className="w-8 h-8 rounded-full bg-[#FDECEC] hover:bg-[#FAD7D7] text-[#C93B3B] flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <PhoneCall className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* B) Main navbar (white, sticky, 72px, 1px bottom border) */}
      <header className="sticky top-0 z-30 bg-white h-[72px] border-b border-[#E3E7E4]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between gap-4">
          {/* Logo on LEFT, height 44px */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 h-[44px] shrink-0 cursor-pointer"
          >
            {!logoError ? (
              <img
                src="/flowcare-logo.png"
                alt="FlowCare"
                className="h-[44px] w-auto object-contain"
                onError={() => setLogoError(true)}
              />
            ) : (
              <svg
                width="44"
                height="44"
                viewBox="0 0 64 64"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
                className="h-[44px] w-auto shrink-0"
              >
                <path
                  d="M12 31C12 18.8 21.2 11 31.8 13.4C40.4 15.3 45.6 22.8 53.5 23.2C50.4 36.2 40.8 49 27.5 49C18.2 49 12 40.9 12 31Z"
                  fill="#80B0B0"
                  stroke="#386868"
                  strokeWidth="2.5"
                />
                <path
                  d="M12.5 27.5C21.5 23.5 31.5 32.5 49.5 27.5C45.5 37.5 37.5 48.5 27.5 48.5C18.5 48.5 12.2 39.5 12.5 27.5Z"
                  fill="#509090"
                  stroke="#386868"
                  strokeWidth="2"
                />
                <path
                  d="M12.5 31C21.5 30.5 28.5 41.5 41.5 42.5C37.2 46.8 32.5 49 27.5 49C18.5 49 12.2 41 12.5 31Z"
                  fill="#98B8D8"
                  stroke="#386868"
                  strokeWidth="2"
                />
                <path
                  d="M47 11V19M43 15H51"
                  stroke="#386868"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            )}
            <span className="text-[20px] font-extrabold text-[#1F3B3B] leading-none">
              FlowCare
            </span>
          </button>

          {/* Right nav items with chevron dropdowns */}
          <nav className="hidden lg:flex items-center gap-6 text-[15px] font-semibold text-[#1F3B3B]">
            {LANDING_NAV_ITEMS.map((item) => {
              const isOpen = openDropdown === item.key;
              return (
                <div
                  key={item.key}
                  className="relative"
                  onMouseLeave={() => setOpenDropdown((prev) => (prev === item.key ? null : prev))}
                >
                  <button
                    type="button"
                    onClick={() => setOpenDropdown((prev) => (prev === item.key ? null : item.key))}
                    className="inline-flex items-center gap-1 py-2 text-[15px] font-semibold text-[#1F3B3B] hover:text-[#386868] transition cursor-pointer"
                  >
                    <span>{item.label}</span>
                    <ChevronDown className="w-4 h-4 text-[#509090]" strokeWidth={1.75} />
                  </button>

                  {isOpen && (
                    <div className="absolute right-0 mt-1 w-60 bg-white rounded-[12px] border border-[#DCE3E0] shadow-sm p-2 z-40">
                      {item.links.map((sub) => (
                        <button
                          key={sub.label}
                          type="button"
                          onClick={() => {
                            setOpenDropdown(null);
                            onNavigate(sub.action, sub.subMode);
                          }}
                          className="w-full text-left px-3.5 py-2.5 rounded-[8px] text-[15px] font-normal text-[#1F3B3B] hover:bg-[#F4F5F0] hover:text-[#386868] transition cursor-pointer"
                        >
                          {sub.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Mobile hamburger button */}
          <button
            type="button"
            aria-label="Open menu"
            onClick={() => setMobileNavOpen(true)}
            className="lg:hidden p-3 rounded-[12px] border border-[#DCE3E0] text-[#1F3B3B] hover:bg-[#F4F5F0] cursor-pointer"
          >
            <Menu className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-[#1F3B3B]/40"
            />
            <div className="relative ml-auto w-80 max-w-full bg-white h-full p-6 border-l border-[#DCE3E0] flex flex-col justify-between z-10 overflow-y-auto">
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-4">
                  <div className="flex items-center gap-2">
                    <img
                      src="/flowcare-logo.png"
                      alt="FlowCare"
                      className="h-9 w-auto object-contain"
                    />
                    <span className="text-[18px] font-extrabold text-[#1F3B3B]">FlowCare</span>
                  </div>
                  <button
                    type="button"
                    aria-label="Close menu"
                    onClick={() => setMobileNavOpen(false)}
                    className="p-2 rounded-[12px] text-[#1F3B3B] hover:bg-[#F4F5F0] cursor-pointer"
                  >
                    <X className="w-5 h-5" strokeWidth={1.75} />
                  </button>
                </div>

                <div className="space-y-4">
                  {LANDING_NAV_ITEMS.map((group) => (
                    <div key={group.key} className="space-y-1.5">
                      <div className="text-[15px] font-bold text-[#386868]">{group.label}</div>
                      {group.links.map((l) => (
                        <button
                          key={l.label}
                          type="button"
                          onClick={() => {
                            setMobileNavOpen(false);
                            onNavigate(l.action, l.subMode);
                          }}
                          className="w-full text-left px-3 py-2 rounded-[8px] text-[15px] font-normal text-[#1F3B3B] hover:bg-[#F4F5F0] cursor-pointer"
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5E9E6] text-[14px] text-[#509090]">
                {selectedCampus} campus
              </div>
            </div>
          </div>
        )}
      </header>

      {/* C) Quick-action strip (#F1F2EE, 52px, centered) */}
      <div className="bg-[#F1F2EE] min-h-[52px] border-b border-[#E3E7E4] flex items-center justify-center px-4 py-1.5">
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 text-[15px]">
          <button
            type="button"
            onClick={() => {
              setQuickStripActive('callback');
              setInfoDrawer('callback');
            }}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full transition cursor-pointer ${
              quickStripActive === 'callback'
                ? 'bg-[#386868]/15 text-[#386868] font-bold'
                : 'text-[#1F3B3B] font-semibold hover:text-[#386868]'
            }`}
          >
            <PhoneCall className="w-4 h-4" strokeWidth={1.75} />
            <span>Request a callback</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickStripActive('token');
              onNavigate('patient-login', 'register');
            }}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full transition cursor-pointer ${
              quickStripActive === 'token'
                ? 'bg-[#386868]/15 text-[#386868] font-bold'
                : 'text-[#1F3B3B] font-semibold hover:bg-[#386868]/10 hover:text-[#386868]'
            }`}
          >
            <Ticket className="w-4 h-4" strokeWidth={1.75} />
            <span>Get token</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setQuickStripActive('queue');
              onNavigate('patient-login', 'track');
            }}
            className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full transition cursor-pointer ${
              quickStripActive === 'queue'
                ? 'bg-[#386868]/15 text-[#386868] font-bold'
                : 'text-[#1F3B3B] font-semibold hover:text-[#386868]'
            }`}
          >
            <Clock className="w-4 h-4" strokeWidth={1.75} />
            <span>Track my queue</span>
          </button>
        </div>
      </div>

      {/* D) HERO SECTION: full width, 520px desktop / 420px mobile, video behind central text */}
      <section className="relative w-full h-[420px] md:h-[520px] overflow-hidden bg-[#E6EFEE] flex items-center justify-center">
        {/* Hidden file input for preview sandbox video loading */}
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          onChange={handleVideoFileChange}
          className="hidden"
        />

        {/* Layer 0 (z-0): Full-bleed background video */}
        {!videoFailed && (
          <video
            ref={videoRef}
            key={videoSrc}
            src={videoSrc}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            onLoadedData={() => {
              setVideoFailed(false);
              if (videoRef.current) {
                videoRef.current.play().catch(() => {});
              }
            }}
            onError={() => setVideoFailed(true)}
            className="absolute inset-0 z-0 w-full h-full object-cover opacity-100 pointer-events-none"
          />
        )}

        {/* Preview fallback button when /flowcare-hero.mp4 is unavailable in sandbox */}
        {videoFailed && (
          <button
            type="button"
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
            className="absolute top-4 right-4 z-20 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/90 hover:bg-white border border-[#DCE3E1] text-[14px] font-semibold text-[#1F3B3B] shadow-xs transition cursor-pointer"
          >
            <Upload className="w-4 h-4 text-[#386868]" strokeWidth={1.75} />
            <span>Load hero video (.mp4)</span>
          </button>
        )}

        {/* Layer 1 (z-[1]): Light wash overlay */}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] pointer-events-none"
          style={{ backgroundColor: 'rgba(244, 245, 240, 0.30)' }}
        />

        {/* Layer 2 (z-[2]): Bottom 80px fade overlay into page background */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 z-[2] h-[80px] pointer-events-none"
          style={{
            background: 'linear-gradient(to bottom, rgba(244, 245, 240, 0) 0%, #F4F5F0 100%)'
          }}
        />

        {/* Layer 3 (z-10): Centered frosted headline card + wide search bar */}
        <div className="relative z-10 w-full max-w-5xl mx-auto px-4 flex flex-col items-center gap-5">
          <div className="w-full max-w-2xl bg-[rgba(255,255,255,0.78)] backdrop-blur-md rounded-[12px] px-6 py-5 md:px-10 md:py-6 text-center">
            <h1
              className="font-extrabold text-[#1F3B3B] text-[34px] md:text-[52px]"
              style={{
                lineHeight: 1.15,
                letterSpacing: 0
              }}
            >
              Care that moves with you.
              <br />
              Every visit, on time.
            </h1>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="max-w-[1000px] w-full h-[64px] bg-white rounded-[8px] border border-[#DCE3E1] shadow-sm flex items-center px-5 gap-3"
          >
            <input
              type="text"
              value={heroSearch}
              onChange={(e) => setHeroSearch(e.target.value)}
              placeholder="Search for doctors, departments or your token number"
              className="w-full h-full bg-transparent text-[16px] font-normal text-[#1F3B3B] placeholder-[#6B7E7E] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search doctors, departments or token number"
              className="p-2.5 rounded-[8px] text-[#386868] hover:bg-[#F4F5F0] transition cursor-pointer shrink-0"
            >
              <Search className="w-5 h-5" strokeWidth={1.75} />
            </button>
          </form>
        </div>
      </section>

      {/* E) Below the hero: 2-column section */}
      <section className="bg-white py-12 md:py-14 flex-1">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* LEFT: 2x2 grid of pastel cards */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                title: 'Get a token',
                subtitle: 'Skip the line, book from home',
                bg: '#F3F1DC',
                icon: Ticket,
                onClick: () => onNavigate('patient-login', 'register')
              },
              {
                title: 'Departments',
                subtitle: 'All care under one roof',
                bg: '#E3F0F5',
                icon: Building2,
                onClick: () => onNavigate('patient-login', 'register')
              },
              {
                title: 'Specialities',
                subtitle: 'Expertise in every field',
                bg: '#ECE8F5',
                icon: Award,
                onClick: () => onNavigate('patient-login', 'register')
              },
              {
                title: 'Doctors',
                subtitle: 'Experienced doctors for you',
                bg: '#F8EBE4',
                icon: Stethoscope,
                onClick: () => onNavigate('patient-login', 'register')
              }
            ].map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.title}
                  type="button"
                  onClick={card.onClick}
                  style={{ backgroundColor: card.bg }}
                  className="text-left p-6 rounded-[12px] border border-[#E3E7E4] hover:border-[#80B0B0] transition flex items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-1">
                    <h2 className="text-[22px] font-bold text-[#1F3B3B] leading-snug">
                      {card.title}
                    </h2>
                    <p className="text-[15px] font-normal text-[#5C6F6F] leading-normal">
                      {card.subtitle}
                    </p>
                  </div>
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
                    style={{ backgroundColor: 'rgba(255, 255, 255, 0.72)' }}
                  >
                    <Icon className="w-6 h-6 text-[#386868]" strokeWidth={1.75} />
                  </div>
                </button>
              );
            })}
          </div>

          {/* RIGHT: "We can help you with" (28px, weight 400) + 2x2 white outlined cards */}
          <div className="lg:col-span-5 space-y-5">
            <h2 className="text-[28px] font-normal text-[#1F3B3B] leading-tight">
              We can help you with
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  label: 'Live queue status',
                  icon: Clock,
                  onClick: () => onNavigate('patient-login', 'track')
                },
                {
                  label: 'Lab reports',
                  icon: FlaskConical,
                  onClick: () => onNavigate('patient-login', 'track')
                },
                {
                  label: 'Pharmacy',
                  icon: Pill,
                  onClick: () => onNavigate('patient-login', 'track')
                },
                {
                  label: 'Discharge',
                  icon: FileCheck2,
                  onClick: () => onNavigate('patient-login', 'track')
                }
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={item.onClick}
                    className="p-5 rounded-[12px] bg-white border border-[#DCE3E0] hover:border-[#386868] transition flex flex-col items-start gap-3 text-left cursor-pointer"
                  >
                    <Icon className="w-6 h-6 text-[#386868]" strokeWidth={1.75} />
                    <span className="text-[16px] font-bold text-[#1F3B3B]">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* F) Floating round chat/help button bottom-right (56px, --fc-primary, white icon) */}
      <button
        type="button"
        aria-label="Open help desk"
        onClick={() => setInfoDrawer('help')}
        style={{ backgroundColor: '#386868' }}
        className="fixed bottom-6 right-6 z-40 w-[56px] h-[56px] rounded-full text-white flex items-center justify-center border border-[#509090] hover:bg-[#509090] transition cursor-pointer"
      >
        <MessageSquare className="w-6 h-6 text-white" strokeWidth={1.75} />
      </button>

      {/* Calm modal/drawer for callback, emergency, about, or help desk */}
      {infoDrawer && (
        <div className="fixed inset-0 z-50 bg-[#1F3B3B]/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-[12px] border border-[#DCE3E0] max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-3">
              <h3 className="text-[22px] font-bold text-[#1F3B3B]">
                {infoDrawer === 'emergency'
                  ? 'Emergency care desk'
                  : infoDrawer === 'callback'
                  ? 'Request a callback'
                  : infoDrawer === 'about'
                  ? 'About FlowCare'
                  : 'Patient help desk'}
              </h3>
              <button
                type="button"
                aria-label="Close dialog"
                onClick={() => setInfoDrawer(null)}
                className="p-1.5 rounded-[8px] text-[#1F3B3B] hover:bg-[#F4F5F0] cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>

            <p className="text-[16px] font-normal text-[#1F3B3B]">
              {infoDrawer === 'emergency'
                ? `Emergency patients at our ${selectedCampus} campus go straight to triage and do not wait in routine outpatient queues. Call 1800-102-4222.`
                : infoDrawer === 'callback'
                ? `Our front desk coordinator in ${selectedCampus} assists with token booking, doctor availability, and queue guidance.`
                : infoDrawer === 'about'
                ? 'FlowCare coordinates outpatient queues, live boarding windows, laboratory and pharmacy transfers, and recorded visit histories.'
                : 'Need help with your token number, lab reports, or pharmacy queue? Open your patient tracker or register for a visit.'}
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setInfoDrawer(null)}
                className="px-4 py-2 rounded-[12px] border border-[#DCE3E0] text-[15px] font-semibold text-[#1F3B3B] hover:bg-[#F4F5F0] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setInfoDrawer(null);
                  onNavigate('patient-login', 'track');
                }}
                style={{ backgroundColor: '#386868' }}
                className="px-4 py-2 rounded-[12px] text-[15px] font-semibold text-white hover:bg-[#509090] cursor-pointer"
              >
                Track my queue
              </button>
            </div>
          </div>
        </div>
      )}

      {/* G) Footer: multi-column on --fc-primary (#386868) with white text */}
      <footer style={{ backgroundColor: '#386868' }} className="text-white pt-12 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 pb-10 border-b border-white/20">
            <div className="lg:col-span-1 space-y-3">
              <div className="flex items-center gap-2.5">
                {!footerLogoError ? (
                  <img
                    src="/flowcare-logo.png"
                    alt="FlowCare"
                    className="h-[44px] w-auto object-contain"
                    style={{ filter: 'brightness(0) invert(1)' }}
                    onError={() => setFooterLogoError(true)}
                  />
                ) : (
                  <svg
                    width="44"
                    height="44"
                    viewBox="0 0 64 64"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                    className="h-[44px] w-auto shrink-0"
                  >
                    <path
                      d="M12 31C12 18.8 21.2 11 31.8 13.4C40.4 15.3 45.6 22.8 53.5 23.2C50.4 36.2 40.8 49 27.5 49C18.2 49 12 40.9 12 31Z"
                      fill="rgba(255,255,255,0.28)"
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                    <path
                      d="M12.5 27.5C21.5 23.5 31.5 32.5 49.5 27.5C45.5 37.5 37.5 48.5 27.5 48.5C18.5 48.5 12.2 39.5 12.5 27.5Z"
                      fill="rgba(255,255,255,0.45)"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <path
                      d="M47 11V19M43 15H51"
                      stroke="#FFFFFF"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
                <span className="text-[20px] font-extrabold text-white leading-none">
                  FlowCare
                </span>
              </div>
              <p className="text-[15px] font-normal text-white/90">
                Outpatient queue guidance and recorded hospital care in {selectedCampus}.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-[16px] font-bold text-white">Patient care</div>
              <button
                type="button"
                onClick={() => onNavigate('patient-login', 'register')}
                className="block text-[15px] font-normal text-white/85 hover:text-white cursor-pointer"
              >
                Get token
              </button>
              <button
                type="button"
                onClick={() => onNavigate('patient-login', 'track')}
                className="block text-[15px] font-normal text-white/85 hover:text-white cursor-pointer"
              >
                Track my queue
              </button>
              <button
                type="button"
                onClick={() => onNavigate('patient-login', 'login')}
                className="block text-[15px] font-normal text-white/85 hover:text-white cursor-pointer"
              >
                Patient portal
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="text-[16px] font-bold text-white">Departments</div>
              <button
                type="button"
                onClick={() => onNavigate('patient-login', 'register')}
                className="block text-[15px] font-normal text-white/85 hover:text-white cursor-pointer"
              >
                General OPD
              </button>
              <button
                type="button"
                onClick={() => onNavigate('patient-login', 'register')}
                className="block text-[15px] font-normal text-white/85 hover:text-white cursor-pointer"
              >
                Cardiology & Neurology
              </button>
              <button
                type="button"
                onClick={() => onNavigate('patient-login', 'track')}
                className="block text-[15px] font-normal text-white/85 hover:text-white cursor-pointer"
              >
                Laboratory & Pharmacy
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="text-[16px] font-bold text-white">Hospital desk</div>
              <button
                type="button"
                onClick={() => onNavigate('staff-login')}
                className="block text-[15px] font-normal text-white/85 hover:text-white cursor-pointer"
              >
                Staff & admin sign in
              </button>
              <button
                type="button"
                onClick={() => setInfoDrawer('callback')}
                className="block text-[15px] font-normal text-white/85 hover:text-white cursor-pointer"
              >
                Request a callback
              </button>
              <button
                type="button"
                onClick={() => setInfoDrawer('emergency')}
                className="block text-[15px] font-normal text-white/85 hover:text-white cursor-pointer"
              >
                Emergency care
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="text-[16px] font-bold text-white">Contact</div>
              <p className="text-[15px] font-normal text-white/85">Helpline: 1800-102-4222</p>
              <p className="text-[15px] font-normal text-white/85">care@flowcare-health.example</p>
              <p className="text-[15px] font-normal text-white/85">{selectedCampus} campus</p>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[14px] font-normal text-white/85">
            <span>© {new Date().getFullYear()} FlowCare Healthcare. All rights reserved.</span>
            <span>Estimated wait times update with live consultation pace.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
