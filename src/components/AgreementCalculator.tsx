import { useState } from 'preact/hooks';
import type { JSX } from 'preact';

type ProjectPackage = {
  id: string;
  name: string;
  price: number;
  description: string;
};

type Props = {
  packages: ProjectPackage[];
};

const inputClass = 'mt-2 w-full rounded-xl border border-gray-200 bg-gray-50/70 px-4 py-3.5 text-sm text-brand-text outline-none transition placeholder:text-gray-400 focus:border-brand-primary focus:bg-white focus:ring-4 focus:ring-brand-primary/10';
const currencyFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export default function AgreementCalculator({ packages }: Props) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    company: '',
    projectTitle: '',
  });
  const [packageId, setPackageId] = useState(packages[0]?.id ?? '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const selectedPackage = packages.find((item) => item.id === packageId) ?? packages[0];
  const total = selectedPackage?.price ?? 0;
  const deposit = Math.round(total * 0.4 * 100) / 100;
  const remainingBalance = Math.round((total - deposit) * 100) / 100;

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit: JSX.GenericEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault();
    if (isSubmitting || !selectedPackage) return;

    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/agreement/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          packageId: selectedPackage.id,
        }),
        signal: AbortSignal.timeout(15_000),
      });
      const result: unknown = await response.json().catch(() => null);
      const message = isRecord(result) && typeof result.error === 'string'
        ? result.error
        : 'We could not generate your agreement right now. Please try again.';

      if (!response.ok || !isRecord(result) || typeof result.agreementId !== 'string') {
        throw new Error(message);
      }

      if (!/^RDL-[A-F0-9]{32}$/.test(result.agreementId)) {
        throw new Error('The server returned an invalid agreement reference. Please try again.');
      }

      window.location.assign(`/agreement-success?id=${encodeURIComponent(result.agreementId)}`);
    } catch (error) {
      console.error('Unable to generate agreement:', error);
      setErrorMessage(error instanceof DOMException && error.name === 'TimeoutError'
        ? 'The request took too long. Please check your connection and try again.'
        : error instanceof Error
          ? error.message
          : 'We could not generate your agreement right now. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div class="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)] lg:gap-8">
      <form
        class="rounded-3xl border border-gray-100 bg-white p-6 shadow-xl shadow-indigo-950/5 md:p-9"
        onSubmit={handleSubmit}
        aria-busy={isSubmitting}
      >
        <div class="mb-8">
          <p class="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-secondary">Project details</p>
          <h2 class="mt-2 text-2xl font-extrabold tracking-tight text-brand-text">Let's make it official.</h2>
          <p class="mt-2 text-sm leading-6 text-gray-500">Share a few details to prepare your agreement estimate.</p>
        </div>

        <div class="grid gap-5 sm:grid-cols-2">
          <label class="block text-sm font-bold text-brand-text" for="client-name">
            Your name <span class="text-brand-secondary">*</span>
            <input
              id="client-name"
              name="name"
              type="text"
              autocomplete="name"
              required
              maxLength={120}
              placeholder="Your full name"
              class={inputClass}
              value={form.name}
              onInput={(event) => updateField('name', event.currentTarget.value)}
            />
          </label>

          <label class="block text-sm font-bold text-brand-text" for="client-email">
            Work email <span class="text-brand-secondary">*</span>
            <input
              id="client-email"
              name="email"
              type="email"
              autocomplete="email"
              required
              maxLength={254}
              placeholder="you@company.com"
              class={inputClass}
              value={form.email}
              onInput={(event) => updateField('email', event.currentTarget.value)}
            />
          </label>

          <label class="block text-sm font-bold text-brand-text sm:col-span-2" for="company">
            Company
            <input
              id="company"
              name="company"
              type="text"
              autocomplete="organization"
              maxLength={160}
              placeholder="Company or organization"
              class={inputClass}
              value={form.company}
              onInput={(event) => updateField('company', event.currentTarget.value)}
            />
          </label>
        </div>

        <label class="mt-5 block text-sm font-bold text-brand-text" for="project-title">
          Project title <span class="text-brand-secondary">*</span>
          <input
            id="project-title"
            name="projectTitle"
            type="text"
            required
            maxLength={160}
            placeholder="e.g. Customer booking platform"
            class={inputClass}
            value={form.projectTitle}
            onInput={(event) => updateField('projectTitle', event.currentTarget.value)}
          />
        </label>

        <div class="mt-8">
          <label class="block text-sm font-bold text-brand-text" for="package">
            Choose a package <span class="text-brand-secondary">*</span>
          </label>
          <p class="mt-1 text-xs leading-5 text-gray-500">Select a starting scope. Final scope and terms are confirmed before work begins.</p>
          <select
            id="package"
            name="packageId"
            required
            class="mt-3 w-full rounded-xl border border-gray-200 bg-white px-4 py-4 text-sm font-bold text-brand-text outline-none transition focus:border-brand-primary focus:ring-4 focus:ring-brand-primary/10"
            value={packageId}
            onChange={(event) => setPackageId(event.currentTarget.value)}
          >
            {packages.map((item) => (
              <option value={item.id}>{item.name} — {currencyFormatter.format(item.price)}</option>
            ))}
          </select>

          {selectedPackage && (
            <div class="mt-3 rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
              <p class="text-sm font-extrabold text-brand-text">{selectedPackage.name}</p>
              <p class="mt-1 text-xs leading-5 text-gray-600">{selectedPackage.description}</p>
            </div>
          )}
        </div>

        <p
          class={`mt-5 rounded-xl border px-4 py-3 text-sm ${errorMessage ? 'border-red-100 bg-red-50 text-red-700' : 'hidden'}`}
          role={errorMessage ? 'alert' : 'status'}
          aria-live="polite"
        >
          {errorMessage}
        </p>

        <div class="mt-7 border-t border-gray-100 pt-5">
          <p class="text-xs leading-5 text-gray-500">This is a non-binding estimate. Applicable taxes, final scope, timeline, and delivery terms will be confirmed before work begins.</p>
          <button
            type="submit"
            disabled={isSubmitting}
            class="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-6 py-4 text-sm font-extrabold text-white shadow-lg shadow-brand-primary/25 transition hover:-translate-y-0.5 hover:bg-indigo-600 focus:outline-none focus:ring-4 focus:ring-brand-primary/25 disabled:cursor-wait disabled:opacity-70"
          >
            {isSubmitting ? 'Generating your agreement…' : 'Generate Agreement'}
            {!isSubmitting && (
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 12h14m-7-7 7 7-7 7"></path>
              </svg>
            )}
          </button>
          <p class="mt-3 text-center text-[11px] leading-5 text-gray-400">No payment is collected on this page.</p>
        </div>
      </form>

      <aside class="lg:sticky lg:top-28" aria-labelledby="estimate-heading">
        <div class="overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-xl shadow-indigo-950/10">
          <div class="bg-gradient-to-br from-brand-primary to-indigo-700 p-6 text-white md:p-7">
            <p class="text-[10px] font-extrabold uppercase tracking-[0.18em] text-indigo-100">Live project summary</p>
            <h2 id="estimate-heading" class="mt-2 text-2xl font-extrabold">Your estimate</h2>
            <p class="mt-2 text-sm leading-6 text-indigo-100">Your totals update as you edit the project details.</p>
          </div>

          <div class="p-6 md:p-7">
            <div class="space-y-4 border-b border-gray-100 pb-5">
              <div class="flex justify-between gap-4 text-sm">
                <span class="text-gray-500">Client</span>
                <strong class="max-w-[65%] truncate text-right text-brand-text">{form.name.trim() || 'Your name'}</strong>
              </div>
              <div class="flex justify-between gap-4 text-sm">
                <span class="text-gray-500">Project</span>
                <strong class="max-w-[65%] truncate text-right text-brand-text">{form.projectTitle.trim() || 'Project title'}</strong>
              </div>
              <div class="flex justify-between gap-4 text-sm">
                <span class="text-gray-500">Package</span>
                <strong class="max-w-[65%] text-right text-brand-text">{selectedPackage?.name ?? 'Choose a package'}</strong>
              </div>
            </div>

            <dl class="space-y-4 border-b border-gray-100 py-5">
              <div class="flex items-center justify-between gap-4 text-sm">
                <dt class="text-gray-500">Base price</dt>
                <dd class="font-bold text-brand-text">{currencyFormatter.format(total)}</dd>
              </div>
              <div class="flex items-center justify-between gap-4 text-sm">
                <dt class="text-gray-500">Taxes</dt>
                <dd class="font-semibold text-gray-500">{currencyFormatter.format(0)}</dd>
              </div>
              <div class="flex items-center justify-between gap-4">
                <dt class="font-extrabold text-brand-text">Total estimate</dt>
                <dd class="text-xl font-extrabold text-brand-primary">{currencyFormatter.format(total)}</dd>
              </div>
            </dl>

            <div class="mt-5 rounded-2xl border border-orange-100 bg-orange-50/70 p-4">
              <div class="flex items-center justify-between gap-3">
                <div>
                  <p class="text-xs font-bold text-orange-900">40% kickoff deposit</p>
                  <p class="mt-1 text-[10px] leading-4 text-orange-800/80">Due after the scope and agreement are approved.</p>
                </div>
                <strong class="text-lg font-extrabold text-orange-700">{currencyFormatter.format(deposit)}</strong>
              </div>
              <div class="mt-3 flex justify-between gap-3 border-t border-orange-200/70 pt-3 text-xs">
                <span class="font-semibold text-orange-900">Remaining balance</span>
                <strong class="text-orange-800">{currencyFormatter.format(remainingBalance)}</strong>
              </div>
            </div>

            <p class="mt-5 text-[10px] leading-5 text-gray-400">All amounts are in USD. Remaining balance milestones and taxes are confirmed in the final proposal.</p>
          </div>
        </div>
        <p class="mt-4 flex items-center justify-center gap-2 text-xs font-semibold text-gray-400">
          <svg class="h-4 w-4 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2h-1V7a5 5 0 00-10 0v4H6a2 2 0 00-2 2v6a2 2 0 002 2zm3-10V7a3 3 0 016 0v4"></path>
          </svg>
          Agreement details are kept in a short-lived, secure cookie.
        </p>
      </aside>
    </div>
  );
}
