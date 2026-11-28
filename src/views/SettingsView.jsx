// ============================================================================
// FlowCare System Settings View
// Adjust break buffers, surge thresholds, and reset demonstration records.
// ============================================================================

import React, { useState } from 'react';
import { RotateCcw, Save, Settings as SettingsIcon, Sliders, Shield } from 'lucide-react';
import { useFlowCare } from '../context/FlowCareContext.jsx';

export default function SettingsView() {
  const { settings, setSettings, resetDemoData, showToast } = useFlowCare();

  const [breakMins, setBreakMins] = useState(settings.doctorBreakMins || 0);
  const [surgeThreshold, setSurgeThreshold] = useState(settings.surgeThresholdMins || 30);
  const [autoShift, setAutoShift] = useState(Boolean(settings.autoShiftEnabled));
  const [doorTimeout, setDoorTimeout] = useState(settings.doorTimeoutSec || 90);

  const handleSave = (e) => {
    e.preventDefault();
    setSettings((prev) => ({
      ...prev,
      doctorBreakMins: Math.max(0, Number(breakMins) || 0),
      surgeThresholdMins: Math.max(15, Number(surgeThreshold) || 30),
      autoShiftEnabled: Boolean(autoShift),
      doorTimeoutSec: Math.max(30, Number(doorTimeout) || 90)
    }));
    showToast('System operational parameters updated and saved.');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-[28px] sm:text-[32px] font-bold text-[#1F3B3B]">
          System Settings & Algorithms
        </h1>
        <p className="text-[15px] text-[#5C6F6F]">
          Configure clinical buffers, surge thresholds, and 4-layer queue mathematics.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white rounded-[16px] p-6 sm:p-8 border border-[#DCE3E0] shadow-xs space-y-6"
      >
        <div className="border-b border-[#E5E9E6] pb-4">
          <h2 className="text-[18px] font-bold text-[#1F3B3B] flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#386868]" />
            <span>OPD Operational Buffers</span>
          </h2>
          <p className="text-xs text-[#5C6F6F] mt-0.5">
            Parameters controlling dynamic ETA calculation and gatekeeping.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-[14px] font-bold text-[#1F3B3B] mb-1">
              Doctor Break Buffer (minutes)
            </label>
            <input
              type="number"
              min="0"
              max="45"
              value={breakMins}
              onChange={(e) => setBreakMins(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px]"
            />
            <span className="text-xs text-[#5C6F6F] mt-1 block">
              Additional rest allowance added to cumulative queue wait.
            </span>
          </div>

          <div>
            <label className="block text-[14px] font-bold text-[#1F3B3B] mb-1">
              Surge Protocol Trigger (minutes)
            </label>
            <input
              type="number"
              min="15"
              max="90"
              value={surgeThreshold}
              onChange={(e) => setSurgeThreshold(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px]"
            />
            <span className="text-xs text-[#5C6F6F] mt-1 block">
              Triggers pre-triage and parallel lab routing when wait exceeds this.
            </span>
          </div>

          <div>
            <label className="block text-[14px] font-bold text-[#1F3B3B] mb-1">
              Anti-Idle Door Countdown (seconds)
            </label>
            <input
              type="number"
              min="30"
              max="180"
              value={doorTimeout}
              onChange={(e) => setDoorTimeout(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px]"
            />
            <span className="text-xs text-[#5C6F6F] mt-1 block">
              Default 90s countdown before door hold swap is available.
            </span>
          </div>

          <div>
            <label className="block text-[14px] font-bold text-[#1F3B3B] mb-1">
              EWMA Smoothing Factor (α)
            </label>
            <input
              type="text"
              disabled
              value="0.35 (35% Current, 65% Historical)"
              className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px] bg-[#F4F5F0] text-[#5C6F6F]"
            />
            <span className="text-xs text-[#5C6F6F] mt-1 block">
              Standard clinical dampening factor preventing erratic ETA spikes.
            </span>
          </div>
        </div>

        <div className="pt-2">
          <label className="flex items-center gap-3 text-[14px] font-bold text-[#1F3B3B] cursor-pointer">
            <input
              type="checkbox"
              checked={autoShift}
              onChange={(e) => setAutoShift(e.target.checked)}
              className="w-4 h-4 rounded accent-[#386868]"
            />
            <span>Enable Cross-Doctor Auto-Split Suggestions</span>
          </label>
          <span className="text-xs text-[#5C6F6F] block ml-7 mt-0.5">
            Suggests moving non-requested walk-ins when clinician load differs by ≥ 15 mins.
          </span>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-[#E5E9E6]">
          <button
            type="button"
            onClick={resetDemoData}
            className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] bg-[#F8EBE4] hover:bg-[#F2DCD4] text-[#9E2A2B] text-[14px] font-bold flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Demo Records</span>
          </button>

          <button
            type="submit"
            className="w-full sm:w-auto px-6 py-2.5 rounded-[12px] bg-[#386868] hover:bg-[#509090] text-white text-[14px] font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
          >
            <Save className="w-4 h-4" />
            <span>Save Preferences</span>
          </button>
        </div>
      </form>
    </div>
  );
}
