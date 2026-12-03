import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import '../../styles/ltf-dropdown.css';

/**
 * Styled drop-in replacement for a native <select> (presentation only).
 *
 * - `options`: [{ value, label }] in display order.
 * - `onChange` is called exactly like a native select's: only when the value changes, with a
 *   change-like event whose `target.value` is the option value as a STRING (as the DOM gives it).
 * - If `value` matches no option, the first option is displayed (native behaviour); state is untouched.
 * - `className` is applied to the trigger so it keeps the form's existing input styling.
 * - `autoComplete` renders a visually hidden native <select> so browser autofill keeps working.
 * - Keyboard: ↑/↓/Home/End/PageUp/PageDown, Enter/Space to choose, Esc/Tab to close, type-ahead.
 *   ARIA "select-only combobox" pattern; focus stays on the trigger.
 */
const MENU_MAX_HEIGHT = 288;
const MENU_MIN_WIDTH = 260;
const GAP = 6;
const CLOSE_MS = 160;

export function Dropdown({
  id,
  name,
  value,
  onChange,
  options,
  className = '',
  autoComplete,
  disabled = false,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}) {
  const uid = useId();
  const listId = `${id || uid}-listbox`;
  const optionId = (i) => `${id || uid}-opt-${i}`;

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const listRef = useRef(null);
  const typeahead = useRef({ text: '', timer: 0 });
  const closeTimer = useRef(0);

  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pos, setPos] = useState(null);

  const current = String(value ?? '');
  const selectedIndex = options.findIndex((o) => String(o.value) === current);
  const shownIndex = selectedIndex >= 0 ? selectedIndex : 0;
  const shown = options[shownIndex];

  const emit = useCallback(
    (nextValue) => {
      const v = String(nextValue);
      if (v === current) return; // native selects only fire onChange on an actual change
      const target = { value: v, id, name };
      onChange?.({ target, currentTarget: target, type: 'change' });
    },
    [current, id, name, onChange],
  );

  const openMenu = useCallback(
    (index = shownIndex) => {
      if (disabled || !options.length) return;
      window.clearTimeout(closeTimer.current);
      setActiveIndex(Math.max(0, Math.min(index, options.length - 1)));
      setMounted(true);
      setOpen(true);
    },
    [disabled, options.length, shownIndex],
  );

  const closeMenu = useCallback(({ refocus = false } = {}) => {
    setOpen(false);
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setMounted(false), CLOSE_MS);
    if (refocus) triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const choose = (index) => {
    const option = options[index];
    if (option) emit(option.value);
    closeMenu({ refocus: true });
  };

  // Position the menu under (or above, if there's no room) the trigger. Fixed + portal so it's
  // never clipped by modals or overflow containers.
  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > window.innerHeight) {
      closeMenu();
      return;
    }
    const wanted = Math.min(MENU_MAX_HEIGHT, options.length * 44 + 14);
    const below = window.innerHeight - r.bottom - GAP - 12;
    const above = r.top - GAP - 12;
    const up = below < Math.min(wanted, 180) && above > below;
    // At least as wide as the trigger; narrow triggers get a roomier menu (kept on screen).
    const width = Math.max(r.width, Math.min(MENU_MIN_WIDTH, window.innerWidth - 16));
    setPos({
      left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
      width,
      up,
      top: up ? undefined : r.bottom + GAP,
      bottom: up ? window.innerHeight - r.top + GAP : undefined,
      maxHeight: Math.max(120, Math.min(MENU_MAX_HEIGHT, up ? above : below)),
    });
  }, [closeMenu, options.length]);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  // While open: follow scroll/resize, close on outside press.
  useEffect(() => {
    if (!open) return undefined;
    let frame = 0;
    const onMove = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(place);
    };
    const onPointerDown = (e) => {
      if (triggerRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
      closeMenu();
    };
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, [open, place, closeMenu]);

  // Keep the active option visible.
  useEffect(() => {
    if (!open || !listRef.current) return;
    listRef.current.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex, pos]);

  useEffect(
    () => () => {
      window.clearTimeout(closeTimer.current);
      window.clearTimeout(typeahead.current.timer);
    },
    [],
  );

  const findByTyping = (char, from) => {
    const t = typeahead.current;
    window.clearTimeout(t.timer);
    t.text += char.toLowerCase();
    t.timer = window.setTimeout(() => {
      t.text = '';
    }, 600);
    const n = options.length;
    // Repeating one letter cycles through options with that letter; otherwise match the prefix.
    const cycling = t.text.length > 1 && [...t.text].every((c) => c === t.text[0]);
    const needle = cycling ? t.text[0] : t.text;
    const start = cycling || t.text.length === 1 ? from + 1 : from;
    for (let k = 0; k < n; k += 1) {
      const i = (start + k) % n;
      if (String(options[i].label).toLowerCase().startsWith(needle)) return i;
    }
    return -1;
  };

  const onKeyDown = (e) => {
    if (disabled) return;
    const last = options.length - 1;
    const isChar = e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;

    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        openMenu();
      } else if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        openMenu(e.key === 'Home' ? 0 : last);
      } else if (isChar) {
        const i = findByTyping(e.key, shownIndex);
        openMenu(i >= 0 ? i : shownIndex);
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveIndex((i) => Math.min(last, i + 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (e.altKey) choose(activeIndex);
        else setActiveIndex((i) => Math.max(0, i - 1));
        break;
      case 'Home':
        e.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setActiveIndex(last);
        break;
      case 'PageDown':
        e.preventDefault();
        setActiveIndex((i) => Math.min(last, i + 10));
        break;
      case 'PageUp':
        e.preventDefault();
        setActiveIndex((i) => Math.max(0, i - 10));
        break;
      case 'Enter':
        e.preventDefault();
        choose(activeIndex);
        break;
      case ' ':
        e.preventDefault();
        if (typeahead.current.text) {
          const i = findByTyping(' ', activeIndex);
          if (i >= 0) setActiveIndex(i);
        } else {
          choose(activeIndex);
        }
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation(); // don't also close a surrounding modal
        closeMenu();
        break;
      case 'Tab':
        closeMenu();
        break;
      default:
        if (isChar) {
          const i = findByTyping(e.key, activeIndex);
          if (i >= 0) setActiveIndex(i);
        }
    }
  };

  const isPlaceholder = current === '' && selectedIndex >= 0;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? optionId(activeIndex) : undefined}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        disabled={disabled}
        className={`${className} ltf-dd-trigger${open ? ' is-open' : ''}`}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={onKeyDown}
      >
        <span className={`ltf-dd-value${isPlaceholder ? ' is-placeholder' : ''}`}>{shown?.label ?? ''}</span>
        <ChevronDown size={16} className="ltf-dd-arrow" aria-hidden="true" />
      </button>

      {autoComplete && (
        // Hidden native control so the browser can still autofill this field.
        <select
          className="ltf-dd-native"
          tabIndex={-1}
          aria-hidden="true"
          name={name}
          autoComplete={autoComplete}
          value={current}
          onChange={(e) => emit(e.target.value)}
        >
          {options.map((o, i) => (
            <option key={`${i}-${o.value}`} value={String(o.value)}>
              {o.label}
            </option>
          ))}
        </select>
      )}

      {mounted &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            className={`ltf-dd-menu${pos.up ? ' is-up' : ''}${open ? '' : ' is-closing'}`}
            style={{ left: pos.left, width: pos.width, top: pos.top, bottom: pos.bottom }}
            onMouseDown={(e) => e.preventDefault() /* keep focus on the trigger */}
          >
            <ul ref={listRef} id={listId} role="listbox" aria-labelledby={id} className="ltf-dd-list" style={{ maxHeight: pos.maxHeight }}>
              {options.map((o, i) => {
                const selected = i === selectedIndex;
                return (
                  <li
                    key={`${i}-${o.value}`}
                    id={optionId(i)}
                    data-index={i}
                    role="option"
                    aria-selected={selected}
                    className={`ltf-dd-option${i === activeIndex ? ' is-active' : ''}${selected ? ' is-selected' : ''}`}
                    onMouseMove={() => i !== activeIndex && setActiveIndex(i)}
                    onClick={() => choose(i)}
                  >
                    <span className="ltf-dd-option-label">{o.label}</span>
                    {selected && <Check size={15} strokeWidth={2.5} className="ltf-dd-check" aria-hidden="true" />}
                  </li>
                );
              })}
            </ul>
          </div>,
          document.body,
        )}
    </>
  );
}
