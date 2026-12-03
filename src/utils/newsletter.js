// Browser-side memory for the newsletter signup, shared by the homepage
// NewsletterSection and the global NewsletterPopup. Only call
// markNewsletterSubscribed() after BigCommerce has confirmed the subscription.

const SUBSCRIBED_KEY = 'ltf_newsletter_subscribed';

export function isNewsletterSubscribed() {
  try {
    return localStorage.getItem(SUBSCRIBED_KEY) === '1';
  } catch {
    return false; // storage blocked (private mode etc.)
  }
}

export function markNewsletterSubscribed() {
  try {
    localStorage.setItem(SUBSCRIBED_KEY, '1');
  } catch {
    /* storage blocked: nothing to remember */
  }
}
