import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { PolicyLayout } from '../components/common/PolicyLayout';
import { STORE_INFO } from '../data/storeInfo';
import styles from './PolicyPages.module.css';

export function AboutContactPage() {
  return (
    <PolicyLayout
      badge="About & Contact"
      title="About Us & Contact Us"
      subtitle={`Get to know ${STORE_INFO.name} and reach our sales, order support, or repair desk directly.`}
      showLastUpdated={false}
    >
      <section className={styles.section}>
        <h2>Who We Are</h2>
        <p>
          <strong>{STORE_INFO.name}</strong> is a neighborhood electronics retail store and
          certified repair center based in {STORE_INFO.cityState}. We supply genuine computer
          components, laptop upgrades, audio gear, cables, chargers, networking hardware, and
          everyday tech accessories at transparent prices.
        </p>
        <p>
          Alongside online ordering with fast local delivery and in-store pickup, our in-house
          technicians provide reliable diagnostics and repair services for laptops, desktops,
          monitors, and accessories—backed by real-time order and repair tracking.
        </p>

        <div className={styles.highlightsGrid}>
          <div className={styles.highlightCard}>
            <h3>100% Genuine Products</h3>
            <p>
              Every item is sourced through authorized distributors and includes applicable
              manufacturer warranty support.
            </p>
          </div>
          <div className={styles.highlightCard}>
            <h3>Certified Repair Desk</h3>
            <p>
              Structured diagnostics, upfront repair estimates, and transparent status updates
              from check-in to pickup.
            </p>
          </div>
          <div className={styles.highlightCard}>
            <h3>Fast Local Delivery</h3>
            <p>
              Same-day local dispatch on eligible orders, with free delivery on orders above ₹
              {STORE_INFO.freeDeliveryThreshold}.
            </p>
          </div>
          <div className={styles.highlightCard}>
            <h3>Secure Online Payments</h3>
            <p>
              All online transactions are encrypted and securely processed via Razorpay Payment
              Gateway.
            </p>
          </div>
        </div>
      </section>

      <section id="contact" className={styles.section}>
        <h2>Contact Us</h2>
        <p>
          Have a question about an order, product compatibility, bulk pricing, warranty claim, or a
          repair ticket? Reach out using any of the channels below and our team will be happy to
          help.
        </p>

        <div className={styles.contactGrid}>
          <a href={`mailto:${STORE_INFO.email}`} className={styles.contactCard}>
            <span className={styles.contactIcon} aria-hidden="true">
              <Mail size={20} />
            </span>
            <div>
              <div className={styles.contactLabel}>Email Support</div>
              <div className={styles.contactValue}>{STORE_INFO.email}</div>
              <div className={styles.contactNote}>Typical response within 1 business day</div>
            </div>
          </a>

          <a href={`tel:${STORE_INFO.phoneHref}`} className={styles.contactCard}>
            <span className={styles.contactIcon} aria-hidden="true">
              <Phone size={20} />
            </span>
            <div>
              <div className={styles.contactLabel}>Phone / Helpdesk</div>
              <div className={styles.contactValue}>{STORE_INFO.phone}</div>
              <div className={styles.contactNote}>Available during store working hours</div>
            </div>
          </a>

          <div className={styles.contactCard}>
            <span className={styles.contactIcon} aria-hidden="true">
              <MapPin size={20} />
            </span>
            <div>
              <div className={styles.contactLabel}>Shop Address</div>
              <div className={styles.contactValue}>{STORE_INFO.address}</div>
              <div className={styles.contactNote}>Walk-in purchases, pickup &amp; repair drop-off</div>
            </div>
          </div>

          <div className={styles.contactCard}>
            <span className={styles.contactIcon} aria-hidden="true">
              <Clock size={20} />
            </span>
            <div>
              <div className={styles.contactLabel}>Business Hours</div>
              <div className={styles.contactValue}>{STORE_INFO.hours}</div>
              <div className={styles.contactNote}>{STORE_INFO.closedDay}</div>
            </div>
          </div>
        </div>

        <div className={styles.callout}>
          For faster assistance with an existing purchase or repair booking, please include your{' '}
          <strong>Order ID</strong> or <strong>Repair Ticket ID</strong> when emailing or calling
          us.
        </div>
      </section>
    </PolicyLayout>
  );
}
