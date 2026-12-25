import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { POLICY_LINKS, STORE_INFO } from '../../data/storeInfo';
import styles from '../../pages/PolicyPages.module.css';

interface PolicyLayoutProps {
  badge: string;
  title: string;
  subtitle: string;
  showLastUpdated?: boolean;
  children: ReactNode;
}

export function PolicyLayout({
  badge,
  title,
  subtitle,
  showLastUpdated = true,
  children,
}: PolicyLayoutProps) {
  return (
    <div>
      <section className={styles.hero}>
        <div className="container">
          <div className={styles.heroInner}>
            <span className={styles.badge}>{badge}</span>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.subtitle}>{subtitle}</p>
            {showLastUpdated && (
              <p className={styles.meta}>Last updated: {STORE_INFO.lastUpdated}</p>
            )}
          </div>
        </div>
      </section>

      <div className={styles.page}>
        <div className="container">
          <div className={styles.layoutGrid}>
            <aside className={styles.sidebar} aria-label="Company and policy pages">
              <p className={styles.sidebarTitle}>Company &amp; Policies</p>
              <ul className={styles.navList}>
                {POLICY_LINKS.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) =>
                        `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`
                      }
                    >
                      <span>{item.label}</span>
                      <ChevronRight size={14} aria-hidden="true" />
                    </NavLink>
                  </li>
                ))}
              </ul>

              <div className={styles.helpBox}>
                <strong>Need assistance?</strong>
                Reach our team at{' '}
                <a href={`mailto:${STORE_INFO.email}`} className={styles.helpLink}>
                  {STORE_INFO.email}
                </a>{' '}
                or call{' '}
                <a href={`tel:${STORE_INFO.phoneHref}`} className={styles.helpLink}>
                  {STORE_INFO.phone}
                </a>
                .
              </div>
            </aside>

            <article className={styles.card}>{children}</article>
          </div>
        </div>
      </div>
    </div>
  );
}
