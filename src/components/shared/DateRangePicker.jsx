import React, { useState, useRef, useEffect } from "react";
import { Calendar, ChevronDown, X } from "lucide-react";
import { useClickOutside } from "../../hooks/useClickOutside";

const DateRangePicker = ({ onChange, value, placeholder = "Pilih Tanggal" }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [startDate, setStartDate] = useState(value?.start || "");
  const [endDate, setEndDate] = useState(value?.end || "");
  const containerRef = useClickOutside(() => {
    if (isOpen) setIsOpen(false);
  });

  useEffect(() => {
    if (value) {
      setStartDate(value.start || "");
      setEndDate(value.end || "");
    }
  }, [value]);

  const handleApply = () => {
    if (onChange) {
      onChange({ start: startDate, end: endDate });
    }
    setIsOpen(false);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setStartDate("");
    setEndDate("");
    if (onChange) {
      onChange({ start: "", end: "" });
    }
    setIsOpen(false);
  };

  const formatDisplay = () => {
    if (startDate && endDate) {
      return `${startDate} - ${endDate}`;
    }
    if (startDate) {
      return `${startDate} - ...`;
    }
    if (endDate) {
      return `... - ${endDate}`;
    }
    return placeholder;
  };

  const hasValue = startDate || endDate;

  return (
    <div className="relative inline-block text-left w-full" ref={containerRef}>
      <div
        className="flex min-h-[38px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#383a3f] px-3 py-2 text-[13px] font-semibold text-[#f2f7f1] shadow-sm transition-all hover:border-[#74CD25]/40 hover:bg-[#3d3f44] focus:outline-none"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center gap-2 overflow-hidden">
          <Calendar className="h-4 w-4 shrink-0 text-white/50" />
          <span className="truncate">{formatDisplay()}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {hasValue && (
            <X 
              className="h-3.5 w-3.5 text-white/50 hover:text-white transition-colors" 
              onClick={handleClear} 
            />
          )}
          <ChevronDown
            className={`h-4 w-4 text-white/50 transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </div>
      </div>

      {isOpen && (
        <div className="absolute left-0 top-full z-50 mt-2 w-[280px] rounded-xl border border-white/10 bg-[#2c3238] p-3 shadow-xl">
          <div className="mb-3">
            <label className="mb-1 block text-xs font-semibold text-white/60">
              Dari Tanggal (From)
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#1e2327] px-3 py-2 text-[13px] text-white focus:border-[#74CD25]/50 focus:outline-none"
              style={{ colorScheme: 'dark' }}
            />
          </div>
          <div className="mb-4">
            <label className="mb-1 block text-xs font-semibold text-white/60">
              Sampai Tanggal (To)
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-[#1e2327] px-3 py-2 text-[13px] text-white focus:border-[#74CD25]/50 focus:outline-none"
              style={{ colorScheme: 'dark' }}
            />
          </div>
          <button
            onClick={handleApply}
            className="w-full rounded-lg bg-[#74CD25] px-4 py-2 text-[13px] font-bold text-[#1a1d21] transition-all hover:bg-[#8BFF2A] hover:shadow-[0_0_15px_rgba(116,205,37,0.3)]"
          >
            Terapkan Filter
          </button>
        </div>
      )}
    </div>
  );
};

export default DateRangePicker;
