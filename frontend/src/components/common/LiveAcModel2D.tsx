import { useState } from 'react';
import { Activity, Droplets, Snowflake, Wind } from 'lucide-react';
import styles from './LiveAcModel2D.module.css';

type AcMode = 'cool' | 'jet' | 'diag';

const MODE_CONFIG: Record<
  AcMode,
  {
    label: string;
    temp: string;
    status: string;
    metricLabel: string;
    metricValue: string;
    accent: string;
    airColor: string;
    speedClass: string;
  }
> = {
  cool: {
    label: 'Cooling',
    temp: '18°C',
    status: 'Optimal Airflow',
    metricLabel: 'Cooling Efficiency',
    metricValue: '98%',
    accent: '#38bdf8',
    airColor: '#38bdf8',
    speedClass: styles.airCool,
  },
  jet: {
    label: 'Foam-Jet',
    temp: 'Clean',
    status: 'Deep Coil Wash',
    metricLabel: 'Filter Hygiene',
    metricValue: '100%',
    accent: '#34d399',
    airColor: '#34d399',
    speedClass: styles.airJet,
  },
  diag: {
    label: 'Checkup',
    temp: 'OK',
    status: 'PCB & Gas Verified',
    metricLabel: 'Gas Pressure',
    metricValue: '142 PSI',
    accent: '#818cf8',
    airColor: '#818cf8',
    speedClass: styles.airDiag,
  },
};

export function LiveAcModel2D() {
  const [mode, setMode] = useState<AcMode>('cool');
  const active = MODE_CONFIG[mode];

  return (
    <div
      className={styles.stage}
      style={{ '--ac-accent': active.accent } as React.CSSProperties}
      aria-label="Interactive 2D Split AC live service preview"
    >
      {/* Top live HUD strip */}
      <div className={styles.hudTop}>
        <span className={styles.liveChip}>
          <span className={styles.pulseDot} aria-hidden="true" />
          Live 2D Preview
        </span>
        <span className={styles.statusText}>{active.status}</span>
      </div>

      {/* Animated 2D Split AC SVG Illustration */}
      <div className={styles.svgWrap}>
        <svg
          viewBox="0 0 380 225"
          className={styles.svg}
          role="img"
          aria-label={`Animated 2D split AC unit in ${active.label} mode`}
        >
          <defs>
            <linearGradient id="vcAcBody" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="68%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
            <linearGradient id="vcAcVent" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
            <linearGradient id="vcAirStream" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={active.airColor} stopOpacity="0.82" />
              <stop offset="55%" stopColor={active.airColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={active.airColor} stopOpacity="0" />
            </linearGradient>
            <radialGradient id="vcAcGlow" cx="50%" cy="62%" r="45%">
              <stop offset="0%" stopColor={active.airColor} stopOpacity="0.32" />
              <stop offset="100%" stopColor={active.airColor} stopOpacity="0" />
            </radialGradient>
            <filter id="vcSoftBlur" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
          </defs>

          {/* Subtle ambient radial glow under AC */}
          <ellipse cx="190" cy="148" rx="145" ry="52" fill="url(#vcAcGlow)" className={styles.glowPulse} />

          {/* Wall shadow behind unit */}
          <rect x="44" y="34" width="296" height="84" rx="16" fill="#020617" opacity="0.55" filter="url(#vcSoftBlur)" />

          {/* Main AC Chassis */}
          <g className={styles.acUnit}>
            <rect x="40" y="24" width="300" height="84" rx="16" fill="url(#vcAcBody)" />
            {/* Top specular highlight */}
            <path d="M58 26 H322" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
            {/* Subtle front seam curve */}
            <path d="M40 62 Q190 70 340 62" fill="none" stroke="#cbd5e1" strokeWidth="1.2" opacity="0.9" />

            {/* Brand accent dot left */}
            <circle cx="64" cy="48" r="3.5" fill={active.accent} className={styles.ledPulse} />
            <rect x="74" y="45" width="36" height="6" rx="3" fill="#94a3b8" opacity="0.55" />

            {/* Digital LED Display Panel */}
            <rect x="262" y="36" width="60" height="24" rx="7" fill="#0f172a" stroke="rgba(148,163,184,0.35)" />
            <text
              x="292"
              y="52"
              textAnchor="middle"
              fill={active.accent}
              fontSize="12"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              className={styles.displayText}
            >
              {active.temp}
            </text>

            {/* Bottom Air Vent Cavity */}
            <rect x="58" y="84" width="264" height="17" rx="5" fill="url(#vcAcVent)" />

            {/* Animated Louver Flap */}
            <rect
              x="64"
              y="91"
              width="252"
              height="6"
              rx="3"
              fill="#e2e8f0"
              stroke="#94a3b8"
              strokeWidth="0.6"
              className={styles.louver}
            />

            {/* Diagnostic radar scan dots when in diag mode */}
            {mode === 'diag' && (
              <g>
                <circle cx="132" cy="48" r="4" fill="#818cf8" className={styles.diagPing} />
                <circle cx="190" cy="48" r="4" fill="#38bdf8" className={styles.diagPingDelay} />
                <circle cx="242" cy="48" r="4" fill="#34d399" className={styles.diagPing} />
              </g>
            )}
          </g>

          {/* Animated Flowing Airflow Ribbons */}
          <g className={active.speedClass}>
            <path
              d="M92 104 C 84 134, 70 162, 58 206"
              fill="none"
              stroke="url(#vcAirStream)"
              strokeWidth="7"
              strokeLinecap="round"
              className={styles.stream1}
            />
            <path
              d="M140 104 C 134 138, 126 168, 120 212"
              fill="none"
              stroke="url(#vcAirStream)"
              strokeWidth="9"
              strokeLinecap="round"
              className={styles.stream2}
            />
            <path
              d="M190 104 C 190 140, 190 172, 190 216"
              fill="none"
              stroke="url(#vcAirStream)"
              strokeWidth="10"
              strokeLinecap="round"
              className={styles.stream3}
            />
            <path
              d="M240 104 C 246 138, 254 168, 260 212"
              fill="none"
              stroke="url(#vcAirStream)"
              strokeWidth="9"
              strokeLinecap="round"
              className={styles.stream2}
            />
            <path
              d="M288 104 C 296 134, 310 162, 322 206"
              fill="none"
              stroke="url(#vcAirStream)"
              strokeWidth="7"
              strokeLinecap="round"
              className={styles.stream1}
            />
          </g>

          {/* Floating Frost / Droplet / Signal Particles */}
          <g fill={active.airColor} opacity="0.9">
            <circle cx="105" cy="136" r="3" className={styles.particle1} />
            <circle cx="164" cy="158" r="2.5" className={styles.particle2} />
            <circle cx="216" cy="144" r="3.2" className={styles.particle3} />
            <circle cx="272" cy="162" r="2.6" className={styles.particle1} />
            <circle cx="190" cy="176" r="2.8" className={styles.particle2} />
          </g>
        </svg>
      </div>

      {/* Bottom Interactive Mode Controls + Live Metric */}
      <div className={styles.hudBottom}>
        <div className={styles.modeTabs} role="tablist" aria-label="AC preview modes">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'cool'}
            className={`${styles.modeBtn} ${mode === 'cool' ? styles.modeBtnActive : ''}`}
            onClick={() => setMode('cool')}
          >
            <Snowflake size={13} />
            <span>Cool</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'jet'}
            className={`${styles.modeBtn} ${mode === 'jet' ? styles.modeBtnActive : ''}`}
            onClick={() => setMode('jet')}
          >
            <Droplets size={13} />
            <span>Foam-Jet</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'diag'}
            className={`${styles.modeBtn} ${mode === 'diag' ? styles.modeBtnActive : ''}`}
            onClick={() => setMode('diag')}
          >
            <Activity size={13} />
            <span>Checkup</span>
          </button>
        </div>

        <div className={styles.metricPill}>
          <Wind size={13} style={{ color: active.accent }} aria-hidden="true" />
          <span className={styles.metricLabel}>{active.metricLabel}:</span>
          <strong className={styles.metricValue}>{active.metricValue}</strong>
        </div>
      </div>
    </div>
  );
}
