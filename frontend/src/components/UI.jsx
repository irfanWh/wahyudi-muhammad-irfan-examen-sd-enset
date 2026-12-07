import React, { useEffect, useId } from 'react';
import { AlertCircle, ArrowRight, Check, ChevronDown, LoaderCircle, X } from 'lucide-react';
import { initials, maskRib, personName, STATUS_LABELS, statusTone } from '../lib/format';

export function Button({ children, variant = 'primary', className = '', loading = false, disabled = false, icon: Icon, ...props }) {
  return (
    <button className={`btn btn--${variant} ${className}`.trim()} type="button" disabled={disabled || loading} {...props}>
      {loading ? <LoaderCircle className="spin" size={17} aria-hidden="true" /> : Icon ? <Icon size={17} aria-hidden="true" /> : null}
      <span>{children}</span>
    </button>
  );
}

export function Badge({ status }) {
  return (
    <span className={`badge badge--${statusTone(status)}`}>
      <span className="badge__dot" aria-hidden="true" />
      {STATUS_LABELS[status] || status}
    </span>
  );
}

export function Avatar({ name, size = 'normal', tint = 0 }) {
  return <span className={`avatar avatar--${size} avatar--tint${tint % 5}`} aria-hidden="true">{initials(name)}</span>;
}

export function PersonLine({ person, subtitle = true }) {
  return (
    <div className="person-line">
      <Avatar name={personName(person)} tint={(person?.lastName?.length || 0) % 5} />
      <div className="person-line__body">
        <strong>{personName(person)}</strong>
        {subtitle && <small>{maskRib(person.rib)}</small>}
      </div>
    </div>
  );
}

export function LoadingState({ rows = 3, label = 'Chargement des données…' }) {
  return (
    <div className="loading-state" role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }, (_, i) => <div className="skeleton skeleton--row" key={i} />)}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon">{Icon && <Icon size={27} strokeWidth={1.7} />}</div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="error-banner" role="alert">
      <AlertCircle size={19} />
      <div><strong>Connexion aux services limitée</strong><span>{message}</span></div>
      {onRetry && <Button variant="outline" onClick={onRetry}>Réessayer</Button>}
    </div>
  );
}

export function Field({ label, hint, error, children, required = false, htmlFor }) {
  return (
    <div className={`field ${error ? 'field--error' : ''}`}>
      <label htmlFor={htmlFor}>{label}{required && <span className="field__required"> *</span>}</label>
      {children}
      {error && <small className="field__error" role="alert">{error}</small>}
      {!error && hint && <small className="field__hint">{hint}</small>}
    </div>
  );
}

export function Modal({ open, onClose, title, eyebrow, description, children, className = '' }) {
  const titleId = useId();
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKeyDown);
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKeyDown); document.body.style.overflow = original; };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`modal ${className}`} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="modal__heading">
          <div>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h2 id={titleId}>{title}</h2>
            {description && <p className="modal__description">{description}</p>}
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Fermer"><X size={20} /></button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="section-heading__actions">{action}</div>}
    </div>
  );
}

export function PageIntro({ eyebrow, title, description, action }) {
  return (
    <div className="page-intro">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-intro__description">{description}</p>
      </div>
      {action && <div className="page-intro__actions">{action}</div>}
    </div>
  );
}

export function TableChevron() {
  return <ArrowRight className="table-arrow" size={18} aria-hidden="true" />;
}

export function SelectChevron() {
  return <ChevronDown className="input-chevron" size={17} aria-hidden="true" />;
}
