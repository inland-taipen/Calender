'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DateRange } from './types';
import { MONTH_NAMES, MONTH_THEMES, isSameDay, formatRangeDisplay } from './utils';
import CalendarGrid from './CalendarGrid';
import NotesPanel from './NotesPanel';
import styles from './WallCalendar.module.css';

const STORAGE_KEY = 'wall_calendar_notes_v1';

// Derive a full palette from any hex color
function hexToHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}
function hslToHex(h: number, s: number, l: number) {
  s /= 100; l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * c).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}
function derivePalette(hex: string) {
  const [h, s, l] = hexToHsl(hex);
  return {
    primary: hex,
    dark:    hslToHex(h, Math.min(s + 10, 100), Math.max(l - 22, 8)),
    light:   hslToHex(h, Math.max(s - 35, 10),  Math.min(l + 38, 94)),
    accent:  hslToHex(h, Math.max(s - 20, 15),  Math.min(l + 28, 88)),
    rgb:     `${parseInt(hex.slice(1,3),16)},${parseInt(hex.slice(3,5),16)},${parseInt(hex.slice(5,7),16)}`,
  };
}

/**
 * Animated SVG month icon — Lottie-style looping seasonal icons.
 * Pure SVG + CSS animations, zero external deps, crisp at any size.
 */
function MonthIcon({ month }: { month: number }) {
  const icons: Record<number, React.ReactNode> = {
    // January — snowflake
    0: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.monthIcon}>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}} @keyframes pulse{0%,100%{opacity:.7}50%{opacity:1}}`}</style>
        <g style={{transformOrigin:'24px 24px',animation:'spin 8s linear infinite'}}>
          {[0,60,120].map(r=>(
            <g key={r} style={{transformOrigin:'24px 24px',transform:`rotate(${r}deg)`}}>
              <line x1="24" y1="4" x2="24" y2="44" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
              <line x1="14" y1="12" x2="34" y2="12" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              <line x1="14" y1="36" x2="34" y2="36" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              <circle cx="24" cy="4" r="2" fill="white"/>
              <circle cx="24" cy="44" r="2" fill="white"/>
            </g>
          ))}
          <circle cx="24" cy="24" r="3" fill="white"/>
        </g>
      </svg>
    ),
    // February — heart
    1: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.monthIcon}>
        <style>{`@keyframes hbeat{0%,100%{transform:scale(1)}15%{transform:scale(1.18)}30%{transform:scale(1)}45%{transform:scale(1.1)}60%{transform:scale(1)}}`}</style>
        <path d="M24 38s-14-9.5-14-18a8 8 0 0116 0 8 8 0 0116 0c0 8.5-18 18-18 18z" fill="rgba(255,255,255,0.9)" style={{transformOrigin:'24px 22px',animation:'hbeat 1.4s ease infinite'}}/>
      </svg>
    ),
    // March — breeze / wind lines
    2: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.monthIcon}>
        <style>{`@keyframes wl{0%{transform:translateX(-4px);opacity:0}50%{opacity:1}100%{transform:translateX(4px);opacity:0}}`}</style>
        {[16,24,30,36].map((y,i)=>(
          <line key={y} x1={i%2===0?10:14} y1={y} x2={i%2===0?38:34} y2={y} stroke="white" strokeWidth="2.5" strokeLinecap="round"
            style={{animation:`wl ${1.2+i*0.18}s ease-in-out ${i*0.15}s infinite`}}/>
        ))}
      </svg>
    ),
    // April — flower
    3: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.monthIcon}>
        <style>{`@keyframes bloom{0%,100%{transform:scale(1)rotate(0deg)}50%{transform:scale(1.05)rotate(15deg)}}`}</style>
        <g style={{transformOrigin:'24px 24px',animation:'bloom 3s ease-in-out infinite'}}>
          {[0,72,144,216,288].map(r=>(
            <ellipse key={r} cx="24" cy="13" rx="5" ry="9" fill="rgba(255,255,255,0.82)" style={{transformOrigin:'24px 24px',transform:`rotate(${r}deg)`}}/>
          ))}
          <circle cx="24" cy="24" r="6" fill="rgba(255,255,255,0.95)"/>
        </g>
      </svg>
    ),
    // May — sun light rays
    4: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.monthIcon}>
        <style>{`@keyframes rays{to{transform:rotate(360deg)}}`}</style>
        <circle cx="24" cy="24" r="8" fill="rgba(255,255,255,0.95)"/>
        <g style={{transformOrigin:'24px 24px',animation:'rays 12s linear infinite'}}>
          {[0,45,90,135,180,225,270,315].map(r=>(
            <line key={r} x1="24" y1="4" x2="24" y2="10" stroke="rgba(255,255,255,0.8)" strokeWidth="3" strokeLinecap="round"
              style={{transformOrigin:'24px 24px',transform:`rotate(${r}deg)`}}/>
          ))}
        </g>
      </svg>
    ),
    // June — waves
    5: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.monthIcon}>
        <style>{`@keyframes wave{0%{d:path('M6 26 Q12 20 18 26 Q24 32 30 26 Q36 20 42 26')}50%{d:path('M6 26 Q12 32 18 26 Q24 20 30 26 Q36 32 42 26')}100%{d:path('M6 26 Q12 20 18 26 Q24 32 30 26 Q36 20 42 26')}}`}</style>
        {[0,8,-8].map((oy,i)=>(
          <path key={i} d={`M6 ${24+oy} Q12 ${18+oy} 18 ${24+oy} Q24 ${30+oy} 30 ${24+oy} Q36 ${18+oy} 42 ${24+oy}`}
            stroke="rgba(255,255,255,0.7)" strokeWidth="2.5" strokeLinecap="round" fill="none"
            style={{animation:`wave ${1.6+i*0.3}s ease-in-out ${i*0.2}s infinite`}}/>
        ))}
      </svg>
    ),
    // July — sparkle / fireworks
    6: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.monthIcon}>
        <style>{`@keyframes spark{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.4;transform:scale(0.7)}}`}</style>
        {[[24,24,0],[12,12,0.3],[36,12,0.6],[12,36,0.9],[36,36,0.15],[24,8,0.45],[24,40,0.75],[8,24,0.55],[40,24,0.25]].map(([cx,cy,d],i)=>(
          <g key={i} style={{transformOrigin:`${cx}px ${cy}px`,animation:`spark ${1+d}s ease-in-out ${d}s infinite`}}>
            <line x1={cx as number} y1={(cy as number)-5} x2={cx as number} y2={(cy as number)+5} stroke="white" strokeWidth="2" strokeLinecap="round"/>
            <line x1={(cx as number)-5} y1={cy as number} x2={(cx as number)+5} y2={cy as number} stroke="white" strokeWidth="2" strokeLinecap="round"/>
          </g>
        ))}
      </svg>
    ),
    // August — hot sun (pulsing)
    7: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.monthIcon}>
        <style>{`@keyframes sunpulse{0%,100%{r:9}50%{r:11}}`}</style>
        <circle cx="24" cy="24" fill="rgba(255,255,255,0.9)" style={{animation:'sunpulse 2s ease-in-out infinite'} as React.CSSProperties}/>
        {[0,45,90,135,180,225,270,315].map(r=>(
          <line key={r} x1="24" y1="3" x2="24" y2="9" stroke="rgba(255,255,255,0.75)" strokeWidth="3" strokeLinecap="round"
            style={{transformOrigin:'24px 24px',transform:`rotate(${r}deg)`}}/>
        ))}
      </svg>
    ),
    // September — falling leaf
    8: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.monthIcon}>
        <style>{`@keyframes fall{0%{transform:translateY(-4px)rotate(-10deg)}50%{transform:translateY(4px)rotate(10deg)}100%{transform:translateY(-4px)rotate(-10deg)}}`}</style>
        <g style={{animation:'fall 3s ease-in-out infinite'}}>
          <path d="M24 8 C36 12 38 28 24 36 C10 28 12 12 24 8z" fill="rgba(255,255,255,0.88)"/>
          <line x1="24" y1="8" x2="24" y2="36" stroke="rgba(0,0,0,0.15)" strokeWidth="1.5"/>
        </g>
      </svg>
    ),
    // October — moon / crescent
    9: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.monthIcon}>
        <style>{`@keyframes glow{0%,100%{filter:drop-shadow(0 0 4px white)}50%{filter:drop-shadow(0 0 10px white)}}`}</style>
        <g style={{animation:'glow 2.5s ease-in-out infinite'}}>
          <path d="M30 12 A14 14 0 1 0 30 36 A10 10 0 1 1 30 12z" fill="rgba(255,255,255,0.9)"/>
        </g>
      </svg>
    ),
    // November — raindrops
    10: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.monthIcon}>
        <style>{`@keyframes rain{0%{transform:translateY(-6px);opacity:0}70%{opacity:1}100%{transform:translateY(8px);opacity:0}}`}</style>
        {[[12,0],[20,0.25],[28,0.1],[36,0.4],[16,0.55],[32,0.7]].map(([x,d],i)=>(
          <line key={i} x1={x as number} y1="14" x2={(x as number)-3} y2="30" stroke="rgba(255,255,255,0.8)" strokeWidth="2" strokeLinecap="round"
            style={{animation:`rain 1.1s linear ${d}s infinite`}}/>
        ))}
      </svg>
    ),
    // December — snowflake (slower, festive)
    11: (
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={styles.monthIcon}>
        <style>{`@keyframes spinSlow{to{transform:rotate(360deg)}} @keyframes twinkle{0%,100%{opacity:0.6}50%{opacity:1}}`}</style>
        <g style={{transformOrigin:'24px 24px',animation:'spinSlow 12s linear infinite'}}>
          {[0,60,120].map(r=>(
            <g key={r} style={{transformOrigin:'24px 24px',transform:`rotate(${r}deg)`}}>
              <line x1="24" y1="3" x2="24" y2="45" stroke="white" strokeWidth="3" strokeLinecap="round"/>
              <line x1="15" y1="10" x2="33" y2="10" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              <line x1="15" y1="38" x2="33" y2="38" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              <circle cx="24" cy="3" r="2.5" fill="white" style={{animation:'twinkle 2s ease-in-out infinite'}}/>
            </g>
          ))}
          <circle cx="24" cy="24" r="4" fill="white"/>
        </g>
      </svg>
    ),
  };
  return <>{icons[month] ?? null}</>;
}


function WireBinding() {
  const ringCount = 22;
  const w = ringCount * 42;
  return (
    <div className={styles.binding} aria-hidden="true">
      <svg
        width="100%" height="32"
        viewBox={`0 0 ${w} 32`}
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
        style={{ display: 'block' }}
      >
        <defs>
          {/* Silver metallic gradient for the coil wire */}
          <linearGradient id="coilGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#f0f0f0"/>
            <stop offset="30%"  stopColor="#d8d8d8"/>
            <stop offset="60%"  stopColor="#a8a8a8"/>
            <stop offset="100%" stopColor="#888"/>
          </linearGradient>
          {/* Lighter highlight gradient */}
          <linearGradient id="coilHighlight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#ffffff" stopOpacity="0.9"/>
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0"/>
          </linearGradient>
          <filter id="coilShadow" x="-10%" y="-30%" width="120%" height="200%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="1" floodColor="rgba(0,0,0,0.35)"/>
          </filter>
        </defs>

        {/* Background bar */}
        <rect x="0" y="10" width={w} height="12" rx="3" fill="url(#coilGrad)" opacity="0.6"/>
        <rect x="0" y="10" width={w} height="4" rx="2" fill="url(#coilHighlight)"/>

        {/* Coil rings — each ring is a rounded C shape (front arc) + thin back arc */}
        {Array.from({ length: ringCount }).map((_, i) => {
          const cx = i * 42 + 21;
          const rx = 13, ry = 13;
          return (
            <g key={i} filter="url(#coilShadow)">
              {/* Back half of coil (darker, behind bar) */}
              <path
                d={`M ${cx - rx} 16 A ${rx} ${ry} 0 0 1 ${cx + rx} 16`}
                fill="none" stroke="#999" strokeWidth="3.5" strokeLinecap="round"
                opacity="0.55"
              />
              {/* Front C-arc (silver, above bar) */}
              <path
                d={`M ${cx - rx} 16 A ${rx} ${ry} 0 0 0 ${cx + rx} 16`}
                fill="none"
                stroke="url(#coilGrad)" strokeWidth="4.5" strokeLinecap="round"
              />
              {/* Specular highlight on top of front arc */}
              <path
                d={`M ${cx - rx + 4} 10 A ${rx - 3} ${ry - 4} 0 0 0 ${cx + rx - 4} 10`}
                fill="none"
                stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeLinecap="round"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// Framer Motion page-flip variants — rotateX from top anchor mimics a notepad
const pageVariants = {
  enter: (dir: 'next' | 'prev') => ({
    rotateX: dir === 'next' ? -75 : 75,
    opacity: 0,
  }),
  center: { rotateX: 0, opacity: 1 },
  exit:  (dir: 'next' | 'prev') => ({
    rotateX: dir === 'next' ? 75 : -75,
    opacity: 0,
  }),
};
const pageTransition = { type: 'spring' as const, stiffness: 200, damping: 26 };

export default function WallCalendar() {
  const [{ year, month }, setYearMonth] = useState(() => {
    const n = new Date();
    return { year: n.getFullYear(), month: n.getMonth() };
  });
  const [dateRange, setDateRange] = useState<DateRange>({ start: null, end: null });
  const [notes, setNotes]         = useState<Record<string, string>>({});
  const [flipDir, setFlipDir]     = useState<'next' | 'prev'>('next');
  const [imageLoaded, setImageLoaded] = useState(false);
  const [extractedPalette, setExtractedPalette] = useState<ReturnType<typeof derivePalette> | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const presetTheme = MONTH_THEMES[month];
  const palette = extractedPalette ?? {
    primary: presetTheme.primary,
    dark:    presetTheme.primaryDark,
    light:   presetTheme.bgLight,
    accent:  presetTheme.accent,
    rgb:     `${parseInt(presetTheme.primary.slice(1,3),16)},${parseInt(presetTheme.primary.slice(3,5),16)},${parseInt(presetTheme.primary.slice(5,7),16)}`,
  };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setNotes(JSON.parse(raw));
    } catch { /* silent */ }
  }, []);

  const updateNote = useCallback((key: string, value: string) => {
    setNotes(prev => {
      const next = { ...prev, [key]: value };
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /**/ }
      return next;
    });
  }, []);

  const navigate = (dir: 'next' | 'prev') => {
    setFlipDir(dir);
    setImageLoaded(false);
    setExtractedPalette(null); // reset → preset theme during load
    setYearMonth(({ year: y, month: m }) => {
      if (dir === 'next') return m === 11 ? { year: y + 1, month: 0 }  : { year: y, month: m + 1 };
      else                return m === 0  ? { year: y - 1, month: 11 } : { year: y, month: m - 1 };
    });
  };

  const handleImageLoad = async (e: React.SyntheticEvent<HTMLImageElement>) => {
    setImageLoaded(true);
    try {
      const { FastAverageColor } = await import('fast-average-color');
      const fac = new FastAverageColor();
      const result = await fac.getColorAsync(e.currentTarget, { algorithm: 'dominant' });
      if (result && !result.error) setExtractedPalette(derivePalette(result.hex));
    } catch { /* fall back to preset */ }
  };

  const handleDayClick = (date: Date) => {
    setDateRange(prev => {
      if (!prev.start || (prev.start && prev.end)) return { start: date, end: null };
      if (isSameDay(date, prev.start)) return { start: null, end: null };
      if (date < prev.start) return { start: date, end: null };
      return { start: prev.start, end: date };
    });
  };

  const handleRangeSelect = (start: Date, end: Date) => {
    setDateRange({ start, end });
  };

  const clearRange = () => setDateRange({ start: null, end: null });

  const cssVars = {
    '--theme-primary':     palette.primary,
    '--theme-dark':        palette.dark,
    '--theme-accent':      palette.accent,
    '--theme-light':       palette.light,
    '--theme-primary-rgb': palette.rgb,
  } as React.CSSProperties;

  return (
    <div className={styles.page} style={cssVars}>
      <div className={styles.calendarOuter} style={{ perspective: '1400px' }}>
        <WireBinding />

        <AnimatePresence mode="wait" custom={flipDir}>
          <motion.div
            key={`${month}-${year}`}
            className={styles.calendarInner}
            custom={flipDir}
            variants={pageVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={pageTransition}
            style={{ transformStyle: 'preserve-3d', transformOrigin: 'top center' }}
          >
            {/* Hero */}
            <header className={styles.hero} style={{ background: presetTheme.gradient }}>
              <img
                ref={imgRef}
                key={`img-${month}-${year}`}
                src={presetTheme.imageUrl}
                alt={presetTheme.imageAlt}
                crossOrigin="anonymous"
                className={`${styles.heroImg} ${imageLoaded ? styles.heroImgLoaded : ''}`}
                onLoad={handleImageLoad}
              />
              <div className={styles.heroScrim} />

              {/* Animated seasonal icon — top-right overlay */}
              <div className={styles.heroIconWrap}>
                <MonthIcon month={month} />
              </div>

              {/* Glassmorphism label */}
              <div className={styles.heroLabel}>
                <span className={styles.heroYear}>{year}</span>
                <span className={styles.heroMonth}>{MONTH_NAMES[month].toUpperCase()}</span>
              </div>

              <button className={`${styles.navBtn} ${styles.navPrev}`} onClick={() => navigate('prev')} aria-label="Previous month">&#8249;</button>
              <button className={`${styles.navBtn} ${styles.navNext}`} onClick={() => navigate('next')} aria-label="Next month">&#8250;</button>
            </header>

            {/* Range bar */}
            <AnimatePresence>
              {dateRange.start && (
                <motion.div
                  className={styles.rangeBar}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <span className={styles.rangeBarIcon}>🗓</span>
                  <span className={styles.rangeBarText}>{formatRangeDisplay(dateRange.start, dateRange.end)}</span>
                  <button className={styles.rangeBarClear} onClick={clearRange}>✕ Clear</button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Body */}
            <div className={styles.body}>
              <NotesPanel year={year} month={month} dateRange={dateRange} notes={notes}
                onNoteChange={updateNote}
                onHolidayClick={(date) => handleDayClick(date)}
              />
              <CalendarGrid
                year={year} month={month} dateRange={dateRange}
                theme={presetTheme} onDayClick={handleDayClick}
                onRangeSelect={handleRangeSelect} notes={notes}
              />
            </div>

            <footer className={styles.calFooter}>
              <span>Click or drag to select a date range • Arrow keys to navigate • Enter to select</span>
            </footer>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
