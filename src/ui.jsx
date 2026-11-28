import { useEffect, useRef } from 'react';

export function PageTitle({ code, title, description, focus = true }) {
  const heading = useRef(null);
  useEffect(() => {
    if (focus) heading.current?.focus({ preventScroll: true });
  }, [title, focus]);
  return (
    <header className="page-heading" data-screen-code={code}>
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      {description && <p className="description">{description}</p>}
    </header>
  );
}

export function Card({ title, description, children, onClick, tone = 'normal' }) {
  return (
    <section className={`panel panel-${tone}`}>
      <h2>{onClick ? <button type="button" className="card-link" onClick={onClick}>{title}<span aria-hidden="true">→</span></button> : title}</h2>
      {description && <p className="description">{description}</p>}
      {children}
    </section>
  );
}

export function ScreenActions({ children, className = '' }) {
  return <div className={`frame-actions ${className}`}>{children}</div>;
}

export function Button({ children, variant = 'primary', type = 'button', className = '', ...props }) {
  return <button className={`button button-${variant} ${className}`} type={type} {...props}>{children}</button>;
}

export function Notice({ children, error = false }) {
  if (!children) return null;
  return <p role={error ? 'alert' : 'status'} className={`notice${error ? ' notice-error' : ''}`}>{children}</p>;
}

export function Field({ label, name, error, children, ...props }) {
  const id = `field-${name}`;
  const shared = { id, name, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? id + '-error' : undefined, ...props };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children ? <div className="select-wrap"><select {...shared}>{children}</select></div> : <input {...shared} />}
      {error && <span className="field-error" id={id + '-error'}>{error}</span>}
    </div>
  );
}

export function ConfirmDialog({ title, children, cancelText, confirmText, onClose, onConfirm }) {
  const dialog = useRef(null);
  const keepButton = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    keepButton.current?.focus();
    return () => { if (element.open) element.close(); };
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="confirm-title" onCancel={event => { event.preventDefault(); onClose(); }}>
      <h2 id="confirm-title">{title}</h2>
      <p className="description">{children}</p>
      <div className="dialog-actions">
        <Button variant="secondary" onClick={onConfirm}>{confirmText}</Button>
        <Button onClick={onClose} ref={keepButton}>{cancelText}</Button>
      </div>
    </dialog>
  );
}
