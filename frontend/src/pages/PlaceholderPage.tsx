import { Link } from 'react-router-dom';
import { ArrowLeft, Construction } from 'lucide-react';
import styles from './PlaceholderPage.module.css';

interface PlaceholderPageProps {
  title: string;
  phase: string;
  description: string;
}

export function PlaceholderPage({ title, phase, description }: PlaceholderPageProps) {
  return (
    <section className={`container ${styles.wrapper}`}>
      <div className={styles.card}>
        <div className={styles.icon} aria-hidden="true">
          <Construction size={28} />
        </div>
        <span className={styles.badge}>{phase}</span>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.text}>{description}</p>
        <Link to="/" className={styles.backLink}>
          <ArrowLeft size={16} />
          <span>Back to Home</span>
        </Link>
      </div>
    </section>
  );
}
