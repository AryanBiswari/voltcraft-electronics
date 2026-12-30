import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Edit2, MessageCircle, RefreshCw, X } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../../components/common/StateViews';
import { STORE_INFO } from '../../data/storeInfo';
import { adminGetServices, adminUpdateService } from '../../lib/adminApi';
import { formatCurrency } from '../../lib/format';
import type { AdminServiceTicket } from '../../types/admin';
import type { RepairStatus } from '../../types/service';
import styles from './Admin.module.css';

const REPAIR_STATUSES: RepairStatus[] = [
  'RECEIVED',
  'DIAGNOSING',
  'WAITING_PARTS',
  'REPAIRING',
  'READY',
  'DELIVERED',
  'CANCELLED',
];

function buildWhatsAppReadyUrl(ticket: {
  customer_name: string;
  customer_phone: string;
  device_type: string;
  brand_model: string;
  ticket_code: string;
  estimated_cost: number | null;
  admin_note: string | null;
  service_mode: string;
}): string {
  const digits = ticket.customer_phone.replace(/\D/g, '');
  const phoneWithCode = digits.length === 10 ? `91${digits}` : digits;

  const lines = [
    `Hello ${ticket.customer_name} ji,`,
    '',
    `Good news! Your *${ticket.device_type} (${ticket.brand_model})* repair is now *READY* ✅`,
    `Ticket ID: *${ticket.ticket_code}*`,
    ticket.estimated_cost !== null
      ? `Total Amount: *${formatCurrency(ticket.estimated_cost)}*`
      : null,
    ticket.admin_note ? `Note: ${ticket.admin_note}` : null,
    '',
    ticket.service_mode === 'PICKUP'
      ? 'We will contact you shortly for delivery, or you may collect it from our shop.'
      : 'Please visit our shop at your convenience to collect your item.',
    `Shop: ${STORE_INFO.name}`,
    `Address: ${STORE_INFO.shortAddress}`,
    `Call: ${STORE_INFO.phone}`,
  ].filter((line): line is string => line !== null);

  return `https://wa.me/${phoneWithCode}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function AdminServicesPage() {
  const [tickets, setTickets] = useState<AdminServiceTicket[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState<AdminServiceTicket | null>(null);
  const [statusVal, setStatusVal] = useState<RepairStatus>('RECEIVED');
  const [costVal, setCostVal] = useState('');
  const [noteVal, setNoteVal] = useState('');
  const [saving, setSaving] = useState(false);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminGetServices({ status: statusFilter, search });
      setTickets(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load repair tickets.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    const t = window.setTimeout(() => void loadTickets(), 200);
    return () => window.clearTimeout(t);
  }, [loadTickets]);

  const openEditor = (ticket: AdminServiceTicket) => {
    setEditing(ticket);
    setStatusVal(ticket.status);
    setCostVal(ticket.estimated_cost !== null ? String(ticket.estimated_cost) : '');
    setNoteVal(ticket.admin_note ?? '');
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const updated = await adminUpdateService(editing.id, {
        status: statusVal,
        estimated_cost: costVal.trim() === '' ? null : Number(costVal),
        admin_note: noteVal.trim() || null,
      });
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update repair ticket.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.panel}>
      <div className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>Repair Tickets Management</h2>
        <button type="button" onClick={() => void loadTickets()} className={styles.smallBtn}>
          <RefreshCw size={13} />
          <span>Refresh</span>
        </button>
      </div>

      <div className={styles.toolbar}>
        <input
          type="search"
          placeholder="Search ticket, customer, model…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={styles.input}
          style={{ minWidth: '240px' }}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={styles.select}
        >
          <option value="ALL">All Status</option>
          {REPAIR_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading repair tickets…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadTickets()} />
      ) : tickets.length === 0 ? (
        <EmptyState
          title="No repair tickets found"
          message="Incoming customer repair bookings will appear here."
        />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Customer &amp; Mode</th>
                <th>Device &amp; Issue</th>
                <th>Estimate</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((t) => (
                <tr key={t.id}>
                  <td>
                    <strong className={styles.mono}>{t.ticket_code}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                      {new Date(t.created_at).toLocaleDateString('en-IN')}
                    </div>
                  </td>
                  <td>
                    <strong>{t.customer_name}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                      {t.customer_phone} · {t.service_mode === 'PICKUP' ? 'Pickup' : 'Drop-off'}
                    </div>
                  </td>
                  <td style={{ maxWidth: '280px' }}>
                    <strong>
                      {t.device_type} · {t.brand_model}
                    </strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                      {t.issue_description}
                    </div>
                    {t.admin_note && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-accent)', marginTop: 2 }}>
                        Note: {t.admin_note}
                      </div>
                    )}
                  </td>
                  <td>
                    {t.estimated_cost !== null ? formatCurrency(t.estimated_cost) : '—'}
                  </td>
                  <td>
                    <span
                      className={`${styles.badge} ${
                        t.status === 'READY' || t.status === 'DELIVERED'
                          ? styles.badgeSuccess
                          : t.status === 'CANCELLED'
                            ? styles.badgeDanger
                            : styles.badgeInfo
                      }`}
                    >
                      {t.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td>
                    <div className={styles.actionsCell}>
                      <button type="button" onClick={() => openEditor(t)} className={styles.smallBtn}>
                        <Edit2 size={12} />
                        <span>Update</span>
                      </button>
                      {t.status === 'READY' && (
                        <a
                          href={buildWhatsAppReadyUrl(t)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.smallBtn}
                          style={{
                            background: '#dcfce7',
                            borderColor: '#86efac',
                            color: '#15803d',
                            fontWeight: 600,
                            textDecoration: 'none',
                          }}
                          title={`Send WhatsApp ready message to ${t.customer_phone}`}
                        >
                          <MessageCircle size={12} />
                          <span>WhatsApp</span>
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <div className={styles.backdrop} role="dialog" aria-modal="true">
          <div className={styles.modal} style={{ maxWidth: '500px' }}>
            <div className={styles.modalHeader}>
              <h3 className={styles.panelTitle}>Update {editing.ticket_code}</h3>
              <button type="button" className={styles.smallBtn} onClick={() => setEditing(null)}>
                <X size={16} />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)}>
              <div className={styles.modalGrid} style={{ gridTemplateColumns: '1fr' }}>
                <div className={styles.field}>
                  <label className={styles.fieldLabel}>Repair Status</label>
                  <select
                    value={statusVal}
                    onChange={(e) => setStatusVal(e.target.value as RepairStatus)}
                    className={styles.select}
                  >
                    {REPAIR_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={styles.field}>
                  <label className={styles.fieldLabel}>Estimated Cost (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Leave empty if pending diagnosis"
                    value={costVal}
                    onChange={(e) => setCostVal(e.target.value)}
                    className={styles.input}
                  />
                </div>

                <div className={styles.field}>
                  <label className={styles.fieldLabel}>Technician / Admin Note</label>
                  <textarea
                    rows={4}
                    placeholder="Share inspection updates or pickup instructions (visible on public tracker)…"
                    value={noteVal}
                    onChange={(e) => setNoteVal(e.target.value)}
                    className={styles.textarea}
                  />
                </div>
              </div>

              <div className={styles.modalActions}>
                {statusVal === 'READY' && (
                  <a
                    href={buildWhatsAppReadyUrl({
                      customer_name: editing.customer_name,
                      customer_phone: editing.customer_phone,
                      device_type: editing.device_type,
                      brand_model: editing.brand_model,
                      ticket_code: editing.ticket_code,
                      estimated_cost: costVal.trim() === '' ? null : Number(costVal),
                      admin_note: noteVal.trim() || null,
                      service_mode: editing.service_mode,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.smallBtn}
                    style={{
                      marginRight: 'auto',
                      background: '#dcfce7',
                      borderColor: '#86efac',
                      color: '#15803d',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    <MessageCircle size={13} />
                    <span>Share on WhatsApp</span>
                  </a>
                )}
                <button type="button" onClick={() => setEditing(null)} className={styles.smallBtn}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={styles.primaryBtn}>
                  {saving ? 'Saving…' : 'Save Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
