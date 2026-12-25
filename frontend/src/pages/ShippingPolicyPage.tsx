import { PolicyLayout } from '../components/common/PolicyLayout';
import { STORE_INFO } from '../data/storeInfo';
import styles from './PolicyPages.module.css';

export function ShippingPolicyPage() {
  return (
    <PolicyLayout
      badge="Policy"
      title="Shipping & Delivery Policy"
      subtitle="Everything you need to know about order dispatch times, local delivery, pickup, and shipping charges."
    >
      <section className={styles.section}>
        <h2>1. Order Processing &amp; Dispatch</h2>
        <p>
          Orders placed on <strong>{STORE_INFO.name}</strong> are typically processed and packed
          within <strong>24 hours</strong> (excluding Sundays and public holidays). Orders
          confirmed before <strong>4:00 PM IST</strong> on working days are eligible for same-day
          local dispatch where available.
        </p>
      </section>

      <section className={styles.section}>
        <h2>2. Delivery Options &amp; Estimated Timelines</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Delivery Method</th>
                <th>Estimated Timeline</th>
                <th>Shipping Charges</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Same-Day Local Delivery</td>
                <td>Same day / next business day</td>
                <td>
                  Free on orders above ₹{STORE_INFO.freeDeliveryThreshold} (standard local fee
                  shown at checkout otherwise)
                </td>
              </tr>
              <tr>
                <td>Standard Courier Delivery (India)</td>
                <td>3–7 business days depending on PIN code</td>
                <td>Calculated at checkout based on order value / weight</td>
              </tr>
              <tr>
                <td>In-Store Pickup</td>
                <td>Ready within 2–4 working hours</td>
                <td>Free</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Delivery timelines are estimates and may occasionally be affected by weather conditions,
          courier disruptions, festive peaks, or regional restrictions.
        </p>
      </section>

      <section className={styles.section}>
        <h2>3. In-Store Pickup</h2>
        <p>
          If you choose store pickup at checkout, wait for our confirmation message/status update
          before visiting. Orders can be collected at:
        </p>
        <div className={styles.callout}>
          <strong>{STORE_INFO.name}</strong>
          <br />
          {STORE_INFO.address}
          <br />
          Hours: {STORE_INFO.hours} ({STORE_INFO.closedDay})
        </div>
        <p>
          Please carry your <strong>Order ID</strong> and a matching contact phone number when
          picking up your order.
        </p>
      </section>

      <section className={styles.section}>
        <h2>4. Order Tracking</h2>
        <p>
          Once your order is confirmed, you can track its real-time status anytime from the{' '}
          <strong>Track Order</strong> page using your Order ID. Dispatch and courier tracking
          updates are also shared via your registered contact details.
        </p>
      </section>

      <section className={styles.section}>
        <h2>5. Packaging &amp; Damaged Shipments</h2>
        <p>
          All electronics and sensitive components are carefully packed with protective cushioning
          to minimize transit risk. If a package arrives visibly tampered with or damaged, please
          note it with the delivery executive and contact us within <strong>24 hours</strong> at{' '}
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

      <section className={styles.section}>
        <h2>6. Incorrect Address or Failed Delivery</h2>
        <p>
          Please ensure your delivery address, landmark, PIN code, and active phone number are
          accurate at checkout. If a delivery fails due to an incorrect address or repeated
          unavailability, the shipment may be returned to our store and re-dispatch charges may
          apply.
        </p>
      </section>
    </PolicyLayout>
  );
}
