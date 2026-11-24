import { initializeCloudSync, refreshCloudEconomy } from './cloudSync.js';
import { initializeStoreCurrency } from './storeCurrency.js';
import { playClick, playCombo, playErrorPulse, playGemClink } from './soundEngine.js';

const root = document.querySelector('[data-store-root]');
if (root instanceof HTMLElement) {
  initializeStoreCurrency(root);
  const status = root.querySelector('[data-store-status]');
  const buttons = [...root.querySelectorAll('[data-purchase-product]')];
  const authenticated = root.dataset.storeAuthenticated === 'true';
  const numberFormat = new Intl.NumberFormat('en-IN');
  const products = new Map([
    ['gems_150', { title: '150 Gems', description: '150 Gems for Brain Tycoon' }],
    ['gems_500', { title: '500 Gems', description: '500 Gems for Brain Tycoon' }],
    ['gems_1200', { title: '1200 Gems', description: '1200 Gems for Brain Tycoon' }],
    ['pro_pass_monthly', { title: 'Pro Pass Monthly', description: 'Pro Pass subscription · ₹199 per month' }],
  ]);
  let scriptPromise;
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

  async function loadCheckout() {
    if (window.Razorpay) return;
    if (!scriptPromise) {
      scriptPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => {
          script.remove();
          scriptPromise = undefined;
          reject(new Error('Razorpay Checkout could not be loaded. Check your connection and try again.'));
        };
        document.head.append(script);
      });
    }
    await scriptPromise;
    if (!window.Razorpay) throw new Error('Razorpay Checkout did not initialize.');
  }

  async function postJson(url, payload) {
    const response = await fetch(url, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error('The payment service returned an unreadable response.');
    }
    if (!response.ok) {
      throw new Error(typeof result.error === 'string' ? result.error : 'Payment could not be started.');
    }
    return result;
  }

  async function verifyPayment(paymentResponse, productId) {
    const result = await postJson('/api/razorpay/verify-payment', paymentResponse);
    if (result.status === 'pending') {
      setStatus(result.message || 'Payment is processing. We will update your account when Razorpay confirms it.', 'pending');
      return;
    }
    if (result.status !== 'paid') throw new Error('The payment has not been confirmed yet.');

    if (productId === 'pro_pass_monthly') {
      playCombo();
      try {
        await initializeCloudSync(document.body.dataset.gamePlayerId || undefined);
        await refreshCloudEconomy();
      } catch (error) {
        console.error('Payment settled, but the Pro Pass status could not refresh on this device.', error);
        setStatus('Pro Pass payment confirmed. Your account is active; this device will sync the updated status when online.', 'success');
        return;
      }
      const expiry = result.proExpiresAt ? new Date(result.proExpiresAt) : null;
      setStatus(
        expiry && !Number.isNaN(expiry.getTime())
          ? `Pro Pass is active through ${expiry.toLocaleDateString('en-IN')}.`
          : 'Pro Pass payment confirmed and your account has been updated.',
        'success',
      );
    } else {
      playGemClink();
      try {
        await initializeCloudSync(document.body.dataset.gamePlayerId || undefined);
        await refreshCloudEconomy();
      } catch (error) {
        console.error('Payment settled, but the local Gems balance could not refresh.', error);
        setStatus(`${numberFormat.format(result.gemsAdded || 0)} Gems purchased successfully. Your cloud balance will refresh when sync is available.`, 'success');
        return;
      }
      setStatus(
        result.alreadyApplied
          ? 'This payment was already applied to your account. No duplicate Gems were added.'
          : `${numberFormat.format(result.gemsAdded || 0)} Gems added. Your balance is up to date.`,
        'success',
      );
    }
  }

  async function startCheckout(productId) {
    if (busy) return;
    if (root.dataset.storeCurrency !== 'INR') return;
    const product = products.get(productId);
    if (!product) {
      setStatus('This item is not available.', 'error');
      playErrorPulse();
      return;
    }
    if (!authenticated) {
      setStatus('Sign in before purchasing.', 'error');
      return;
    }

    setBusy(true);
    playClick();
    setStatus('Preparing secure Razorpay checkout…');
    try {
      const order = await postJson('/api/razorpay/create-order', { productId });
      await loadCheckout();

      let completed = false;
      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: 'Rdelab Games',
        description: product.description,
        ...(order.orderId ? { order_id: order.orderId } : {}),
        ...(order.subscriptionId ? { subscription_id: order.subscriptionId } : {}),
        notes: { product_id: productId },
        theme: { color: '#c026d3' },
        handler: async (response) => {
          completed = true;
          setStatus('Payment received. Verifying securely…');
          try {
            await verifyPayment(response, productId);
          } catch (error) {
            console.error('Razorpay payment verification failed.', error);
            playErrorPulse();
            setStatus(error instanceof Error ? error.message : 'Payment verification is temporarily unavailable.', 'error');
          } finally {
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => {
            if (!completed) {
              setStatus('Checkout closed. No payment confirmation was received.');
              setBusy(false);
            }
          },
        },
      };
      const checkout = new window.Razorpay(options);
      checkout.on('payment.failed', (event) => {
        completed = true;
        playErrorPulse();
        const description = event?.error?.description;
        setStatus(typeof description === 'string' ? `Payment failed: ${description}` : 'Payment failed. You have not been credited.', 'error');
        setBusy(false);
      });
      checkout.open();
    } catch (error) {
      console.error('Razorpay checkout could not start.', error);
      playErrorPulse();
      setStatus(error instanceof Error ? error.message : 'Checkout could not start. Please try again.', 'error');
      setBusy(false);
    }
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      void startCheckout(button.dataset.purchaseProduct || '');
    });
  }

  const requestedProduct = new URLSearchParams(window.location.search).get('product');
  if (requestedProduct && products.has(requestedProduct)) {
    const button = buttons.find((candidate) => candidate.dataset.purchaseProduct === requestedProduct);
    button?.focus({ preventScroll: true });
    setStatus(`Selected ${products.get(requestedProduct).title}. Choose the button to continue.`);
  }
}
