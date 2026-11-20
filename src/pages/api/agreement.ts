import type { APIRoute } from 'astro';
import nodemailer from 'nodemailer';
import { projectPackages } from '../../lib/project-packages';

export const prerender = false;

const legacyProjectPackages = [
  { id: 'starter-web-app', name: 'Starter Web App', price: 1500 },
  { id: 'custom-saas', name: 'Custom SaaS', price: 5000 },
  { id: 'enterprise-ai', name: 'Enterprise AI', price: 10000 },
] as const;

const response = (body: { error: string } | { success: true }, status: number) => new Response(
  JSON.stringify(body),
  {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  },
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown, maxLength: number) {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text.length <= maxLength ? text : null;
}

function readStringList(value: unknown, maxItems: number, maxLength: number) {
  if (!Array.isArray(value) || value.length > maxItems) return null;
  const list = value.map((item) => readText(item, maxLength));
  return list.every((item) => item !== null) ? list as string[] : null;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character);
}

function readSectionText(section: Record<string, unknown>, key: string, maxLength: number) {
  return readText(section[key], maxLength);
}

export const POST: APIRoute = async ({ request }) => {
  let payload: unknown;
  try {
    if (!request.headers.get('content-type')?.includes('application/json')) {
      return response({ error: 'Use JSON to submit your requirements.' }, 415);
    }
    payload = await request.json();
  } catch {
    return response({ error: 'Request body could not be parsed.' }, 400);
  }

  if (!isRecord(payload) || !isRecord(payload.agreement) || !isRecord(payload.checklist)) {
    return response({ error: 'Agreement and checklist details are required.' }, 400);
  }

  const agreement = payload.agreement;
  const client = agreement.client;
  const project = agreement.project;
  const pricing = agreement.pricing;
  const checklist = payload.checklist;

  if (!isRecord(client) || !isRecord(project) || !isRecord(pricing)) {
    return response({ error: 'Agreement details are incomplete.' }, 400);
  }

  const agreementId = readText(agreement.agreementId, 32);
  const name = readText(client.name, 120);
  const company = readText(client.company, 160);
  const email = readText(client.email, 254);
  const phone = readText(client.phone, 40);
  const projectTitle = readText(project.title, 160);
  const packageName = readText(project.packageName, 80);
  const packageId = project.packageId;
  const currentPackage = typeof packageId === 'string'
    ? projectPackages.find((projectPackage) => projectPackage.id === packageId)
    : undefined;
  const legacyPackage = typeof packageId === 'string'
    ? legacyProjectPackages.find((projectPackage) => projectPackage.id === packageId)
    : undefined;
  const selectedPackage = currentPackage ?? legacyPackage;
  const total = pricing.total;
  const deposit = pricing.kickoffDeposit;
  const milestonePayment = pricing.midMilestone;
  const finalDelivery = pricing.finalDelivery;
  const paymentScheduleValid = typeof total === 'number'
    && Number.isFinite(total)
    && typeof deposit === 'number'
    && Number.isFinite(deposit)
    && (currentPackage
      ? pricing.depositPercent === 30
        && typeof milestonePayment === 'number'
        && Number.isFinite(milestonePayment)
        && typeof finalDelivery === 'number'
        && Number.isFinite(finalDelivery)
        && Math.round(total * 0.3 * 100) / 100 === deposit
        && Math.round(total * 0.4 * 100) / 100 === milestonePayment
        && Math.round((total - deposit - milestonePayment) * 100) / 100 === finalDelivery
      : Boolean(legacyPackage)
        && pricing.depositPercent === 40
        && Math.round(total * 0.4 * 100) / 100 === deposit);

  if (
    !agreementId
    || !/^RDL-[A-F0-9]{4}$/.test(agreementId)
    || !name
    || !email
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || company === null
    || !phone
    || !projectTitle
    || !packageName
    || !selectedPackage
    || selectedPackage.name !== packageName
    || pricing.currency !== 'USD'
    || pricing.basePrice !== selectedPackage.price
    || pricing.taxes !== 0
    || total !== selectedPackage.price
    || typeof total !== 'number'
    || !Number.isFinite(total)
    || !paymentScheduleValid
  ) {
    return response({ error: 'Please generate a valid agreement and check the contact details.' }, 400);
  }

  if (typeof payload.websiteUrl === 'string' && payload.websiteUrl.trim()) {
    return response({ error: 'Unable to submit this request.' }, 400);
  }

  const section1 = checklist.contactConfirmation;
  const section2 = checklist.projectInfo;
  const section3 = checklist.scope;
  const section4 = checklist.contentAssets;
  const section5 = checklist.technicalPreferences;
  const section6 = checklist.timeline;
  const section7 = checklist.communication;
  const section8 = checklist.anythingElse;
  if (
    !isRecord(section1)
    || !isRecord(section2)
    || !isRecord(section3)
    || !isRecord(section4)
    || !isRecord(section5)
    || !isRecord(section6)
    || !isRecord(section7)
    || !isRecord(section8)
  ) {
    return response({ error: 'Please complete all eight requirements sections.' }, 400);
  }

  const confirmedName = readSectionText(section1, 'name', 120);
  const confirmedCompany = readSectionText(section1, 'company', 160);
  const confirmedEmail = readSectionText(section1, 'email', 254);
  const confirmedPhone = readSectionText(section1, 'phone', 40);
  const confirmedProject = readSectionText(section2, 'title', 160);
  const projectGoals = readSectionText(section2, 'goals', 3000);
  const targetUsers = readSectionText(section2, 'targetUsers', 1000);
  const successCriteria = readSectionText(section2, 'successCriteria', 1500);
  const scopeItems = readStringList(section3.items, 20, 120);
  const scopeNotes = readSectionText(section3, 'notes', 1500);
  const contentStatus = readSectionText(section4, 'contentStatus', 100);
  const assetTypes = readStringList(section4.assetTypes, 12, 100);
  const contentNotes = readSectionText(section4, 'notes', 1500);
  const preferredStack = readSectionText(section5, 'preferredStack', 300);
  const integrations = readSectionText(section5, 'integrations', 1500);
  const hostingPreference = readSectionText(section5, 'hostingPreference', 300);
  const targetDate = readSectionText(section6, 'targetDate', 20);
  const milestones = readSectionText(section6, 'milestones', 1500);
  const urgency = readSectionText(section6, 'urgency', 100);
  const preferredChannel = readSectionText(section7, 'preferredChannel', 100);
  const timezone = readSectionText(section7, 'timezone', 100);
  const updateCadence = readSectionText(section7, 'updateCadence', 100);
  const bestTime = readSectionText(section7, 'bestTime', 200);
  const additionalNotes = readSectionText(section8, 'notes', 3000);
  const confirmation = section1.confirmed;

  if (
    confirmedName !== name
    || confirmedCompany !== company
    || confirmedEmail !== email
    || confirmedPhone !== phone
    || confirmedProject !== projectTitle
    || !projectGoals
    || !targetUsers
    || !successCriteria
    || !scopeItems
    || !scopeNotes
    || !contentStatus
    || !assetTypes
    || !contentNotes
    || !preferredStack
    || !integrations
    || !hostingPreference
    || !targetDate
    || !milestones
    || !urgency
    || !preferredChannel
    || !timezone
    || !updateCadence
    || !bestTime
    || additionalNotes === null
    || confirmation !== true
  ) {
    return response({ error: 'Please complete all required checklist fields and confirm your contact details.' }, 400);
  }

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT);
  const smtpUser = process.env.SMTP_USER;
  const smtpPassword = process.env.SMTP_PASSWORD;
  const smtpFrom = process.env.SMTP_FROM || smtpUser;

  if (!smtpHost || !Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535 || !smtpUser || !smtpPassword || !smtpFrom) {
    console.error('Agreement email delivery is unavailable: SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASSWORD must be configured.');
    return response({ error: 'Email delivery is not configured yet. Please contact hello@rdelab.in directly.' }, 503);
  }

  const mailSections = [
    ['Contact Confirmation', [
      `Name: ${confirmedName}`,
      `Company: ${confirmedCompany || 'Not provided'}`,
      `Email: ${confirmedEmail}`,
      `Phone: ${confirmedPhone}`,
      `Confirmed: ${confirmation ? 'Yes' : 'No'}`,
    ]],
    ['Project Info', [
      `Project: ${confirmedProject}`,
      `Package: ${packageName}`,
      `Total estimate: USD ${total.toFixed(2)}`,
      ...(currentPackage && typeof milestonePayment === 'number' && typeof finalDelivery === 'number'
        ? [
          `30% advance payment: USD ${deposit.toFixed(2)}`,
          `40% mid-milestone: USD ${milestonePayment.toFixed(2)}`,
          `30% final delivery: USD ${finalDelivery.toFixed(2)}`,
        ]
        : [`40% kickoff deposit: USD ${deposit.toFixed(2)}`]),
      `Agreement ID: ${agreementId}`,
      `Goals: ${projectGoals}`,
      `Target users: ${targetUsers}`,
      `Success criteria: ${successCriteria}`,
    ]],
    ['Scope Confirmation', [`Selected scope: ${scopeItems.join(', ') || 'None selected'}`, `Notes: ${scopeNotes}`]],
    ['Content & Assets', [`Content status: ${contentStatus}`, `Assets: ${assetTypes.join(', ') || 'None selected'}`, `Notes: ${contentNotes}`]],
    ['Technical Preferences', [`Preferred stack: ${preferredStack}`, `Integrations: ${integrations}`, `Hosting: ${hostingPreference}`]],
    ['Timeline', [`Target date: ${targetDate}`, `Milestones: ${milestones}`, `Urgency: ${urgency}`]],
    ['Communication', [`Preferred channel: ${preferredChannel}`, `Timezone: ${timezone}`, `Update cadence: ${updateCadence}`, `Best time: ${bestTime}`]],
    ['Anything Else', [additionalNotes]],
  ] as const;

  const text = mailSections
    .map(([heading, lines]) => `${heading}\n${lines.join('\n')}`)
    .join('\n\n');
  const html = mailSections.map(([heading, lines]) => `
    <section>
      <h2>${escapeHtml(heading)}</h2>
      <ul>${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join('')}</ul>
    </section>
  `).join('');

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
      auth: { user: smtpUser, pass: smtpPassword },
    });

    await transporter.sendMail({
      from: smtpFrom,
      to: 'hello@rdelab.in',
      replyTo: email,
      subject: `Agreement requirements ${agreementId} — ${projectTitle.replace(/[\r\n]/g, ' ')}`,
      text,
      html,
    });

    return response({ success: true }, 200);
  } catch (error) {
    console.error('Failed to send agreement requirements email:', error);
    return response({ error: 'We could not send your requirements right now. Please try again or email hello@rdelab.in.' }, 502);
  }
};
