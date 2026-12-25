import { PolicyLayout } from '../components/common/PolicyLayout';
import { STORE_INFO } from '../data/storeInfo';
import styles from './PolicyPages.module.css';

export function RefundPolicyPage() {
  return (
    <PolicyLayout
      badge="Policy"
      title="Refund, Cancellation & Return Policy"
      subtitle="Clear guidelines for order cancellations, returns, replacements, and refund timelines."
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
            or calling{' '}
            <a href={`tel:${STORE_INFO.phoneHref}`} className={styles.helpLink}>
              {STORE_INFO.phone}
            </a>{' '}
            with your Order ID.
          </li>
          <li>
            Once an order has been shipped or handed over to our delivery partner, it cannot be
            cancelled and will instead follow the return/replacement policy below.
          </li>
          <li>
            If an order is cancelled by us due to stock unavailability or verification issues, a
            100% refund is initiated automatically to the original payment method.
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>2. Return &amp; Replacement Eligibility</h2>
        <p>
          We accept return or replacement requests within <strong>7 days of delivery</strong> under
          the following conditions:
        </p>
        <ul className={styles.list}>
          <li>The product arrived damaged, defective, or dead on arrival (DOA).</li>
          <li>You received the wrong item, variant, or an incomplete package.</li>
          <li>
            The item is unused, in its original condition, with all manufacturer seals, packaging,
            manuals, accessories, and the original invoice intact.
          </li>
        </ul>
        <div className={styles.callout}>
          <strong>Tip for Transit Damage:</strong> Please record a quick unboxing video when
          opening high-value electronics shipments. Sharing clear photos or video helps us approve
          damaged or wrong-item replacements quickly.
        </div>
      </section>

      <section className={styles.section}>
        <h2>3. Non-Returnable Items</h2>
        <p>The following items are generally not eligible for return unless defective on arrival:</p>
        <ul className={styles.list}>
          <li>Software licenses, digital codes, or activated products.</li>
          <li>
            Components damaged due to improper installation, physical impact, liquid exposure, or
            voltage surge after delivery.
          </li>
          <li>Opened consumables such as thermal paste, adhesives, or screen protectors.</li>
          <li>Items missing original serial number stickers, packaging, or included accessories.</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>4. Refund Processing Timeline</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Resolution</th>
                <th>Expected Timeline</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Pre-dispatch Cancellation</td>
                <td>Full refund to original payment method</td>
                <td>5–7 business days</td>
              </tr>
              <tr>
                <td>Approved Return / Refund</td>
                <td>Refund initiated after quality check</td>
                <td>5–7 business days after receipt</td>
              </tr>
              <tr>
                <td>Defective / Wrong Item</td>
                <td>Free replacement or full refund</td>
                <td>Dispatched within 1–3 business days</td>
              </tr>
              <tr>
                <td>Failed Payment (Amount Debited)</td>
                <td>Auto-reversal by bank / Razorpay</td>
                <td>3–7 business days</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          All approved online refunds are credited strictly back to the{' '}
          <strong>original payment source</strong> (UPI, credit/debit card, net-banking, or
          wallet) via Razorpay. Bank processing times may vary slightly depending on your issuer.
        </p>
      </section>

      <section className={styles.section}>
        <h2>5. Repair Service Cancellations &amp; Refunds</h2>
        <p>
          Repair bookings can be cancelled before repair work begins. Diagnostic inspection fees
          (if applicable and disclosed upfront) are non-refundable once inspection has been
          completed. If a repaired device shows the same reported issue within the stated service
          warranty window, bring it back to our shop with your Repair Ticket ID for re-inspection
          at no extra labor charge.
        </p>
      </section>

      <section className={styles.section}>
        <h2>6. How to Initiate a Return or Refund</h2>
        <p>
          Email us at{' '}
          <a href={`mailto:${STORE_INFO.email}`} className={styles.helpLink}>
            {STORE_INFO.email}
          </a>{' '}
          or call{' '}
          <a href={`tel:${STORE_INFO.phoneHref}`} className={styles.helpLink}>
            {STORE_INFO.phone}
          </a>{' '}
          with your <strong>Order ID</strong>, reason for return, and supporting photos/video (if
          damaged). Returns can also be dropped off directly at {STORE_INFO.address} during{' '}
          {STORE_INFO.hours}.
        </p>
      </section>
    </PolicyLayout>
  );
}
