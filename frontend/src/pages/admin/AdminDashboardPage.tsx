import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, IndianRupee, Package, ShoppingBag, Wrench } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/StateViews';
import { adminGetDashboard } from '../../lib/adminApi';
import { formatCurrency } from '../../lib/format';
import type { DashboardSummary } from '../../types/admin';
import styles from './Admin.module.css';

export function AdminDashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const summary = await adminGetDashboard();
      setData(summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingState label="Loading dashboard metrics…" />;
  if (error || !data) {
    return (
      <ErrorState
        title="Dashboard error"
        message={error || 'No dashboard data available.'}
        onRetry={() => void load()}
      />
    );
  }

  return (
    <div>
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>
            <span>Today&apos;s Orders</span>
            <ShoppingBag size={16} />
          </div>
          <div className={styles.kpiValue}>{data.stats.today_orders}</div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>
            <span>Total Paid Revenue</span>
            <IndianRupee size={16} />
          </div>
          <div className={styles.kpiValue}>{formatCurrency(data.stats.total_paid_revenue)}</div>
        </div>

        <div
          className={`${styles.kpiCard} ${data.stats.low_stock_count > 0 ? styles.kpiWarn : ''}`}
        >
          <div className={styles.kpiLabel}>
            <span>Low / Out of Stock</span>
            <AlertTriangle size={16} />
          </div>
          <div className={styles.kpiValue}>{data.stats.low_stock_count}</div>
        </div>

        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>
            <span>Pending Repairs</span>
            <Wrench size={16} />
          </div>
          <div className={styles.kpiValue}>{data.stats.pending_repairs}</div>
        </div>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Low Stock Alerts</h2>
          <Link to="/admin/products" className={styles.smallBtn}>
            <Package size={14} />
            <span>Manage Inventory</span>
          </Link>
        </div>

        {data.low_stock_products.length === 0 ? (
          <EmptyState
            title="All stock levels look healthy"
            message="No active products are currently at or below their low-stock threshold."
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th>SKU</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock / Threshold</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.low_stock_products.map((p) => (
                  <tr key={p.id} className={styles.rowLowStock}>
                    <td>
                      <strong>{p.name}</strong>
                    </td>
                    <td className={styles.mono}>{p.sku}</td>
                    <td>{p.category}</td>
                    <td>{formatCurrency(p.price)}</td>
                    <td>
                      <strong>{p.stock_qty}</strong> / {p.low_stock_threshold}
                    </td>
                    <td>
                      <span
                        className={`${styles.badge} ${
                          p.stock_qty <= 0 ? styles.badgeDanger : styles.badgeWarning
                        }`}
                      >
                        {p.stock_qty <= 0 ? 'Out of Stock' : 'Low Stock'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
