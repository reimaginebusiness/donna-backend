import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarIcon, ChevronDown } from "lucide-react";
import { format } from "date-fns";

export interface DateRange {
  start: Date;
  end: Date;
}

interface DateRangeSelectorProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  className?: string;
}

export function DateRangeSelector({ value, onChange, className = "" }: DateRangeSelectorProps) {
  const [showCustom, setShowCustom] = useState(false);
  
  const presets = [
    {
      label: "This Month",
      getValue: () => {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        return { start, end };
      }
    },
    {
      label: "Last Month",
      getValue: () => {
        const now = new Date();
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end = new Date(now.getFullYear(), now.getMonth(), 0);
        return { start, end };
      }
    },
    {
      label: "This Year",
      getValue: () => {
        const now = new Date();
        const start = new Date(now.getFullYear(), 0, 1);
        const end = new Date(now.getFullYear(), 11, 31);
        return { start, end };
      }
    },
    {
      label: "Last Year",
      getValue: () => {
        const now = new Date();
        const start = new Date(now.getFullYear() - 1, 0, 1);
        const end = new Date(now.getFullYear() - 1, 11, 31);
        return { start, end };
      }
    },
    {
      label: "Last 7 Days",
      getValue: () => {
        const end = new Date();
        const start = new Date();
        start.setDate(start.getDate() - 6);
        return { start, end };
      }
    },
    {
      label: "Last 30 Days",
      getValue: () => {
        const end = new Date();
        const start = new Date();
        start.setDate(start.getDate() - 29);
        return { start, end };
      }
    }
  ];

  const handlePresetSelect = (presetLabel: string) => {
    if (presetLabel === "custom") {
      setShowCustom(true);
      return;
    }
    
    const preset = presets.find(p => p.label === presetLabel);
    if (preset) {
      onChange(preset.getValue());
      setShowCustom(false);
    }
  };

  const getCurrentPresetLabel = () => {
    for (const preset of presets) {
      const presetRange = preset.getValue();
      if (
        value.start.toDateString() === presetRange.start.toDateString() &&
        value.end.toDateString() === presetRange.end.toDateString()
      ) {
        return preset.label;
      }
    }
    return "Custom";
  };

  return (
    <div className={`space-y-3 ${className}`}>
      <div className="flex flex-col sm:flex-row gap-2">
        <select 
          className="w-full sm:w-48 px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          value={getCurrentPresetLabel()} 
          onChange={(e) => handlePresetSelect(e.target.value)}
        >
          {presets.map((preset) => (
            <option key={preset.label} value={preset.label}>
              {preset.label}
            </option>
          ))}
          <option value="custom">Custom Range</option>
        </select>

        {showCustom && (
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">From Date</label>
              <input
                type="date"
                value={format(value.start, "yyyy-MM-dd")}
                onChange={(e) => e.target.value && onChange({ ...value, start: new Date(e.target.value) })}
                className="w-full sm:w-40 px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">To Date</label>
              <input
                type="date"
                value={format(value.end, "yyyy-MM-dd")}
                onChange={(e) => e.target.value && onChange({ ...value, end: new Date(e.target.value) })}
                className="w-full sm:w-40 px-3 py-2 border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        )}
      </div>

      {!showCustom && (
        <p className="text-sm text-slate-600">
          {format(value.start, "MMM dd, yyyy")} - {format(value.end, "MMM dd, yyyy")}
        </p>
      )}
    </div>
  );
}