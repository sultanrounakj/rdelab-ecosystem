const currencyPreferenceKey = 'rdelab.store.currency.v1';

function detectBrowserCurrency() {
  const isIndiaLocale = (navigator.languages?.length ? navigator.languages : [navigator.language])
    .some((locale) => /(?:^|[-_])IN$/i.test(locale));
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return isIndiaLocale || timeZone === 'Asia/Kolkata' || timeZone === 'Asia/Calcutta'
    ? 'INR'
    : 'USD';
}

function savedCurrency() {
  try {
    const value = localStorage.getItem(currencyPreferenceKey);
    return value === 'INR' || value === 'USD' ? value : '';
  } catch {
    return '';
  }
}

export function initializeStoreCurrency(root) {
  if (root.dataset.currencyInitialized === 'true') return;
  root.dataset.currencyInitialized = 'true';
  const selector = root.querySelector('[data-store-currency-select]');
  const routeHint = root.querySelector('[data-store-route-hint]');
  const initialCurrency = savedCurrency()
    || (root.dataset.defaultCurrency === 'INR' || root.dataset.defaultCurrency === 'USD'
      ? root.dataset.defaultCurrency
      : detectBrowserCurrency());

  function applyCurrency(currency, savePreference = false) {
    const selectedCurrency = currency === 'INR' ? 'INR' : 'USD';
    root.dataset.storeCurrency = selectedCurrency;
    if (selector) selector.value = selectedCurrency;
    root.querySelectorAll('[data-price-inr]').forEach((price) => {
      price.toggleAttribute('hidden', selectedCurrency !== 'INR');
    });
    root.querySelectorAll('[data-price-usd]').forEach((price) => {
      price.toggleAttribute('hidden', selectedCurrency !== 'USD');
    });

    const labels = selectedCurrency === 'INR'
      ? {
          gems_150: 'Buy 150 Gems · ₹49',
          gems_500: 'Buy 500 Gems · ₹149',
          gems_1200: 'Buy 1200 Gems · ₹299',
          pro_pass_monthly: 'Subscribe · ₹199/mo',
        }
      : {
          gems_150: 'Buy 150 Gems · $1.99',
          gems_500: 'Buy 500 Gems · $4.99',
          gems_1200: 'Buy 1200 Gems · $9.99',
          pro_pass_monthly: 'Subscribe · $5.99/mo',
        };
    root.querySelectorAll('[data-purchase-product]').forEach((button) => {
      const label = button.querySelector('[data-purchase-button-label]');
      if (label && labels[button.dataset.purchaseProduct]) {
        label.textContent = labels[button.dataset.purchaseProduct];
      }
    });
    if (routeHint) {
      routeHint.textContent = selectedCurrency === 'INR'
        ? 'INR checkout uses Razorpay. Switch to USD for Lemon Squeezy global checkout.'
        : 'USD checkout uses Lemon Squeezy as Merchant of Record, which calculates applicable VAT and sales tax.';
    }
    if (savePreference) {
      try {
        localStorage.setItem(currencyPreferenceKey, selectedCurrency);
      } catch {
        return;
      }
    }
  }

  selector?.addEventListener('change', () => applyCurrency(selector.value, true));
  applyCurrency(initialCurrency);
}
