import { PolicyLayout } from '../components/common/PolicyLayout';
import { STORE_INFO } from '../data/storeInfo';
import styles from './PolicyPages.module.css';

export function TermsPage() {
  return (
    <PolicyLayout
      badge="Legal"
      title="Terms & Conditions"
      subtitle={`Please read these terms carefully before using ${STORE_INFO.name} or placing an order.`}
    >
      <section className={styles.section}>
        <h2>1. Acceptance of Terms</h2>
        <p>
          By accessing this website, creating an account, purchasing products, or booking a repair
          service with <strong>{STORE_INFO.name}</strong>, you agree to be bound by these Terms
          &amp; Conditions and all applicable laws of India. If you do not agree with any part of
          these terms, please refrain from using our services.
        </p>
      </section>

      <section className={styles.section}>
        <h2>2. Products, Pricing &amp; Availability</h2>
        <ul className={styles.list}>
          <li>
            All prices are listed in Indian Rupees (INR / ₹) and are subject to change without
            prior notice. Applicable taxes are displayed during checkout where required.
          </li>
          <li>
            We strive to keep product descriptions, specifications, images, and stock levels
            accurate. However, minor packaging or manufacturer updates may occur.
          </li>
          <li>
            Orders are subject to availability. If an item goes out of stock after you place an
            order, we will contact you to offer an alternative or issue a full refund.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>3. Orders &amp; Payments</h2>
        <ul className={styles.list}>
          <li>
            An order is considered confirmed only after successful payment verification (for online
            orders) or confirmation by our store team.
          </li>
          <li>
            Online payments are securely processed via <strong>Razorpay</strong> (UPI, cards,
            net-banking, and supported wallets).
          </li>
          <li>
            We reserve the right to cancel any order suspected of fraudulent activity, pricing
            errors, or incomplete/invalid delivery information. Any amount charged for such a
            cancelled order will be refunded.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>4. Warranty &amp; Repair Services</h2>
        <ul className={styles.list}>
          <li>
            Brand-new sealed products carry their respective manufacturer warranties, which can be
            claimed with the original invoice at authorized service centers (or with our assistance
            where supported).
          </li>
          <li>
            For repair bookings, customers are advised to back up all important data before
            dropping off a device. {STORE_INFO.name} is not responsible for pre-existing data loss
            during diagnostics or hardware servicing.
          </li>
          <li>
            Repair quotes are shared after inspection. No chargeable repair work is performed
            without customer approval.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>5. User Accounts &amp; Acceptable Use</h2>
        <p>
          You are responsible for maintaining the confidentiality of your account login details
          and for all activity occurring under your account. You agree not to misuse the website,
          attempt unauthorized access, or submit false order or repair information.
        </p>
      </section>

      <section className={styles.section}>
        <h2>6. Limitation of Liability</h2>
        <p>
          To the maximum extent permitted by law, {STORE_INFO.name} shall not be liable for any
          indirect, incidental, or consequential damages arising from the use of our products,
          website, or delays beyond our reasonable control. Our total liability for any order is
          limited to the amount actually paid for that order.
        </p>
      </section>

      <section className={styles.section}>
        <h2>7. Governing Law &amp; Jurisdiction</h2>
        <p>
          These Terms &amp; Conditions are governed by the laws of India. Any disputes arising in
          connection with these terms shall be subject to the exclusive jurisdiction of the courts
          in <strong>{STORE_INFO.cityState}</strong>.
        </p>
        <p>
          For any questions regarding these terms, contact us at{' '}
          <a href={`mailto:${STORE_INFO.email}`} className={styles.helpLink}>
            {STORE_INFO.email}
          </a>{' '}
          or{' '}
          <a href={`tel:${STORE_INFO.phoneHref}`} className={styles.helpLink}>
            {STORE_INFO.phone}
          </a>
          .
        </p>
      </section>
    </PolicyLayout>
  );
}
