import { Link } from 'react-router-dom';
import { Clock, Mail, MapPin, Phone, Zap } from 'lucide-react';
import { POLICY_LINKS, STORE_INFO } from '../../data/storeInfo';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.grid}>
          <div>
            <div className={styles.brandRow}>
              <span className={styles.brandBadge} aria-hidden="true">
                <Zap size={18} strokeWidth={2.5} />
              </span>
              <span>{STORE_INFO.name}</span>
            </div>
            <p className={styles.tagline}>{STORE_INFO.tagline}</p>
          </div>

          <div>
            <h3 className={styles.heading}>Storefront</h3>
            <ul className={styles.linkList}>
              <li>
                <Link to="/products" className={styles.link}>
                  Browse Catalog
                </Link>
              </li>
              <li>
                <Link to="/cart" className={styles.link}>
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link to="/track-order" className={styles.link}>
                  Track an Order
                </Link>
              </li>
              <li>
                <Link to="/repair" className={styles.link}>
                  Book a Repair
                </Link>
              </li>
              <li>
                <Link to="/track-repair" className={styles.link}>
                  Repair Status Lookup
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className={styles.heading}>Policies &amp; Info</h3>
            <ul className={styles.linkList}>
              {POLICY_LINKS.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className={styles.link}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className={styles.heading}>Visit Our Shop</h3>
            <p className={styles.contactItem}>
              <MapPin size={16} aria-hidden="true" />
              <span>{STORE_INFO.shortAddress}</span>
            </p>
            <p className={styles.contactItem}>
              <Phone size={16} aria-hidden="true" />
              <a href={`tel:${STORE_INFO.phoneHref}`} className={styles.contactLink}>
                {STORE_INFO.phone}
              </a>
            </p>
            <p className={styles.contactItem}>
              <Mail size={16} aria-hidden="true" />
              <a href={`mailto:${STORE_INFO.email}`} className={styles.contactLink}>
                {STORE_INFO.email}
              </a>
            </p>
            <p className={styles.contactItem}>
              <Clock size={16} aria-hidden="true" />
              <span>{STORE_INFO.hours}</span>
            </p>
          </div>
        </div>

        <div className={styles.bottom}>
          <span>
            &copy; {new Date().getFullYear()} {STORE_INFO.name}. All rights reserved.
          </span>
          <span>Secure payments powered by Razorpay Payment Gateway</span>
        </div>
      </div>
    </footer>
  );
}
