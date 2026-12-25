import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, ChevronDown, ChevronUp, Loader2, LogIn, Package } from 'lucide-react';
import { EmptyState, ErrorState } from '../components/common/StateViews';
import { useAuth } from '../context/AuthContext';
import { apiGetMyOrders, apiTrackOrder } from '../lib/api';
import { formatCurrency } from '../lib/format';
import { useRealtimeEvent } from '../lib/realtime';
import type { OrderStatus, TrackedOrder } from '../types/order';
import styles from './TrackRepairPage.module.css';

const ORDER_STAGES: { key: OrderStatus; label: string }[] = [
  { key: 'PLACED', label: 'Placed' },
  { key: 'CONFIRMED', label: 'Confirmed' },
  { key: 'PACKED', label: 'Packed' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { key: 'DELIVERED', label: 'Delivered' },
];

function OrderDetailsBody({ order }: { order: TrackedOrder }) {
  const currentIndex = ORDER_STAGES.findIndex((s) => s.key === order.order_status);

  return (
    <>
      {order.order_status === 'CANCELLED' ? (
        <div className={styles.cancelledBanner}>
          This order has been cancelled. Contact the store desk for support.
        </div>
      ) : (
        <div
          className={styles.timeline}
          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))' }}
        >
          {ORDER_STAGES.map((stage, idx) => {
            const isDone = idx < currentIndex;
            const isCurrent = idx === currentIndex;
            return (
              <div
                key={stage.key}
                className={`${styles.step} ${
                  isDone ? styles.stepDone : isCurrent ? styles.stepCurrent : ''
                }`}
              >
                <span className={styles.stepIcon} aria-hidden="true">
                  {isDone ? <Check size={14} /> : idx + 1}
                </span>
                <span className={styles.stepLabel}>{stage.label}</span>
              </div>
            );
          })}
        </div>
      )}

      <div className={styles.infoGrid}>
        <div className={styles.infoBox}>
          <div className={styles.infoLabel}>Total Amount</div>
          <div className={styles.costValue}>{formatCurrency(order.total_amount)}</div>
          <p className={styles.hint} style={{ marginTop: 4 }}>
            Subtotal {formatCurrency(order.subtotal)} + Delivery{' '}
            {order.delivery_fee === 0 ? 'FREE' : formatCurrency(order.delivery_fee)}
          </p>
        </div>
        <div className={styles.infoBox}>
          <div className={styles.infoLabel}>Payment Txn ID</div>
          <div
            className={styles.infoValue}
            style={{ fontFamily: 'var(--font-mono)', fontSize: '0.85rem', wordBreak: 'break-all' }}
          >
            {order.paytm_txn_id || 'Pending'}
          </div>
        </div>
        <div className={styles.infoBox}>
          <div className={styles.infoLabel}>Order Date</div>
          <div className={styles.infoValue}>
            {new Date(order.created_at).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </div>
        </div>
      </div>

      {order.admin_note && (
        <div className={styles.noteBox}>
          <strong>Store Update:</strong> {order.admin_note}
        </div>
      )}

      <div className={styles.infoBox}>
        <div className={styles.infoLabel} style={{ marginBottom: 8 }}>
          Items Ordered ({order.items.length})
        </div>
        {order.items.map((item) => (
          <div
            key={item.product_id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '8px 0',
              borderBottom: '1px solid var(--color-border)',
              fontSize: '0.9rem',
            }}
          >
            <span>
              <strong>{item.name}</strong> × {item.quantity}{' '}
              <span style={{ color: 'var(--color-text-muted)' }}>
                ({formatCurrency(item.unit_price)} each)
              </span>
            </span>
            <strong>{formatCurrency(item.line_total)}</strong>
          </div>
        ))}
      </div>
    </>
  );
}

function OrderStatusBadges({ order }: { order: TrackedOrder }) {
  return (
    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
      <span
        className={`${styles.statusBadge} ${
          order.payment_status === 'PAID'
            ? styles.statusReady
            : order.payment_status === 'FAILED'
              ? styles.statusCancelled
              : ''
        }`}
      >
        Payment: {order.payment_status.replace(/_/g, ' ')}
      </span>
      <span
        className={`${styles.statusBadge} ${
          order.order_status === 'DELIVERED'
            ? styles.statusReady
            : order.order_status === 'CANCELLED'
              ? styles.statusCancelled
              : ''
        }`}
      >
        {order.order_status.replace(/_/g, ' ')}
      </span>
    </div>
  );
}

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [myOrders, setMyOrders] = useState<TrackedOrder[]>([]);
  const [myOrdersLoading, setMyOrdersLoading] = useState(false);
  const [myOrdersError, setMyOrdersError] = useState<string | null>(null);
  const [expandedOrderCode, setExpandedOrderCode] = useState<string | null>(null);

  const fetchMyOrders = useCallback(async (silent = false) => {
    if (!silent) {
      setMyOrdersLoading(true);
      setMyOrdersError(null);
    }
    try {
      const orders = await apiGetMyOrders();
      setMyOrders(orders);
      setMyOrdersError(null);
      if (orders.length > 0) {
        setExpandedOrderCode((prev) => prev ?? orders[0].order_code);
      }
    } catch (err) {
      if (!silent) {
        setMyOrders([]);
        setMyOrdersError(err instanceof Error ? err.message : 'Unable to load your past orders.');
      }
    } finally {
      if (!silent) {
        setMyOrdersLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated) {
      void fetchMyOrders();
    } else {
      setMyOrders([]);
      setMyOrdersError(null);
      setExpandedOrderCode(null);
    }
  }, [authLoading, isAuthenticated, fetchMyOrders]);

  const performLookup = useCallback(async (code: string, phoneVal: string, silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const data = await apiTrackOrder(code, phoneVal);
      setOrder(data);
      setError(null);
    } catch (err) {
      if (!silent) {
        setOrder(null);
        setError(err instanceof Error ? err.message : 'Unable to find that order.');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const initCode = searchParams.get('orderCode');
    const initPhone = searchParams.get('phone');
    if (initCode && initPhone) {
      void performLookup(initCode, initPhone);
    }
  }, [searchParams, performLookup]);

  // Live updates when admin updates any order status
  useRealtimeEvent(['order_updated'], () => {
    if (isAuthenticated) {
      void fetchMyOrders(true);
    }
    const initCode = searchParams.get('orderCode');
    const initPhone = searchParams.get('phone');
    if (initCode && initPhone) {
      void performLookup(initCode, initPhone, true);
    }
  });

  const toggleExpand = (code: string) => {
    setExpandedOrderCode((prev) => (prev === code ? null : code));
  };

  return (
    <section className={`container ${styles.page}`}>
      <header className={styles.header}>
        <h1 className={styles.title}>Your Orders</h1>
        <p className={styles.subtitle}>
          {isAuthenticated
            ? `Showing all past orders linked to ${user?.phone || 'your account'} regardless of order or payment status.`
            : 'Sign in with your mobile number to view all your past orders.'}
        </p>
      </header>

      {/* Specific order lookup result (when opened via OrderResultPage link) */}
      {loading && (
        <div className={styles.searchCard} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Loader2 size={18} className={styles.spin} />
          <span>Loading order details…</span>
        </div>
      )}

      {error && <ErrorState title="Order not found" message={error} />}

      {order && (
        <article className={styles.resultCard} style={{ marginBottom: '24px' }}>
          <div className={styles.resultHeader}>
            <div>
              <h2 className={styles.ticketCode}>{order.order_code}</h2>
              <p className={styles.deviceLine}>
                {order.customer_name} · {order.address_line}, {order.city} – {order.pincode}
              </p>
            </div>
            <OrderStatusBadges order={order} />
          </div>
          <OrderDetailsBody order={order} />
        </article>
      )}

      {/* Logged-in user's full order history */}
      {isAuthenticated ? (
        <div>
          {myOrdersLoading && (
            <div className={styles.searchCard} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Loader2 size={18} className={styles.spin} />
              <span>Loading your order history…</span>
            </div>
          )}

          {!myOrdersLoading && myOrdersError && (
            <ErrorState title="Could not load orders" message={myOrdersError} />
          )}

          {!myOrdersLoading && !myOrdersError && myOrders.length === 0 && (
            <EmptyState
              title="No orders yet"
              message="You haven't placed any orders with this mobile number yet."
              icon={<Package size={26} />}
            />
          )}

          {!myOrdersLoading && !myOrdersError && myOrders.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className={styles.infoLabel} style={{ marginBottom: 0 }}>
                All Past Orders ({myOrders.length})
              </div>
              {myOrders.map((ord) => {
                const isExpanded = expandedOrderCode === ord.order_code;
                return (
                  <article key={ord.order_code} className={styles.resultCard}>
                    <div
                      className={styles.resultHeader}
                      style={{
                        cursor: 'pointer',
                        marginBottom: isExpanded ? undefined : 0,
                        paddingBottom: isExpanded ? undefined : 0,
                        borderBottom: isExpanded ? undefined : 'none',
                      }}
                      onClick={() => toggleExpand(ord.order_code)}
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExpanded}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleExpand(ord.order_code);
                        }
                      }}
                    >
                      <div>
                        <h2 className={styles.ticketCode}>{ord.order_code}</h2>
                        <p className={styles.deviceLine}>
                          {new Date(ord.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}{' '}
                          · {ord.items.length} item{ord.items.length === 1 ? '' : 's'} ·{' '}
                          <strong>{formatCurrency(ord.total_amount)}</strong>
                        </p>
                        <p className={styles.deviceLine}>
                          {ord.customer_name} · {ord.address_line}, {ord.city} – {ord.pincode}
                        </p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <OrderStatusBadges order={ord} />
                        <span
                          aria-hidden="true"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            color: 'var(--color-text-secondary)',
                          }}
                        >
                          {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                        </span>
                      </div>
                    </div>

                    {isExpanded && <OrderDetailsBody order={ord} />}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        !authLoading &&
        !order && (
          <div
            className={styles.searchCard}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div>
              <strong style={{ color: 'var(--color-primary)' }}>
                Want to see all your past orders?
              </strong>
              <p className={styles.subtitle} style={{ marginTop: 2 }}>
                Sign in with your mobile number to view every order — delivered, pending, or cancelled.
              </p>
            </div>
            <Link
              to="/login"
              state={{ from: '/track-order' }}
              className={styles.submitBtn}
              style={{ textDecoration: 'none' }}
            >
              <LogIn size={16} />
              <span>Login to View Orders</span>
            </Link>
          </div>
        )
      )}
    </section>
  );
}
