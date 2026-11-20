export const articles = [
  {
    slug: 'future-of-ai-2026',
    category: 'Engineering',
    title: 'The Future of AI in 2026: From Copilots to Everyday Systems',
    excerpt: 'The next wave of useful AI is less about spectacle and more about dependable systems woven into the work people already do.',
    image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Abstract AI technology visual with glowing digital forms',
    date: 'November 18, 2026',
    datePublished: '2026-11-18',
    readTime: '6 min read',
    author: 'Maya Srinivasan',
    authorRole: 'Director of Product Engineering',
    authorInitials: 'MS',
    sections: [
      {
        heading: 'The shift from demos to dependable workflows',
        paragraphs: [
          'AI has moved beyond the novelty phase. Teams now want systems that understand the context of a task, work with existing tools, and make progress without adding another complicated interface.',
          'That changes the engineering question. Instead of asking what a model can generate, product teams are asking where intelligence can reduce friction while keeping people in control.',
        ],
      },
      {
        heading: 'Trust is part of the architecture',
        paragraphs: [
          'Useful AI products make their boundaries visible. They identify when information is uncertain, provide a path for review, and keep a clear record of the inputs and actions that matter.',
          'These qualities are not finishing touches. They shape data access, evaluation, monitoring, and recovery plans from the first architecture decisions.',
        ],
      },
      {
        heading: 'Design for progress, not magic',
        paragraphs: [
          'The strongest AI experiences fit into a real workflow: a well-scoped assistant, an approval step, a safe fallback, and a measurable outcome. Each part should make sense even when the model is not perfect.',
          'In 2026, the advantage will belong to teams that pair capable models with good product judgment and careful operational design.',
        ],
      },
    ],
    quote: 'Good AI should make the next useful action clearer—not make the whole system harder to understand.',
    quoteBy: 'Maya Srinivasan',
    related: ['scaling-saas', 'building-private-by-design'],
  },
  {
    slug: 'scaling-saas',
    category: 'Engineering',
    title: 'Scaling SaaS Without Scaling Complexity',
    excerpt: 'A practical look at the product and platform decisions that help a SaaS team grow without slowing every release.',
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'SaaS analytics dashboard on a large display',
    date: 'November 12, 2026',
    datePublished: '2026-11-12',
    readTime: '5 min read',
    author: 'Arjun Malhotra',
    authorRole: 'Principal Software Architect',
    authorInitials: 'AM',
    sections: [
      {
        heading: 'Scale is a product decision too',
        paragraphs: [
          'Growth brings new tenants, new workflows, and higher expectations. The right response is not always a more elaborate architecture; often it is a clearer model of how the product is used.',
          'Map the paths customers rely on most, identify where requests contend for shared resources, and instrument the experience before reaching for a large rewrite.',
        ],
      },
      {
        heading: 'Create a reliable delivery path',
        paragraphs: [
          'Small, reversible changes are easier to test and safer to release. Automated checks, feature flags, observability, and repeatable environments make that pace possible.',
          'A team can move quickly when it can see the effect of a change and roll it back with confidence. Operational discipline is what turns speed into sustainable delivery.',
        ],
      },
      {
        heading: 'Invest where complexity compounds',
        paragraphs: [
          'Some parts of a platform become more expensive with every new customer: permissions, billing, data isolation, and integrations are common examples.',
          'Give those foundations explicit ownership and revisit them as usage changes. The goal is not to predict every future requirement; it is to keep the cost of adapting under control.',
        ],
      },
    ],
    quote: 'A scalable platform is one that can change safely as the business learns.',
    quoteBy: 'Arjun Malhotra',
    related: ['future-of-ai-2026', 'fintech-platform-case-study'],
  },
  {
    slug: 'global-market-trends',
    category: 'Global Markets',
    title: 'Global Market Trends: Building Products for a Connected World',
    excerpt: 'Serving customers across borders takes more than translation. It takes product decisions shaped by local expectations and global infrastructure.',
    image: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Global city skyline representing connected international markets',
    date: 'November 7, 2026',
    datePublished: '2026-11-07',
    readTime: '7 min read',
    author: 'Leena Kapoor',
    authorRole: 'Director of Strategy',
    authorInitials: 'LK',
    sections: [
      {
        heading: 'Local context shapes the experience',
        paragraphs: [
          'Customers in different markets may share a need but approach it with different payment habits, support expectations, language, and levels of connectivity.',
          'Treat those differences as product inputs. Early research with local users can reveal where a seemingly universal flow creates unnecessary effort.',
        ],
      },
      {
        heading: 'Build a flexible foundation',
        paragraphs: [
          'Regional settings should not be hard-coded into a series of exceptions. Currency, time zones, address formats, and localized content are easier to manage when the product has clear extension points.',
          'The same applies to infrastructure and compliance: understand the markets you serve, then make deliberate choices about data handling, availability, and support.',
        ],
      },
      {
        heading: 'Measure adoption market by market',
        paragraphs: [
          'A global launch is not a single event. Track activation, retention, support themes, and conversion by region so teams can distinguish a product issue from a distribution challenge.',
          'That feedback loop helps companies expand with evidence, adapting the experience while keeping the core product coherent.',
        ],
      },
    ],
    quote: 'Global products work best when they feel considered locally and consistent at their core.',
    quoteBy: 'Leena Kapoor',
    related: ['finance-stack-2026', 'future-of-ai-2026'],
  },
  {
    slug: 'finance-stack-2026',
    category: 'Finance',
    title: 'The Modern Finance Stack: Clarity Before Automation',
    excerpt: 'Finance teams can automate confidently when their data, controls, and handoffs are understood first.',
    image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Finance documents and a calculator on a desk',
    date: 'October 29, 2026',
    datePublished: '2026-10-29',
    readTime: '5 min read',
    author: 'Nikhil Rao',
    authorRole: 'FinTech Product Lead',
    authorInitials: 'NR',
    sections: [
      {
        heading: 'Map the flow before choosing tools',
        paragraphs: [
          'A finance process can cross an accounting system, a bank, a spreadsheet, and a person checking exceptions. Automating only one step may move the bottleneck rather than remove it.',
          'Start by documenting where information enters, how it is checked, and who needs to act on it. That map exposes duplicate work and critical controls.',
        ],
      },
      {
        heading: 'Treat clean data as a product capability',
        paragraphs: [
          'Consistent identifiers, clear ownership, and shared definitions help teams trust their reporting. Without them, new dashboards can make disagreements faster instead of making decisions better.',
          'Build validation and reconciliation into the workflow so errors become visible near their source, not at month-end.',
        ],
      },
      {
        heading: 'Automate with review in mind',
        paragraphs: [
          'High-volume, repeatable tasks are strong automation candidates. Exceptions, unusual transactions, and policy decisions still benefit from clear human review.',
          'A reliable finance stack makes both paths visible: routine work moves efficiently, and the items that need attention arrive with enough context to resolve them.',
        ],
      },
    ],
    quote: 'Automation earns trust when every important action can be understood and reviewed.',
    quoteBy: 'Nikhil Rao',
    related: ['fintech-platform-case-study', 'global-market-trends'],
  },
  {
    slug: 'fintech-platform-case-study',
    category: 'Case Studies',
    title: 'Inside a FinTech Platform Modernization',
    excerpt: 'How a product team approached a legacy workflow as a sequence of safer improvements instead of a risky all-at-once rewrite.',
    image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Financial markets data displayed on a trading screen',
    date: 'October 21, 2026',
    datePublished: '2026-10-21',
    readTime: '6 min read',
    author: 'Devika Menon',
    authorRole: 'Engineering Lead',
    authorInitials: 'DM',
    sections: [
      {
        heading: 'Start with the moments that matter',
        paragraphs: [
          'The team began by mapping the steps users took to complete a high-value workflow. That made it possible to separate essential behavior from historical implementation details.',
          'With the journey visible, designers and engineers could agree on a small first release and define how success would be measured.',
        ],
      },
      {
        heading: 'Modernize in increments',
        paragraphs: [
          'Rather than replacing every component at once, the team introduced a clearer service boundary and moved one workflow at a time behind it.',
          'Each release included monitoring and a rollback path. That reduced uncertainty and let the team learn from real usage before expanding the change.',
        ],
      },
      {
        heading: 'Make reliability part of the experience',
        paragraphs: [
          'A dependable financial product needs more than a successful request. Users need clear states, understandable errors, and confidence that the system has recorded their actions.',
          'Those details guided both the interface and the supporting platform, helping the team improve resilience without losing sight of the customer journey.',
        ],
      },
    ],
    quote: 'The most effective modernization plan is the one that keeps delivering value while it changes the system.',
    quoteBy: 'Devika Menon',
    related: ['scaling-saas', 'finance-stack-2026'],
  },
  {
    slug: 'building-private-by-design',
    category: 'Engineering',
    title: 'Building Private-by-Design Digital Products',
    excerpt: 'Privacy becomes easier to uphold when it is reflected in product defaults, data flows, and everyday engineering decisions.',
    image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Abstract cybersecurity interface in a modern technology environment',
    date: 'October 14, 2026',
    datePublished: '2026-10-14',
    readTime: '4 min read',
    author: 'Maya Srinivasan',
    authorRole: 'Director of Product Engineering',
    authorInitials: 'MS',
    sections: [
      {
        heading: 'Collect with purpose',
        paragraphs: [
          'Every data field creates responsibility. Before collecting information, teams should be able to explain what product experience it enables and how long it needs to be retained.',
          'Clear purpose helps reduce unnecessary exposure and makes the experience easier to understand for the people using it.',
        ],
      },
      {
        heading: 'Make safer choices the easy choices',
        paragraphs: [
          'Defaults have a powerful effect. Thoughtful access controls, sensible sharing settings, and limited retention can protect users without asking them to become security experts.',
          'Design those defaults with the actual workflow in mind, then give people plain-language ways to review and change their preferences.',
        ],
      },
      {
        heading: 'Keep privacy in the delivery loop',
        paragraphs: [
          'Privacy work does not end at launch. New integrations, analytics events, and AI features can change the data picture over time.',
          'Include data-flow reviews in normal product planning so privacy remains a shared engineering and design practice.',
        ],
      },
    ],
    quote: 'Privacy is strongest when it is part of the product’s ordinary behavior, not an afterthought.',
    quoteBy: 'Maya Srinivasan',
    related: ['future-of-ai-2026', 'scaling-saas'],
  },
];
