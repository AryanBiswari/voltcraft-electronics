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
          <strong>{STORE_INFO.name}</strong> is a GST-registered appliance spare parts store and AC
          repair center based in {STORE_INFO.cityState}, serving customers since{' '}
          <strong>{STORE_INFO.foundedDate}</strong>. We deal in all air conditioner (AC) parts
          including refrigerant gas, copper pipes, and essential components, along with complete
          spare parts for washing machines and refrigerators.
        </p>
        <p>
          Alongside online ordering with local delivery across {STORE_INFO.serviceArea} and
          in-store pickup, our team provides reliable AC repair services backed by transparent
          order and repair tracking.
        </p>

        <div className={styles.highlightsGrid}>
          <div className={styles.highlightCard}>
            <h3>AC, Fridge &amp; Washing Machine Parts</h3>
            <p>
              Wide range of spare parts including AC gas, copper pipes, and components for
              refrigerators and washing machines.
            </p>
          </div>
          <div className={styles.highlightCard}>
            <h3>AC Repair Services</h3>
            <p>
              Dependable AC inspection and repair services with transparent communication from
              booking to completion.
            </p>
          </div>
          <div className={styles.highlightCard}>
            <h3>Local Delivery &amp; Pickup</h3>
            <p>
              Local delivery available in {STORE_INFO.serviceArea} with distance-based delivery
              charges, plus free in-store pickup.
            </p>
          </div>
          <div className={styles.highlightCard}>
            <h3>Secure Online Payments</h3>
            <p>
              Online prepaid payments are securely processed via {STORE_INFO.paymentPartner}. Cash
              on Delivery (COD) is currently unavailable.
            </p>
          </div>
        </div>
      </section>

      <section id="contact" className={styles.section}>
        <h2>Contact Us</h2>
        <p>
          Have a question about AC, refrigerator, or washing machine parts, an existing order, or
          an AC repair booking? Reach out using any of the channels below and our team will be
          happy to help.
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
              <div className={styles.contactLabel}>Phone / WhatsApp</div>
              <div className={styles.contactValue}>{STORE_INFO.phone}</div>
              <div className={styles.contactNote}>Calls &amp; WhatsApp support available</div>
            </div>
          </a>

          <div className={styles.contactCard}>
            <span className={styles.contactIcon} aria-hidden="true">
              <MapPin size={20} />
            </span>
            <div>
              <div className={styles.contactLabel}>Shop Address</div>
              <div className={styles.contactValue}>{STORE_INFO.address}</div>
              <div className={styles.contactNote}>Walk-in purchases, pickup &amp; repair desk</div>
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
