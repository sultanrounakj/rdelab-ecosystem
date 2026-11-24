import { initializeCloudSync, refreshCloudEconomy } from './cloudSync.js';
import { playClick, playErrorPulse } from './soundEngine.js';
import { initializeStoreCurrency } from './storeCurrency.js';

const root = document.querySelector('[data-store-root]');
if (root instanceof HTMLElement) {
  initializeStoreCurrency(root);
  const status = root.querySelector('[data-store-status]');
  const buttons = [...root.querySelectorAll('[data-purchase-product]')];
  const authenticated = root.dataset.storeAuthenticated === 'true';
  const products = new Map([
    ['gems_150', '150 Gems'],
    ['gems_500', '500 Gems'],
    ['gems_1200', '1200 Gems'],
    ['pro_pass_monthly', 'Pro Pass Monthly'],
  ]);
  let busy = false;

  function setStatus(message, tone = 'normal') {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle('text-emerald-200', tone === 'success');
    status.classList.toggle('text-rose-200', tone === 'error');
    status.classList.toggle('text-amber-100', tone === 'pending');
    status.classList.toggle('text-slate-300', tone === 'normal');
  }

  function setBusy(value) {
    busy = value;
    for (const button of buttons) {
      button.disabled = value || !authenticated;
      button.setAttribute('aria-busy', String(value));
    }
  }

  async function createCheckout(productId) {
    const response = await fetch('/api/global/create-checkout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    });
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error('The global payment service returned an unreadable response.');
    }
    if (!response.ok) {
      throw new Error(typeof result.error === 'string' ? result.error : 'Global checkout could not be started.');
    }
    return result;
  }

  async function startCheckout(productId) {
    if (busy || root.dataset.storeCurrency !== 'USD') return;
    if (!products.has(productId)) {
      setStatus('This international product is not available.', 'error');
      playErrorPulse();
      return;
    }
    if (!authenticated) {
      setStatus('Sign in before purchasing.', 'error');
      return;
    }

    setBusy(true);
    playClick();
    setStatus(`Preparing Lemon Squeezy checkout for ${products.get(productId)}…`);
    try {
      const result = await createCheckout(productId);
      const checkoutUrl = new URL(result.checkoutUrl);
      if (
        checkoutUrl.protocol !== 'https:'
        || !(checkoutUrl.hostname === 'lemonsqueezy.com' || checkoutUrl.hostname.endsWith('.lemonsqueezy.com'))
      ) {
        throw new Error('The payment provider returned an invalid checkout link.');
      }
      window.location.assign(checkoutUrl);
    } catch (error) {
      console.error('Global checkout could not start.', error);
      playErrorPulse();
      setStatus(error instanceof Error ? error.message : 'Global checkout could not start. Please try again.', 'error');
      setBusy(false);
    }
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      void startCheckout(button.dataset.purchaseProduct || '');
    });
  }

  if (new URLSearchParams(window.location.search).get('global') === 'complete') {
    setStatus('Checkout returned. Lemon Squeezy is confirming your payment; Gems or Pro Pass will appear after the signed webhook settles it.', 'pending');
    if (authenticated) {
      void initializeCloudSync(document.body.dataset.gamePlayerId || undefined)
        .then(() => refreshCloudEconomy())
        .catch((error) => console.error('Global payment return could not refresh the account.', error));
    }
    window.history.replaceState(null, '', '/store');
  }
}
