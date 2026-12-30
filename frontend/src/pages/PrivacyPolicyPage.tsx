import { PolicyLayout } from '../components/common/PolicyLayout';
import { STORE_INFO } from '../data/storeInfo';
import styles from './PolicyPages.module.css';

export function PrivacyPolicyPage() {
  return (
    <PolicyLayout
      badge="Legal"
      title="Privacy Policy"
      subtitle={`How ${STORE_INFO.name} collects, uses, stores, and protects your personal information.`}
    >
      <section className={styles.section}>
        <h2>1. Overview</h2>
        <p>
          {STORE_INFO.name} respects your privacy and is committed to protecting the personal data
          you share when browsing our store, placing an order, or booking a repair service. This
          Privacy Policy explains what information we collect, why we collect it, and how it is
          safeguarded.
        </p>
      </section>

      <section className={styles.section}>
        <h2>2. Information We Collect</h2>
        <ul className={styles.list}>
          <li>
            <strong>Contact &amp; Account Details:</strong> Full name, email address, phone
            number, and account login credentials when you register or place an order.
          </li>
          <li>
            <strong>Order &amp; Delivery Details:</strong> Shipping address, billing details,
            purchased products, and order communication preferences.
          </li>
          <li>
            <strong>Repair Service Details:</strong> Device type, brand/model, issue description,
            and service ticket updates you submit through our repair booking form.
          </li>
          <li>
            <strong>Payment Metadata:</strong> Payment status, transaction reference IDs, and
            order amounts returned by our payment gateway. We do <strong>not</strong> store your
            full card number, CVV, UPI PIN, or net-banking credentials on our servers.
          </li>
          <li>
            <strong>Technical &amp; Usage Data:</strong> Browser type, device information, and
            basic local storage data used to keep your shopping cart, wishlist, and session working
            smoothly.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>3. How We Use Your Information</h2>
        <ul className={styles.list}>
          <li>To process, confirm, pack, ship, or prepare your orders for in-store pickup.</li>
          <li>To manage repair bookings, share diagnostic estimates, and update ticket status.</li>
          <li>To send order confirmations, invoices, delivery notifications, and support replies.</li>
          <li>To prevent fraud, unauthorized transactions, and abuse of our platform.</li>
          <li>To comply with applicable tax, accounting, and legal requirements in India.</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>4. Payment Processing &amp; Third Parties</h2>
        <p>
          Online payments are processed securely by <strong>{STORE_INFO.paymentPartner}</strong>,
          which uses industry-standard encryption and PCI-DSS compliant infrastructure. We only
          share the minimum information required with trusted partners such as payment processors,
          local delivery personnel, and email/SMS service providers to fulfill your request.
        </p>
        <p>
          We do <strong>not</strong> sell, rent, or trade your personal information to third-party
          marketers.
        </p>
      </section>

      <section className={styles.section}>
        <h2>5. Data Security &amp; Retention</h2>
        <p>
          We use appropriate technical and organizational safeguards—including HTTPS encryption,
          hashed passwords, and restricted administrative access—to protect your data. We retain
          order and invoice records only for as long as needed to fulfill services, honor warranty
          or return requests, and satisfy legal obligations.
        </p>
      </section>

      <section className={styles.section}>
        <h2>6. Cookies &amp; Local Storage</h2>
        <p>
          Our website uses essential browser storage and cookies to remember your cart items,
          wishlist, recently viewed products, and login session. Disabling storage in your browser
          may affect checkout and account functionality.
        </p>
      </section>

      <section className={styles.section}>
        <h2>7. Your Rights &amp; Contact</h2>
        <p>
          You may request access to, correction of, or deletion of your account information
          (subject to mandatory invoice/legal retention) by contacting us at{' '}
          <a href={`mailto:${STORE_INFO.email}`} className={styles.helpLink}>
            {STORE_INFO.email}
          </a>{' '}
          or calling{' '}
          <a href={`tel:${STORE_INFO.phoneHref}`} className={styles.helpLink}>
            {STORE_INFO.phone}
          </a>
          .
        </p>
        <p>
          <strong>Address:</strong> {STORE_INFO.address}
        </p>
      </section>
    </PolicyLayout>
  );
}
