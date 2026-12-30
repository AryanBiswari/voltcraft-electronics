import { PolicyLayout } from '../components/common/PolicyLayout';
import { STORE_INFO } from '../data/storeInfo';
import styles from './PolicyPages.module.css';

export function RefundPolicyPage() {
  return (
    <PolicyLayout
      badge="Policy"
      title="Refund, Cancellation & Return Policy"
      subtitle="Clear guidelines for order cancellations, returns, unboxing verification, and our no-refund policy."
    >
      <section className={styles.section}>
        <h2>1. Order Cancellation Policy</h2>
        <ul className={styles.list}>
          <li>
            You may request to cancel an order <strong>before it is dispatched</strong> or packed
            for delivery by emailing{' '}
            <a href={`mailto:${STORE_INFO.email}`} className={styles.helpLink}>
              {STORE_INFO.email}
            </a>{' '}
            or calling / messaging us on WhatsApp at{' '}
            <a href={`tel:${STORE_INFO.phoneHref}`} className={styles.helpLink}>
              {STORE_INFO.phone}
            </a>{' '}
            with your Order ID.
          </li>
          <li>
            Once an order has been dispatched for delivery, it cannot be cancelled.
          </li>
          <li>
            If an order is cancelled by us due to stock unavailability or payment/verification
            issues, the charged amount will be reversed to the original payment method via{' '}
            <strong>{STORE_INFO.paymentPartner}</strong>.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>2. No-Refund Policy</h2>
        <p>
          Please note that <strong>{STORE_INFO.name}</strong> follows a{' '}
          <strong>No-Refund Policy</strong> on delivered orders. Please carefully verify product
          compatibility, specifications, and quantity before placing your order.
        </p>
        <div className={styles.callout}>
          <strong>Mandatory Unboxing Video:</strong> To report any damaged, defective, missing, or
          wrong item, recording a clear, continuous <strong>unboxing video</strong> from the sealed
          package is <strong>mandatory</strong>. Claims must be reported within{' '}
          <strong>24 hours of delivery</strong>.
        </div>
      </section>

      <section className={styles.section}>
        <h2>3. Return / Issue Reporting Eligibility</h2>
        <p>
          If you receive a damaged, defective, or wrong item, contact us within{' '}
          <strong>24 hours of delivery</strong> with your Order ID and the mandatory unboxing
          video.
        </p>
        <ul className={styles.list}>
          <li>
            The item must be unused, in its original condition, with all original packaging,
            accessories, labels, and invoice intact.
          </li>
          <li>
            <strong>Return Method:</strong> For approved return/exchange requests, customers can
            choose either <strong>in-store drop-off</strong> at {STORE_INFO.shortAddress} or{' '}
            <strong>local pickup</strong> (within our service area).
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>4. Failed Online Payments</h2>
        <p>
          All online payments are processed via <strong>{STORE_INFO.paymentPartner}</strong>. If
          an amount is debited from your bank account/UPI for a failed or unconfirmed transaction,
          it is automatically reversed by your bank / {STORE_INFO.paymentPartner} to the original
          payment source as per standard banking timelines.
        </p>
      </section>

      <section className={styles.section}>
        <h2>5. AC Repair Service Cancellations</h2>
        <p>
          AC repair bookings can be cancelled before repair work begins. No chargeable repair work
          is carried out without prior customer approval after inspection.
        </p>
      </section>

      <section className={styles.section}>
        <h2>6. How to Report an Issue</h2>
        <p>
          Email us at{' '}
          <a href={`mailto:${STORE_INFO.email}`} className={styles.helpLink}>
            {STORE_INFO.email}
          </a>{' '}
          or call / WhatsApp{' '}
          <a href={`tel:${STORE_INFO.phoneHref}`} className={styles.helpLink}>
            {STORE_INFO.phone}
          </a>{' '}
          within <strong>24 hours of delivery</strong> with your <strong>Order ID</strong>, issue
          details, and the <strong>unboxing video</strong>. You may also visit{' '}
          {STORE_INFO.address} ({STORE_INFO.closedDay}).
        </p>
      </section>
    </PolicyLayout>
  );
}
