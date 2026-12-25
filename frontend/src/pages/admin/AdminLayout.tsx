import { Navigate, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  LogOut,
  Package,
  ShieldCheck,
  ShoppingBag,
  Wrench,
} from 'lucide-react';
import { LoadingState } from '../../components/common/StateViews';
import { useAdminAuth } from '../../context/AdminAuthContext';
import styles from './Admin.module.css';

const tabs = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products & Stock', icon: Package, end: false },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag, end: false },
  { to: '/admin/services', label: 'Repair Tickets', icon: Wrench, end: false },
];

export function AdminLayout() {
  const { admin, isAdminAuthenticated, loading, logout } = useAdminAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <section className="container" style={{ paddingBlock: '4rem' }}>
        <LoadingState label="Verifying admin session…" />
      </section>
    );
  }

  if (!isAdminAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <section className={`container ${styles.shell}`}>
      <div className={styles.topBar}>
        <div>
          <h1 className={styles.adminTitle}>
            <ShieldCheck size={20} />
            <span>VoltCraft Admin Panel</span>
          </h1>
          <p className={styles.adminMeta}>
            Signed in as {admin?.name} ({admin?.email})
          </p>
        </div>
        <div className={styles.topActions}>
          <button type="button" onClick={() => void handleLogout()} className={styles.logoutBtn}>
            <LogOut size={14} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <nav className={styles.tabs} aria-label="Admin sections">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                isActive ? `${styles.tab} ${styles.tabActive}` : styles.tab
              }
            >
              <Icon size={16} />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <Outlet />
    </section>
  );
}
