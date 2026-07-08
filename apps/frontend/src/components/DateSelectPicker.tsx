import * as React from 'react';
import ReactDatePicker, { registerLocale } from 'react-datepicker';
import { vi, enUS } from 'date-fns/locale';
import { parse, isValid, format } from 'date-fns';
import { CalendarIcon, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import 'react-datepicker/dist/react-datepicker.css';
import { cn } from '../lib/utils';

registerLocale('vi', vi as unknown as Locale);
registerLocale('en', enUS as unknown as Locale);

interface DateSelectPickerProps {
  label: string;
  /** ISO date string: "YYYY-MM-DD" or empty string */
  value: string;
  onChange: (isoDate: string) => void;
}

export function DateSelectPicker({ label, value, onChange }: DateSelectPickerProps) {
  const { i18n } = useTranslation();
  const locale = i18n.language === 'vi' ? 'vi' : 'en';

  const selected: Date | null = React.useMemo(() => {
    if (!value) return null;
    const d = parse(value, 'yyyy-MM-dd', new Date());
    return isValid(d) ? d : null;
  }, [value]);

  const handleChange = (date: Date | null) => {
    onChange(date ? format(date, 'yyyy-MM-dd') : '');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
  };

  return (
    <div className="flex flex-col gap-1.5 lottery-datepicker-wrapper">
      <label className="text-xs text-text-secondary font-semibold">{label}</label>
      <ReactDatePicker
        selected={selected}
        onChange={handleChange}
        locale={locale}
        dateFormat="dd/MM/yyyy"
        placeholderText="dd/mm/yyyy"
        showMonthDropdown
        showYearDropdown
        dropdownMode="select"
        maxDate={new Date()}
        minDate={new Date('2015-01-01')}
        popperPlacement="bottom-start"
        customInput={
          <button
            className={cn(
              'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm',
              'bg-black/40 border border-white/10 hover:border-white/25',
              'transition-all duration-200 outline-none cursor-pointer text-left',
              !selected && 'text-text-muted'
            )}
          >
            <span className={cn('flex-1', selected ? 'text-text-primary' : 'text-text-muted')}>
              {selected ? format(selected, 'dd/MM/yyyy') : 'dd/mm/yyyy'}
            </span>
            <span className="flex items-center gap-1">
              {selected && (
                <span
                  onClick={handleClear}
                  className="p-0.5 rounded hover:bg-white/10 text-text-muted hover:text-text-primary transition-colors"
                >
                  <X size={12} />
                </span>
              )}
              <CalendarIcon size={14} className="text-text-muted" />
            </span>
          </button>
        }
      />
    </div>
  );
}
