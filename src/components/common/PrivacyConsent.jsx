import { Link } from 'react-router-dom';

export const PRIVACY_POLICY_PATH = '/policies/privacy-policy';

/**
 * Notice shown where the site collects personal information (newsletter, quote request, account,
 * checkout): "By <action>, you agree to our Privacy Policy." Links to /policies/privacy-policy.
 */
export function PrivacyConsent({ action, className = '' }) {
  return (
    <p className={`privacy-consent${className ? ` ${className}` : ''}`}>
      By {action}, you agree to our{' '}
      <Link to={PRIVACY_POLICY_PATH} target="_blank" rel="noopener">
        Privacy Policy
      </Link>
      .
    </p>
  );
}
