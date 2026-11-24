const effectiveDate = 'November 24, 2026';

export const legalDocuments = {
  'gdpr-dpdp': {
    title: 'GDPR & DPDP Data Rights',
    description: 'Learn how to exercise privacy rights under applicable GDPR and Indian DPDP requirements.',
    effectiveDate,
    intro: 'This notice explains how to exercise privacy rights when Rdelab Technologies handles personal data. The rights available to you depend on where you live and which privacy laws apply.',
    sections: [
      {
        heading: 'Who is responsible for your data?',
        paragraphs: [
          'Rdelab Technologies, based in Pune, Maharashtra, India, is responsible for the personal data it collects through rdelab.in, its account experiences, and its products, subject to the role it performs for a particular service.',
          'For privacy requests or concerns, contact hello@rdelab.in. Please do not send passwords, payment-card details, or other sensitive information in your request.',
        ],
      },
      {
        heading: 'Your rights under the GDPR',
        paragraphs: [
          'If the General Data Protection Regulation applies to our processing of your personal data, you may have the right to request access, correction, deletion, restriction of processing, or a copy of data you provided. You may also object to certain processing, withdraw consent where consent is the legal basis, and complain to your local data protection authority.',
          'These rights are subject to applicable exceptions. We may need to verify your identity before acting on a request.',
        ],
      },
      {
        heading: 'Your rights under India’s DPDP framework',
        paragraphs: [
          'Where applicable under India’s Digital Personal Data Protection Act and its rules, you may request information about the personal data we process, correction or updating of inaccurate data, erasure where retention is no longer required, and grievance redressal. You may withdraw consent and nominate another person to exercise rights in the circumstances provided by law.',
          'Withdrawing consent does not affect processing that took place before withdrawal or processing permitted on another lawful basis. Some data may need to be retained to meet legal, security, or contractual obligations.',
        ],
      },
      {
        heading: 'How to submit a request',
        paragraphs: [
          'Email hello@rdelab.in with the subject “Privacy Request.” Tell us which right you want to exercise, the account or service involved, and a safe way to contact you. We will verify the request, respond within the period required by applicable law, and explain if we cannot fulfil it in full.',
          'You may also contact us to raise a grievance about how your information is handled. We will review it and communicate the outcome using the contact details you provide.',
        ],
      },
      {
        heading: 'Children and representatives',
        paragraphs: [
          'If you are a parent, guardian, or other authorised representative making a request for someone else, include enough information for us to verify your authority. We apply age-related safeguards and parental-consent requirements where applicable law requires them.',
        ],
      },
      {
        heading: 'International processing and this notice',
        paragraphs: [
          'Our infrastructure and service providers may process information in countries other than the country where you live. Where required, we use applicable transfer safeguards and contractual protections.',
          `This notice is effective ${effectiveDate}. We may update it as our services or legal obligations change. The latest version will be published on this page.`,
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    description: 'How Rdelab Technologies collects, uses, shares, and protects personal information.',
    effectiveDate,
    intro: 'Your privacy matters. This policy describes the information Rdelab Technologies handles when you visit our website, create an account, contact us, or use our products and services.',
    sections: [
      {
        heading: 'Information we collect',
        paragraphs: ['Depending on how you use Rdelab, we may collect:'],
        bullets: [
          'Contact and account details such as your name, email address, company, role, and information you submit in forms.',
          'For student accounts, education and contact details such as phone and WhatsApp numbers, country, city, address, current class or grade, school, curriculum, and optional parent or guardian contact details. For business and vendor accounts, we may collect company details, project needs, services, experience, portfolio, and service regions. For Gen-Z accounts, we collect an age range, interests, and optional guardian details. A profile photo is optional for every account type.',
          'Project and support information, including requirements, messages, files, and communications you choose to send us.',
          'Technical and usage data such as device and browser details, pages visited, approximate diagnostic information, and security logs.',
          'Information needed to provide a feature you choose to use, such as messages submitted to an AI tool or documents submitted for processing.',
          'For Brain Tycoon and its games, gameplay progress such as puzzle levels, high scores, streaks, booster use, campus upgrades, and transaction status.',
        ],
      },
      {
        heading: 'Local storage, accounts, and cloud progress',
        paragraphs: [
          'Brain Tycoon can save guest progress and preferences in browser local storage on your device. This may include game progress, virtual Gem balance, selected store currency, sound preferences, and similar settings. Clearing browser storage can remove guest progress.',
          'If you create an account or sign in, account and game progress may be synchronized to our Supabase-hosted database so it is available across sessions and devices. Account creation is optional for browsing, but purchases require an authenticated account so we can credit the correct player.',
        ],
      },
      {
        heading: 'How we use information',
        paragraphs: ['We use information to respond to enquiries, provide and secure accounts and services, deliver project work, support users, improve product reliability, prevent abuse, meet legal obligations, and communicate service-related updates. We send marketing communications only where permitted and provide an appropriate way to opt out.'],
      },
      {
        heading: 'Cookies and analytics',
        paragraphs: ['Our site may use essential cookies for authentication, security, and session continuity, as well as preference or analytics technologies. Product telemetry may include feature usage, game outcomes, performance diagnostics, and error reports to help us operate and improve the experience. Google Analytics may be used to understand aggregate site usage. If AdSense is enabled, Google may use cookies or similar signals to deliver and measure ads in accordance with your choices and applicable requirements. Ads on editorial pages are identified as advertisements and do not determine our editorial content. You can manage cookies through your browser; disabling essential cookies may prevent sign-in or other features from working.'],
      },
      {
        heading: 'Service providers and sharing',
        paragraphs: ['We do not sell personal information. We share only what is reasonably needed with service providers that help operate the website and services, such as hosting and infrastructure providers, Supabase for authentication and database services, Google Analytics for site measurement, and Groq when you choose to use an AI chat feature. We may also disclose information to professional advisers, authorities where legally required, or a successor in a business transfer, with appropriate safeguards.'],
      },
      {
        heading: 'AI features',
        paragraphs: ['If you use an AI feature, the text or files you submit may be sent to the model provider needed to produce the result. Do not submit passwords, payment-card data, confidential client information, or other sensitive information unless the specific feature expressly supports it. AI output can be inaccurate and should be reviewed before you rely on it.'],
      },
      {
        heading: 'Payments and payment metadata',
        paragraphs: [
          'When you buy Gems or a Pro Pass, checkout is handled by the payment provider selected for your region, such as Razorpay or Lemon Squeezy. The provider may process payment credentials, billing details, tax information, and transaction data under its own privacy terms. We receive limited payment metadata needed to confirm and support a transaction, such as provider transaction or order IDs, product, amount, currency, payment status, and applicable tax totals.',
          'We do not receive or store raw payment-card or UPI credentials on our servers. Do not email payment credentials to us. Contact the payment provider for its privacy practices and payment-method controls.',
        ],
      },
      {
        heading: 'Retention and security',
        paragraphs: ['We retain information for as long as needed for the purposes described here, to provide services, resolve disputes, maintain required business records, and meet legal obligations. Account profile photos are stored in private account storage and are available only to the account holder and authorised staff. We use reasonable technical and organisational safeguards, but no online service can guarantee absolute security.'],
      },
      {
        heading: 'Your choices and privacy rights',
        paragraphs: ['Depending on applicable law, you may request access to, correction of, or deletion of your personal information, withdraw consent, object to certain processing, or raise a privacy grievance. Contact hello@rdelab.in or support@rdelab.in. For an account deletion request, identify the account email and service; do not include passwords or payment credentials. We may need to verify your identity and may retain transaction, security, or other information where the law permits or requires it.'],
      },
      {
        heading: 'Children, changes, and contact',
        paragraphs: [
          'Our services are not intended to bypass age-related protections. Where applicable law requires parent or guardian consent for a child’s personal data, we will apply those requirements.',
          `This policy is effective ${effectiveDate}. We may update it and will publish the revised version here. Questions can be sent to hello@rdelab.in or support@rdelab.in.`,
        ],
      },
    ],
  },
  terms: {
    title: 'Terms of Service',
    description: 'Terms for using Rdelab websites, accounts, Brain Tycoon, and other products and services.',
    effectiveDate,
    intro: 'These terms apply to your access to Rdelab websites and products. A signed proposal, statement of work, or product-specific agreement may add to or replace terms for that engagement.',
    sections: [
      {
        heading: 'Acceptance and eligibility',
        paragraphs: ['By using our website or creating an account, you agree to these terms and our Privacy Policy. You must be legally able to enter into a contract. If you use a service on behalf of an organisation, you confirm that you are authorised to bind it.'],
      },
      {
        heading: 'Brain Tycoon entertainment experience',
        paragraphs: [
          'Brain Tycoon, TycoonHQ, and the arcade games are an entertainment and logic-puzzle experience with virtual campus progression. They are provided for recreation; they are not financial, investment, gambling, educational accreditation, or real-world campus services.',
          'Scores, ranks, streaks, upgrades, and game rewards are in-app progress only. We do not promise that virtual progress or game outcomes have value outside the service.',
        ],
      },
      {
        heading: 'Gems and virtual items',
        paragraphs: [
          'Gems are non-transferable, non-redeemable virtual utility items used only for in-game boosters, timers, and virtual campus upgrades. Gems have zero cash or monetary value, cannot be sold, exchanged, gifted, or transferred between users, and cannot be withdrawn or cashed out. No peer-to-peer transfer or redemption mechanism is offered.',
          'A Gems balance is not a bank, stored-value, or payment account. Purchases do not create ownership of cash or an entitlement to a cash-equivalent refund, except where mandatory law or the Refund & Cancellation Policy requires otherwise. Do not buy Gems as an investment or for resale.',
        ],
      },
      {
        heading: 'Purchases and recurring Pro Pass',
        paragraphs: [
          'Paid Gem packs and Pro Pass are optional digital products. Prices and currency are shown in the store before checkout; applicable taxes may be calculated by the payment provider. Purchases are credited to the authenticated account after provider confirmation and our server-side settlement.',
          'Pro Pass is a recurring monthly subscription billed by the payment provider until cancelled. Use the subscription-management link supplied by the provider, or email support@rdelab.in if you cannot access it. Cancellation stops future renewals; access ordinarily continues until the end of the already-paid period. Refunds, failed payments, and duplicate charges are handled under the Refund & Cancellation Policy and applicable law.',
        ],
      },
      {
        heading: 'Accounts and security',
        paragraphs: ['Provide accurate account information, keep your sign-in credentials private, and promptly notify us of suspected unauthorised access. You are responsible for activity under your account except to the extent caused by our failure to meet applicable obligations. We may suspend access to protect users, investigate abuse, or comply with law.'],
      },
      {
        heading: 'Acceptable use',
        paragraphs: ['You may not use our services to break the law, infringe another person’s rights, distribute malware, interfere with service operation, attempt unauthorised access, or submit content you are not entitled to use. You must not use AI tools to make consequential decisions without appropriate human review.'],
      },
      {
        heading: 'Projects, scope, and fees',
        paragraphs: ['Website descriptions and estimates are informational. Project deliverables, milestones, fees, payment timing, acceptance criteria, and support obligations are set out in the written proposal or agreement accepted by both parties. Taxes and third-party charges are handled as stated in that agreement.'],
      },
      {
        heading: 'Intellectual property',
        paragraphs: ['Each party retains rights to materials it owned before an engagement. Ownership or licence rights for custom deliverables, source code, designs, and documentation are governed by the applicable written agreement and any payment conditions stated there. You grant us permission to use materials you provide only as needed to perform the requested work.'],
      },
      {
        heading: 'Third-party services and availability',
        paragraphs: ['Some features rely on third-party platforms, networks, or providers. Their availability and terms are outside our control. We may update or discontinue a website feature, but an active signed project agreement continues to govern its stated deliverables.'],
      },
      {
        heading: 'Disclaimers and liability',
        paragraphs: ['To the extent permitted by law, website content and AI-generated results are provided for general information and may contain errors. They are not a substitute for professional advice. Nothing in these terms excludes a right or liability that cannot lawfully be excluded. Any additional warranty, remedy, or liability cap for project work must be stated in the applicable signed agreement.'],
      },
      {
        heading: 'Changes and contact',
        paragraphs: [`We may revise these terms by publishing an updated version. The current version is effective ${effectiveDate}. Questions about these terms can be sent to support@rdelab.in.`],
      },
    ],
  },
  'refund-policy': {
    title: 'Refund & Cancellation Policy',
    description: 'Rules for Gems purchases, Pro Pass cancellation, refunds, and payment issues.',
    effectiveDate,
    intro: 'Refunds depend on the service purchased and the written terms agreed for it. This policy explains the general process; a signed project agreement or product checkout terms control where they are more specific.',
    sections: [
      {
        heading: 'Custom software and project work',
        paragraphs: ['Project payments are tied to the milestones and cancellation terms in the accepted proposal or agreement. Fees for work already completed and non-recoverable third-party costs are generally not refundable, subject to that agreement and applicable law. If a project ends early, we will review work completed, payments received, committed costs, and any unused advance balance under the agreed terms.'],
      },
      {
        heading: 'One-time Gem packs',
        paragraphs: [
          'A Gem pack is a one-time digital purchase. Once Gems have been credited or used, the purchase is generally non-refundable, except where required by applicable consumer law or where we approve a refund after reviewing a verified payment or service issue. Gems have no cash value and cannot be exchanged or cashed out.',
          'If a verified purchase was charged but the Gems were not credited, contact support@rdelab.in with your account email and provider transaction or order reference. We will investigate and, where appropriate, credit the Gems or arrange a refund through the original payment provider.',
        ],
      },
      {
        heading: 'Pro Pass cancellation and refunds',
        paragraphs: [
          'Pro Pass renews monthly until cancelled. Cancel through the subscription-management link provided by Razorpay or Lemon Squeezy, or contact support@rdelab.in if you cannot find or use that link. Cancellation stops future renewals; access normally remains available through the paid billing period. Cancellation alone does not refund a period already started, except where applicable law or the provider’s terms require it.',
          'If a renewal was charged after a timely cancellation, or you believe a subscription charge is duplicated, contact us with the account email and transaction reference so we can verify the provider record.',
        ],
      },
      {
        heading: 'Failed and duplicate payments',
        paragraphs: [
          'A pending or failed checkout does not grant Gems or Pro Pass. If a provider shows a charge but no purchase appears in your account, allow up to 24 hours for payment confirmation and webhook processing, then contact support if it remains unresolved.',
          'Payment settlement is designed to prevent duplicate credits. If you were charged more than once for the same purchase, send the distinct transaction references to support@rdelab.in. We will investigate and, if a duplicate charge is confirmed, arrange a refund through the original provider where appropriate. Never email full card or UPI credentials.',
        ],
      },
      {
        heading: 'How to request a review',
        paragraphs: ['Email support@rdelab.in with your account email, invoice or transaction reference, the service involved, and a short explanation. Do not include full payment-card details. We will review the request against the applicable agreement, product terms, and law, and reply with the outcome.'],
      },
      {
        heading: 'Approved refunds and legal rights',
        paragraphs: ['Where a refund is approved, it will normally be sent to the original payment method; processing time depends on the payment provider. Nothing in this policy limits mandatory consumer rights or other remedies that cannot be waived under applicable law.'],
      },
      {
        heading: 'Policy updates',
        paragraphs: [`This policy is effective ${effectiveDate}. We may update it for future purchases by publishing a revised version. The terms accepted when you placed an order continue to apply to that order unless the law requires otherwise.`],
      },
    ],
  },
  disclaimer: {
    title: 'Disclaimer',
    description: 'Important limitations and guidance for Rdelab website content, services, and AI outputs.',
    effectiveDate,
    intro: 'This disclaimer applies to information available on Rdelab websites and general product materials. It should be read together with any signed agreement or product-specific terms.',
    sections: [
      {
        heading: 'General information',
        paragraphs: ['Website articles, examples, estimates, and product descriptions are provided for general information. They are not legal, financial, medical, tax, or other professional advice. Obtain advice appropriate to your circumstances before making a consequential decision.'],
      },
      {
        heading: 'AI-generated content',
        paragraphs: ['AI tools can produce incomplete, inaccurate, or outdated output. You are responsible for checking results, confirming facts, and deciding whether an output is suitable before using, publishing, or acting on it. Do not rely on AI output as the sole basis for a high-impact decision.'],
      },
      {
        heading: 'Project estimates and outcomes',
        paragraphs: ['Timelines, budgets, performance examples, and projected outcomes on the website are indicative only unless included in a written agreement. Results depend on scope, dependencies, third-party services, and information supplied by the client. The signed project agreement governs commitments for a specific engagement.'],
      },
      {
        heading: 'External services and links',
        paragraphs: ['Our services may link to or integrate with third-party websites and products. We do not control their content, availability, or privacy practices. Your use of those services is subject to their own terms and policies.'],
      },
      {
        heading: 'No absolute guarantee; contact',
        paragraphs: ['We take reasonable steps to maintain reliable and secure services, but we cannot guarantee uninterrupted, error-free, or completely secure operation. To the extent permitted by law, we disclaim implied warranties not expressly stated in a signed agreement. Nothing here limits rights or liabilities that cannot legally be limited. Questions can be sent to hello@rdelab.in.'],
      },
      {
        heading: 'Updates',
        paragraphs: [`This disclaimer is effective ${effectiveDate}. We may revise it by publishing a new version on this page.`],
      },
    ],
  },
} as const;
