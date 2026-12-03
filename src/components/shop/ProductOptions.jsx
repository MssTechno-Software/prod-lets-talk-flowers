import { Calendar } from 'lucide-react';
import { isoDateFromToday } from '../../utils/format.js';
import { Dropdown } from '../common/Dropdown.jsx';

// BigCommerce product options (choice, checkbox, date, text, number), styled like the original
// site's size picker, delivery-date field and card-message box. Used by Quick View and the product page.

export function dateBounds(o) {
  const today = isoDateFromToday(0);
  const earliest = o.earliest && ['EARLIEST_DATE', 'RANGE'].includes(o.limitDateBy) ? o.earliest.slice(0, 10) : null;
  const latest = o.latest && ['LATEST_DATE', 'RANGE'].includes(o.limitDateBy) ? o.latest.slice(0, 10) : undefined;
  return { min: earliest && earliest > today ? earliest : today, max: latest };
}

/** Initial value for each option. */
export function initialOptionValues(options) {
  const v = {};
  options.forEach((o) => {
    if (o.type === 'choice') v[o.id] = (o.values.find((x) => x.isDefault) ?? (o.required ? o.values[0] : null))?.id ?? '';
    else if (o.type === 'checkbox') v[o.id] = Boolean(o.checkedByDefault);
    else if (o.type === 'date') v[o.id] = o.defaultValue ? o.defaultValue.slice(0, 10) : '';
    else v[o.id] = o.defaultValue ?? '';
  });
  return v;
}

const isEmpty = (v) => v === '' || v == null || v === false;

/** Required options that have no value yet. */
export function missingRequired(options, values) {
  return options.filter((o) => o.required && isEmpty(values[o.id]));
}

/** Per-option error messages (required + date range). */
export function validateOptions(options, values) {
  const e = {};
  options.forEach((o) => {
    const v = values[o.id];
    if (o.required && isEmpty(v)) e[o.id] = `Please choose ${o.name.toLowerCase()}.`;
    if (o.type === 'date' && v) {
      const { min, max } = dateBounds(o);
      if (v < min || (max && v > max)) e[o.id] = 'Please choose an available date.';
    }
  });
  return e;
}

/** BigCommerce `selectedOptions` input from the form values. */
export function optionsToInput(options, values) {
  const input = {};
  const push = (k, v) => {
    input[k] = [...(input[k] ?? []), v];
  };
  options.forEach((o) => {
    const value = values[o.id];
    if (isEmpty(value)) return;
    if (o.type === 'choice') push('multipleChoices', { optionEntityId: o.id, optionValueEntityId: Number(value) });
    if (o.type === 'checkbox') push('checkboxes', { optionEntityId: o.id, optionValueEntityId: o.values[0]?.id ?? 0 });
    if (o.type === 'date') push('dateFields', { optionEntityId: o.id, date: `${value}T12:00:00Z` });
    if (o.type === 'text') push('textFields', { optionEntityId: o.id, text: String(value) });
    if (o.type === 'multiline') push('multiLineTextFields', { optionEntityId: o.id, text: String(value) });
    if (o.type === 'number') push('numberFields', { optionEntityId: o.id, number: Number(value) });
  });
  return Object.keys(input).length ? input : undefined;
}

function Label({ option, htmlFor, icon }) {
  return (
    <label htmlFor={htmlFor} className="po-label">
      {icon}
      <span>{option.name}</span>
      {!option.required && <em className="po-optional">(optional)</em>}
    </label>
  );
}

function OptionField({ option: o, value, onChange, error, compact }) {
  const id = `opt-${o.id}`;
  const err = error ? <p className="po-error">{error}</p> : null;

  switch (o.type) {
    case 'choice':
      if (o.displayStyle === 'DropdownList' || o.values.length > 6) {
        return (
          <div>
            <Label option={o} htmlFor={id} />
            <Dropdown
              id={id}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="po-input"
              options={[
                ...(!o.required ? [{ value: '', label: 'None' }] : []),
                ...o.values.map((v) => ({ value: v.id, label: v.label })),
              ]}
            />
            {err}
          </div>
        );
      }
      return (
        <div>
          <p className="po-heading">{o.name}</p>
          <div className={`po-choices${compact ? ' is-compact' : ''}`} role="radiogroup" aria-label={o.name}>
            {o.values.map((v) => {
              const active = String(value) === String(v.id);
              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChange(v.id)}
                  className={`po-choice${active ? ' is-active' : ''}`}
                >
                  <span className="po-choice-label">{v.label}</span>
                </button>
              );
            })}
          </div>
          {err}
        </div>
      );
    case 'checkbox':
      return (
        <label className="po-check">
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
          <span>{o.checkboxLabel || o.name}</span>
        </label>
      );
    case 'date': {
      const { min, max } = dateBounds(o);
      return (
        <div>
          <Label option={o} htmlFor={id} icon={<Calendar size={14} className="is-olive" />} />
          <input
            id={id}
            type="date"
            min={min}
            max={max}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={`po-input${error ? ' is-invalid' : ''}`}
          />
          {err}
        </div>
      );
    }
    case 'multiline':
      return (
        <div>
          <Label option={o} htmlFor={id} />
          <textarea
            id={id}
            rows={2}
            maxLength={o.maxLength || undefined}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="po-input po-textarea"
          />
          {err}
        </div>
      );
    case 'number':
    case 'text':
      return (
        <div>
          <Label option={o} htmlFor={id} />
          <input
            id={id}
            type={o.type === 'number' ? 'number' : 'text'}
            min={o.lowest ?? undefined}
            max={o.highest ?? undefined}
            maxLength={o.maxLength || undefined}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="po-input"
          />
          {err}
        </div>
      );
    default:
      return null;
  }
}

export function ProductOptionFields({ options, values, onChange, errors = {}, compact = false }) {
  return (
    <div className="ltf po-fields">
      {options.map((o) => (
        <OptionField
          key={o.id}
          option={o}
          value={values[o.id]}
          error={errors[o.id]}
          compact={compact}
          onChange={(v) => onChange((s) => ({ ...s, [o.id]: v }))}
        />
      ))}
    </div>
  );
}
