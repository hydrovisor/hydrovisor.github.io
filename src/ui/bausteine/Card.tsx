// Baustein Card (design-system/components/Card.md)
import type { ReactNode } from 'react';

interface CardProps {
  title?: string;
  meta?: string;
  /** Kennzeichen rechts im Kopf (z. B. StatusBadge «Vorrätig»; Plan 353) */
  kopf?: ReactNode;
  tone?: 'brand';
  footer?: ReactNode;
  children?: ReactNode;
}

export function Card({ title, meta, kopf, tone, footer, children }: CardProps) {
  return (
    <section className={tone === 'brand' ? 'hv-card hv-card-brand' : 'hv-card'}>
      {title || meta || kopf ? (
        <header className={kopf ? 'hv-card-head hv-card-head-mitte' : 'hv-card-head'}>
          {title ? <h3 className="hv-card-title">{title}</h3> : null}
          {meta ? <span className="hv-card-meta">{meta}</span> : null}
          {kopf}
        </header>
      ) : null}
      {children}
      {footer ? <footer className="hv-card-foot">{footer}</footer> : null}
    </section>
  );
}
