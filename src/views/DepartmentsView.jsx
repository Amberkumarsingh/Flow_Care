// ============================================================================
// FlowCare Departments View
// Displays hospital departments, live load metrics, and dynamic department creator.
// ============================================================================

import React, { useState } from 'react';
import { Building2, Plus, Clock, Users, X } from 'lucide-react';
import { useFlowCare } from '../context/FlowCareContext.jsx';
import { StatusBadge } from '../components/CommonUI.jsx';

export default function DepartmentsView() {
  const { departments, engineState, addOrUpdateDepartment } = useFlowCare();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('E');
  const [doctor, setDoctor] = useState('');
  const [room, setRoom] = useState('Cabin 118');
  const [baseMins, setBaseMins] = useState(10);

  const handleAdd = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    addOrUpdateDepartment(
      {
        name: name.trim(),
        code: code.trim().toUpperCase() || 'D',
        doctor: doctor.trim(),
        room: room.trim() || 'Cabin 118',
        capacity: 8,
        baseMins: Number(baseMins) || 10
      },
      false
    );
    setName('');
    setDoctor('');
    setOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header and Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] sm:text-[32px] font-bold text-[#1F3B3B]">
            Hospital Departments
          </h1>
          <p className="text-[15px] text-[#5C6F6F]">
            Outpatient department capacities, clinician desks, and real-time congestion metrics.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-4 py-2.5 rounded-[12px] bg-[#386868] hover:bg-[#509090] text-white text-[14px] font-bold flex items-center gap-1.5 transition cursor-pointer shadow-xs self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Add Department</span>
        </button>
      </div>

      {/* Departments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {departments.map((d) => {
          const m = engineState.deptMetrics[d.name];
          return (
            <div
              key={d.id}
              className="bg-white rounded-[16px] p-6 border border-[#DCE3E0] shadow-xs space-y-4 hover:border-[#80B0B0] transition"
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold text-[#386868] uppercase tracking-wider">
                    Prefix {d.code} • {d.room}
                  </span>
                  <h3 className="text-[20px] font-bold text-[#1F3B3B] mt-0.5">{d.name}</h3>
                </div>
                {m && <StatusBadge status={m.statusLevel} />}
              </div>

              <div className="grid grid-cols-2 gap-3 text-center pt-2">
                <div className="p-3 rounded-[12px] bg-[#F4F5F0]">
                  <div className="text-xs font-semibold text-[#5C6F6F]">Waiting in Line</div>
                  <div className="text-[20px] font-extrabold text-[#1F3B3B] mt-0.5">
                    {m?.totalWaiting ?? 0}
                  </div>
                </div>
                <div className="p-3 rounded-[12px] bg-[#F4F5F0]">
                  <div className="text-xs font-semibold text-[#5C6F6F]">Avg Expected Wait</div>
                  <div className="text-[20px] font-extrabold text-[#386868] mt-0.5 fc-tabular">
                    {m?.avgWait ?? 0} mins
                  </div>
                </div>
              </div>

              <div className="text-xs text-[#5C6F6F] border-t border-[#E5E9E6] pt-3 flex justify-between">
                <span>Base Consultation: <strong>{d.baseMins || 10}m</strong></span>
                <span>Clinicians: <strong>{m?.doctors?.length || 1}</strong></span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Department Modal Dialog */}
      {open && (
        <div className="fixed inset-0 z-50 bg-[#1F3B3B]/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAdd}
            className="bg-white rounded-[16px] border border-[#DCE3E0] max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E9E6] pb-3">
              <h3 className="text-[20px] font-bold text-[#1F3B3B]">Add New Department</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-full text-[#5C6F6F] hover:bg-[#F4F5F0]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F3B3B] mb-1">
                Department Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Pediatrics or ENT"
                className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F3B3B] mb-1">
                Lead Clinician Name
              </label>
              <input
                type="text"
                required
                value={doctor}
                onChange={(e) => setDoctor(e.target.value)}
                placeholder="e.g. Dr. Rajesh K. Bansal"
                className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#1F3B3B] mb-1">
                  Prefix Code (1-2 letters)
                </label>
                <input
                  type="text"
                  maxLength={2}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. P"
                  className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1F3B3B] mb-1">
                  Base Minutes
                </label>
                <input
                  type="number"
                  min="5"
                  max="30"
                  value={baseMins}
                  onChange={(e) => setBaseMins(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1F3B3B] mb-1">
                Wing or Room Number
              </label>
              <input
                type="text"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="e.g. Cabin 210, 2nd Floor"
                className="w-full px-3.5 py-2.5 rounded-[8px] border border-[#DCE3E0] text-[15px]"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="px-4 py-2 rounded-[10px] text-[14px] font-semibold bg-[#F4F5F0] text-[#1F3B3B] hover:bg-[#E5E9E6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-[10px] text-[14px] font-bold bg-[#386868] text-white hover:bg-[#509090]"
              >
                Create Department
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
