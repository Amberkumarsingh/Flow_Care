// ============================================================================
// FlowCare Admin Overview Dashboard View
// Hospital-wide OPD flow metrics, cross-doctor balancing alerts, and department bars.
// ============================================================================

import React from 'react';
import {
  Users,
  CheckCircle2,
  Clock,
  Shuffle,
  TrendingUp,
  AlertTriangle,
  ArrowRight
} from 'lucide-react';
import { useFlowCare } from '../context/FlowCareContext.jsx';

export default function AdminOverviewView({ onNavigate }) {
  const { patients, engineState, runAutomaticLoadBalance } = useFlowCare();

  const totalToday = patients.length + 42;
  const servedToday = patients.filter((p) => p.status === 'Completed').length + 42;
  const waitingNow = patients.filter(
    (p) => p.status === 'Waiting' || p.status === 'Transferred' || p.status === 'HOLD_AT_DOOR'
  ).length;

  const deptList = Object.values(engineState.deptMetrics);

  return (
    <div className="space-y-6">
      {/* Header and 1-Click Auto-Balance Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold text-[#1F3B3B]">
            Hospital Operations Overview
          </h1>
          <p className="text-[15px] text-[#5C6F6F]">
            Real-time outpatient department congestion, cross-cabin load balancing, and patient throughput.
          </p>
        </div>

        <button
          type="button"
          onClick={runAutomaticLoadBalance}
          className="px-4 py-2.5 rounded-[12px] bg-[#386868] hover:bg-[#509090] text-white text-[14px] font-bold flex items-center gap-2 self-start cursor-pointer shadow-xs transition"
        >
          <Shuffle className="w-4 h-4" />
          <span>Auto-Balance Queues ({engineState.loadBalanceOpportunities.length})</span>
        </button>
      </div>

      {/* Top 4 KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-[16px] border border-[#DCE3E0] shadow-xs space-y-1">
          <div className="text-xs font-bold text-[#5C6F6F] uppercase tracking-wider flex items-center justify-between">
            <span>Total Visits Today</span>
            <Users className="w-4 h-4 text-[#509090]" />
          </div>
          <div className="text-[32px] font-extrabold text-[#1F3B3B] fc-tabular">{totalToday}</div>
          <div className="text-xs text-[#5C6F6F]">All registered tokens</div>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#DCE3E0] shadow-xs space-y-1">
          <div className="text-xs font-bold text-[#5C6F6F] uppercase tracking-wider flex items-center justify-between">
            <span>Patients Served</span>
            <CheckCircle2 className="w-4 h-4 text-[#386868]" />
          </div>
          <div className="text-[32px] font-extrabold text-[#386868] fc-tabular">{servedToday}</div>
          <div className="text-xs text-[#5C6F6F]">Discharged or routed</div>
        </div>

        <div className="bg-white p-5 rounded-[16px] border border-[#DCE3E0] shadow-xs space-y-1">
          <div className="text-xs font-bold text-[#5C6F6F] uppercase tracking-wider flex items-center justify-between">
            <span>Active Waiting</span>
            <Clock className="w-4 h-4 text-[#509090]" />
          </div>
          <div className="text-[32px] font-extrabold text-[#1F3B3B] fc-tabular">{waitingNow}</div>
          <div className="text-xs text-[#5C6F6F]">In lounge & corridor</div>
        </div>

        <div className="bg-[#386868] text-white p-5 rounded-[16px] shadow-xs space-y-1">
          <div className="text-xs font-bold text-white/80 uppercase tracking-wider flex items-center justify-between">
            <span>Balancing Opportunities</span>
            <Shuffle className="w-4 h-4 text-white" />
          </div>
          <div className="text-[32px] font-extrabold text-white fc-tabular">
            {engineState.loadBalanceOpportunities.length}
          </div>
          <div className="text-xs text-white/80">Can save ≥ 15m wait</div>
        </div>
      </div>

      {/* Department Waiting Times Progress Overview */}
      <div className="bg-white rounded-[16px] p-6 border border-[#DCE3E0] shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-3">
          <h3 className="text-[20px] font-bold text-[#1F3B3B]">
            Department Waiting Time Distribution
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('dynamic-eta')}
            className="text-[14px] font-bold text-[#386868] hover:underline cursor-pointer flex items-center gap-1"
          >
            <span>Inspect Department Details</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 pt-1">
          {deptList.map((m) => {
            const widthPct = Math.min(100, Math.max(8, Math.round((m.maxWait / 45) * 100)));
            return (
              <div key={m.dept.id} className="space-y-1.5">
                <div className="flex justify-between text-[14px] font-semibold">
                  <span className="text-[#1F3B3B]">{m.dept.name}</span>
                  <span className="text-[#5C6F6F] fc-tabular">
                    {m.maxWait} mins max ({m.totalWaiting} waiting)
                  </span>
                </div>
                <div className="w-full h-3 bg-[#F4F5F0] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      m.surgeActive ? 'bg-[#C93B3B]' : 'bg-[#386868]'
                    }`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
