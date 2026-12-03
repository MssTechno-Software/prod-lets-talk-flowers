import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Mail } from 'lucide-react';
import { isContactValid, validateContact } from '../../store/useCheckoutDetails.js';
import '../../styles/delivery.css';
import '../../styles/checkout.css';

// The CUSTOMER's own contact details (the person ordering) — not the recipient, whose name and phone
// are asked for separately in the delivery section.

export function FieldError({ children }) {
  if (!children) return null;
  return (
    <p className="ltf-modal-msg is-error" role="alert">
      <AlertCircle size={14} />
      <span>{children}</span>
    </p>
  );
}

export function TextField({ id, label, error, ...props }) {
  return (
    <div className="dlv-field">
      <label htmlFor={id} className="dlv-label">
        {label}
      </label>
      <input
        id={id}
        className={`dlv-input${error ? ' is-error' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {error && (
        <span id={`${id}-error`}>
          <FieldError>{error}</FieldError>
        </span>
      )}
    </div>
  );
}

export function ContactFields({ contact, onChange, errors = {}, disabled = false, idPrefix = 'contact' }) {
  const set = (name) => (e) => onChange({ ...contact, [name]: e.target.value });
  return (
    <div className="dlv-grid co-grid-2">
      <TextField
        id={`${idPrefix}-first`}
        label="Your first name"
        autoComplete="given-name"
        value={contact.firstName}
        disabled={disabled}
        error={errors.firstName}
        onChange={set('firstName')}
        maxLength={60}
      />
      <TextField
        id={`${idPrefix}-last`}
        label="Your last name"
        autoComplete="family-name"
        value={contact.lastName}
        disabled={disabled}
        error={errors.lastName}
        onChange={set('lastName')}
        maxLength={60}
      />
      <TextField
        id={`${idPrefix}-email`}
        label="Your email address"
        type="email"
        autoComplete="email"
        value={contact.email}
        disabled={disabled}
        error={errors.email}
        onChange={set('email')}
        maxLength={255}
      />
      <TextField
        id={`${idPrefix}-phone`}
        label="Your phone number"
        type="tel"
        autoComplete="tel"
        value={contact.phone}
        disabled={disabled}
        error={errors.phone}
        placeholder="416-555-0123"
        onChange={set('phone')}
        maxLength={30}
      />
    </div>
  );
}

/**
 * Contact details card used on the bag page and the checkout Details step.
 * - Nothing saved yet: the form is shown and every keystroke is saved (so "Proceed" works without an extra
 *   click); it stays open while the shopper types, until they press Save.
 * - Saved: a read-only summary with "Edit". Editing works on a draft; Save validates, Cancel discards.
 * `validateSignal`: bump it (e.g. on "Proceed") to show the errors of incomplete details.
 * `onEditingChange(true|false)`: lets the page block moving on while there are unsaved edits.
 */
export function ContactCard({
  contact,
  onSave,
  locked = false,
  className = 'dlv-card',
  idPrefix = 'contact',
  validateSignal = 0,
  onEditingChange,
  cardRef,
}) {
  const saved = isContactValid(contact);
  const [editing, setEditing] = useState(false); // editing an already saved contact
  const [draft, setDraft] = useState(contact);
  const [errors, setErrors] = useState({});
  const [typing, setTyping] = useState(false); // first entry in progress (kept open until Save)
  const firstEntry = !editing && (!saved || typing);
  const showForm = !locked && (editing || typing || !saved);
  const lastSignal = useRef(validateSignal);

  useEffect(() => onEditingChange?.(editing), [editing, onEditingChange]);

  useEffect(() => {
    if (validateSignal === lastSignal.current) return;
    lastSignal.current = validateSignal;
    setErrors(validateContact(editing ? draft : contact));
  }, [validateSignal, editing, draft, contact]);

  const startEdit = () => {
    setDraft(contact);
    setErrors({});
    setEditing(true);
  };
  const onChange = (next) => {
    // Clear an error as soon as that field becomes valid.
    setErrors((e) => {
      const now = validateContact(next);
      return Object.fromEntries(Object.keys(e).filter((k) => now[k]).map((k) => [k, now[k]]));
    });
    if (firstEntry) {
      setTyping(true);
      onSave(next);
    } else setDraft(next);
  };
  const save = (e) => {
    e.preventDefault();
    const values = editing ? draft : contact;
    const errs = validateContact(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onSave({
      email: values.email.trim(),
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      phone: values.phone.trim(),
    });
    setEditing(false);
    setTyping(false);
  };

  return (
    <section className={`${className} co-contact-card${showForm ? ' is-editing' : ''}`} aria-labelledby={`${idPrefix}-title`} ref={cardRef}>
      <div className="co-card-head">
        <div className="dlv-head">
          <Mail size={20} className="is-olive" />
          <h2 id={`${idPrefix}-title`} className="dlv-title">
            Your Contact Details
          </h2>
        </div>
        {!showForm && !locked && (
          <button type="button" className="co-edit-btn" onClick={startEdit}>
            Edit
          </button>
        )}
      </div>

      {showForm ? (
        <form onSubmit={save} noValidate className="dlv-form">
          <p className="dlv-muted">
            The person placing the order — we&rsquo;ll send the confirmation and delivery updates here. We&rsquo;ll remember
            these for next time.
          </p>
          <ContactFields idPrefix={idPrefix} contact={firstEntry ? contact : draft} errors={errors} onChange={onChange} />
          {(editing || typing) && (
            <div className="dlv-actions">
              {editing && (
                <button
                  type="button"
                  className="dlv-link"
                  onClick={() => {
                    setEditing(false);
                    setErrors({});
                  }}
                >
                  Cancel
                </button>
              )}
              <button type="submit" className="ltf-modal-submit">
                Save contact details
              </button>
            </div>
          )}
        </form>
      ) : (
        <dl className="co-contact-summary">
          <div>
            <dt>Name</dt>
            <dd>{[contact.firstName, contact.lastName].filter(Boolean).join(' ')}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{contact.email}</dd>
          </div>
          <div>
            <dt>Your phone</dt>
            <dd>{contact.phone}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}
