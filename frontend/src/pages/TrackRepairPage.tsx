import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, ChevronDown, ChevronUp, Loader2, LogIn, Wrench } from 'lucide-react';
import { EmptyState, ErrorState } from '../components/common/StateViews';
import { useAuth } from '../context/AuthContext';
import { apiGetMyRepairs, apiTrackRepair } from '../lib/api';
import { formatCurrency } from '../lib/format';
import { useRealtimeEvent } from '../lib/realtime';
import type { RepairStatus, ServiceTicket } from '../types/service';
import styles from './TrackRepairPage.module.css';

const REPAIR_STAGES: { key: RepairStatus; label: string }[] = [
  { key: 'RECEIVED', label: 'Received' },
  { key: 'DIAGNOSING', label: 'Diagnosing' },
  { key: 'WAITING_PARTS', label: 'Waiting Parts' },
  { key: 'REPAIRING', label: 'Repairing' },
  { key: 'READY', label: 'Ready' },
  { key: 'DELIVERED', label: 'Delivered' },
];

function RepairStatusBadge({ status }: { status: RepairStatus }) {
  return (
    <span
      className={`${styles.statusBadge} ${
        status === 'READY' || status === 'DELIVERED'
          ? styles.statusReady
          : status === 'CANCELLED'
            ? styles.statusCancelled
            : ''
      }`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
}

function RepairDetailsBody({ ticket }: { ticket: ServiceTicket }) {
  const currentStageIndex = REPAIR_STAGES.findIndex((s) => s.key === ticket.status);

  return (
    <>
      {ticket.status === 'CANCELLED' ? (
        <div className={styles.cancelledBanner}>
          This repair ticket has been cancelled. Contact the store desk if you have any questions.
        </div>
      ) : (
        <div className={styles.timeline} aria-label="Repair progress timeline">
          {REPAIR_STAGES.map((stage, idx) => {
            const isDone = idx < currentStageIndex;
            const isCurrent = idx === currentStageIndex;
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
          <div className={styles.infoLabel}>Estimated Cost</div>
          <div className={styles.costValue}>
            {ticket.estimated_cost !== null
              ? formatCurrency(ticket.estimated_cost)
              : 'Pending diagnosis'}
          </div>
        </div>
        <div className={styles.infoBox}>
          <div className={styles.infoLabel}>Customer</div>
          <div className={styles.infoValue}>{ticket.customer_name}</div>
        </div>
        <div className={styles.infoBox}>
          <div className={styles.infoLabel}>Last Updated</div>
          <div className={styles.infoValue}>
            {new Date(ticket.updated_at).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}
          </div>
        </div>
      </div>

      {ticket.admin_note && (
        <div className={styles.noteBox}>
          <strong>Technician Note:</strong> {ticket.admin_note}
        </div>
      )}

      <div className={styles.infoBox}>
        <div className={styles.infoLabel}>Reported Issue</div>
        <p className={styles.issueText}>{ticket.issue_description}</p>
      </div>
    </>
  );
}

export function TrackRepairPage() {
  const [searchParams] = useSearchParams();
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [ticket, setTicket] = useState<ServiceTicket | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [myTickets, setMyTickets] = useState<ServiceTicket[]>([]);
  const [myTicketsLoading, setMyTicketsLoading] = useState(false);
  const [myTicketsError, setMyTicketsError] = useState<string | null>(null);
  const [expandedTicketCode, setExpandedTicketCode] = useState<string | null>(null);

  const fetchMyTickets = useCallback(async (silent = false) => {
    if (!silent) {
      setMyTicketsLoading(true);
      setMyTicketsError(null);
    }
    try {
      const tickets = await apiGetMyRepairs();
      setMyTickets(tickets);
      setMyTicketsError(null);
      if (tickets.length > 0) {
        setExpandedTicketCode((prev) => prev ?? tickets[0].ticket_code);
      }
    } catch (err) {
      if (!silent) {
        setMyTickets([]);
        setMyTicketsError(
          err instanceof Error ? err.message : 'Unable to load your repair tickets.'
        );
      }
    } finally {
      if (!silent) {
        setMyTicketsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated) {
      void fetchMyTickets();
    } else {
      setMyTickets([]);
      setMyTicketsError(null);
      setExpandedTicketCode(null);
    }
  }, [authLoading, isAuthenticated, fetchMyTickets]);

  const performLookup = useCallback(async (code: string, phoneVal: string, silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const data = await apiTrackRepair(code, phoneVal);
      setTicket(data);
      setError(null);
    } catch (err) {
      if (!silent) {
        setTicket(null);
        setError(
          err instanceof Error ? err.message : 'Unable to find a matching repair ticket.'
        );
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  // Auto-lookup if URL contains ticketCode and phone (e.g. from RepairBookingPage)
  useEffect(() => {
    const initialCode = searchParams.get('ticketCode');
    const initialPhone = searchParams.get('phone');
    if (initialCode && initialPhone) {
      void performLookup(initialCode, initialPhone);
    }
  }, [searchParams, performLookup]);

  // Live updates when admin updates any repair ticket
  useRealtimeEvent(['repair_updated'], () => {
    if (isAuthenticated) {
      void fetchMyTickets(true);
    }
    const initialCode = searchParams.get('ticketCode');
    const initialPhone = searchParams.get('phone');
    if (initialCode && initialPhone) {
      void performLookup(initialCode, initialPhone, true);
    }
  });

  const toggleExpand = (code: string) => {
    setExpandedTicketCode((prev) => (prev === code ? null : code));
  };

  return (
    <section className={`container ${styles.page}`}>
      <header className={styles.header}>
        <h1 className={styles.title}>Your Repairs</h1>
        <p className={styles.subtitle}>
          {isAuthenticated
            ? `Showing all repair tickets linked to ${user?.phone || 'your account'} regardless of status.`
            : 'Sign in with your mobile number to view the live status of all your repairs.'}
        </p>
      </header>

      {/* Specific ticket lookup result (when opened via RepairBookingPage link) */}
      {loading && (
        <div className={styles.searchCard} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Loader2 size={18} className={styles.spin} />
          <span>Loading repair ticket details…</span>
        </div>
      )}

      {error && <ErrorState title="Ticket not found" message={error} />}

      {ticket && (
        <article className={styles.resultCard} style={{ marginBottom: '24px' }}>
          <div className={styles.resultHeader}>
            <div>
              <h2 className={styles.ticketCode}>{ticket.ticket_code}</h2>
              <p className={styles.deviceLine}>
                {ticket.device_type} · {ticket.brand_model} (
                {ticket.service_mode === 'PICKUP' ? 'Doorstep Pickup' : 'Shop Drop-off'})
              </p>
            </div>
            <RepairStatusBadge status={ticket.status} />
          </div>
          <RepairDetailsBody ticket={ticket} />
        </article>
      )}

      {/* Logged-in user's full repair history */}
      {isAuthenticated ? (
        <div>
          {myTicketsLoading && (
            <div className={styles.searchCard} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Loader2 size={18} className={styles.spin} />
              <span>Loading your repair history…</span>
            </div>
          )}

          {!myTicketsLoading && myTicketsError && (
            <ErrorState title="Could not load repairs" message={myTicketsError} />
          )}

          {!myTicketsLoading && !myTicketsError && myTickets.length === 0 && (
            <EmptyState
              title="No repair tickets yet"
              message="You haven't booked any repairs with this mobile number yet."
              icon={<Wrench size={26} />}
            />
          )}

          {!myTicketsLoading && !myTicketsError && myTickets.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className={styles.infoLabel} style={{ marginBottom: 0 }}>
                All Repair Tickets ({myTickets.length})
              </div>
              {myTickets.map((t) => {
                const isExpanded = expandedTicketCode === t.ticket_code;
                return (
                  <article key={t.ticket_code} className={styles.resultCard}>
                    <div
                      className={styles.resultHeader}
                      style={{
                        cursor: 'pointer',
                        marginBottom: isExpanded ? undefined : 0,
                        paddingBottom: isExpanded ? undefined : 0,
                        borderBottom: isExpanded ? undefined : 'none',
                      }}
                      onClick={() => toggleExpand(t.ticket_code)}
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExpanded}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          toggleExpand(t.ticket_code);
                        }
                      }}
                    >
                      <div>
                        <h2 className={styles.ticketCode}>{t.ticket_code}</h2>
                        <p className={styles.deviceLine}>
                          {t.device_type} · {t.brand_model} (
                          {t.service_mode === 'PICKUP' ? 'Doorstep Pickup' : 'Shop Drop-off'})
                        </p>
                        <p className={styles.deviceLine}>
                          Booked on{' '}
                          {new Date(t.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                          {t.estimated_cost !== null && (
                            <>
                              {' '}
                              · Estimated: <strong>{formatCurrency(t.estimated_cost)}</strong>
                            </>
                          )}
                        </p>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <RepairStatusBadge status={t.status} />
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

                    {isExpanded && <RepairDetailsBody ticket={t} />}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        !authLoading &&
        !ticket && (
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
                Want to check all your repair statuses?
              </strong>
              <p className={styles.subtitle} style={{ marginTop: 2 }}>
                Sign in with your mobile number to view every repair — active, ready, delivered, or cancelled.
              </p>
            </div>
            <Link
              to="/login"
              state={{ from: '/track-repair' }}
              className={styles.submitBtn}
              style={{ textDecoration: 'none' }}
            >
              <LogIn size={16} />
              <span>Login to View Repairs</span>
            </Link>
          </div>
        )
      )}
    </section>
  );
}
