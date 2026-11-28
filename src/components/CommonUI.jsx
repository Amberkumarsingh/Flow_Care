// ============================================================================
// FlowCare Shared Common UI Components
// Strictly follows FlowCare visual identity, color tokens, and Mulish typography.
// ============================================================================

import React from 'react';
import {
  HeartPulse,
  AlertCircle,
  CheckCircle2,
  X,
  QrCode,
  CalendarClock,
  MapPin,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { useFlowCare } from '../context/FlowCareContext.jsx';

/**
 * FlowCare Official Brand Logo Component
 */
export function FlowCareLogo({ darkText = true, size = 'md' }) {
  const box = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';
  const icon = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';
  const title = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${box} rounded-[12px] bg-[#386868] flex items-center justify-center shrink-0 shadow-xs`}
      >
        <HeartPulse className={`${icon} text-white`} strokeWidth={1.8} />
      </div>
      <div className="leading-none">
        <span
          className={`${title} font-extrabold tracking-tight ${
            darkText ? 'text-[#1F3B3B]' : 'text-white'
          }`}
        >
          FlowCare
        </span>
        <span
          className={`block text-xs font-normal mt-0.5 ${
            darkText ? 'text-[#509090]' : 'text-[#80B0B0]'
          }`}
        >
          Hospital queue care
        </span>
      </div>
    </div>
  );
}

/**
 * FlowCare Status Badge with dynamic color tokens
 */
export function StatusBadge({ status }) {
  const styles = {
    'In Consultation': 'bg-[#E3F0F5] text-[#1F3B3B] border-[#80B0B0]',
    Waiting: 'bg-[#F3F1DC] text-[#1F3B3B] border-[#D8D3A8]',
    HOLD_AT_DOOR: 'bg-[#F8EBE4] text-[#9E2A2B] border-[#E0BEB0]',
    Registered: 'bg-[#E3F0F5] text-[#1F3B3B] border-[#98B8D8]',
    Transferred: 'bg-[#ECE8F5] text-[#1F3B3B] border-[#C9C1E0]',
    Completed: 'bg-[#E3F0F5] text-[#386868] border-[#80B0B0]',
    Smooth: 'bg-[#E3F0F5] text-[#386868] border-[#80B0B0]',
    Moderate: 'bg-[#F3F1DC] text-[#1F3B3B] border-[#D8D3A8]',
    'High Congestion': 'bg-[#F8EBE4] text-[#9E2A2B] border-[#E5B8B4]'
  };

  const label = status === 'HOLD_AT_DOOR' ? 'Door hold (priority)' : status;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[12px] text-xs font-bold border transition-colors ${
        styles[status] || 'bg-[#F4F5F0] text-[#1F3B3B] border-[#D5DDD8]'
      }`}
    >
      <span className="w-2 h-2 rounded-full bg-current opacity-80" />
      <span>{label}</span>
    </span>
  );
}

/**
 * Toast Notification Banner
 */
export function ToastBanner() {
  const { toast } = useFlowCare();
  if (!toast) return null;

  const isErr = toast.type === 'error';
  const isInfo = toast.type === 'info';

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm w-full animate-fade-in">
      <div
        className={`flex items-center gap-3 px-4 py-3.5 rounded-[12px] border text-sm font-semibold shadow-lg transition-all ${
          isErr
            ? 'bg-[#B91C1C] text-white border-[#991B1B]'
            : isInfo
            ? 'bg-[#1F3B3B] text-white border-[#386868]'
            : 'bg-[#386868] text-white border-[#509090]'
        }`}
      >
        {isErr ? (
          <AlertCircle className="w-5 h-5 text-white shrink-0" strokeWidth={1.75} />
        ) : (
          <CheckCircle2 className="w-5 h-5 text-white shrink-0" strokeWidth={1.75} />
        )}
        <span className="flex-1 leading-snug">{toast.message}</span>
      </div>
    </div>
  );
}

/**
 * Digital Boarding Pass & QR Token Modal
 */
export function TokenBoardingPassModal({ patient, prediction, onClose }) {
  if (!patient) return null;

  const isGreen = prediction?.isGreenBoardingPass;

  return (
    <div className="fixed inset-0 z-50 bg-[#1F3B3B]/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-[16px] border border-[#DCE3E0] max-w-sm w-full p-6 space-y-5 shadow-2xl relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 p-1.5 rounded-full text-[#5C6F6F] hover:bg-[#F4F5F0] transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center space-y-1">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#E3F0F5] text-[#386868] mb-1">
            <QrCode className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-bold text-[#1F3B3B]">OPD Digital Pass</h3>
          <p className="text-xs text-[#5C6F6F]">Scan at kiosk or show to nursing desk</p>
        </div>

        <div
          className={`p-5 rounded-[12px] text-center border space-y-3 ${
            isGreen
              ? 'bg-[#386868] text-white border-[#386868]'
              : 'bg-[#1F3B3B] text-white border-[#1F3B3B]'
          }`}
        >
          <span className="inline-block px-2.5 py-0.5 rounded-[8px] text-xs font-semibold bg-white/20">
            {isGreen ? 'Green Boarding Pass' : 'Virtual Waiting Zone'}
          </span>
          <div className="text-4xl font-extrabold tracking-tight">{patient.token}</div>
          <div className="text-sm font-semibold text-white/90">
            {patient.name} ({patient.age}y)
          </div>
          <div className="text-xs text-white/80 border-t border-white/20 pt-2 flex justify-between">
            <span>{patient.department}</span>
            <span>{patient.doctorName}</span>
          </div>
        </div>

        <div className="bg-[#F4F5F0] rounded-[12px] p-3 text-xs space-y-1.5 text-[#1F3B3B]">
          <div className="flex justify-between">
            <span className="text-[#5C6F6F]">Consultation Room:</span>
            <span className="font-bold">{prediction?.room || 'Cabin 101'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5C6F6F]">Estimated Wait:</span>
            <span className="font-bold text-[#386868]">{prediction?.estimatedWaitMins || 0} mins</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#5C6F6F]">Arrival / Window:</span>
            <span className="font-bold">{prediction?.reportingWindow || 'Now serving'}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 rounded-[12px] bg-[#386868] hover:bg-[#509090] text-white text-sm font-bold transition"
        >
          Done
        </button>
      </div>
    </div>
  );
}

/**
 * Reusable Confirmation / Action Modal
 */
export function ConfirmModal({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  isDanger = false
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#1F3B3B]/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-[14px] border border-[#DCE3E0] max-w-md w-full p-6 space-y-4 shadow-xl">
        <h3 className="text-xl font-bold text-[#1F3B3B]">{title}</h3>
        <p className="text-sm text-[#5C6F6F] leading-relaxed">{message}</p>
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-[10px] text-sm font-semibold bg-[#F4F5F0] text-[#1F3B3B] hover:bg-[#E5E9E6] transition"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-[10px] text-sm font-bold text-white transition ${
              isDanger
                ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                : 'bg-[#386868] hover:bg-[#509090]'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
