import { Link } from 'react-router-dom';
import { Clock, MapPin, Phone, Zap } from 'lucide-react';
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
              <span>VoltCraft Electronics</span>
            </div>
            <p className={styles.tagline}>
              Your trusted neighborhood store for genuine electronics, laptop &amp; PC upgrades,
              fast local delivery, and certified repair diagnostics.
            </p>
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
            </ul>
          </div>

          <div>
            <h3 className={styles.heading}>Repair Center</h3>
            <ul className={styles.linkList}>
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
            <h3 className={styles.heading}>Visit Our Shop</h3>
            <p className={styles.contactItem}>
              <MapPin size={16} aria-hidden="true" />
              <span>Shop 12, Central Market Road, New Delhi 110001</span>
            </p>
            <p className={styles.contactItem}>
              <Phone size={16} aria-hidden="true" />
              <span>+91 98765 00000</span>
            </p>
            <p className={styles.contactItem}>
              <Clock size={16} aria-hidden="true" />
              <span>Mon–Sat: 10:00 AM – 8:30 PM</span>
            </p>
          </div>
        </div>

        <div className={styles.bottom}>
          <span>&copy; {new Date().getFullYear()} VoltCraft Electronics. All rights reserved.</span>
          <span>Secure payments powered by Razorpay Payment Gateway</span>
        </div>
      </div>
    </footer>
  );
}
