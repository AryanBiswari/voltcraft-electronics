import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Cable,
  Clock,
  Cpu,
  Fan,
  HardDrive,
  Headphones,
  Laptop,
  MapPin,
  MemoryStick,
  Monitor,
  Mouse,
  Package,
  Phone,
  ShieldCheck,
  Snowflake,
  Star,
  Truck,
  Wifi,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { LiveAcModel2D } from '../components/common/LiveAcModel2D';
import { LiveDispatchTracker2D } from '../components/common/LiveDispatchTracker2D';
import { LiveElectronicsShowcase2D } from '../components/common/LiveElectronicsShowcase2D';
import { STORE_INFO } from '../data/storeInfo';
import { fetchCategories } from '../lib/api';
import type { CategorySummary } from '../types/product';
import styles from './HomePage.module.css';

function getCategoryIcon(name: string) {
  const key = name.toLowerCase();
  if (key.includes('ac') || key.includes('air') || key.includes('cool') || key.includes('split') || key.includes('inverter'))
    return Snowflake;
  if (key.includes('fan') || key.includes('vent')) return Fan;
  if (key.includes('appliance') || key.includes('home')) return Wind;
  if (key.includes('ssd') || key.includes('storage') || key.includes('drive')) return HardDrive;
  if (key.includes('ram') || key.includes('memory')) return MemoryStick;
  if (key.includes('charg') || key.includes('power') || key.includes('adapter')) return Zap;
  if (key.includes('net') || key.includes('router') || key.includes('wifi')) return Wifi;
  if (key.includes('audio') || key.includes('head') || key.includes('ear') || key.includes('speak'))
    return Headphones;
  if (key.includes('cable') || key.includes('hub') || key.includes('usb')) return Cable;
  if (key.includes('mouse') || key.includes('key') || key.includes('periph')) return Mouse;
  if (key.includes('monitor') || key.includes('display') || key.includes('screen')) return Monitor;
  if (key.includes('laptop') || key.includes('pc') || key.includes('comp')) return Laptop;
  if (key.includes('cpu') || key.includes('part') || key.includes('component')) return Cpu;
  return Package;
}

const trustTicker = [
  'Same-Day AC Repair & Servicing',
  'Split, Window & Inverter AC Experts',
  'Foam-Jet Cleaning & Gas Refill',
  '100% Genuine Spare Parts',
  'Doorstep Pickup & Live Tracking',
  'Branded Electronics & Accessories',
  'Server-Verified UPI Payments',
];

export function HomePage() {
  const [categories, setCategories] = useState<CategorySummary[]>([]);

  const loadData = useCallback(async () => {
    try {
      const catsRes = await fetchCategories();
      setCategories(catsRes);
    } catch {
      // Categories section stays hidden if API is unavailable
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <>
      {/* Flagship Obsidian Hero — Image-Led Split */}
      <section className={styles.hero}>
        <div className={styles.heroGridPattern} aria-hidden="true" />
        <div className={styles.heroOrbOne} aria-hidden="true" />
        <div className={styles.heroOrbTwo} aria-hidden="true" />

        <div className="container">
          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <span className={styles.eyebrow}>
                <span className={styles.eyebrowDot} aria-hidden="true" />
                <span>AC Repair, Servicing &amp; Electronics Store</span>
              </span>

              <h1 className={styles.title}>
                Expert AC Repair.{' '}
                <span className={styles.titleGradient}>Genuine Electronics.</span>
              </h1>

              <p className={styles.subtitle}>
                Same-day split, window &amp; inverter AC servicing, gas refills, and repairs by
                certified technicians — plus genuine electronics, appliances, and accessories
                delivered to your door.
              </p>

              <div className={styles.ctaRow}>
                <Link to="/repair" className={styles.btnPrimary}>
                  <Wrench size={16} />
                  <span>Book AC Service</span>
                  <ArrowRight size={17} className={styles.btnArrow} />
                </Link>
                <Link to="/products" className={styles.btnSecondary}>
                  <Package size={16} />
                  <span>Shop Electronics</span>
                </Link>
              </div>

              <div className={styles.statsRow}>
                <div className={styles.statItem}>
                  <span className={styles.statValue}>
                    4.9 <Star size={14} className={styles.starIcon} fill="currentColor" />
                  </span>
                  <span className={styles.statLabel}>Local Rating</span>
                </div>
                <div className={styles.statDivider} aria-hidden="true" />
                <div className={styles.statItem}>
                  <span className={styles.statValue}>2,500+</span>
                  <span className={styles.statLabel}>ACs &amp; Devices Serviced</span>
                </div>
                <div className={styles.statDivider} aria-hidden="true" />
                <div className={styles.statItem}>
                  <span className={styles.statValue}>Same-Day</span>
                  <span className={styles.statLabel}>Technician Visit</span>
                </div>
              </div>
            </div>

            <div className={styles.heroVisual}>
              <img
                src="/images/hero-ac-electronics.jpg"
                alt="Certified HemantAC technician servicing a modern white split inverter AC unit with a digital clamp meter"
                className={styles.heroImage}
                loading="eager"
              />
              <div className={styles.heroImageOverlay} aria-hidden="true" />

              <span className={styles.heroChipTopLeft}>
                <span className={styles.liveDot} aria-hidden="true" />
                Store &amp; Service Open
              </span>

              <span className={styles.heroChipTopRight}>
                <Snowflake size={12} aria-hidden="true" />
                90-Min Avg. Dispatch
              </span>

              <div className={styles.heroVisualFooter}>
                <Link to="/track-repair" className={styles.visualFooterLink}>
                  <span className={styles.visualFooterText}>
                    <Wrench size={14} className={styles.visualFooterIcon} aria-hidden="true" />
                    <span>Have a service ticket? Track repair live</span>
                  </span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          <div className={styles.trustStrip}>
            <div className={styles.trustItem}>
              <span className={styles.highlightIconWrapCyan} aria-hidden="true">
                <Wrench size={18} />
              </span>
              <div>
                <h2 className={styles.highlightTitle}>Doorstep AC Service</h2>
                <p className={styles.highlightText}>
                  Split, window &amp; inverter units fixed on-site
                </p>
              </div>
            </div>

            <div className={styles.trustItem}>
              <span className={styles.highlightIconWrap} aria-hidden="true">
                <Truck size={18} />
              </span>
              <div>
                <h2 className={styles.highlightTitle}>Same-Day Delivery</h2>
                <p className={styles.highlightText}>
                  Free local delivery on electronics over ₹999
                </p>
              </div>
            </div>

            <div className={styles.trustItem}>
              <span className={styles.highlightIconWrapIndigo} aria-hidden="true">
                <ShieldCheck size={18} />
              </span>
              <div>
                <h2 className={styles.highlightTitle}>Genuine Warranty</h2>
                <p className={styles.highlightText}>
                  Original spare parts &amp; sealed branded products
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capability Marquee */}
      <div className={styles.tickerWrap} aria-hidden="true">
        <div className={styles.tickerTrack}>
          {[...trustTicker, ...trustTicker].map((item, idx) => (
            <span key={`${item}-${idx}`} className={styles.tickerItem}>
              <Zap size={13} className={styles.tickerIcon} />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Categories Bento */}
      {categories.length > 0 && (
        <section className={styles.sectionAlt}>
          <div className="container">
            <div className={styles.sectionHeader}>
              <div>
                <span className={styles.sectionEyebrow}>Categories</span>
                <h2 className={styles.sectionTitle}>Shop by Category</h2>
                <p className={styles.sectionSub}>
                  Explore our curated in-store hardware and accessories
                </p>
              </div>
              <Link to="/products" className={styles.viewAllLink}>
                <span>View full catalog</span>
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className={styles.categoryGrid}>
              {categories.map((cat, idx) => {
                const Icon = getCategoryIcon(cat.name);
                return (
                  <Link
                    key={cat.name}
                    to={`/products?category=${encodeURIComponent(cat.name)}`}
                    className={`${styles.categoryCard} reveal`}
                    style={{ '--reveal-delay': `${Math.min(idx * 55, 330)}ms` } as CSSProperties}
                  >
                    <div className={styles.categoryTop}>
                      <span className={styles.categoryIconWrap} aria-hidden="true">
                        <Icon size={20} strokeWidth={2.1} />
                      </span>
                      <ArrowUpRight size={16} className={styles.categoryArrow} aria-hidden="true" />
                    </div>
                    <span className={styles.categoryName}>{cat.name}</span>
                    <span className={styles.categoryCount}>
                      {cat.count} {cat.count === 1 ? 'product' : 'products'}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Interactive 2D Electronics Showcase */}
      <section className={styles.section}>
        <div className="container">
          <div className="reveal">
            <LiveElectronicsShowcase2D />
          </div>
        </div>
      </section>

      {/* Dark Flagship Repair Banner with Interactive 2D AC Model */}
      <section className={styles.section}>
        <div className="container">
          <div className={`${styles.repairBanner} reveal`}>
            <div className={styles.repairGlow} aria-hidden="true" />
            <div className={styles.repairContent}>
              <span className={styles.repairBadge}>
                <Snowflake size={13} />
                Certified AC &amp; Electronics Service
              </span>
              <h2 className={styles.repairTitle}>AC Not Cooling or Acting Up?</h2>
              <p className={styles.repairText}>
                Book a certified technician for doorstep AC inspection, foam-jet cleaning, gas
                refilling, or PCB repair — with instant ticket IDs, live updates, and transparent
                pricing. We also service everyday electronics.
              </p>

              <div className={styles.repairSteps}>
                <div className={styles.repairStep}>
                  <span className={styles.stepNum}>01</span>
                  <span>Book Slot</span>
                </div>
                <div className={styles.repairStep}>
                  <span className={styles.stepNum}>02</span>
                  <span>Doorstep Diagnosis</span>
                </div>
                <div className={styles.repairStep}>
                  <span className={styles.stepNum}>03</span>
                  <span>Cool &amp; Warranty-Backed</span>
                </div>
              </div>

              <div className={styles.repairActions}>
                <Link to="/repair" className={styles.btnPrimary}>
                  <Wrench size={16} />
                  <span>Book AC Service</span>
                  <ArrowRight size={16} className={styles.btnArrow} />
                </Link>
                <Link to="/track-repair" className={styles.btnOutlineDark}>
                  Track Ticket
                </Link>
              </div>
            </div>

            <div className={styles.repairModelWrap}>
              <LiveAcModel2D />
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 2D Live Dispatch Tracker + Shop Info Bento */}
      <section className={styles.sectionAlt}>
        <div className="container">
          <div className="reveal" style={{ marginBottom: 'var(--space-8)' }}>
            <LiveDispatchTracker2D />
          </div>

          <div className={styles.shopInfoGrid}>
            <div className={`${styles.infoCard} reveal`} style={{ '--reveal-delay': '0ms' } as CSSProperties}>
              <span className={styles.infoIcon} aria-hidden="true">
                <MapPin size={22} />
              </span>
              <div>
                <h3 className={styles.infoTitle}>Visit Our Store</h3>
                <p className={styles.infoText}>{STORE_INFO.address}</p>
              </div>
            </div>

            <div className={`${styles.infoCard} reveal`} style={{ '--reveal-delay': '90ms' } as CSSProperties}>
              <span className={styles.infoIcon} aria-hidden="true">
                <Phone size={22} />
              </span>
              <div>
                <h3 className={styles.infoTitle}>Call for Enquiries</h3>
                <p className={styles.infoText}>
                  <a href={`tel:${STORE_INFO.phoneHref}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                    {STORE_INFO.phone}
                  </a>{' '}
                  (Sales &amp; Repair Desk)
                </p>
              </div>
            </div>

            <div className={`${styles.infoCard} reveal`} style={{ '--reveal-delay': '180ms' } as CSSProperties}>
              <span className={styles.infoIcon} aria-hidden="true">
                <Clock size={22} />
              </span>
              <div>
                <h3 className={styles.infoTitle}>Opening Hours</h3>
                <p className={styles.infoText}>
                  {STORE_INFO.hours} · {STORE_INFO.closedDay}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
