import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Cable,
  Clock,
  Cpu,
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
  Sparkles,
  Star,
  Truck,
  Wifi,
  Wrench,
  Zap,
} from 'lucide-react';
import { ProductGridSkeleton } from '../components/common/Skeleton';
import { EmptyState, ErrorState } from '../components/common/StateViews';
import { ProductCard } from '../components/products/ProductCard';
import { useWishlist } from '../context/WishlistContext';
import { fetchCategories, fetchProducts } from '../lib/api';
import type { CategorySummary, Product } from '../types/product';
import styles from './HomePage.module.css';

function getCategoryIcon(name: string) {
  const key = name.toLowerCase();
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
  'Same-Day Local Delivery',
  '100% Genuine Brand Warranty',
  'Doorstep Repair Pickup',
  'Live Ticket Tracking',
  'Certified Hardware Technicians',
  'Fast SSD & RAM Upgrades',
  'Server-Verified UPI Payments',
];

export function HomePage() {
  const { recent } = useWishlist();
  const [featured, setFeatured] = useState<Product[]>([]);
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [productsRes, catsRes] = await Promise.all([
        fetchProducts({ featured: true, limit: 6, sort: 'featured' }),
        fetchCategories(),
      ]);
      setFeatured(productsRes.data);
      setCategories(catsRes);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load storefront data. Please verify the backend API is running.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <>
      {/* Flagship Obsidian Hero */}
      <section className={styles.hero}>
        <div className={styles.heroGridPattern} aria-hidden="true" />
        <div className={styles.heroOrbOne} aria-hidden="true" />
        <div className={styles.heroOrbTwo} aria-hidden="true" />

        <div className={`container ${styles.heroInner}`}>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>
              <span className={styles.eyebrowDot} aria-hidden="true" />
              <span>Local Electronics &amp; Certified Repair Hub</span>
            </span>

            <h1 className={styles.title}>
              Next-Gen Electronics.{' '}
              <span className={styles.titleGradient}>Certified Repairs.</span>
            </h1>

            <p className={styles.subtitle}>
              Upgrade your setup with genuine SSDs, RAM, fast chargers, networking gear, and
              peripherals delivered same-day — or book a doorstep repair pickup in under 60 seconds.
            </p>

            <div className={styles.ctaRow}>
              <Link to="/products" className={styles.btnPrimary}>
                <span>Explore Catalog</span>
                <ArrowRight size={17} className={styles.btnArrow} />
              </Link>
              <Link to="/repair" className={styles.btnSecondary}>
                <Wrench size={16} />
                <span>Book a Repair</span>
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
                <span className={styles.statLabel}>Devices Repaired</span>
              </div>
              <div className={styles.statDivider} aria-hidden="true" />
              <div className={styles.statItem}>
                <span className={styles.statValue}>Same-Day</span>
                <span className={styles.statLabel}>Local Dispatch</span>
              </div>
            </div>
          </div>

          <div className={styles.heroPanel}>
            <div className={styles.panelHeader}>
              <span className={styles.panelBadge}>
                <Sparkles size={13} />
                Why VoltCraft
              </span>
              <span className={styles.panelLive}>
                <span className={styles.liveDot} aria-hidden="true" />
                Store Open
              </span>
            </div>

            <div className={styles.heroHighlights}>
              <div className={styles.highlightItem}>
                <span className={styles.highlightIconWrap} aria-hidden="true">
                  <Truck size={20} />
                </span>
                <div>
                  <h2 className={styles.highlightTitle}>Same-Day Local Delivery</h2>
                  <p className={styles.highlightText}>
                    Free doorstep delivery across eligible pincodes on orders above ₹999.
                  </p>
                </div>
              </div>

              <div className={styles.highlightItem}>
                <span className={styles.highlightIconWrapCyan} aria-hidden="true">
                  <Wrench size={20} />
                </span>
                <div>
                  <h2 className={styles.highlightTitle}>Live Repair Tracking</h2>
                  <p className={styles.highlightText}>
                    Instant ticket IDs with real-time diagnosis notes and cost estimates.
                  </p>
                </div>
              </div>

              <div className={styles.highlightItem}>
                <span className={styles.highlightIconWrapIndigo} aria-hidden="true">
                  <ShieldCheck size={20} />
                </span>
                <div>
                  <h2 className={styles.highlightTitle}>100% Genuine Warranty</h2>
                  <p className={styles.highlightText}>
                    Authentic sealed parts with secure, server-verified online payments.
                  </p>
                </div>
              </div>
            </div>

            <Link to="/track-repair" className={styles.panelFooterLink}>
              <span>Already have a repair ticket? Track live status</span>
              <ArrowUpRight size={15} />
            </Link>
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

      {/* Featured Products */}
      <section className={styles.section}>
        <div className="container">
          <div className={styles.sectionHeader}>
            <div>
              <span className={styles.sectionEyebrow}>Trending Now</span>
              <h2 className={styles.sectionTitle}>Featured Products</h2>
              <p className={styles.sectionSub}>
                Hand-picked upgrades, top sellers &amp; everyday essentials
              </p>
            </div>
            <Link to="/products" className={styles.viewAllLink}>
              <span>Browse all products</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <ProductGridSkeleton count={6} />
          ) : error ? (
            <ErrorState
              title="Could not load products"
              message={error}
              onRetry={() => void loadData()}
            />
          ) : featured.length === 0 ? (
            <EmptyState
              title="No featured products yet"
              message="Check back soon or browse the complete catalog."
            />
          ) : (
            <div className={styles.productGrid}>
              {featured.map((product, idx) => (
                <div
                  key={product.id}
                  className="reveal"
                  style={{ '--reveal-delay': `${Math.min(idx * 65, 360)}ms` } as CSSProperties}
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recently Viewed Products */}
      {recent.length > 0 && (
        <section className={styles.sectionAlt}>
          <div className="container">
            <div className={styles.sectionHeader}>
              <div>
                <span className={styles.sectionEyebrow}>Pick up where you left off</span>
                <h2 className={styles.sectionTitle}>Recently Viewed</h2>
              </div>
              <Link to="/products" className={styles.viewAllLink}>
                <span>Explore more</span>
                <ArrowRight size={15} />
              </Link>
            </div>
            <div className={styles.productGrid}>
              {recent.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Dark Flagship Repair Banner */}
      <section className={styles.section}>
        <div className="container">
          <div className={`${styles.repairBanner} reveal`}>
            <div className={styles.repairGlow} aria-hidden="true" />
            <div className={styles.repairContent}>
              <span className={styles.repairBadge}>
                <Wrench size={13} />
                Certified Service Center
              </span>
              <h2 className={styles.repairTitle}>Laptop or Phone Acting Up?</h2>
              <p className={styles.repairText}>
                Book a quick repair online — choose doorstep pickup or shop drop-off, receive an
                instant ticket ID, and track technician notes and cost estimates live.
              </p>

              <div className={styles.repairSteps}>
                <div className={styles.repairStep}>
                  <span className={styles.stepNum}>01</span>
                  <span>Book Online</span>
                </div>
                <div className={styles.repairStep}>
                  <span className={styles.stepNum}>02</span>
                  <span>Live Diagnosis</span>
                </div>
                <div className={styles.repairStep}>
                  <span className={styles.stepNum}>03</span>
                  <span>Fast Delivery</span>
                </div>
              </div>
            </div>

            <div className={styles.repairActions}>
              <Link to="/repair" className={styles.btnPrimary}>
                <span>Book a Repair</span>
                <ArrowRight size={16} className={styles.btnArrow} />
              </Link>
              <Link to="/track-repair" className={styles.btnOutlineDark}>
                Track Ticket
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Shop Info Bento */}
      <section className={styles.sectionAlt}>
        <div className="container">
          <div className={styles.shopInfoGrid}>
            <div className={`${styles.infoCard} reveal`} style={{ '--reveal-delay': '0ms' } as CSSProperties}>
              <span className={styles.infoIcon} aria-hidden="true">
                <MapPin size={22} />
              </span>
              <div>
                <h3 className={styles.infoTitle}>Visit Our Store</h3>
                <p className={styles.infoText}>Shop 12, Central Market Road, New Delhi 110001</p>
              </div>
            </div>

            <div className={`${styles.infoCard} reveal`} style={{ '--reveal-delay': '90ms' } as CSSProperties}>
              <span className={styles.infoIcon} aria-hidden="true">
                <Phone size={22} />
              </span>
              <div>
                <h3 className={styles.infoTitle}>Call for Enquiries</h3>
                <p className={styles.infoText}>+91 98765 00000 (Sales &amp; Repair Desk)</p>
              </div>
            </div>

            <div className={`${styles.infoCard} reveal`} style={{ '--reveal-delay': '180ms' } as CSSProperties}>
              <span className={styles.infoIcon} aria-hidden="true">
                <Clock size={22} />
              </span>
              <div>
                <h3 className={styles.infoTitle}>Opening Hours</h3>
                <p className={styles.infoText}>Mon–Sat: 10:00 AM – 8:30 PM · Sun: Closed</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
