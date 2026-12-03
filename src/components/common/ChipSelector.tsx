import { Check } from 'lucide-react'
import { cn } from '@/utils/cn'

interface ChipSelectorProps {
  label: string
  options: string[]
  selected: string[]
  onChange: (next: string[]) => void
  error?: string
  hint?: string
}

export function ChipSelector({
  label,
  options,
  selected,
  onChange,
  error,
  hint,
}: ChipSelectorProps) {
  const toggleOption = (option: string) => {
    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option))
    } else {
      onChange([...selected, option])
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="block text-sm font-medium text-[#202B38]">{label}</span>
        <span className="text-xs text-[#202B38]/60">{selected.length} selected</span>
      </div>
      {hint && <p className="text-xs text-[#202B38]/60">{hint}</p>}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isSelected = selected.includes(option)
          return (
            <button
              key={option}
              type="button"
              onClick={() => toggleOption(option)}
              aria-pressed={isSelected}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer',
                isSelected
                  ? 'border-[#202B38] bg-[#202B38] text-white shadow-sm'
                  : 'border-[#202B38]/15 bg-white text-[#202B38] hover:border-[#202B38]/35 hover:bg-[#F7F5F0]',
              )}
            >
              {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
              {option}
            </button>
          )
        })}
      </div>
      {error && (
        <p className="text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

