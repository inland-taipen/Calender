'use client';

import { useMemo, useState, useRef, useCallback } from 'react';
import { motion, LayoutGroup } from 'framer-motion';
import { DateRange, Holiday, MonthTheme } from './types';
import {
  getDaysInMonth,
  getFirstDayOfWeek,
  isSameDay,
  isDateInRange,
  getHolidaysForMonth,
  formatDateKey,
  DAYS_SHORT,
} from './utils';
import styles from './WallCalendar.module.css';

interface CalendarGridProps {
  year: number;
  month: number;
  dateRange: DateRange;
  theme: MonthTheme;
  onDayClick: (date: Date) => void;
  onRangeSelect: (start: Date, end: Date) => void;
  notes: Record<string, string>;
}

interface Cell {
  date: Date;
  day: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isStart: boolean;
  isEnd: boolean;
  isInRange: boolean;
  isPreview: boolean;
  isPreviewStart: boolean;
  isPreviewEnd: boolean;
  holiday: Holiday | undefined;
  hasNote: boolean;
  isWeekend: boolean;
  colIndex: number;
  rangeIndex: number; // distance from start, for stagger animation
}

export default function CalendarGrid({
  year, month, dateRange, onDayClick, onRangeSelect, notes,
}: CalendarGridProps) {
  const today = new Date();
  const daysInMonth   = getDaysInMonth(year, month);
  const firstDay      = getFirstDayOfWeek(year, month);
  const daysInPrevMonth = getDaysInMonth(year, month - 1);
  const holidays      = useMemo(() => getHolidaysForMonth(year, month), [year, month]);

  // ── hover / preview ──
  const [hoverDate, setHoverDate]   = useState<Date | null>(null);
  const hoverDateRef = useRef<Date | null>(null);

  // ── keyboard focus ──
  const [focusedDate, setFocusedDate] = useState<Date | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // ── drag-to-select ──
  const isDraggingRef  = useRef(false);
  const dragStartRef   = useRef<Date | null>(null);
  const didMoveRef     = useRef(false);

  // Effective preview range (hover or drag)
  const previewStart = dateRange.start && !dateRange.end ? dateRange.start : null;
  const previewEnd   =
    previewStart && hoverDate && hoverDate > previewStart ? hoverDate : null;

  const cells: Cell[] = useMemo(() => {
    const result: Cell[] = [];

    for (let i = firstDay - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      const date = new Date(year, month - 1, day);
      result.push({
        date, day, isCurrentMonth: false,
        isToday: false, isStart: false, isEnd: false,
        isInRange: false, isPreview: false, isPreviewStart: false, isPreviewEnd: false,
        holiday: undefined, hasNote: false,
        isWeekend: date.getDay() === 0 || date.getDay() === 6,
        colIndex: result.length % 7, rangeIndex: 0,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(year, month, d);
      const key  = formatDateKey(date);
      result.push({
        date, day: d, isCurrentMonth: true,
        isToday:   isSameDay(date, today),
        isStart:   isSameDay(date, dateRange.start),
        isEnd:     isSameDay(date, dateRange.end),
        isInRange: isDateInRange(date, dateRange.start, dateRange.end),
        isPreview:      previewEnd ? isDateInRange(date, previewStart!, previewEnd) : false,
        isPreviewStart: previewEnd ? isSameDay(date, previewStart!) : false,
        isPreviewEnd:   previewEnd ? isSameDay(date, previewEnd)   : false,
        holiday: holidays.get(d),
        hasNote: !!(notes[`day_${key}`]?.trim()),
        isWeekend: date.getDay() === 0 || date.getDay() === 6,
        colIndex: result.length % 7, rangeIndex: 0,
      });
    }

    const remaining = 42 - result.length;
    for (let d = 1; d <= remaining; d++) {
      const date = new Date(year, month + 1, d);
      result.push({
        date, day: d, isCurrentMonth: false,
        isToday: false, isStart: false, isEnd: false,
        isInRange: false, isPreview: false, isPreviewStart: false, isPreviewEnd: false,
        holiday: undefined, hasNote: false,
        isWeekend: date.getDay() === 0 || date.getDay() === 6,
        colIndex: result.length % 7, rangeIndex: 0,
      });
    }

    // Compute rangeIndex for stagger animation
    const startIdx = result.findIndex(c => c.isStart || c.isPreviewStart);
    result.forEach((c, i) => {
      if (c.isInRange || c.isStart || c.isEnd || c.isPreview || c.isPreviewStart || c.isPreviewEnd) {
        c.rangeIndex = Math.max(0, i - startIdx);
      }
    });

    return result;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, month, dateRange.start, dateRange.end, notes, holidays, hoverDate]);

  // ── pointer handlers ──
  const updateHover = useCallback((date: Date | null) => {
    hoverDateRef.current = date;
    setHoverDate(date);
  }, []);

  const handlePointerDown = useCallback((cell: Cell, e: React.PointerEvent) => {
    if (!cell.isCurrentMonth) return;
    e.preventDefault();
    isDraggingRef.current = true;
    didMoveRef.current    = false;
    dragStartRef.current  = cell.date;
    updateHover(cell.date);
  }, [updateHover]);

  const handlePointerEnter = useCallback((cell: Cell) => {
    if (!cell.isCurrentMonth) return;
    if (isDraggingRef.current) didMoveRef.current = true;
    updateHover(cell.date);
  }, [updateHover]);

  const handlePointerUp = useCallback((cell: Cell) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    const start = dragStartRef.current;
    const end   = hoverDateRef.current;
    dragStartRef.current = null;

    if (!start) return;

    if (!didMoveRef.current || !end || isSameDay(start, end)) {
      // Treat as normal click
      onDayClick(start);
    } else {
      const [s, e] = start <= end ? [start, end] : [end, start];
      onRangeSelect(s, e);
      updateHover(null);
    }
  }, [onDayClick, onRangeSelect, updateHover]);

  const handleGridPointerLeave = useCallback(() => {
    if (!isDraggingRef.current) updateHover(null);
  }, [updateHover]);

  // ── keyboard navigation ──
  const handleGridFocus = useCallback(() => {
    if (!focusedDate) {
      const t = new Date();
      const target = t.getFullYear() === year && t.getMonth() === month
        ? t : new Date(year, month, 1);
      setFocusedDate(target);
    }
  }, [focusedDate, year, month]);

  const handleGridKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!focusedDate) return;
    const d = new Date(focusedDate);
    switch (e.key) {
      case 'ArrowLeft':  e.preventDefault(); d.setDate(d.getDate() - 1); break;
      case 'ArrowRight': e.preventDefault(); d.setDate(d.getDate() + 1); break;
      case 'ArrowUp':    e.preventDefault(); d.setDate(d.getDate() - 7); break;
      case 'ArrowDown':  e.preventDefault(); d.setDate(d.getDate() + 7); break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (focusedDate.getMonth() === month) onDayClick(focusedDate);
        return;
      default: return;
    }
    setFocusedDate(d);
  }, [focusedDate, month, onDayClick]);

  return (
    <div className={styles.calendarGrid}>
      {/* Day-of-week headers */}
      <div className={styles.dayHeaders}>
        {DAYS_SHORT.map((day) => (
          <div
            key={day}
            className={`${styles.dayHeader} ${day === 'Sat' || day === 'Sun' ? styles.dayHeaderWeekend : ''}`}
          >{day}</div>
        ))}
      </div>

      {/* Grid — keyboard-navigable composite widget */}
      <LayoutGroup>
        <div
          ref={gridRef}
          className={styles.daysGrid}
          role="grid"
          aria-label="Calendar dates"
          tabIndex={0}
          onFocus={handleGridFocus}
          onKeyDown={handleGridKeyDown}
          onPointerLeave={handleGridPointerLeave}
        >
          {cells.map((cell, idx) => {
            const isFocused = focusedDate ? isSameDay(cell.date, focusedDate) : false;
            const isRangeEdge  = cell.isStart || cell.isEnd;
            const isRangeConn  = cell.isInRange || isRangeEdge;
            const rangeLeft    = cell.isStart  || (isRangeConn && cell.colIndex === 0);
            const rangeRight   = cell.isEnd    || (isRangeConn && cell.colIndex === 6);
            const isPrevConn   = (cell.isPreview || cell.isPreviewStart || cell.isPreviewEnd) && !isRangeConn;
            const prevLeft     = cell.isPreviewStart || (isPrevConn && cell.colIndex === 0);
            const prevRight    = cell.isPreviewEnd   || (isPrevConn && cell.colIndex === 6);

            const cls = [
              styles.dayCell,
              !cell.isCurrentMonth && styles.otherMonth,
              cell.isCurrentMonth && cell.isWeekend && styles.weekend,
              cell.isToday && styles.today,
              cell.isStart && styles.rangeStart,
              cell.isEnd   && styles.rangeEnd,
              cell.isInRange && styles.inRange,
              rangeLeft  && styles.rangeLeft,
              rangeRight && styles.rangeRight,
              isPrevConn && styles.previewRange,
              prevLeft   && styles.previewLeft,
              prevRight  && styles.previewRight,
              isFocused  && styles.kbFocused,
            ].filter(Boolean).join(' ');

            const delay = cell.rangeIndex * 0.018;

            return (
              <motion.button
                key={idx}
                role="gridcell"
                className={cls}
                aria-label={`${cell.day}${cell.holiday ? ` – ${cell.holiday.name}` : ''}`}
                aria-selected={cell.isStart || cell.isEnd || cell.isInRange}
                style={{ animationDelay: `${idx * 6}ms` }}
                onPointerDown={(e) => handlePointerDown(cell, e)}
                onPointerEnter={() => handlePointerEnter(cell)}
                onPointerUp={() => handlePointerUp(cell)}
                whileTap={cell.isCurrentMonth ? { scale: 0.9 } : {}}
              >
                {/* Animated range fill background */}
                {cell.isInRange && !cell.isStart && !cell.isEnd && (
                  <motion.span
                    key={`fill-${dateRange.start?.toDateString()}-${dateRange.end?.toDateString()}`}
                    className={styles.rangeBackground}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.2, delay, ease: 'easeOut' }}
                    style={{ originX: 0 }}
                  />
                )}

                {/* Start-date marker — layoutId makes it glide to new position */}
                {cell.isStart && (
                  <motion.span
                    layoutId="sel-start"
                    className={styles.startMarker}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}

                {/* End-date marker — same layoutId magic */}
                {cell.isEnd && (
                  <motion.span
                    layoutId="sel-end"
                    className={styles.endMarker}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}

                {/* Gliding keyboard-focus ring */}
                {isFocused && (
                  <motion.span
                    layoutId="kb-focus"
                    className={styles.kbFocusRing}
                    transition={{ type: 'spring', stiffness: 600, damping: 40 }}
                  />
                )}

                {/* Day number */}
                <span className={styles.dayNumber}>{cell.day}</span>

                {/* Holiday name — truncated with native tooltip for full name */}
                {cell.holiday && cell.isCurrentMonth && (
                  <div
                    className={`${styles.holidayLabel} ${cell.holiday.type === 'national' ? styles.holidayNational : styles.holidayIntl}`}
                    title={cell.holiday.name}
                    aria-label={cell.holiday.name}
                  >
                    {cell.holiday.name}
                  </div>
                )}

                {/* Note dot — only show if no holiday label (avoid clutter) */}
                {cell.hasNote && (
                  <span className={`${styles.dot} ${styles.dotNote}`} />
                )}
              </motion.button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* Legend */}
      <div className={styles.legend}>
        <span className={styles.legendItem}><span className={`${styles.dot} ${styles.dotNational}`} /> National Holiday</span>
        <span className={styles.legendItem}><span className={`${styles.dot} ${styles.dotIntl}`} /> International Day</span>
        <span className={styles.legendItem}><span className={`${styles.dot} ${styles.dotNote}`} /> Has Note</span>
      </div>
    </div>
  );
}
