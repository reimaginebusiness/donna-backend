import * as React from "react"
import { CalendarIcon } from "lucide-react"
import { format } from "date-fns"

interface DatePickerProps {
  value?: Date
  onChange: (date: Date | undefined) => void
  placeholder?: string
  disabled?: boolean
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Select date",
  disabled = false,
}: DatePickerProps) {
  const [showCalendar, setShowCalendar] = React.useState(false)
  const containerRef = React.useRef<HTMLDivElement>(null)

  // Close calendar when clicking outside
  React.useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowCalendar(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Generate calendar days for current month
  const generateCalendar = () => {
    const currentDate = value || new Date()
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const startDate = new Date(firstDay)
    startDate.setDate(startDate.getDate() - firstDay.getDay())
    
    const days = []
    const current = new Date(startDate)
    
    for (let i = 0; i < 42; i++) {
      days.push(new Date(current))
      current.setDate(current.getDate() + 1)
    }
    
    return { days, currentMonth: month, currentYear: year }
  }

  const { days, currentMonth, currentYear } = generateCalendar()
  const selectedDate = value || new Date()

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setShowCalendar(!showCalendar)}
        className="w-full flex items-center justify-start px-3 py-2 border border-gray-200 rounded-md bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-left"
      >
        <CalendarIcon className="mr-2 h-4 w-4 text-gray-400" />
        <span className={value ? "text-gray-900" : "text-gray-500"}>
          {value ? format(value, "MMMM d, yyyy") : placeholder}
        </span>
      </button>

      {showCalendar && (
        <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 p-4 min-w-[280px]">
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={() => {
                const newDate = new Date(selectedDate)
                newDate.setMonth(newDate.getMonth() - 1)
                onChange(newDate)
              }}
              className="p-1 hover:bg-gray-100 rounded"
            >
              &#8249;
            </button>
            <h3 className="font-medium text-gray-900">
              {format(new Date(currentYear, currentMonth), "MMMM yyyy")}
            </h3>
            <button
              type="button"
              onClick={() => {
                const newDate = new Date(selectedDate)
                newDate.setMonth(newDate.getMonth() + 1)
                onChange(newDate)
              }}
              className="p-1 hover:bg-gray-100 rounded"
            >
              &#8250;
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
              <div key={day} className="text-center text-xs font-medium text-gray-500 py-1">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {days.map((day, index) => {
              const isCurrentMonth = day.getMonth() === currentMonth
              const isSelected = value && 
                day.getDate() === value.getDate() && 
                day.getMonth() === value.getMonth() && 
                day.getFullYear() === value.getFullYear()
              const isToday = day.toDateString() === new Date().toDateString()

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => {
                    onChange(day)
                    setShowCalendar(false)
                  }}
                  className={`
                    p-2 text-sm rounded hover:bg-blue-100 focus:outline-none focus:bg-blue-100
                    ${!isCurrentMonth ? 'text-gray-300' : 'text-gray-700'}
                    ${isSelected ? 'bg-blue-500 text-white hover:bg-blue-600' : ''}
                    ${isToday && !isSelected ? 'bg-blue-50 text-blue-600 font-medium' : ''}
                  `}
                >
                  {day.getDate()}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}