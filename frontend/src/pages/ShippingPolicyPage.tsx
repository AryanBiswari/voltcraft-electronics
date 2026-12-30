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
        <h2>1. Serviceable Area</h2>
        <p>
          <strong>{STORE_INFO.name}</strong> currently delivers exclusively to{' '}
          <strong>{STORE_INFO.serviceArea}</strong>. Orders are processed on working days
          (Monday to Saturday; closed on Sundays and public holidays).
        </p>
      </section>

      <section className={styles.section}>
        <h2>2. Delivery Options &amp; Charges</h2>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Delivery Method</th>
                <th>Service Area</th>
                <th>Delivery Charges</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Local Delivery</td>
                <td>{STORE_INFO.serviceArea}</td>
                <td>Calculated based on distance from our store</td>
              </tr>
              <tr>
                <td>In-Store Pickup</td>
                <td>Our Dabra store</td>
                <td>Free</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Delivery charges vary according to the distance between our shop and the delivery
          address. Delivery timelines may occasionally be affected by weather conditions, local
          restrictions, or festive peaks.
        </p>
      </section>

      <section className={styles.section}>
        <h2>3. In-Store Pickup</h2>
        <p>
          If you choose store pickup, please wait for our confirmation message/status update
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
          <strong>Track Order</strong> page using your Order ID. Delivery updates are also shared
          via your registered contact details.
        </p>
      </section>

      <section className={styles.section}>
        <h2>5. Packaging &amp; Damaged Shipments</h2>
        <p>
          All AC, washing machine, and refrigerator parts are carefully packed to minimize transit
          risk. Please record a continuous <strong>unboxing video</strong> when opening your
          order. If a package arrives visibly tampered with, damaged, or contains a wrong item,
          please inform us within <strong>24 hours of delivery</strong> at{' '}
          <a href={`mailto:${STORE_INFO.email}`} className={styles.helpLink}>
            {STORE_INFO.email}
          </a>{' '}
          or call / WhatsApp{' '}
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
