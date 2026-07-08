'use client';

import * as React from 'react';
import { DayPicker } from 'react-day-picker';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('p-3 select-none', className)}
      classNames={{
        months: 'flex flex-col sm:flex-row gap-4',
        month: 'flex flex-col gap-4 min-w-[280px]',
        caption: 'flex justify-center pt-1 relative items-center h-8',
        caption_label: 'text-sm font-semibold text-text-primary',
        nav: 'flex items-center gap-1',
        nav_button: cn(
          'h-7 w-7 rounded-md border border-white/10 bg-white/5',
          'inline-flex items-center justify-center',
          'hover:bg-white/10 hover:border-white/25 transition-all duration-150',
          'cursor-pointer opacity-80 hover:opacity-100 absolute'
        ),
        nav_button_previous: 'left-1',
        nav_button_next: 'right-1',
        table: 'w-full border-collapse',
        head_row: 'grid grid-cols-7 mb-1',
        head_cell: 'text-text-muted font-normal text-[0.75rem] text-center py-1',
        row: 'grid grid-cols-7 mt-1',
        cell: cn(
          'text-center text-sm p-0 relative',
          'focus-within:relative focus-within:z-20',
          '[&:has([aria-selected])]:rounded-md',
          '[&:has([aria-selected])]:bg-neon-cyan/10',
        ),
        day: cn(
          'h-9 w-9 p-0 font-normal rounded-md mx-auto flex items-center justify-center text-sm',
          'text-text-primary cursor-pointer hover:bg-white/10 transition-colors',
          'aria-selected:opacity-100 focus:outline-none focus:ring-1 focus:ring-neon-cyan'
        ),
        day_selected:
          'bg-neon-cyan !text-bg-dark hover:bg-neon-cyan/90 hover:!text-bg-dark font-semibold',
        day_today: 'border border-neon-cyan/40 text-neon-cyan font-semibold',
        day_outside: 'text-text-muted opacity-40',
        day_disabled: 'text-text-muted opacity-30 cursor-not-allowed hover:bg-transparent',
        day_range_middle: 'aria-selected:bg-neon-cyan/10 aria-selected:text-text-primary rounded-none',
        day_hidden: 'invisible',
        ...classNames,
      }}
      components={{
        IconLeft: () => <ChevronLeft className="h-4 w-4 text-text-secondary" />,
        IconRight: () => <ChevronRight className="h-4 w-4 text-text-secondary" />,
      }}
      {...props}
    />
  );
}
Calendar.displayName = 'Calendar';

export { Calendar };
