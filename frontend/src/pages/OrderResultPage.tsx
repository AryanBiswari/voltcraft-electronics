import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  XCircle,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import styles from './RepairBookingPage.module.css';

export function OrderResultPage() {
  const [searchParams] = useSearchParams();
  const { clearCart } = useCart();
  const [copied, setCopied] = useState(false);

  const orderCode = searchParams.get('orderCode') || '';
  const phone = searchParams.get('phone') || '';
  const status = (searchParams.get('status') || 'FAILED').toUpperCase();
  const txnId = searchParams.get('txnId') || '';

  const isSuccess = status === 'PAID';
  const isRefundReview = status === 'REFUND_REVIEW';

  useEffect(() => {
    if (isSuccess) {
      clearCart();
    }
  }, [isSuccess, clearCart]);

  const handleCopy = async () => {
    if (!orderCode) return;
    try {
      await navigator.clipboard.writeText(orderCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const trackUrl =
    orderCode && phone
      ? `/track-order?orderCode=${encodeURIComponent(orderCode)}&phone=${encodeURIComponent(phone)}`
      : '/track-order';

  return (
    <section className={`container ${styles.page}`}>
      <div className={styles.confirmCard}>
        <div
          className={styles.confirmIcon}
          style={
            isSuccess
              ? undefined
              : isRefundReview
                ? { backgroundColor: 'var(--color-warning-bg)', color: 'var(--color-warning)' }
                : { backgroundColor: 'var(--color-danger-bg)', color: 'var(--color-danger)' }
          }
        >
          {isSuccess ? (
            <CheckCircle2 size={32} />
          ) : isRefundReview ? (
            <AlertTriangle size={32} />
          ) : (
            <XCircle size={32} />
          )}
        </div>

        <h1 className={styles.title}>
          {isSuccess
            ? 'Order Confirmed!'
            : isRefundReview
              ? 'Payment Received — Review Needed'
              : 'Payment Failed'}
        </h1>
        <p className={styles.subtitle}>
          {isSuccess
            ? 'Thank you for shopping with VoltCraft Electronics. Your payment is verified and stock has been reserved.'
            : isRefundReview
              ? 'Your payment succeeded, but an item went out of stock during confirmation. Our team will contact you promptly for a refund or alternative.'
              : 'Your payment could not be completed. No stock was deducted from your order. You can retry checkout anytime.'}
        </p>

        {orderCode && (
          <div className={styles.ticketBox}>
            <span className={styles.ticketCode}>{orderCode}</span>
            <button type="button" onClick={() => void handleCopy()} className={styles.copyBtn}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        )}

        {(txnId || status) && (
          <div className={styles.summaryGrid}>
            <div>
              <div className={styles.summaryLabel}>Payment Status</div>
              <strong>{status}</strong>
            </div>
            <div>
              <div className={styles.summaryLabel}>Payment Txn ID</div>
              <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                {txnId || 'N/A'}
              </strong>
            </div>
          </div>
        )}

        <div className={styles.confirmActions}>
          {isSuccess || isRefundReview ? (
            <Link to={trackUrl} className={styles.submitBtn} style={{ width: 'auto' }}>
              <span>Track Order</span>
              <ArrowRight size={16} />
            </Link>
          ) : (
            <Link to="/checkout" className={styles.submitBtn} style={{ width: 'auto' }}>
              <span>Retry Checkout</span>
              <ArrowRight size={16} />
            </Link>
          )}
          <Link to="/products" className={styles.secondaryBtn}>
            Continue Shopping
          </Link>
        </div>
      </div>
    </section>
  );
}
