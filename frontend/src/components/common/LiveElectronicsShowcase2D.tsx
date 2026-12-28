import { useState, type CSSProperties } from 'react';
import { Cpu, Wifi, Zap } from 'lucide-react';
import styles from './LiveModels2D.module.css';

type TechTab = 'power' | 'ssd' | 'wifi';

const TECH_CONFIG: Record<
  TechTab,
  {
    label: string;
    badge: string;
    title: string;
    subtitle: string;
    metricLabel: string;
    metricValue: string;
    accent: string;
  }
> = {
  power: {
    label: '65W GaN',
    badge: 'Fast Charging',
    title: 'Zero-Heat Power Delivery',
    subtitle: 'Original GaN adapters, cables & surge protectors',
    metricLabel: 'Charge Boost',
    metricValue: '65W PD',
    accent: '#38bdf8',
  },
  ssd: {
    label: 'NVMe SSD',
    badge: 'Upgrade Ready',
    title: 'Ultra-Fast Storage & RAM',
    subtitle: 'Sealed branded modules with instant installation',
    metricLabel: 'Read Speed',
    metricValue: '7,000 MB/s',
    accent: '#818cf8',
  },
  wifi: {
    label: 'Wi-Fi 6',
    badge: 'Dual-Band Mesh',
    title: 'Lag-Free Home Networking',
    subtitle: 'Routers, extenders & Cat6 cables delivered same-day',
    metricLabel: 'Peak Speed',
    metricValue: '2.4 Gbps',
    accent: '#34d399',
  },
};

export function LiveElectronicsShowcase2D() {
  const [tab, setTab] = useState<TechTab>('power');
  const active = TECH_CONFIG[tab];

  return (
    <div
      className={styles.stage}
      style={{ '--model-accent': active.accent } as CSSProperties}
      aria-label="Interactive 2D electronics showcase"
    >
      <div className={styles.hudTop}>
        <span className={styles.liveChip}>
          <span className={styles.pulseDot} aria-hidden="true" />
          {active.badge}
        </span>
        <span className={styles.statusText}>{active.metricValue}</span>
      </div>

      <div className={styles.contentGrid}>
        <div className={styles.svgWrap}>
          <svg
            viewBox="0 0 380 210"
            className={styles.svg}
            role="img"
            aria-label={`Animated 2D electronics illustration showing ${active.title}`}
          >
            <defs>
              <linearGradient id="vcDeskGlow" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={active.accent} stopOpacity="0.28" />
                <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="vcScreenGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#090d16" />
              </linearGradient>
            </defs>

            {/* Ambient glow plate */}
            <ellipse cx="190" cy="176" rx="150" ry="22" fill={active.accent} opacity="0.14" />

            {/* Connection data paths */}
            <path
              d="M78 134 C 102 134, 110 120, 134 120"
              fill="none"
              stroke={tab === 'power' ? active.accent : '#475569'}
              strokeWidth={tab === 'power' ? 3 : 2}
              strokeDasharray="6 6"
              className={tab === 'power' ? styles.flowLineFast : styles.flowLineSlow}
            />
            <path
              d="M302 134 C 278 134, 270 120, 246 120"
              fill="none"
              stroke={tab === 'ssd' ? active.accent : '#475569'}
              strokeWidth={tab === 'ssd' ? 3 : 2}
              strokeDasharray="6 6"
              className={tab === 'ssd' ? styles.flowLineFast : styles.flowLineSlow}
            />

            {/* Wi-Fi radar rings above laptop */}
            <g
              transform="translate(190, 42)"
              opacity={tab === 'wifi' ? 1 : 0.35}
              style={{ transition: 'opacity 300ms ease' }}
            >
              <path
                d="M-20 12 A 28 28 0 0 1 20 12"
                fill="none"
                stroke={tab === 'wifi' ? active.accent : '#64748b'}
                strokeWidth="3"
                strokeLinecap="round"
                className={tab === 'wifi' ? styles.wave1 : undefined}
              />
              <path
                d="M-34 2 A 46 46 0 0 1 34 2"
                fill="none"
                stroke={tab === 'wifi' ? active.accent : '#64748b'}
                strokeWidth="2.5"
                strokeLinecap="round"
                className={tab === 'wifi' ? styles.wave2 : undefined}
              />
              <circle cx="0" cy="18" r="4" fill={active.accent} className={styles.pulseSvg} />
            </g>

            {/* Center Laptop */}
            <g className={styles.floatGentle}>
              <rect
                x="126"
                y="70"
                width="128"
                height="82"
                rx="10"
                fill="url(#vcScreenGrad)"
                stroke="rgba(148,163,184,0.4)"
                strokeWidth="1.5"
              />
              <rect x="134" y="78" width="112" height="66" rx="5" fill="url(#vcDeskGlow)" />
              {/* Code / Telemetry bars inside screen */}
              <rect x="144" y="88" width="44" height="6" rx="3" fill={active.accent} opacity="0.9" />
              <rect x="144" y="100" width="76" height="5" rx="2.5" fill="#94a3b8" opacity="0.45" />
              <rect x="144" y="110" width="58" height="5" rx="2.5" fill="#94a3b8" opacity="0.35" />
              {/* Mini animated equalizer bars */}
              <rect x="144" y="124" width="12" height="12" rx="2" fill={active.accent} className={styles.bar1} />
              <rect x="162" y="120" width="12" height="16" rx="2" fill={active.accent} className={styles.bar2} />
              <rect x="180" y="126" width="12" height="10" rx="2" fill={active.accent} className={styles.bar3} />
              <rect x="198" y="118" width="12" height="18" rx="2" fill={active.accent} className={styles.bar2} />
              <rect x="216" y="122" width="12" height="14" rx="2" fill={active.accent} className={styles.bar1} />
              {/* Laptop base */}
              <path d="M112 154 H268 L260 164 H120 Z" fill="#cbd5e1" />
              <rect x="172" y="154" width="36" height="4" rx="2" fill="#64748b" />
            </g>

            {/* Left GaN Charger Block */}
            <g className={tab === 'power' ? styles.nodeActive : styles.nodeIdle}>
              <rect
                x="28"
                y="108"
                width="50"
                height="52"
                rx="10"
                fill="#1e293b"
                stroke={tab === 'power' ? active.accent : 'rgba(148,163,184,0.3)'}
                strokeWidth="2"
              />
              <path
                d="M55 120 L46 135 H53 L51 148 L60 132 H53 Z"
                fill={tab === 'power' ? active.accent : '#94a3b8'}
              />
            </g>

            {/* Right NVMe SSD Module */}
            <g className={tab === 'ssd' ? styles.nodeActive : styles.nodeIdle}>
              <rect
                x="302"
                y="112"
                width="54"
                height="44"
                rx="8"
                fill="#1e293b"
                stroke={tab === 'ssd' ? active.accent : 'rgba(148,163,184,0.3)'}
                strokeWidth="2"
              />
              <rect x="312" y="122" width="14" height="14" rx="3" fill={tab === 'ssd' ? active.accent : '#64748b'} />
              <rect x="332" y="122" width="14" height="14" rx="3" fill="#334155" />
              <rect x="312" y="142" width="34" height="4" rx="2" fill="#475569" />
            </g>
          </svg>
        </div>

        <div className={styles.copyBlock}>
          <span className={styles.copyEyebrow}>Interactive Electronics Lab</span>
          <h3 className={styles.copyTitle}>{active.title}</h3>
          <p className={styles.copySub}>{active.subtitle}</p>

          <div className={styles.modeTabs} role="tablist" aria-label="Electronics modes">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'power'}
              className={`${styles.modeBtn} ${tab === 'power' ? styles.modeBtnActive : ''}`}
              onClick={() => setTab('power')}
            >
              <Zap size={13} />
              <span>65W GaN</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'ssd'}
              className={`${styles.modeBtn} ${tab === 'ssd' ? styles.modeBtnActive : ''}`}
              onClick={() => setTab('ssd')}
            >
              <Cpu size={13} />
              <span>NVMe SSD</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'wifi'}
              className={`${styles.modeBtn} ${tab === 'wifi' ? styles.modeBtnActive : ''}`}
              onClick={() => setTab('wifi')}
            >
              <Wifi size={13} />
              <span>Wi-Fi 6</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
