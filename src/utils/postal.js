// Canadian postal code formatting & validation (Canada Post format A1A 1A1), from the original site.
// Delivery fees are not decided here: BigCommerce calculates shipping at checkout.

export const CANADIAN_POSTAL_REGEX = /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z][ ]?\d[ABCEGHJ-NPRSTV-Z]\d$/;

const FORBIDDEN_LETTERS_REGEX = /[DFIOQU]/i;
const INVALID_FIRST_LETTER_REGEX = /^[WZ]/i;

const PROVINCE_BY_PREFIX = {
  A: 'NL', B: 'NS', C: 'PE', E: 'NB', G: 'QC', H: 'QC', J: 'QC', K: 'ON', L: 'ON', M: 'ON', N: 'ON', P: 'ON',
  R: 'MB', S: 'SK', T: 'AB', V: 'BC', X: 'NT', Y: 'YT',
};

// Postal areas outside Toronto whose zones are ON in BigCommerce (see DELIVERY_LOCATIONS in data/navigation.js):
// Pickering and Ajax (L1), Markham (L3, L6), Vaughan (L4, L6), Mississauga (L4, L5).
const GTA_DELIVERY_REGEX = /^L(?:1[STVWXYZ]|3[PRST]|4[HJKLTVWXYZ]|5|6[ABCEG])/;

/** "m4j1l2" -> "M4J 1L2" */
export function formatCanadianPostalInput(raw) {
  const cleaned = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (cleaned.length <= 3) return cleaned;
  return `${cleaned.slice(0, 3)} ${cleaned.slice(3)}`;
}

export function validateCanadianPostalCode(raw) {
  const fail = (formatted, error) => ({ isValid: false, formatted, province: '', zoneLabel: '', error });
  const trimmed = String(raw || '').trim();
  if (!trimmed) return fail('', 'Postal code is required (e.g. M4J 1L2).');

  const formatted = formatCanadianPostalInput(trimmed);
  const compact = formatted.replace(/\s+/g, '');
  if (FORBIDDEN_LETTERS_REGEX.test(compact)) {
    return fail(formatted, 'Invalid letter used. Canadian postal codes never use D, F, I, O, Q, or U.');
  }
  if (INVALID_FIRST_LETTER_REGEX.test(compact)) {
    return fail(formatted, 'Canadian postal codes cannot start with W or Z (e.g. M4J 1L2).');
  }
  if (compact.length < 6) return fail(formatted, 'Enter all 6 characters in A1A 1A1 format (e.g. M4J 1L2).');
  if (!CANADIAN_POSTAL_REGEX.test(formatted)) {
    return fail(formatted, 'Use Canadian Letter-Number-Letter Number-Letter-Number format (e.g. M4J 1L2).');
  }

  const prefix = formatted[0];
  const province = PROVINCE_BY_PREFIX[prefix] || 'ON';
  return {
    isValid: true,
    formatted,
    province,
    zoneLabel:
      prefix === 'M'
        ? 'Toronto Same-Day Studio Delivery'
        : GTA_DELIVERY_REGEX.test(formatted)
          ? 'GTA Same-Day Express Delivery'
          : 'Delivery availability checked at checkout',
    error: '',
  };
}
