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
        const year = now.getFullYear();
        const month = now.getMonth();
        
        // July 1st, 2025 00:00:00 UTC
        const start = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
        
        // July 31st, 2025 23:59:59 UTC (get last day of July)
        const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
        const end = new Date(Date.UTC(year, month, lastDayOfMonth, 23, 59, 59, 999));
        
        return { start, end };
      }
    },
    {
      label: "Last Month",
      getValue: () => {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();
        
        // June 1st, 2025 00:00:00 UTC
        const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0));
        
        // June 30th, 2025 23:59:59 UTC (get last day of June)
        const lastDayOfPrevMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
        const end = new Date(Date.UTC(year, month - 1, lastDayOfPrevMonth, 23, 59, 59, 999));
        
        return { start, end };
      }
    },
    {
      label: "This Year",
      getValue: () => {
        const now = new Date();
        // Set time to start of day in UTC to avoid timezone issues
        const start = new Date(Date.UTC(now.getFullYear(), 0, 1, 0, 0, 0, 0));
        const end = new Date(Date.UTC(now.getFullYear(), 11, 31, 23, 59, 59, 999));
        return { start, end };
      }
    },
    {
      label: "Last Year",
      getValue: () => {
        const now = new Date();
        // Set time to start of day in UTC to avoid timezone issues
        const start = new Date(Date.UTC(now.getFullYear() - 1, 0, 1, 0, 0, 0, 0));
        const end = new Date(Date.UTC(now.getFullYear() - 1, 11, 31, 23, 59, 59, 999));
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
      const newRange = preset.getValue();
      console.log('DateRangeSelector - Setting new range:', {
        preset: presetLabel,
        start: newRange.start.toISOString(),
        end: newRange.end.toISOString(),
        startFormatted: format(newRange.start, "MMM dd, yyyy"),
        endFormatted: format(newRange.end, "MMM dd, yyyy")
      });
      onChange(newRange);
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
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full sm:w-auto justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(value.start, "MMM dd, yyyy")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={value.start}
                  onSelect={(date) => date && onChange({ ...value, start: date })}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full sm:w-auto justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(value.end, "MMM dd, yyyy")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={value.end}
                  onSelect={(date) => date && onChange({ ...value, end: date })}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        )}
      </div>

      {!showCustom && (
        <div className="space-y-1">
          <p className="text-sm text-slate-600">
            {format(new Date(value.start.getTime()), "MMM dd, yyyy")} - {format(new Date(value.end.getTime()), "MMM dd, yyyy")}
          </p>
          <p className="text-xs text-gray-400">
            Debug: {value.start.toISOString()} to {value.end.toISOString()}
          </p>

        </div>
      )}
      

    </div>
  );
}