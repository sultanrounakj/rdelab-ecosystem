export interface ServiceProcessStep {
  title: string;
  description: string;
}

export interface ServiceFAQ {
  question: string;
  answer: string;
}

export interface Service {
  slug: string;
  title: string;
  description: string;
  heroImage: string;
  imageAlt: string;
  cardAccent: string;
  features: string[];
  process: ServiceProcessStep[];
  techStack: string[];
  faqs: ServiceFAQ[];
}

const productProcess: ServiceProcessStep[] = [
  { title: 'Discover the outcome', description: 'Align stakeholders on users, constraints, success measures, and the operational problem worth solving.' },
  { title: 'Shape the solution', description: 'Translate requirements into architecture, experience flows, milestones, and delivery risks the team can see.' },
  { title: 'Build in reviewable increments', description: 'Ship tested capabilities in short cycles, keeping product decisions and technical trade-offs visible.' },
  { title: 'Launch and improve', description: 'Validate production readiness, hand over clear documentation, and use real usage signals to plan what comes next.' },
];

const designProcess: ServiceProcessStep[] = [
  { title: 'Understand the user', description: 'Combine stakeholder input, research, analytics, and support evidence to identify the real friction.' },
  { title: 'Map the experience', description: 'Clarify information architecture, journeys, content needs, and the decisions users must make.' },
  { title: 'Prototype the system', description: 'Create a coherent visual language and interactive flows that can be tested before implementation.' },
  { title: 'Validate and hand off', description: 'Test with representative users, refine the design, and deliver accessible specifications to engineering.' },
];

const cloudProcess: ServiceProcessStep[] = [
  { title: 'Assess the estate', description: 'Review workloads, dependencies, security needs, cost drivers, and operational responsibilities.' },
  { title: 'Design the foundation', description: 'Choose a right-sized architecture with clear environments, access boundaries, and recovery objectives.' },
  { title: 'Automate delivery', description: 'Create repeatable infrastructure and deployment workflows with reviewable changes and rollback paths.' },
  { title: 'Operate with evidence', description: 'Add useful observability, backups, incident playbooks, and ongoing cost and reliability reviews.' },
];

const growthProcess: ServiceProcessStep[] = [
  { title: 'Set the baseline', description: 'Understand the audience, current funnel, channel performance, data quality, and business constraints.' },
  { title: 'Prioritize the plan', description: 'Choose focused segments, messages, channels, and measurable outcomes before launching activity.' },
  { title: 'Activate with discipline', description: 'Coordinate content, campaigns, handoffs, and consent-aware data practices across the team.' },
  { title: 'Learn and refine', description: 'Review lead quality and conversion evidence, then improve the next cycle based on what worked.' },
];

export const services: Service[] = [
  {
    slug: 'custom-software-development',
    title: 'Custom Software Development',
    description: 'Replace brittle workarounds with software built around the way your business actually operates—flexible enough to evolve and robust enough to scale.',
    heroImage: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Product engineers aligning on a custom software roadmap',
    cardAccent: 'from-indigo-500 to-violet-500',
    features: [
      'Workflow discovery and requirements mapped to measurable business outcomes',
      'Purpose-built internal platforms, portals, and operational tools',
      'Secure identity, permissions, and role-aware user experiences',
      'APIs, data migration, and integration with existing business systems',
      'Automated testing, maintainable architecture, and release confidence',
      'Technical documentation, team handover, and a practical evolution roadmap',
    ],
    process: productProcess,
    techStack: ['TypeScript', 'Node.js', 'PostgreSQL', 'Astro', 'React', 'Cloudflare'],
    faqs: [
      { question: 'When should a business choose custom software?', answer: 'Custom software is a strong fit when important workflows do not map cleanly to off-the-shelf products, integration gaps create repeated manual work, or the process itself is a source of competitive advantage.' },
      { question: 'Can you work with our existing systems?', answer: 'Yes. Discovery identifies the systems, interfaces, data ownership, and security constraints first. We design integrations around documented APIs and safe migration paths wherever possible.' },
      { question: 'How do you keep a custom platform maintainable?', answer: 'We favor clear boundaries, automated checks, documented decisions, and incremental releases. The delivery plan includes an operational handover so your team understands how to support and extend the system.' },
    ],
  },
  {
    slug: 'web-application-development',
    title: 'Web Application Development',
    description: 'We engineer fast, secure web applications that turn complex workflows into clear, dependable experiences for your customers and teams.',
    heroImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'A modern web application analytics experience',
    cardAccent: 'from-blue-500 to-indigo-500',
    features: [
      'Responsive applications, customer portals, and data-rich dashboards',
      'Product discovery, architecture, and delivery plans tied to user outcomes',
      'Authentication, authorization, and secure account workflows',
      'Accessible interfaces designed for keyboard, mobile, and assistive use',
      'API integrations, reporting, and event instrumentation',
      'Performance budgets, test coverage, and production readiness reviews',
    ],
    process: productProcess,
    techStack: ['Astro', 'React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Playwright'],
    faqs: [
      { question: 'Can you modernize an application we already have?', answer: 'Yes. We can audit the current experience and architecture, prioritize high-impact improvements, and modernize incrementally to avoid unnecessary disruption.' },
      { question: 'How do you approach application security?', answer: 'Security is addressed across identity, permissions, input handling, dependency management, data access, and deployment. The exact controls are tailored to your risk and compliance requirements.' },
      { question: 'Will the application work well on mobile?', answer: 'We design and test responsive layouts from the start, including touch targets, readable content, performance, and workflows that work across common device sizes.' },
    ],
  },
  {
    slug: 'saas-development',
    title: 'SaaS Product Development',
    description: 'Turn a validated product idea into a subscription platform with dependable onboarding, tenant boundaries, billing workflows, and an architecture that can grow with customer demand.',
    heroImage: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Software product metrics on a SaaS analytics dashboard',
    cardAccent: 'from-violet-500 to-fuchsia-500',
    features: [
      'Product discovery, MVP definition, and evidence-based prioritization',
      'Multi-tenant account models and organization-level access controls',
      'Subscription lifecycle, plan entitlements, and billing integrations',
      'Self-service onboarding, invitations, and customer administration',
      'Usage analytics, product instrumentation, and operational dashboards',
      'Scalable release practices, support workflows, and product iteration',
    ],
    process: productProcess,
    techStack: ['TypeScript', 'Astro', 'React', 'PostgreSQL', 'Stripe', 'Cloudflare'],
    faqs: [
      { question: 'Can you help define the first version of a SaaS product?', answer: 'Yes. We work with your team to identify the core user, the highest-value workflow, the risks to validate, and a first release that produces useful evidence without overbuilding.' },
      { question: 'How do you protect data between customer organizations?', answer: 'Tenant isolation is designed into the data model, authorization rules, and test strategy. We review access boundaries explicitly rather than relying on interface-level hiding.' },
      { question: 'Can the platform add plans and integrations later?', answer: 'We design clear product and integration boundaries so pricing, entitlements, and connected systems can evolve without forcing a full rewrite.' },
    ],
  },
  {
    slug: 'cloud-devops',
    title: 'Cloud & DevOps',
    description: 'Give your product a reliable foundation with cloud architecture, automated delivery, and operational visibility designed for the scale you need.',
    heroImage: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Cloud infrastructure connecting global services',
    cardAccent: 'from-cyan-500 to-blue-600',
    features: [
      'Cloud architecture, environment setup, and migration planning',
      'Infrastructure as code and repeatable environment provisioning',
      'CI/CD pipelines with quality gates and safe rollback paths',
      'Monitoring, logging, backups, and incident readiness',
      'Identity, secrets, network, and deployment security controls',
      'Performance, reliability, and cloud cost optimization',
    ],
    process: cloudProcess,
    techStack: ['Cloudflare', 'AWS', 'Docker', 'Terraform', 'GitHub Actions', 'OpenTelemetry'],
    faqs: [
      { question: 'Can you work with our current cloud provider?', answer: 'Yes. We begin with your existing provider, deployment model, and operational constraints, then recommend changes only where they improve reliability, security, or cost.' },
      { question: 'Do DevOps improvements require a full migration?', answer: 'No. Many improvements—such as CI/CD, observability, backups, or infrastructure automation—can be introduced incrementally alongside the current environment.' },
      { question: 'How do you approach cloud cost optimization?', answer: 'We review actual usage, resource sizing, storage and data transfer, environment lifecycle, and scaling behavior. Recommendations are tied to reliability needs rather than cost cutting alone.' },
    ],
  },
  {
    slug: 'ui-ux-design',
    title: 'UI/UX Design',
    description: 'Make complex products feel intuitive. Our research-led design process brings customer needs, business goals, and engineering realities into one coherent experience.',
    heroImage: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Product and design team collaborating on a user experience',
    cardAccent: 'from-pink-500 to-orange-400',
    features: [
      'User research, interviews, journey mapping, and experience audits',
      'Information architecture for clear navigation and content hierarchy',
      'Wireframes and interactive prototypes for early validation',
      'Accessible visual systems and reusable design components',
      'Usability testing with actionable findings and iteration',
      'Developer-ready specifications, states, and responsive behaviors',
    ],
    process: designProcess,
    techStack: ['Figma', 'FigJam', 'Design tokens', 'WCAG', 'Storybook', 'Usability testing'],
    faqs: [
      { question: 'Do you need access to our customers?', answer: 'Direct research access is valuable but not required. We can combine interviews with existing support records, analytics, stakeholder knowledge, and carefully scoped usability tests.' },
      { question: 'Can you work with an established design system?', answer: 'Yes. We can extend your current system, improve its documentation and accessibility, or create a migration plan when its foundations no longer serve the product.' },
      { question: 'What does the design handoff include?', answer: 'Handoffs can include responsive layouts, component states, interaction notes, accessibility considerations, content guidance, and collaboration with engineers during implementation.' },
    ],
  },
  {
    slug: 'mobile-app-development',
    title: 'Mobile App Development',
    description: 'Deliver native-quality iOS and Android experiences with a consistent product feel, reliable performance, and workflows designed for life on the move.',
    heroImage: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Smartphone showing a modern mobile product experience',
    cardAccent: 'from-orange-400 to-rose-500',
    features: [
      'Mobile product strategy and platform selection',
      'iOS and Android interfaces built around real device behaviors',
      'Secure API integration, identity, and account management',
      'Push notifications, deep links, and offline-aware workflows',
      'Device testing, accessibility, and performance optimization',
      'Store release support, analytics, and post-launch iteration',
    ],
    process: productProcess,
    techStack: ['React Native', 'Swift', 'Kotlin', 'TypeScript', 'Firebase', 'Fastlane'],
    faqs: [
      { question: 'Should we build native or cross-platform?', answer: 'The answer depends on device capabilities, product experience, team skills, budget, and release needs. We assess those factors before recommending a platform approach.' },
      { question: 'Can the app connect to our existing backend?', answer: 'Yes. We review the available APIs, authentication, data contracts, and performance needs, then plan the integration and any backend changes required.' },
      { question: 'Do you support app-store launch?', answer: 'We can prepare release builds, store assets, review checklists, and rollout guidance, while your organization retains ownership of its developer accounts.' },
    ],
  },
  {
    slug: 'ai-integration',
    title: 'AI Integration',
    description: 'Put AI to work inside real business workflows with thoughtful model selection, secure integrations, and clear human oversight.',
    heroImage: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Abstract AI technology visual for intelligent integrations',
    cardAccent: 'from-violet-500 to-fuchsia-500',
    features: [
      'AI opportunity assessment and use-case prioritization',
      'LLM, retrieval, voice, and workflow integrations',
      'Knowledge preparation, access controls, and source citations',
      'Evaluation datasets, quality thresholds, and regression checks',
      'Guardrails, human review, and graceful failure paths',
      'Usage monitoring, privacy controls, and continuous iteration',
    ],
    process: productProcess,
    techStack: ['OpenAI', 'Anthropic', 'Python', 'TypeScript', 'Vector search', 'Langfuse'],
    faqs: [
      { question: 'How do you choose an AI model?', answer: 'We compare the task, quality requirements, latency, cost, data handling, and operational constraints. Model choice follows the use case rather than a preference for one provider.' },
      { question: 'Can AI answers be grounded in our approved information?', answer: 'Yes. Retrieval workflows can use permission-aware business content and return source context, with explicit behavior for missing or uncertain evidence.' },
      { question: 'How do you manage inaccurate outputs?', answer: 'We define measurable quality checks, constrain high-impact actions, add human review where appropriate, and provide safe fallbacks when confidence or source coverage is insufficient.' },
    ],
  },
  {
    slug: 'ecommerce-development',
    title: 'E-Commerce Development',
    description: 'Create a flexible commerce experience that makes it easier to discover products, complete checkout, and keep operations moving behind the scenes.',
    heroImage: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Contemporary retail space for a modern ecommerce experience',
    cardAccent: 'from-emerald-500 to-teal-500',
    features: [
      'Storefront strategy, catalog structure, and shopping experience design',
      'Secure checkout, payment, tax, shipping, and fulfillment integrations',
      'Product discovery, search, filters, and merchandising workflows',
      'Inventory, order, and customer service operations',
      'Accessible performance across mobile and desktop shopping journeys',
      'Conversion analytics, experimentation, and ongoing optimization',
    ],
    process: productProcess,
    techStack: ['Shopify', 'Shopify Hydrogen', 'Next.js', 'Stripe', 'PostgreSQL', 'GA4'],
    faqs: [
      { question: 'Can you improve an existing online store?', answer: 'Yes. We can focus on the storefront experience, performance, integrations, checkout, or operational workflows without requiring a platform replacement.' },
      { question: 'Which commerce platform should we use?', answer: 'We assess catalog complexity, order operations, integrations, ownership needs, and growth plans before recommending a hosted, headless, or custom approach.' },
      { question: 'Can you integrate existing inventory and fulfillment systems?', answer: 'Where APIs or supported connectors are available, we can design and implement the data flows, reconciliation behavior, and error handling needed for reliable operations.' },
    ],
  },
  {
    slug: 'seo-growth',
    title: 'SEO & Growth',
    description: 'Build lasting organic visibility with a strong technical foundation, helpful content strategy, and measurement that connects search performance to business outcomes.',
    heroImage: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Growth analytics dashboard with search and performance data',
    cardAccent: 'from-amber-400 to-orange-500',
    features: [
      'Technical SEO audits and crawlability improvements',
      'Search intent research and useful content planning',
      'Structured data, internal linking, and on-page optimization',
      'Site performance and Core Web Vitals recommendations',
      'Measurement plans for qualified organic traffic and conversion',
      'Ongoing reporting, experiments, and prioritized improvements',
    ],
    process: growthProcess,
    techStack: ['Google Search Console', 'GA4', 'Schema.org', 'Ahrefs', 'PageSpeed Insights', 'Content systems'],
    faqs: [
      { question: 'How long does SEO take to show results?', answer: 'Timing depends on competition, technical condition, authority, content quality, and the changes made. We establish a baseline and track leading indicators as well as business outcomes.' },
      { question: 'Do you guarantee search rankings?', answer: 'No responsible provider can guarantee a specific ranking. We commit to clear work, transparent measurement, and improvements grounded in search quality and user needs.' },
      { question: 'Can SEO support an existing redesign?', answer: 'Yes. We can review information architecture, redirects, metadata, structured data, and performance before launch to reduce avoidable organic search disruption.' },
    ],
  },
  {
    slug: 'lead-generation',
    title: 'B2B Lead Generation',
    description: 'Create a consistent path from your ideal customer profile to qualified conversations with focused targeting, thoughtful outreach, and measurable campaign operations.',
    heroImage: 'https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'B2B growth team discussing a lead generation campaign',
    cardAccent: 'from-indigo-500 to-sky-500',
    features: [
      'Ideal customer profile and buying-committee definition',
      'Target account research and market segmentation',
      'Relevant campaign messaging and channel planning',
      'Lead qualification criteria and accountable handoff workflows',
      'Consent-aware data processes and suppression management',
      'Reporting tied to lead quality, pipeline, and sales feedback',
    ],
    process: growthProcess,
    techStack: ['HubSpot', 'Salesforce', 'LinkedIn Campaign Manager', 'GA4', 'CRM workflows', 'Consent management'],
    faqs: [
      { question: 'How do you define a qualified lead?', answer: 'We agree qualification criteria with sales and marketing first, using fit, intent, timing, and the information your team can appropriately collect.' },
      { question: 'Can you work with our existing CRM?', answer: 'Yes. We map current lifecycle stages, fields, routing rules, and reporting before making changes so the campaign fits your operating model.' },
      { question: 'How do you evaluate campaign quality?', answer: 'We look beyond raw form fills to assess account fit, contactability, sales acceptance, conversion progression, and feedback from the people handling follow-up.' },
    ],
  },
  {
    slug: 'account-based-marketing',
    title: 'Account-Based Marketing',
    description: 'Focus marketing and sales effort on the accounts with the strongest fit, using coordinated messaging tailored to their needs and buying journeys.',
    heroImage: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Marketing and sales partners planning account-based outreach',
    cardAccent: 'from-violet-500 to-indigo-500',
    features: [
      'Target account selection grounded in fit and opportunity',
      'Buying-group research and stakeholder context',
      'Account-specific messages and useful content journeys',
      'Sales and marketing coordination for timely follow-up',
      'Campaign orchestration across appropriate channels',
      'Engagement measurement and account-level insights',
    ],
    process: growthProcess,
    techStack: ['HubSpot', 'Salesforce', 'LinkedIn', 'Demandbase', 'CRM automation', 'Analytics'],
    faqs: [
      { question: 'How many accounts should an ABM program target?', answer: 'The right number depends on deal value, sales capacity, account data, and personalization depth. We help choose a manageable pilot before expanding.' },
      { question: 'Does ABM replace demand generation?', answer: 'Not necessarily. ABM is often a focused motion for selected accounts that complements broader demand generation and supports coordinated sales engagement.' },
      { question: 'What should we measure?', answer: 'Useful measures include account engagement, buying-group coverage, meeting quality, opportunity progression, and sales feedback—not impressions alone.' },
    ],
  },
  {
    slug: 'email-marketing',
    title: 'Email Marketing',
    description: 'Turn email into a useful customer channel with relevant messaging, thoughtful automation, and the deliverability practices that protect your sender reputation.',
    heroImage: 'https://images.unsplash.com/photo-1432888622747-4eb9a8efeb07?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Digital marketing team working on an email campaign',
    cardAccent: 'from-orange-400 to-rose-500',
    features: [
      'Lifecycle strategy, audience segments, and campaign calendars',
      'On-brand copy and responsive email templates',
      'Automation journeys aligned to real customer signals',
      'List hygiene, authentication, and deliverability setup',
      'Preference, consent, and unsubscribe workflows',
      'A/B testing and performance reporting tied to action',
    ],
    process: growthProcess,
    techStack: ['Klaviyo', 'HubSpot', 'Mailchimp', 'Customer.io', 'HTML email', 'Analytics'],
    faqs: [
      { question: 'Can you improve our existing email program?', answer: 'Yes. We can audit segmentation, content, automation, deliverability, and measurement, then prioritize improvements around your audience and objectives.' },
      { question: 'How do you protect deliverability?', answer: 'We review authentication, sending practices, list quality, complaint patterns, and message relevance, while respecting consent and unsubscribe requirements.' },
      { question: 'Can you connect campaigns to our CRM?', answer: 'We can map lifecycle events and campaign data to your CRM or marketing platform, with clear ownership of fields and suppression rules.' },
    ],
  },
  {
    slug: 'content-syndication',
    title: 'Content Syndication',
    description: 'Help your strongest ideas reach the right professional audiences through a deliberate distribution strategy built around relevance and measurable engagement.',
    heroImage: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Content creator planning articles for distribution',
    cardAccent: 'from-emerald-500 to-teal-500',
    features: [
      'Content audit and audience-fit assessment',
      'Channel and publisher selection for target markets',
      'Distribution planning that preserves useful context',
      'Lead capture workflows with transparent source attribution',
      'Follow-up journeys based on audience intent and consent',
      'Engagement, lead quality, and campaign reporting',
    ],
    process: growthProcess,
    techStack: ['HubSpot', 'Salesforce', 'UTM governance', 'Content platforms', 'Analytics', 'Marketing automation'],
    faqs: [
      { question: 'Which content works best for syndication?', answer: 'Useful, specific material that solves a clear audience problem tends to travel best. We evaluate relevance and readiness before selecting channels.' },
      { question: 'How do you protect lead quality?', answer: 'We define audience criteria and validation expectations upfront, monitor source quality, and include sales feedback in ongoing publisher and campaign decisions.' },
      { question: 'Can syndicated leads flow into our CRM?', answer: 'Yes. We can map source metadata, consent details, and follow-up steps into your existing CRM and marketing automation workflows.' },
    ],
  },
  {
    slug: 'technology-martech',
    title: 'Technology & MarTech',
    description: 'Make your marketing technology work as one system. We connect platforms, improve data flow, and simplify the workflows behind a consistent buyer experience.',
    heroImage: 'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Technology team reviewing an integrated marketing stack',
    cardAccent: 'from-cyan-500 to-blue-600',
    features: [
      'Marketing stack audits and integration architecture',
      'CRM, automation, analytics, and data platform connections',
      'Lead routing, lifecycle definitions, and workflow automation',
      'Data quality, consent-aware processes, and measurement',
      'Platform configuration and migration planning',
      'Documentation, governance, and enablement for internal teams',
    ],
    process: productProcess,
    techStack: ['HubSpot', 'Salesforce', 'Segment', 'Zapier', 'REST APIs', 'BigQuery'],
    faqs: [
      { question: 'Can you assess our current marketing stack?', answer: 'Yes. We document platforms, data flows, ownership, gaps, duplicated capabilities, and operational risks before recommending changes.' },
      { question: 'Will integrations preserve our existing data?', answer: 'We plan mappings, validation, error handling, and rollback or reconciliation steps before moving production data between systems.' },
      { question: 'Can you support our team after implementation?', answer: 'Yes. Handover can include runbooks, workflow documentation, training sessions, and a prioritized backlog for future improvements.' },
    ],
  },
];

export const serviceTrustFactors = [
  {
    number: '01',
    title: 'Senior engineers, not black boxes',
    description: 'You work directly with experienced builders who explain trade-offs clearly and own the outcome from architecture to launch.',
  },
  {
    number: '02',
    title: 'AI with accountable guardrails',
    description: 'Every AI workflow is scoped around accuracy, observability, privacy, fallback behavior, and measurable business value.',
  },
  {
    number: '03',
    title: 'Built to operate at scale',
    description: 'We design for real traffic, growing teams, continuous deployment, and the next stage of your product roadmap.',
  },
];
