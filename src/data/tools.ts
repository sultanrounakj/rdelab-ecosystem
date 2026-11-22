export interface Tool {
  slug: string;
  title: string;
  description: string;
  heroImage: string;
  imageAlt: string;
  category: string;
  icon: string;
  features: string[];
  pricing: string;
  pricingNote: string;
  priceAmount: string;
  useCases: string[];
  faqs: ToolFAQ[];
  comparison: ToolComparisonRow[];
}

export interface ToolFAQ {
  question: string;
  answer: string;
}

export interface ToolComparisonRow {
  capability: string;
  thisTool: string;
  traditional: string;
  competitors: string;
}

export const tools: Tool[] = [
  {
    slug: 'ai-voice-agent',
    title: 'AI Voice Agent',
    description: 'Turn every inbound call into a useful conversation. Rdelab’s voice agent understands intent, answers approved questions, captures context, and routes callers to the right next step—without making your team sound scripted.',
    heroImage: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'AI voice technology represented in a modern digital workspace',
    category: 'Voice automation',
    icon: 'VA',
    features: [
      'Natural, turn-by-turn conversations with clear handoff options',
      'Knowledge-grounded answers for approved business information',
      'Lead qualification with structured call summaries',
      'Calendar, CRM, and support workflow integrations',
    ],
    pricing: '$49/mo',
    pricingNote: 'Plans start with a focused call allowance and scale with usage.',
    priceAmount: '49',
    useCases: [
      'Qualify inbound sales enquiries before a representative calls back.',
      'Answer recurring service questions outside business hours.',
      'Capture appointment intent and route callers to the right team.',
    ],
    faqs: [
      { question: 'Does the AI Voice Agent replace a human sales or support team?', answer: 'No. It handles suitable first-line conversations and can capture context or route a caller to a person. Your team should define the situations that require a human handoff.' },
      { question: 'How does it answer questions about my business?', answer: 'The agent can be configured around approved business information. Keep that information current and define a clear fallback for questions it cannot answer confidently.' },
      { question: 'Can it connect with calendars or a CRM?', answer: 'The workflow supports calendar, CRM, and support integrations. Available integrations and setup depend on your systems, permissions, and chosen plan.' },
    ],
    comparison: [
      { capability: 'Call coverage', thisTool: 'Consistent first-line responses and capture', traditional: 'Calls wait for an available team member', competitors: 'Coverage and operating hours vary by provider' },
      { capability: 'Conversation records', thisTool: 'Structured intent and call summaries', traditional: 'Notes are captured manually after the call', competitors: 'Summary and export options vary by product' },
      { capability: 'Next-step routing', thisTool: 'Configurable routing and human handoff', traditional: 'Caller is transferred or followed up manually', competitors: 'Routing depends on configuration and integrations' },
    ],
  },
  {
    slug: 'resume-builder',
    title: 'AI Resume Builder',
    description: 'Translate real experience into a clear, credible resume. Guided prompts help candidates describe their impact, tailor language to a role, and produce a polished document without inventing credentials.',
    heroImage: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Professional preparing a resume at a digital workstation',
    category: 'Career tools',
    icon: 'RB',
    features: [
      'Guided prompts that turn responsibilities into outcome-focused statements',
      'Role-aware suggestions grounded in the candidate’s own experience',
      'Readable templates designed for humans and applicant systems',
      'One-click revisions with full user control over every change',
    ],
    pricing: 'Free · Pro $9/mo',
    pricingNote: 'Build a first resume for free; Pro adds more versions and guided refinement.',
    priceAmount: '9',
    useCases: [
      'Create a first professional resume from education, projects, and internships.',
      'Tailor an existing resume to a specific job description.',
      'Keep role-specific resume versions organized during a job search.',
    ],
    faqs: [
      { question: 'Will the AI add experience or credentials I do not have?', answer: 'The builder is designed to work from information you provide. Review every suggestion carefully and remove anything that does not accurately represent your experience.' },
      { question: 'Can I tailor a resume to a specific job?', answer: 'Yes. Add the role or job description to receive relevant wording and organization suggestions. You remain in control of the final content.' },
      { question: 'Can I guarantee that a resume will pass an applicant tracking system?', answer: 'No tool can guarantee a hiring or screening outcome. The templates prioritize clear structure and readable formatting, but employers use different systems and criteria.' },
    ],
    comparison: [
      { capability: 'First draft', thisTool: 'Guided prompts turn your details into a structured draft', traditional: 'Start from a blank document or reuse an old file', competitors: 'Templates and drafting workflows vary by product' },
      { capability: 'Role tailoring', thisTool: 'Role-aware suggestions based on your experience', traditional: 'Manually compare each role and revise sections', competitors: 'Job matching and tailoring depth vary by provider' },
      { capability: 'Candidate control', thisTool: 'Review and edit every suggested change', traditional: 'Full control, with all writing done manually', competitors: 'Editing and review controls vary by plan' },
    ],
  },
  {
    slug: 'b2b-lead-extractor',
    title: 'B2B Lead Extractor',
    description: 'Convert a carefully defined ideal-customer profile into organized prospect research. The workflow prioritizes relevance, source traceability, and human review so teams can focus on appropriate business conversations.',
    heroImage: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Business intelligence dashboard used for B2B market research',
    category: 'Sales intelligence',
    icon: 'LE',
    features: [
      'ICP and territory filters for focused company discovery',
      'Structured organization records with source references',
      'Duplicate checks and review queues before export',
      'CSV and CRM-ready output for approved prospect data',
    ],
    pricing: '$29/mo',
    pricingNote: 'Designed for small teams validating a repeatable prospecting workflow.',
    priceAmount: '29',
    useCases: [
      'Build a research list for a new industry or geographic territory.',
      'Prepare account context before a sales development campaign.',
      'Refresh a prospecting dataset while keeping human review in the loop.',
    ],
    faqs: [
      { question: 'Does the B2B Lead Extractor automatically contact prospects?', answer: 'No. It organizes prospect research for review and export; outreach and follow-up remain under your team’s control.' },
      { question: 'Can I choose which companies to research?', answer: 'Yes. Use ideal-customer-profile and territory criteria to narrow the research scope, then review the resulting organization records before using them.' },
      { question: 'How should I handle exported prospect information?', answer: 'Validate records, respect applicable privacy and marketing rules, and use data only for an appropriate business purpose. Source references help your team review context.' },
    ],
    comparison: [
      { capability: 'Account discovery', thisTool: 'ICP and territory filters organize focused research', traditional: 'Search and compile company details manually', competitors: 'Coverage and filtering vary by data provider' },
      { capability: 'Source review', thisTool: 'Source references and review queues support validation', traditional: 'Sources are tracked manually across tabs and notes', competitors: 'Provenance and verification options vary by product' },
      { capability: 'Team handoff', thisTool: 'Structured records prepared for export', traditional: 'Copy and reformat details for each workflow', competitors: 'CRM and export integrations vary by plan' },
    ],
  },
  {
    slug: 'content-repurposer',
    title: 'Content Repurposer',
    description: 'Extend the value of a strong source asset. Generate channel-specific first drafts from approved material, then refine them with your voice, audience, and publishing standards.',
    heroImage: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Creative team planning a multi-channel content workflow',
    category: 'Content operations',
    icon: 'CR',
    features: [
      'Transform articles, recordings, and briefs into reusable drafts',
      'Channel-aware structure for social, email, and short-form video',
      'Brand guidance for terminology, tone, and audience context',
      'Editorial review checkpoints before any content is published',
    ],
    pricing: '$19/mo',
    pricingNote: 'A practical workspace for teams publishing and adapting content every week.',
    priceAmount: '19',
    useCases: [
      'Turn a webinar into follow-up emails, clips, and social copy.',
      'Create a campaign package from an approved research article.',
      'Help a small editorial team maintain a consistent publishing cadence.',
    ],
    faqs: [
      { question: 'Does the Content Repurposer publish drafts automatically?', answer: 'No. It creates channel-specific drafts for an editorial review step. Your team approves and publishes content through its chosen channels.' },
      { question: 'What source material can I repurpose?', answer: 'Use approved articles, recordings, or briefs as source material. Clear, accurate inputs make it easier to preserve the original meaning across formats.' },
      { question: 'Can it follow our brand voice?', answer: 'You can provide brand guidance for tone, terminology, and audience context. Review each draft to ensure it meets your editorial and factual standards.' },
    ],
    comparison: [
      { capability: 'Format adaptation', thisTool: 'Creates drafts shaped for multiple channels', traditional: 'Rewrite each format from the source manually', competitors: 'Supported formats and controls vary by product' },
      { capability: 'Brand context', thisTool: 'Uses supplied tone and terminology guidance', traditional: 'Editors apply voice rules from memory or guides', competitors: 'Brand controls vary by provider and plan' },
      { capability: 'Editorial control', thisTool: 'Review checkpoints before content is published', traditional: 'Manual drafting and review in separate tools', competitors: 'Approval workflows vary by configuration' },
    ],
  },
  {
    slug: 'invoice-ocr',
    title: 'Invoice OCR',
    description: 'Move invoice intake from repetitive typing to a reviewable digital workflow. Extract key fields from source documents, highlight uncertain values, and let finance teams confirm the record before it moves downstream.',
    heroImage: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Finance documents ready for structured digital processing',
    category: 'Document intelligence',
    icon: 'IO',
    features: [
      'Capture supplier, invoice number, date, tax, and total fields',
      'Confidence cues that make uncertain extraction easy to review',
      'Support for common invoice and receipt document formats',
      'Exportable records for existing finance and approval workflows',
    ],
    pricing: '$39/mo',
    pricingNote: 'Choose a plan based on document volume and review requirements.',
    priceAmount: '39',
    useCases: [
      'Reduce manual re-keying of supplier invoices.',
      'Prepare expense receipts for finance review.',
      'Create a consistent intake queue before accounting-system entry.',
    ],
    faqs: [
      { question: 'Which invoice fields can Invoice OCR capture?', answer: 'It is designed to capture common fields such as supplier, invoice number, date, tax, and total. Document layouts vary, so review extracted values before approval.' },
      { question: 'What happens when a field is uncertain?', answer: 'Confidence cues highlight values that need attention so a finance team member can verify or correct them before the record moves downstream.' },
      { question: 'Does it replace our accounting approval process?', answer: 'No. It helps prepare structured intake data; your existing approval, reconciliation, and accounting controls should remain in place.' },
    ],
    comparison: [
      { capability: 'Document intake', thisTool: 'Extracts common fields from source documents', traditional: 'Key invoice details into a system by hand', competitors: 'Supported formats and extraction fields vary' },
      { capability: 'Exception handling', thisTool: 'Confidence cues direct attention to uncertain values', traditional: 'Review each value manually from the start', competitors: 'Review and confidence tools vary by platform' },
      { capability: 'Finance handoff', thisTool: 'Exports structured records for existing workflows', traditional: 'Re-key or copy values into the next system', competitors: 'Accounting integrations vary by plan and setup' },
    ],
  },
  {
    slug: 'ai-receptionist',
    title: 'AI Receptionist',
    description: 'Give customers a responsive first point of contact. The AI receptionist welcomes callers, answers approved questions, gathers useful details, and hands sensitive or complex requests to a person.',
    heroImage: 'https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Modern office reception and customer support workspace',
    category: 'Customer experience',
    icon: 'AR',
    features: [
      'Consistent greetings and business-hours aware call handling',
      'Approved FAQ responses with a clear path to a human agent',
      'Caller intent, contact details, and message capture',
      'Routing rules for departments, locations, and escalation needs',
    ],
    pricing: '$59/mo',
    pricingNote: 'Plans scale with call volume, routing needs, and integrations.',
    priceAmount: '59',
    useCases: [
      'Route enquiries for a multi-location service business.',
      'Capture appointment requests when staff are unavailable.',
      'Give a lean support team a dependable after-hours front desk.',
    ],
    faqs: [
      { question: 'Can the AI Receptionist transfer a caller to a person?', answer: 'Yes. Configure routing and escalation rules for the teams or locations that should handle a request. Sensitive and complex situations should have a clear human path.' },
      { question: 'How does it know what information it can share?', answer: 'The receptionist uses approved business information and configured response boundaries. Review that content regularly and provide a safe fallback for unsupported questions.' },
      { question: 'Can it manage calls outside business hours?', answer: 'Business-hours-aware handling can capture messages and route callers according to your schedule. Final behavior depends on your operating hours and routing setup.' },
    ],
    comparison: [
      { capability: 'First response', thisTool: 'Consistent greetings and approved FAQ handling', traditional: 'Calls depend on staff availability', competitors: 'Response behavior varies by provider and setup' },
      { capability: 'Message capture', thisTool: 'Collects caller intent and contact details', traditional: 'Messages are written down or sent to voicemail', competitors: 'Capture fields and summaries vary by product' },
      { capability: 'Escalation', thisTool: 'Configurable routes to a human team', traditional: 'Staff manually decide who should follow up', competitors: 'Escalation options depend on integrations' },
    ],
  },
];

export const legacyTools: Tool[] = [
  {
    slug: 'fitness-ai',
    title: 'Fitness & Diet AI',
    description: 'Build sustainable wellness routines with practical movement guidance, progress check-ins, and nutrition ideas that fit real schedules and familiar foods.',
    heroImage: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Athlete training in a modern fitness studio',
    category: 'Health & wellness',
    icon: 'FA',
    features: [
      'Adaptive activity suggestions shaped around available time',
      'Progress check-ins focused on consistency and wellbeing',
      'Balanced meal ideas that can include familiar regional foods',
      'Clear reminders that support professional health guidance',
    ],
    pricing: 'Free · Pro $9/mo',
    pricingNote: 'Explore a basic wellness routine for free, with optional guided plans.',
    priceAmount: '9',
    useCases: [
      'Start a manageable weekly movement routine.',
      'Plan simple meals around personal preferences.',
      'Review habit consistency without relying on extreme targets.',
    ],
    faqs: [
      { question: 'Does Fitness & Diet AI provide medical advice?', answer: 'No. It offers general wellness and habit support, not diagnosis or treatment. Consult a qualified health professional for medical, nutrition, or injury concerns.' },
      { question: 'Can meal ideas reflect my preferences?', answer: 'You can use preferences and familiar foods to guide practical meal ideas. Check ingredients and nutritional needs against your personal circumstances.' },
      { question: 'Is the activity guidance suitable for everyone?', answer: 'Activity suggestions are general and should be adapted to your ability and health. Stop if something feels unsafe and seek professional guidance when needed.' },
    ],
    comparison: [
      { capability: 'Routine planning', thisTool: 'Practical suggestions shaped around available time', traditional: 'Plan workouts and habits from scratch', competitors: 'Personalization options vary by wellness product' },
      { capability: 'Progress reflection', thisTool: 'Check-ins emphasize consistency and wellbeing', traditional: 'Track progress manually across notes or apps', competitors: 'Tracking methods vary by provider' },
      { capability: 'Guidance boundaries', thisTool: 'General wellness support with professional-care reminders', traditional: 'Advice depends on individual research and sources', competitors: 'Health scope and safeguards vary by product' },
    ],
  },
];

export const allTools = [...tools, ...legacyTools];
