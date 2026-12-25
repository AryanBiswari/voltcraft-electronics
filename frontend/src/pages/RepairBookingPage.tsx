import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Store,
  Truck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiBookRepair } from '../lib/api';
import type { ServiceMode, ServiceTicket } from '../types/service';
import styles from './RepairBookingPage.module.css';

const DEVICE_TYPES = [
  'Laptop',
  'Desktop PC',
  'Smartphone',
  'Tablet',
  'Monitor / Display',
  'Printer',
  'Audio / Headphones',
  'Other Electronics',
];

export function RepairBookingPage() {
  const { user } = useAuth();

  const [customerName, setCustomerName] = useState(user?.name ?? '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone ?? '');
  const [deviceType, setDeviceType] = useState('Laptop');
  const [brandModel, setBrandModel] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [serviceMode, setServiceMode] = useState<ServiceMode>('DROP_OFF');
  const [pickupAddress, setPickupAddress] = useState('');
  const [pincode, setPincode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ticket, setTicket] = useState<ServiceTicket | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerPhone((prev) => prev || user.phone);
    }
  }, [user]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await apiBookRepair({
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        device_type: deviceType,
        brand_model: brandModel.trim(),
        issue_description: issueDescription.trim(),
        service_mode: serviceMode,
        pickup_address: serviceMode === 'PICKUP' ? pickupAddress.trim() : undefined,
        pincode: serviceMode === 'PICKUP' ? pincode.trim() : undefined,
      });
      setTicket(created);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit repair booking. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!ticket) return;
    try {
      await navigator.clipboard.writeText(ticket.ticket_code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may fail in insecure contexts; ignore gracefully
    }
  };

  const handleBookAnother = () => {
    setTicket(null);
    setBrandModel('');
    setIssueDescription('');
    setPickupAddress('');
    setPincode('');
    setError(null);
  };

  if (ticket) {
    const trackUrl = `/track-repair?ticketCode=${encodeURIComponent(ticket.ticket_code)}&phone=${encodeURIComponent(ticket.customer_phone)}`;
    return (
      <section className={`container ${styles.page}`}>
        <div className={styles.confirmCard}>
          <div className={styles.confirmIcon} aria-hidden="true">
            <CheckCircle2 size={32} />
          </div>
          <h1 className={styles.title}>Repair Ticket Created!</h1>
          <p className={styles.subtitle}>
            Save your ticket code below to track diagnostics, cost estimates, and pickup status.
          </p>

          <div className={styles.ticketBox}>
            <span className={styles.ticketCode}>{ticket.ticket_code}</span>
            <button type="button" onClick={() => void handleCopyCode()} className={styles.copyBtn}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <div className={styles.summaryGrid}>
            <div>
              <div className={styles.summaryLabel}>Device</div>
              <strong>
                {ticket.device_type} · {ticket.brand_model}
              </strong>
            </div>
            <div>
              <div className={styles.summaryLabel}>Service Mode</div>
              <strong>{ticket.service_mode === 'PICKUP' ? 'Doorstep Pickup' : 'Shop Drop-off'}</strong>
            </div>
            <div>
              <div className={styles.summaryLabel}>Registered Phone</div>
              <strong>+91 {ticket.customer_phone}</strong>
            </div>
            <div>
              <div className={styles.summaryLabel}>Current Status</div>
              <strong>{ticket.status}</strong>
            </div>
          </div>

          <div className={styles.confirmActions}>
            <Link to={trackUrl} className={styles.submitBtn} style={{ width: 'auto' }}>
              <span>Track Repair Status</span>
              <ArrowRight size={16} />
            </Link>
            <button type="button" onClick={handleBookAnother} className={styles.secondaryBtn}>
              Book Another Repair
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className={`container ${styles.page}`}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>
          <Wrench size={14} />
          Certified Service Desk
        </span>
        <h1 className={styles.title}>Book a Device Repair</h1>
        <p className={styles.subtitle}>
          Submit your laptop, smartphone, or electronics issue online and get an instant repair
          ticket code for live tracking.
        </p>
      </header>

      <div className={styles.layout}>
        <div className={styles.card}>
          {error && (
            <div className={styles.errorBanner} role="alert">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          <form className={styles.form} onSubmit={(e) => void handleSubmit(e)}>
            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor="repair-name" className={styles.label}>
                  Your Name *
                </label>
                <input
                  id="repair-name"
                  type="text"
                  required
                  placeholder="Enter full name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className={styles.input}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="repair-phone" className={styles.label}>
                  Mobile Number *
                </label>
                <div className={styles.phoneWrap}>
                  <span className={styles.countryCode}>+91</span>
                  <input
                    id="repair-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    placeholder="9876543210"
                    value={customerPhone}
                    onChange={(e) =>
                      setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    className={styles.phoneInput}
                  />
                </div>
              </div>
            </div>

            <div className={styles.row}>
              <div className={styles.field}>
                <label htmlFor="repair-device" className={styles.label}>
                  Device Type *
                </label>
                <select
                  id="repair-device"
                  value={deviceType}
                  onChange={(e) => setDeviceType(e.target.value)}
                  className={styles.select}
                >
                  {DEVICE_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.field}>
                <label htmlFor="repair-brand" className={styles.label}>
                  Brand &amp; Model *
                </label>
                <input
                  id="repair-brand"
                  type="text"
                  required
                  placeholder="e.g., Dell Inspiron 15, iPhone 13"
                  value={brandModel}
                  onChange={(e) => setBrandModel(e.target.value)}
                  className={styles.input}
                />
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor="repair-issue" className={styles.label}>
                Issue Description *
              </label>
              <textarea
                id="repair-issue"
                required
                minLength={10}
                placeholder="Describe the problem (e.g., won't power on, cracked screen, battery drains fast, liquid spill)…"
                value={issueDescription}
                onChange={(e) => setIssueDescription(e.target.value)}
                className={styles.textarea}
              />
            </div>

            <div className={styles.field}>
              <span className={styles.label}>Service Mode *</span>
              <div className={styles.modeGrid}>
                <label
                  className={`${styles.modeOption} ${
                    serviceMode === 'DROP_OFF' ? styles.modeOptionActive : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="serviceMode"
                    value="DROP_OFF"
                    checked={serviceMode === 'DROP_OFF'}
                    onChange={() => setServiceMode('DROP_OFF')}
                    className={styles.modeRadio}
                  />
                  <div>
                    <span className={styles.modeTitle}>
                      <Store size={15} />
                      Drop Off at Shop
                    </span>
                    <p className={styles.modeDesc}>
                      Bring your device to Shop 12, Central Market Road (Free diagnosis check).
                    </p>
                  </div>
                </label>

                <label
                  className={`${styles.modeOption} ${
                    serviceMode === 'PICKUP' ? styles.modeOptionActive : ''
                  }`}
                >
                  <input
                    type="radio"
                    name="serviceMode"
                    value="PICKUP"
                    checked={serviceMode === 'PICKUP'}
                    onChange={() => setServiceMode('PICKUP')}
                    className={styles.modeRadio}
                  />
                  <div>
                    <span className={styles.modeTitle}>
                      <Truck size={15} />
                      Doorstep Pickup
                    </span>
                    <p className={styles.modeDesc}>
                      Our local technician will collect your device from your address.
                    </p>
                  </div>
                </label>
              </div>
            </div>

            {serviceMode === 'PICKUP' && (
              <div className={styles.pickupBox}>
                <div className={styles.field}>
                  <label htmlFor="repair-address" className={styles.label}>
                    Pickup Address *
                  </label>
                  <textarea
                    id="repair-address"
                    required
                    minLength={8}
                    placeholder="House/Flat No., Street, Landmark…"
                    value={pickupAddress}
                    onChange={(e) => setPickupAddress(e.target.value)}
                    className={styles.textarea}
                    style={{ minHeight: '80px' }}
                  />
                </div>
                <div className={styles.field} style={{ maxWidth: '220px' }}>
                  <label htmlFor="repair-pincode" className={styles.label}>
                    Pincode *
                  </label>
                  <input
                    id="repair-pincode"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    placeholder="110001"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className={styles.input}
                  />
                </div>
              </div>
            )}

            <button type="submit" className={styles.submitBtn} disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={16} className={styles.spin} />
                  <span>Creating Ticket…</span>
                </>
              ) : (
                <>
                  <span>Submit Repair Request</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        </div>

        <aside className={styles.sideCard}>
          <h2 className={styles.sideTitle}>How Our Repair Works</h2>
          <ol className={styles.stepList}>
            <li className={styles.stepItem}>
              <span className={styles.stepNum}>1</span>
              <span>
                Submit the form and receive your unique ticket code (<code>REP-YYYY-XXXX</code>).
              </span>
            </li>
            <li className={styles.stepItem}>
              <span className={styles.stepNum}>2</span>
              <span>Our technician inspects the device and updates the estimated cost online.</span>
            </li>
            <li className={styles.stepItem}>
              <span className={styles.stepNum}>3</span>
              <span>Follow progress live until status turns <strong>READY</strong> for pickup or delivery.</span>
            </li>
          </ol>

          <div className={styles.trackBox}>
            Already submitted a device for repair?
            <br />
            <Link to="/track-repair" className={styles.trackLink}>
              <span>Track Repair Status</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </aside>
      </div>
    </section>
  );
}
