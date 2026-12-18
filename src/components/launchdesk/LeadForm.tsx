import { useState } from 'preact/hooks';

type Status = 'idle' | 'sending' | 'ok' | 'err';

const fieldClass = 'mt-2 w-full rounded-xl border border-gray-200 bg-brand-bg px-4 py-3 text-sm text-brand-text outline-none transition placeholder:text-gray-400 focus:border-brand-primary focus:bg-brand-card focus:ring-4 focus:ring-brand-primary/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:bg-slate-800';
const selectClass = 'mt-2 w-full rounded-xl border border-gray-200 bg-brand-card px-4 py-3 text-sm text-brand-text outline-none transition focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
const fallbackError = 'Network error. Please WhatsApp us instead.';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export default function LeadForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (event: Event) => {
    event.preventDefault();
    if (status === 'sending') return;

    const form = event.currentTarget;
    if (!(form instanceof HTMLFormElement)) return;

    const formData = new FormData(form);
    const searchParams = new URLSearchParams(window.location.search);
    const value = (name: string) => String(formData.get(name) ?? '');

    setErrorMessage('');
    setStatus('sending');

    try {
      const response = await fetch('/api/launchdesk/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: value('name'),
          business_name: value('business_name'),
          phone: value('phone'),
          city: value('city'),
          package_interest: value('package_interest'),
          message: value('message'),
          website: value('website'),
          utm_source: searchParams.get('utm_source'),
          utm_medium: searchParams.get('utm_medium'),
          utm_campaign: searchParams.get('utm_campaign'),
        }),
      });
      const result: unknown = await response.json().catch(() => null);

      if (response.status === 429) {
        setErrorMessage('Too many submissions. Try again in a few minutes.');
        setStatus('err');
        return;
      }

      if (!response.ok || !isRecord(result) || result.ok !== true) {
        setErrorMessage(
          isRecord(result) && typeof result.error === 'string'
            ? result.error
            : fallbackError,
        );
        setStatus('err');
        return;
      }

      setStatus('ok');
    } catch (error) {
      console.error('Unable to submit LaunchDesk enquiry:', error);
      setErrorMessage(fallbackError);
      setStatus('err');
    } finally {
      setStatus((current) => current === 'sending' ? 'idle' : current);
    }
  };

  if (status === 'ok') {
    return (
      <div class="rounded-3xl border border-emerald-100 bg-emerald-50 p-6 shadow-sm dark:border-emerald-400/30 dark:bg-emerald-400/10 sm:p-8" role="status" aria-live="polite">
        <h3 class="text-xl font-extrabold text-brand-text dark:text-emerald-100">Thanks — we got your enquiry.</h3>
        <p class="mt-2 text-sm leading-6 text-gray-600 dark:text-emerald-200">We'll WhatsApp you within one business day (IST).</p>
      </div>
    );
  }

  return (
    <form
      class="rounded-3xl border border-gray-100 bg-brand-card p-6 shadow-xl shadow-indigo-950/5 dark:border-slate-800 dark:bg-slate-900 sm:p-8"
      onSubmit={handleSubmit}
      aria-busy={status === 'sending'}
    >
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />

      <div class="grid gap-4 sm:grid-cols-2">
        <label class="block text-sm font-bold text-brand-text dark:text-slate-100" for="launchdesk-name">
          Name <span class="text-brand-secondary">*</span>
          <input
            id="launchdesk-name"
            name="name"
            type="text"
            required
            maxLength={120}
            autoComplete="name"
            placeholder="Your full name"
            class={fieldClass}
          />
        </label>

        <label class="block text-sm font-bold text-brand-text dark:text-slate-100" for="launchdesk-business-name">
          Business name <span class="text-brand-secondary">*</span>
          <input
            id="launchdesk-business-name"
            name="business_name"
            type="text"
            required
            maxLength={160}
            autoComplete="organization"
            placeholder="Your business"
            class={fieldClass}
          />
        </label>

        <label class="block text-sm font-bold text-brand-text dark:text-slate-100" for="launchdesk-phone">
          Phone <span class="text-brand-secondary">*</span>
          <input
            id="launchdesk-phone"
            name="phone"
            type="tel"
            required
            minLength={7}
            maxLength={20}
            autoComplete="tel"
            inputMode="tel"
            placeholder="+91 98765 43210"
            class={fieldClass}
          />
        </label>

        <label class="block text-sm font-bold text-brand-text dark:text-slate-100" for="launchdesk-city">
          City <span class="text-brand-secondary">*</span>
          <input
            id="launchdesk-city"
            name="city"
            type="text"
            required
            minLength={2}
            maxLength={80}
            autoComplete="address-level2"
            defaultValue="Patna"
            class={fieldClass}
          />
        </label>

        <label class="block text-sm font-bold text-brand-text dark:text-slate-100 sm:col-span-2" for="launchdesk-package">
          Package interest
          <select
            id="launchdesk-package"
            name="package_interest"
            defaultValue="unsure"
            class={selectClass}
          >
            <option value="starter">Starter</option>
            <option value="growth">Growth</option>
            <option value="pro">Pro</option>
            <option value="retainer">Ongoing retainer</option>
            <option value="quickfix">Quick Fix</option>
            <option value="unsure">Not sure yet</option>
          </select>
        </label>

        <label class="block text-sm font-bold text-brand-text dark:text-slate-100 sm:col-span-2" for="launchdesk-message">
          Tell us a little about what you need <span class="font-normal text-gray-500 dark:text-slate-400">(optional)</span>
          <textarea
            id="launchdesk-message"
            name="message"
            rows={4}
            maxLength={2000}
            placeholder="What are you looking to build or improve?"
            class={fieldClass}
          ></textarea>
        </label>
      </div>

      {status === 'err' && (
        <p class="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-400/10 dark:text-red-200" role="alert" aria-live="polite">
          {errorMessage || fallbackError}
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'sending'}
        class="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-brand-primary px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-brand-primary/25 transition hover:-translate-y-0.5 hover:bg-indigo-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-primary/25 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
      >
        {status === 'sending' ? 'Sending…' : 'Send enquiry'}
      </button>
    </form>
  );
}
