import { useState } from 'preact/hooks';
import type { JSX } from 'preact';
import type { AgreementData } from '../lib/agreement-types';

type Props = {
  initialData: AgreementData;
};

type ChecklistForm = {
  name: string;
  company: string;
  email: string;
  phone: string;
  projectTitle: string;
  topGoals: string;
  targetAudience: string;
  scopeItems: string[];
  thirdPartyServices: string;
  contentReadiness: string;
  brandAssetsStatus: string;
  preferredStack: string;
  existingWebsiteUrl: string;
  hostingPreference: string;
  hardLaunchDeadline: string;
  milestones: string;
  preferredChannel: string;
  timezoneWorkingHours: string;
  additionalNotes: string;
};

const fieldClass = 'mt-2 w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-medium text-brand-text outline-none transition placeholder:font-normal placeholder:text-gray-400 focus:border-brand-primary focus:bg-white focus:ring-4 focus:ring-brand-primary/10 disabled:cursor-not-allowed disabled:opacity-60';
const cardClass = 'rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-7';
const scopeOptions = [
  'User accounts',
  'Payment gateway',
  'Admin dashboard',
  'Search & filters',
  'Email notifications',
  'Reports & analytics',
  'Mobile responsive',
  'Multi-language',
  'Third-party integrations',
  'CMS / content editing',
  'AI / automation',
  'Other',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export default function AgreementChecklist({ initialData }: Props) {
  const [form, setForm] = useState<ChecklistForm>({
    name: initialData.client.name,
    company: initialData.client.company,
    email: initialData.client.email,
    phone: initialData.client.phone,
    projectTitle: initialData.project.title,
    topGoals: '',
    targetAudience: '',
    scopeItems: [],
    thirdPartyServices: '',
    contentReadiness: '',
    brandAssetsStatus: '',
    preferredStack: '',
    existingWebsiteUrl: '',
    hostingPreference: '',
    hardLaunchDeadline: '',
    milestones: '',
    preferredChannel: '',
    timezoneWorkingHours: '',
    additionalNotes: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [status, setStatus] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const filledFields = [
    form.name,
    form.company,
    form.email,
    form.phone,
    form.projectTitle,
    form.topGoals,
    form.targetAudience,
    form.scopeItems.length > 0 ? 'selected' : '',
    form.thirdPartyServices,
    form.contentReadiness,
    form.brandAssetsStatus,
    form.preferredStack,
    form.existingWebsiteUrl,
    form.hostingPreference,
    form.hardLaunchDeadline,
    form.milestones,
    form.preferredChannel,
    form.timezoneWorkingHours,
    form.additionalNotes,
  ].filter((value) => value.trim().length > 0).length;
  const progress = Math.round((filledFields / 19) * 100);

  function updateField<K extends keyof ChecklistForm>(key: K, value: ChecklistForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  const handleSubmit: JSX.GenericEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (isSubmitting || !formElement.reportValidity()) return;

    const contact = {
      name: form.name.trim(),
      company: form.company.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    };
    const checklist = {
      contactConfirmation: contact,
      projectInfo: {
        title: form.projectTitle.trim(),
        goals: form.topGoals.trim(),
        targetAudience: form.targetAudience.trim(),
      },
      scope: {
        items: form.scopeItems,
        thirdPartyServices: form.thirdPartyServices.trim(),
      },
      contentAssets: {
        contentReadiness: form.contentReadiness,
        brandAssetsStatus: form.brandAssetsStatus,
      },
      technicalPreferences: {
        preferredStack: form.preferredStack.trim(),
        existingWebsiteUrl: form.existingWebsiteUrl.trim(),
        hostingPreference: form.hostingPreference,
      },
      timeline: {
        hardLaunchDeadline: form.hardLaunchDeadline.trim(),
        milestones: form.milestones.trim(),
      },
      communication: {
        preferredChannel: form.preferredChannel,
        timezoneWorkingHours: form.timezoneWorkingHours.trim(),
      },
      anythingElse: { notes: form.additionalNotes.trim() },
    };
    const submissionAgreement: AgreementData = {
      ...initialData,
      client: contact,
      project: {
        ...initialData.project,
        title: checklist.projectInfo.title,
      },
    };

    setStatus(null);
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/agreement/checklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agreement: submissionAgreement, checklist, websiteUrl: '' }),
        signal: AbortSignal.timeout(45_000),
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok || !isRecord(result) || result.success !== true) {
        const message = isRecord(result) && typeof result.error === 'string'
          ? result.error
          : 'We could not submit your checklist. Please try again.';
        throw new Error(message);
      }

      setStatus({ kind: 'success', message: 'Checklist received. Taking you to the confirmation page…' });
      window.location.assign('/agreement-thankyou');
    } catch (error) {
      console.error('Unable to submit agreement checklist:', error);
      setStatus({
        kind: 'error',
        message: error instanceof DOMException && error.name === 'TimeoutError'
          ? 'The request took too long. Please try again or email hello@rdelab.in.'
          : error instanceof Error
            ? error.message
            : 'We could not submit your checklist. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section class="mt-10" aria-labelledby="requirements-heading">
      <header class="mb-6">
        <p class="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-secondary">Project discovery</p>
        <h2 id="requirements-heading" class="mt-2 text-2xl font-extrabold tracking-tight text-brand-text md:text-3xl">Confirm your requirements.</h2>
        <p class="mt-2 text-sm leading-6 text-gray-500">Share the details that will help our team shape the right plan for your project.</p>
      </header>

      <div class="mb-6 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm" aria-label="Checklist progress">
        <div class="flex items-center justify-between gap-4 text-sm">
          <strong class="text-brand-text">Your progress</strong>
          <span class="font-bold text-brand-primary">{filledFields} of 19 fields · {progress}%</span>
        </div>
        <div
          class="mt-3 h-2 overflow-hidden rounded-full bg-indigo-50"
          role="progressbar"
          aria-label="Checklist completion"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <div
            class="h-full rounded-full bg-gradient-to-r from-brand-primary to-indigo-400 transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${progress}%` }}
          ></div>
        </div>
      </div>

      <form class="space-y-5" onSubmit={handleSubmit} aria-busy={isSubmitting}>
        <input type="text" name="websiteUrl" tabindex={-1} autocomplete="off" aria-hidden="true" class="absolute -left-[10000px] h-px w-px opacity-0" />

        <fieldset class={cardClass} disabled={isSubmitting}>
          <legend class="px-2 text-lg font-extrabold text-brand-text">1. Contact Confirmation</legend>
          <p class="mb-5 text-xs leading-5 text-gray-500">Confirm the contact details attached to your estimate.</p>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="text-xs font-bold text-gray-600" for="checklist-name">Full Name <span class="text-brand-secondary">*</span>
              <input id="checklist-name" name="name" required maxLength={120} autoComplete="name" class={fieldClass} value={form.name} onInput={(event) => updateField('name', event.currentTarget.value)} />
            </label>
            <label class="text-xs font-bold text-gray-600" for="checklist-company">Company <span class="text-brand-secondary">*</span>
              <input id="checklist-company" name="company" required maxLength={160} autoComplete="organization" class={fieldClass} value={form.company} onInput={(event) => updateField('company', event.currentTarget.value)} />
            </label>
            <label class="text-xs font-bold text-gray-600" for="checklist-email">Email <span class="text-brand-secondary">*</span>
              <input id="checklist-email" name="email" type="email" required maxLength={254} autoComplete="email" class={fieldClass} value={form.email} onInput={(event) => updateField('email', event.currentTarget.value)} />
            </label>
            <label class="text-xs font-bold text-gray-600" for="checklist-phone">Phone <span class="text-brand-secondary">*</span>
              <input id="checklist-phone" name="phone" type="tel" required maxLength={40} autoComplete="tel" class={fieldClass} value={form.phone} onInput={(event) => updateField('phone', event.currentTarget.value)} />
            </label>
          </div>
        </fieldset>

        <fieldset class={cardClass} disabled={isSubmitting}>
          <legend class="px-2 text-lg font-extrabold text-brand-text">2. Project Info</legend>
          <p class="mb-5 text-xs leading-5 text-gray-500">Tell us what you want to achieve and who the project is for.</p>
          <label class="block text-xs font-bold text-gray-600" for="project-title">Project Title <span class="text-brand-secondary">*</span>
            <input id="project-title" name="projectTitle" required maxLength={160} class={fieldClass} value={form.projectTitle} onInput={(event) => updateField('projectTitle', event.currentTarget.value)} />
          </label>
          <label class="mt-4 block text-xs font-bold text-gray-600" for="project-goals">Top 3 Goals <span class="text-brand-secondary">*</span>
            <textarea id="project-goals" name="topGoals" rows={4} required maxLength={3000} placeholder={'1. First goal\n2. Second goal\n3. Third goal'} class={fieldClass} value={form.topGoals} onInput={(event) => updateField('topGoals', event.currentTarget.value)}></textarea>
          </label>
          <label class="mt-4 block text-xs font-bold text-gray-600" for="target-audience">Target Audience <span class="text-brand-secondary">*</span>
            <input id="target-audience" name="targetAudience" required maxLength={1000} placeholder="Who will use this product or service?" class={fieldClass} value={form.targetAudience} onInput={(event) => updateField('targetAudience', event.currentTarget.value)} />
          </label>
        </fieldset>

        <fieldset class={cardClass} disabled={isSubmitting}>
          <legend class="px-2 text-lg font-extrabold text-brand-text">3. Scope Confirmation</legend>
          <p class="mb-5 text-xs leading-5 text-gray-500">Select the features that should be included in the initial scope.</p>
          <div class="grid gap-3 sm:grid-cols-2">
            {scopeOptions.map((item) => (
              <label class="flex items-start gap-3 rounded-xl border border-gray-100 bg-gray-50/70 p-3 text-sm text-gray-700">
                <input
                  type="checkbox"
                  name="scopeItems"
                  value={item}
                  checked={form.scopeItems.includes(item)}
                  class="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand-primary focus:ring-brand-primary"
                  onChange={(event) => {
                    const nextItems = event.currentTarget.checked
                      ? [...form.scopeItems, item]
                      : form.scopeItems.filter((selected) => selected !== item);
                    updateField('scopeItems', nextItems);
                  }}
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
          <label class="mt-4 block text-xs font-bold text-gray-600" for="third-party-services">Which third-party services must we integrate?
            <input id="third-party-services" name="thirdPartyServices" maxLength={1500} placeholder="e.g. Stripe, HubSpot, Google Maps" class={fieldClass} value={form.thirdPartyServices} onInput={(event) => updateField('thirdPartyServices', event.currentTarget.value)} />
          </label>
        </fieldset>

        <fieldset class={cardClass} disabled={isSubmitting}>
          <legend class="px-2 text-lg font-extrabold text-brand-text">4. Content &amp; Assets</legend>
          <p class="mb-5 text-xs leading-5 text-gray-500">Let us know how ready your content and brand materials are.</p>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="block text-xs font-bold text-gray-600" for="content-readiness">Content readiness <span class="text-brand-secondary">*</span>
              <select id="content-readiness" name="contentReadiness" required class={fieldClass} value={form.contentReadiness} onChange={(event) => updateField('contentReadiness', event.currentTarget.value)}>
                <option value="">Choose one</option>
                <option value="Ready">Ready</option>
                <option value="Partially ready">Partially ready</option>
                <option value="Not ready">Not ready</option>
                <option value="Using placeholders">Using placeholders</option>
              </select>
            </label>
            <label class="block text-xs font-bold text-gray-600" for="brand-assets-status">Brand assets status <span class="text-brand-secondary">*</span>
              <select id="brand-assets-status" name="brandAssetsStatus" required class={fieldClass} value={form.brandAssetsStatus} onChange={(event) => updateField('brandAssetsStatus', event.currentTarget.value)}>
                <option value="">Choose one</option>
                <option value="Logo + guide">Logo + guide</option>
                <option value="Logo only">Logo only</option>
                <option value="Need logo">Need logo</option>
                <option value="Need full identity">Need full identity</option>
              </select>
            </label>
          </div>
          <p class="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm font-semibold leading-6 text-orange-900" role="note">
            Media files must be emailed to <a href="mailto:hello@rdelab.in" class="underline decoration-orange-400 underline-offset-2">hello@rdelab.in</a>.
          </p>
        </fieldset>

        <fieldset class={cardClass} disabled={isSubmitting}>
          <legend class="px-2 text-lg font-extrabold text-brand-text">5. Technical Preferences</legend>
          <p class="mb-5 text-xs leading-5 text-gray-500">Share your preferred technologies, current website, and hosting needs.</p>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="block text-xs font-bold text-gray-600" for="preferred-stack">Preferred tech stack
              <input id="preferred-stack" name="preferredStack" maxLength={300} placeholder="e.g. Astro, React, Supabase—or open to advice" class={fieldClass} value={form.preferredStack} onInput={(event) => updateField('preferredStack', event.currentTarget.value)} />
            </label>
            <label class="block text-xs font-bold text-gray-600" for="existing-website-url">Existing website URL
              <input id="existing-website-url" name="existingWebsiteUrl" type="url" maxLength={2048} placeholder="https://example.com" class={fieldClass} value={form.existingWebsiteUrl} onInput={(event) => updateField('existingWebsiteUrl', event.currentTarget.value)} />
            </label>
          </div>
          <label class="mt-4 block text-xs font-bold text-gray-600" for="hosting-preference">Hosting preference <span class="text-brand-secondary">*</span>
            <select id="hosting-preference" name="hostingPreference" required class={fieldClass} value={form.hostingPreference} onChange={(event) => updateField('hostingPreference', event.currentTarget.value)}>
              <option value="">Choose one</option>
              <option value="Rdelab manages">Rdelab manages</option>
              <option value="I have hosting">I have hosting</option>
              <option value="AWS/GCP">AWS/GCP</option>
              <option value="Not decided">Not decided</option>
            </select>
          </label>
        </fieldset>

        <fieldset class={cardClass} disabled={isSubmitting}>
          <legend class="px-2 text-lg font-extrabold text-brand-text">6. Timeline &amp; Milestones</legend>
          <p class="mb-5 text-xs leading-5 text-gray-500">Share any fixed launch dates or sequencing preferences.</p>
          <label class="block text-xs font-bold text-gray-600" for="hard-launch-deadline">Hard launch deadline
            <input id="hard-launch-deadline" name="hardLaunchDeadline" maxLength={200} placeholder="Leave blank if the date is flexible" class={fieldClass} value={form.hardLaunchDeadline} onInput={(event) => updateField('hardLaunchDeadline', event.currentTarget.value)} />
          </label>
          <label class="mt-4 block text-xs font-bold text-gray-600" for="milestone-preferences">Specific milestone preferences
            <textarea id="milestone-preferences" name="milestones" rows={3} maxLength={2000} placeholder="Mention reviews, events, launch dependencies, or approvals." class={fieldClass} value={form.milestones} onInput={(event) => updateField('milestones', event.currentTarget.value)}></textarea>
          </label>
        </fieldset>

        <fieldset class={cardClass} disabled={isSubmitting}>
          <legend class="px-2 text-lg font-extrabold text-brand-text">7. Communication Preferences</legend>
          <p class="mb-5 text-xs leading-5 text-gray-500">Tell us how and when you prefer to collaborate.</p>
          <div class="grid gap-4 sm:grid-cols-2">
            <label class="block text-xs font-bold text-gray-600" for="preferred-channel">Preferred channel <span class="text-brand-secondary">*</span>
              <select id="preferred-channel" name="preferredChannel" required class={fieldClass} value={form.preferredChannel} onChange={(event) => updateField('preferredChannel', event.currentTarget.value)}>
                <option value="">Choose one</option>
                <option value="Email">Email</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Slack">Slack</option>
                <option value="Meet/Zoom">Meet/Zoom</option>
                <option value="Any">Any</option>
              </select>
            </label>
            <label class="block text-xs font-bold text-gray-600" for="timezone-working-hours">Timezone / working hours
              <input id="timezone-working-hours" name="timezoneWorkingHours" maxLength={200} placeholder="e.g. IST, weekdays 10am–5pm" class={fieldClass} value={form.timezoneWorkingHours} onInput={(event) => updateField('timezoneWorkingHours', event.currentTarget.value)} />
            </label>
          </div>
        </fieldset>

        <fieldset class={cardClass} disabled={isSubmitting}>
          <legend class="px-2 text-lg font-extrabold text-brand-text">8. Anything Else?</legend>
          <p class="mb-5 text-xs leading-5 text-gray-500">Add any context, questions, or details we have not covered.</p>
          <label class="block text-xs font-bold text-gray-600" for="additional-notes">Additional notes <span class="font-medium text-gray-400">(optional)</span>
            <textarea id="additional-notes" name="additionalNotes" rows={4} maxLength={3000} placeholder="Anything else you'd like our team to know?" class={fieldClass} value={form.additionalNotes} onInput={(event) => updateField('additionalNotes', event.currentTarget.value)}></textarea>
          </label>
        </fieldset>

        {status && (
          <p
            class={`rounded-2xl border px-5 py-4 text-sm leading-6 ${status.kind === 'success' ? 'border-emerald-100 bg-emerald-50 text-emerald-800' : 'border-red-100 bg-red-50 text-red-700'}`}
            role={status.kind === 'error' ? 'alert' : 'status'}
            aria-live="polite"
          >
            {status.message}
          </p>
        )}

        <div class="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-5">
          <p class="text-xs leading-5 text-indigo-900">Your checklist will be sent securely to Rdelab so our team can prepare for your project conversation. This does not sign a contract or create a payment obligation.</p>
          <button
            type="submit"
            disabled={isSubmitting}
            class="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-primary px-6 py-4 text-sm font-extrabold text-white shadow-lg shadow-brand-primary/20 transition hover:-translate-y-0.5 hover:bg-indigo-600 disabled:cursor-wait disabled:opacity-70 sm:w-auto"
          >
            {isSubmitting ? 'Sending checklist…' : 'Send Requirements Checklist'}
          </button>
        </div>
      </form>
    </section>
  );
}
