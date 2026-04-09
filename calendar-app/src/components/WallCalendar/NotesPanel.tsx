'use client';

import { useState, useEffect, useMemo } from 'react';
import { DateRange } from './types';
import { formatDateKey, formatRangeKey, formatMonthKey, MONTH_NAMES, getHolidaysForMonth } from './utils';
import styles from './WallCalendar.module.css';

interface NotesPanelProps {
  year: number;
  month: number;
  dateRange: DateRange;
  notes: Record<string, string>;
  onNoteChange: (key: string, value: string) => void;
  onHolidayClick?: (date: Date) => void;
}

type Tab = 'month' | 'day' | 'range';

const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const SHORT_DAY = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

export default function NotesPanel({ year, month, dateRange, notes, onNoteChange, onHolidayClick }: NotesPanelProps) {
  const [activeTab, setActiveTab] = useState<Tab>('month');

  const hasDay   = !!(dateRange.start && !dateRange.end);
  const hasRange = !!(dateRange.start && dateRange.end);

  useEffect(() => {
    if (hasRange) setActiveTab('range');
    else if (hasDay) setActiveTab('day');
    else setActiveTab('month');
  }, [hasDay, hasRange]);

  const monthKey = `month_${formatMonthKey(year, month)}`;
  const dayKey   = dateRange.start ? `day_${formatDateKey(dateRange.start)}` : null;
  const rangeKey = dateRange.start && dateRange.end
    ? formatRangeKey(dateRange.start, dateRange.end)
    : null;

  const currentKey =
    activeTab === 'range' && rangeKey ? rangeKey :
    activeTab === 'day'   && dayKey   ? dayKey   :
    monthKey;

  const currentNote = notes[currentKey] || '';

  const getPlaceholder = () => {
    if (activeTab === 'month') return `Notes for ${MONTH_NAMES[month]} ${year}…`;
    if (activeTab === 'day' && dateRange.start) {
      const d = dateRange.start;
      return `Notes for ${MONTH_NAMES[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}…`;
    }
    if (activeTab === 'range' && dateRange.start && dateRange.end)
      return `Notes for ${formatDateKey(dateRange.start)} → ${formatDateKey(dateRange.end)}…`;
    return 'Add a note…';
  };

  const getContextLabel = () => {
    if (activeTab === 'month') return `${MONTH_NAMES[month]} ${year}`;
    if (activeTab === 'day' && dateRange.start) {
      const d = dateRange.start;
      return `${DAY_NAMES[d.getDay()]}, ${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`;
    }
    if (activeTab === 'range' && dateRange.start && dateRange.end) {
      const diffDays = Math.round((dateRange.end.getTime() - dateRange.start.getTime()) / 86400000);
      return `${formatDateKey(dateRange.start)} → ${formatDateKey(dateRange.end)} (${diffDays}d)`;
    }
    return '';
  };

  // Build sorted holiday list for the month
  const holidays = useMemo(() => {
    const map = getHolidaysForMonth(year, month);
    return Array.from(map.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([day, h]) => {
        const date = new Date(year, month, day);
        return { day, date, name: h.name, type: h.type, dayOfWeek: date.getDay() };
      });
  }, [year, month]);

  return (
    <aside className={styles.notesPanel}>
      {/* ── Notes header ── */}
      <div className={styles.notesPanelHeader}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
        </svg>
        <h3 className={styles.notesTitle}>Notes</h3>
      </div>

      {/* ── Tab switcher ── */}
      <div className={styles.notesTabs} role="tablist">
        <button role="tab" aria-selected={activeTab === 'month'}
          className={`${styles.notesTab} ${activeTab === 'month' ? styles.notesTabActive : ''}`}
          onClick={() => setActiveTab('month')}>Month</button>

        {(hasDay || hasRange) && (
          <button role="tab" aria-selected={activeTab === 'day'}
            className={`${styles.notesTab} ${activeTab === 'day' ? styles.notesTabActive : ''}`}
            onClick={() => setActiveTab('day')}>Day</button>
        )}

        {hasRange && (
          <button role="tab" aria-selected={activeTab === 'range'}
            className={`${styles.notesTab} ${activeTab === 'range' ? styles.notesTabActive : ''}`}
            onClick={() => setActiveTab('range')}>Range</button>
        )}
      </div>

      <p className={styles.notesContext}>{getContextLabel()}</p>

      <textarea
        className={styles.notesTextarea}
        value={currentNote}
        onChange={(e) => onNoteChange(currentKey, e.target.value)}
        placeholder={getPlaceholder()}
        maxLength={500}
        aria-label="Notes area"
      />

      <div className={styles.notesFooter}>
        <span className={styles.charCount}>{currentNote.length} / 500</span>
        {currentNote && (
          <button className={styles.clearNoteBtn} onClick={() => onNoteChange(currentKey, '')} aria-label="Clear note">
            Clear
          </button>
        )}
      </div>

      {/* ── Divider ── */}
      <div className={styles.sidebarDivider} />

      {/* ── Holiday list ── */}
      <div className={styles.holidayListSection}>
        <div className={styles.holidayListHeader}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
            <line x1="16" y1="2" x2="16" y2="6"/>
            <line x1="8" y1="2" x2="8" y2="6"/>
            <line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          <span className={styles.holidayListTitle}>
            Holidays &amp; Events
            {holidays.length > 0 && <span className={styles.holidayCount}>{holidays.length}</span>}
          </span>
        </div>

        <div className={styles.holidayList}>
          {holidays.length === 0 ? (
            <p className={styles.holidayEmpty}>No holidays this month</p>
          ) : (
            holidays.map(({ day, date, name, type, dayOfWeek }) => (
              <button
                key={day}
                className={`${styles.holidayItem} ${type === 'national' ? styles.holidayItemNational : styles.holidayItemIntl}`}
                onClick={() => onHolidayClick?.(date)}
                title={`${name} — ${DAY_NAMES[dayOfWeek]}, ${MONTH_NAMES[month]} ${day}`}
              >
                {/* Date badge */}
                <div className={`${styles.holidayDayBadge} ${type === 'national' ? styles.holidayBadgeNational : styles.holidayBadgeIntl}`}>
                  <span className={styles.holidayDayNum}>{day}</span>
                  <span className={styles.holidayDayName}>{SHORT_DAY[dayOfWeek]}</span>
                </div>

                {/* Name + type */}
                <div className={styles.holidayItemBody}>
                  <span className={styles.holidayItemName}>{name}</span>
                  <span className={`${styles.holidayTypeBadge} ${type === 'national' ? styles.typeNational : styles.typeIntl}`}>
                    {type === 'national' ? 'National' : 'International'}
                  </span>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
