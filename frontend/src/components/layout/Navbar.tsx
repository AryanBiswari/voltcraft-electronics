import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  Home,
  LogOut,
  Menu,
  PackageSearch,
  Search,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import styles from './Navbar.module.css';

const navLinks = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/products', label: 'Shop', icon: ShoppingBag },
  { to: '/repair', label: 'Repair', icon: Wrench },
  { to: '/track-order', label: 'Orders', icon: PackageSearch },
  { to: '/track-repair', label: 'Track', icon: Activity },
];

export function Navbar({ onOpenSearch }: { onOpenSearch?: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bannerVisible, setBannerVisible] = useState(true);
  const { totalItems } = useCart();
  const { user, isAuthenticated, logout } = useAuth();
  const { admin, isAdminAuthenticated, logout: adminLogout } = useAdminAuth();
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);
  const firstName = user?.name?.split(' ')[0] || 'Account';
  const adminName = admin?.name?.split(' ')[0] || 'Admin';

  // Lock body scroll & handle Escape when mobile drawer is open
  useEffect(() => {
    if (!menuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = async () => {
    if (isAdminAuthenticated) {
      await adminLogout();
    }
    if (isAuthenticated) {
      await logout();
    }
    closeMenu();
    navigate('/');
  };

  return (
    <div className={styles.headerShell}>
      {bannerVisible && (
        <div className={styles.promoBar}>
          <div className={`container ${styles.promoInner}`}>
            <span className={styles.promoContent}>
              <Sparkles size={13} className={styles.promoIcon} aria-hidden="true" />
              <span>
                Free same-day local delivery on orders above <strong>₹999</strong>
              </span>
              <span className={styles.promoSep} aria-hidden="true">
                ·
              </span>
              <Link to="/repair" className={styles.promoLink}>
                Book Doorstep Repair
              </Link>
            </span>
            <button
              type="button"
              className={styles.promoClose}
              onClick={() => setBannerVisible(false)}
              aria-label="Dismiss announcement"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      <header className={`${styles.header} ${scrolled ? styles.headerScrolled : ''}`}>
        <div className={`container ${styles.inner}`}>
          <div className={`${styles.island} ${scrolled ? styles.islandScrolled : ''}`}>
            <Link to="/" className={styles.brand} onClick={closeMenu}>
              <img
                src="/favicon.svg"
                alt="HemantAC Electronics"
                width={36}
                height={36}
                style={{ display: 'block', flexShrink: 0 }}
              />
              <span className={styles.brandText}>
                <span className={styles.brandName}>HemantAC</span>
                <span className={styles.brandSub}>Electronics</span>
              </span>
            </Link>

            <nav className={styles.navDesktop} aria-label="Main navigation">
              {navLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === '/'}
                    className={({ isActive }) =>
                      isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
                    }
                  >
                    <Icon size={14} className={styles.navIcon} aria-hidden="true" />
                    <span>{link.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className={styles.actions}>
              {onOpenSearch && (
                <button
                  type="button"
                  onClick={onOpenSearch}
                  className={styles.searchBtn}
                  aria-label="Quick search (Ctrl+K)"
                  title="Quick search (Ctrl+K)"
                >
                  <Search size={15} />
                  <kbd className={styles.searchKbd}>Ctrl K</kbd>
                </button>
              )}

              <Link
                to="/cart"
                className={styles.iconBtn}
                aria-label={`Shopping cart (${totalItems} items)`}
              >
                <ShoppingCart size={16} />
                <span className={styles.cartLabel}>Cart</span>
                {totalItems > 0 && <span className={styles.cartBadge}>{totalItems}</span>}
              </Link>

              {isAdminAuthenticated ? (
                <>
                  <Link to="/admin" className={styles.adminBtn} title="Admin Panel">
                    <ShieldCheck size={15} />
                    <span>{adminName}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className={styles.logoutBtn}
                    title="Logout"
                  >
                    <LogOut size={14} />
                    <span className={styles.hideCompact}>Logout</span>
                  </button>
                </>
              ) : isAuthenticated ? (
                <>
                  <span className={styles.userChip} title={`Signed in as ${user?.name}`}>
                    <User size={14} />
                    <span>{firstName}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className={styles.logoutBtn}
                    title="Logout"
                  >
                    <LogOut size={14} />
                    <span className={styles.hideCompact}>Logout</span>
                  </button>
                </>
              ) : (
                <Link to="/login" className={styles.signInBtn}>
                  <User size={14} />
                  <span>Login</span>
                </Link>
              )}

              <button
                type="button"
                className={styles.menuToggle}
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={menuOpen}
              >
                {menuOpen ? <X size={19} /> : <Menu size={19} />}
              </button>
            </div>
          </div>
        </div>

        {menuOpen && (
          <div className={styles.mobileBackdrop} onClick={closeMenu}>
            <nav
              className={styles.mobileMenu}
              aria-label="Mobile navigation"
              onClick={(e) => e.stopPropagation()}
            >
              {navLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    end={link.to === '/'}
                    onClick={closeMenu}
                    className={({ isActive }) =>
                      isActive
                        ? `${styles.mobileLink} ${styles.mobileLinkActive}`
                        : styles.mobileLink
                    }
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>{link.label}</span>
                  </NavLink>
                );
              })}

              <div className={styles.mobileDivider} />

              {isAdminAuthenticated ? (
                <>
                  <NavLink
                    to="/admin"
                    onClick={closeMenu}
                    className={({ isActive }) =>
                      isActive
                        ? `${styles.mobileLink} ${styles.mobileLinkActive}`
                        : styles.mobileLink
                    }
                  >
                    <ShieldCheck size={17} aria-hidden="true" />
                    <span>Admin Panel</span>
                  </NavLink>
                  <button
                    type="button"
                    className={styles.mobileLogoutBtn}
                    onClick={() => void handleLogout()}
                  >
                    <LogOut size={16} aria-hidden="true" />
                    <span>Sign Out ({adminName})</span>
                  </button>
                </>
              ) : isAuthenticated ? (
                <button
                  type="button"
                  className={styles.mobileLogoutBtn}
                  onClick={() => void handleLogout()}
                >
                  <LogOut size={16} aria-hidden="true" />
                  <span>Sign Out ({firstName})</span>
                </button>
              ) : (
                <>
                  <NavLink
                    to="/login"
                    onClick={closeMenu}
                    className={({ isActive }) =>
                      isActive
                        ? `${styles.mobileLink} ${styles.mobileLinkActive}`
                        : styles.mobileLink
                    }
                  >
                    <User size={17} aria-hidden="true" />
                    <span>Login</span>
                  </NavLink>
                  <NavLink
                    to="/register"
                    onClick={closeMenu}
                    className={({ isActive }) =>
                      isActive
                        ? `${styles.mobileLink} ${styles.mobileLinkActive}`
                        : styles.mobileLink
                    }
                  >
                    <Sparkles size={17} aria-hidden="true" />
                    <span>Create Account</span>
                  </NavLink>
                </>
              )}
            </nav>
          </div>
        )}
      </header>
    </div>
  );
}
