import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/StateViews';
import { adminGetOrders, adminUpdateOrderStatus } from '../../lib/adminApi';
import { formatCurrency } from '../../lib/format';
import type { AdminOrder } from '../../types/admin';
import type { OrderStatus } from '../../types/order';
import styles from './Admin.module.css';

const ORDER_STATUSES: OrderStatus[] = [
  'PLACED',
  'CONFIRMED',
  'PACKED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
];

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [orderStatus, setOrderStatus] = useState('ALL');
  const [paymentStatus, setPaymentStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminGetOrders({ orderStatus, paymentStatus, search });
      setOrders(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load orders.');
    } finally {
      setLoading(false);
    }
  }, [orderStatus, paymentStatus, search]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadOrders(), 200);
    return () => window.clearTimeout(t);
  }, [loadOrders]);

  const handleStatusChange = async (order: AdminOrder, nextStatus: OrderStatus) => {
    setUpdatingId(order.id);
    try {
      await adminUpdateOrderStatus(order.id, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, order_status: nextStatus } : o))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update order status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>Orders Management</h2>
        <button type="button" onClick={() => void loadOrders()} className={styles.smallBtn}>
          <RefreshCw size={13} />
          <span>Refresh</span>
        </button>
      </div>

      <div className={styles.toolbar}>
        <input
          type="search"
          placeholder="Search order code, customer, phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={styles.input}
          style={{ minWidth: '240px' }}
        />
        <select
          value={orderStatus}
          onChange={(e) => setOrderStatus(e.target.value)}
          className={styles.select}
        >
          <option value="ALL">All Order Status</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
        <select
          value={paymentStatus}
          onChange={(e) => setPaymentStatus(e.target.value)}
          className={styles.select}
        >
          <option value="ALL">All Payment Status</option>
          <option value="PAID">PAID</option>
          <option value="PENDING">PENDING</option>
          <option value="FAILED">FAILED</option>
          <option value="REFUND_REVIEW">REFUND_REVIEW</option>
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading orders…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadOrders()} />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found" message="Orders matching your filters will appear here." />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Order Code</th>
                <th>Customer &amp; Delivery</th>
                <th>Total / Items</th>
                <th>Payment &amp; Txn ID</th>
                <th>Order Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr
                  key={o.id}
                  className={o.payment_status === 'REFUND_REVIEW' ? styles.rowLowStock : ''}
                >
                  <td>
                    <strong className={styles.mono}>{o.order_code}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                      {new Date(o.created_at).toLocaleDateString('en-IN')}
                    </div>
                  </td>
                  <td>
                    <strong>{o.customer_name}</strong> · {o.customer_phone}
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                      {o.address_line}, {o.city} – {o.pincode}
                    </div>
                  </td>
                  <td>
                    <strong>{formatCurrency(o.total_amount)}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                      {o.item_count} item{o.item_count === 1 ? '' : 's'}
                    </div>
                  </td>
                  <td>
                    <span
                      className={`${styles.badge} ${
                        o.payment_status === 'PAID'
                          ? styles.badgeSuccess
                          : o.payment_status === 'REFUND_REVIEW'
                            ? styles.badgeWarning
                            : o.payment_status === 'FAILED'
                              ? styles.badgeDanger
                              : styles.badgeInfo
                      }`}
                    >
                      {o.payment_status}
                    </span>
                    <div className={styles.mono} style={{ marginTop: 4, color: 'var(--color-text-muted)' }}>
                      {o.paytm_txn_id || '—'}
                    </div>
                  </td>
                  <td>
                    <select
                      value={o.order_status}
                      disabled={updatingId === o.id}
                      onChange={(e) => void handleStatusChange(o, e.target.value as OrderStatus)}
                      className={styles.select}
                      style={{ fontSize: '0.78rem', padding: '4px 8px' }}
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
