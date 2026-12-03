import { useEffect, useState } from 'react';
import { AlertCircle, Check, CheckCircle2, MapPin, X } from 'lucide-react';
import { DELIVERY_LOCATIONS } from '../../data/navigation.js';
import { useStore } from '../../store/StoreContext.jsx';
import { formatCanadianPostalInput, validateCanadianPostalCode } from '../../utils/postal.js';

// Delivery fees are calculated by BigCommerce at checkout, so none are shown here.
export function DeliveryLocationModal({ open, onClose }) {
  const { deliveryLocation, setDeliveryLocation } = useStore();
  const [postalInput, setPostalInput] = useState(deliveryLocation.postalCode || '');
  const [validation, setValidation] = useState({ isValid: false, error: '', zoneLabel: '' });

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleChange = (e) => {
    const formatted = formatCanadianPostalInput(e.target.value);
    setPostalInput(formatted);
    if (formatted.replace(/\s/g, '').length >= 6) setValidation(validateCanadianPostalCode(formatted));
    else setValidation({ isValid: false, error: '', zoneLabel: '' });
  };

  const handlePostalSubmit = (e) => {
    e.preventDefault();
    const result = validateCanadianPostalCode(postalInput);
    setValidation(result);
    if (!result.isValid) return;
    const prefix = result.formatted[0];
    setDeliveryLocation({
      city:
        prefix === 'M' ? `Toronto (${result.formatted})` : prefix === 'L' ? `GTA (${result.formatted})` : `Canada (${result.formatted})`,
      // Real city for the cart's delivery address: M postal codes are all in Toronto; otherwise unknown.
      cityName: prefix === 'M' ? 'Toronto' : '',
      province: result.province,
      postalCode: result.formatted,
      zoneLabel: result.zoneLabel,
      source: 'postal',
    });
    onClose();
  };

  const inputState = validation.error ? ' is-error' : validation.isValid ? ' is-valid' : '';

  return (
    <div className="ltf ltf-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="delivery-modal-title">
      <div className="ltf-modal animate-fade-up">
        <div className="ltf-modal-head">
          <div className="ltf-modal-head-title">
            <MapPin size={20} />
            <h2 id="delivery-modal-title" className="ltf-modal-h2">
              Choose Delivery Location
            </h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="ltf-modal-close">
            <X size={20} />
          </button>
        </div>

        <div className="ltf-modal-body">
          <p className="ltf-modal-intro">
            Enter a valid Canadian postal code (e.g. <strong>M4J 1L2</strong>) to confirm same-day Toronto &amp; GTA
            hand-delivery. Delivery fees are calculated at checkout.
          </p>

          <form onSubmit={handlePostalSubmit} className="ltf-modal-form">
            <div className="ltf-modal-row">
              <input
                type="text"
                maxLength={7}
                value={postalInput}
                onChange={handleChange}
                placeholder="M4J 1L2"
                aria-label="Postal code"
                className={`ltf-modal-input${inputState}`}
              />
              <button type="submit" className="ltf-modal-submit">
                Update
              </button>
            </div>
            {validation.error && (
              <p className="ltf-modal-msg is-error">
                <AlertCircle size={14} />
                <span>{validation.error}</span>
              </p>
            )}
            {validation.isValid && (
              <p className="ltf-modal-msg is-valid">
                <CheckCircle2 size={14} />
                <span>{validation.zoneLabel}</span>
              </p>
            )}
          </form>

          <div>
            <p className="ltf-modal-label">Popular Toronto &amp; GTA Areas</p>
            <div className="ltf-modal-list">
              {DELIVERY_LOCATIONS.map((loc) => {
                const selected = deliveryLocation.postalCode === loc.postalCode;
                return (
                  <button
                    key={loc.postalCode}
                    type="button"
                    onClick={() => {
                      // An area gives the city; its sample postal code is not the shopper's, so the
                      // cart will still ask for the postal code (see addressFromLocation).
                      setDeliveryLocation({ ...loc, cityName: loc.city.split(' (')[0], source: 'area' });
                      onClose();
                    }}
                    className={`ltf-modal-loc${selected ? ' is-selected' : ''}`}
                  >
                    <div>
                      <p className="ltf-modal-loc-city">
                        {loc.city}, {loc.province}
                      </p>
                      <p className="ltf-modal-loc-sub">
                        {loc.zoneLabel} · {loc.postalCode}
                      </p>
                    </div>
                    {selected && <Check size={16} className="is-olive" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
