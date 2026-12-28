import { useState, type CSSProperties } from 'react';
import { MapPin, Truck, Wrench } from 'lucide-react';
import styles from './LiveModels2D.module.css';

type RouteMode = 'ac' | 'delivery';

const ROUTE_CONFIG: Record<
  RouteMode,
  {
    label: string;
    badge: string;
    title: string;
    subtitle: string;
    eta: string;
    accent: string;
    duration: string;
  }
> = {
  ac: {
    label: 'AC Technician',
    badge: 'Live Dispatch',
    title: 'Certified Doorstep AC Visits',
    subtitle: 'Technician dispatched directly from our Central Market Hub',
    eta: '90 min avg.',
    accent: '#38bdf8',
    duration: '5.5s',
  },
  delivery: {
    label: 'Express Order',
    badge: 'Same-Day Local',
    title: 'Fast Local Electronics Delivery',
    subtitle: 'Free doorstep delivery across eligible pincodes over ₹999',
    eta: 'Same-Day',
    accent: '#34d399',
    duration: '4s',
  },
};

export function LiveDispatchTracker2D() {
  const [route, setRoute] = useState<RouteMode>('ac');
  const active = ROUTE_CONFIG[route];

  return (
    <div
      className={styles.stage}
      style={{ '--model-accent': active.accent } as CSSProperties}
      aria-label="Interactive 2D live dispatch map preview"
    >
      <div className={styles.hudTop}>
        <span className={styles.liveChip}>
          <span className={styles.pulseDot} aria-hidden="true" />
          {active.badge}
        </span>
        <span className={styles.statusText}>ETA: {active.eta}</span>
      </div>

      <div className={styles.contentGrid}>
        <div className={styles.svgWrap}>
          <svg
            viewBox="0 0 380 185"
            className={styles.svg}
            role="img"
            aria-label={`Animated 2D local dispatch route for ${active.label}`}
          >
            {/* Subtle city grid */}
            <g stroke="rgba(148,163,184,0.12)" strokeWidth="1">
              <path d="M20 40 H360 M20 85 H360 M20 130 H360" />
              <path d="M60 20 V165 M130 20 V165 M200 20 V165 M270 20 V165 M330 20 V165" />
            </g>

            {/* Route base line */}
            <path
              id="vcDispatchPath"
              d="M58 132 C 122 132, 134 56, 200 56 C 258 56, 266 118, 322 118"
              fill="none"
              stroke="rgba(148,163,184,0.25)"
              strokeWidth="4"
              strokeLinecap="round"
            />
            {/* Animated glowing dashed route */}
            <path
              d="M58 132 C 122 132, 134 56, 200 56 C 258 56, 266 118, 322 118"
              fill="none"
              stroke={active.accent}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="10 12"
              className={styles.flowLineFast}
            />

            {/* Store Hub Pin (left) */}
            <g transform="translate(58, 132)">
              <circle r="20" fill={active.accent} opacity="0.16" className={styles.pulseSvg} />
              <circle r="11" fill="#0f172a" stroke={active.accent} strokeWidth="2.5" />
              <circle r="4" fill={active.accent} />
              <text x="0" y="28" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="700">
                HemantAC Hub
              </text>
            </g>

            {/* Customer Home Pin (right) */}
            <g transform="translate(322, 118)">
              <circle r="22" fill="#34d399" opacity="0.18" className={styles.pulseSvg} />
              <circle r="11" fill="#0f172a" stroke="#34d399" strokeWidth="2.5" />
              <circle r="4" fill="#34d399" />
              <text x="0" y="28" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="700">
                Your Doorstep
              </text>
            </g>

            {/* Moving Live Van Marker along SVG Path */}
            <g>
              <animateMotion
                dur={active.duration}
                repeatCount="indefinite"
                rotate="auto"
                path="M58 132 C 122 132, 134 56, 200 56 C 258 56, 266 118, 322 118"
              />
              <rect
                x="-14"
                y="-9"
                width="28"
                height="18"
                rx="6"
                fill={active.accent}
                stroke="#090d16"
                strokeWidth="2"
              />
              <circle cx="-7" cy="0" r="2.2" fill="#090d16" />
              <rect x="0" y="-4.5" width="9" height="9" rx="2" fill="#e0f2fe" />
            </g>
          </svg>
        </div>

        <div className={styles.copyBlock}>
          <span className={styles.copyEyebrow}>
            <MapPin size={12} /> Local Coverage Preview
          </span>
          <h3 className={styles.copyTitle}>{active.title}</h3>
          <p className={styles.copySub}>{active.subtitle}</p>

          <div className={styles.modeTabs} role="tablist" aria-label="Dispatch route modes">
            <button
              type="button"
              role="tab"
              aria-selected={route === 'ac'}
              className={`${styles.modeBtn} ${route === 'ac' ? styles.modeBtnActive : ''}`}
              onClick={() => setRoute('ac')}
            >
              <Wrench size={13} />
              <span>AC Technician</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={route === 'delivery'}
              className={`${styles.modeBtn} ${route === 'delivery' ? styles.modeBtnActive : ''}`}
              onClick={() => setRoute('delivery')}
            >
              <Truck size={13} />
              <span>Express Order</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
