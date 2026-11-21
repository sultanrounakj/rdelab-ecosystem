export interface ResourceSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface ResourceArticle {
  slug: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  publishedAt: string;
  sections: ResourceSection[];
}

export const resources: ResourceArticle[] = [
  {
    slug: 'software-project-brief',
    title: 'How to Write a Software Project Brief Engineers Can Estimate',
    description: 'A practical brief template for defining users, outcomes, scope, integrations, and acceptance criteria before software development begins.',
    image: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Product team mapping a software project brief together',
    publishedAt: '2026-11-21',
    sections: [
      {
        heading: 'Start with the problem, not the feature list',
        paragraphs: [
          'A useful brief explains what is difficult today, who experiences the difficulty, and what should improve after launch. “Build an app with AI” is not enough to estimate. “Help support staff find the right answer from approved policy documents while keeping a human in control” gives a team a problem to investigate.',
          'Describe the current workflow in a few steps. Note where people wait, repeat work, make mistakes, or lose information. If the process already uses spreadsheets, email, or another system, say which parts must stay and which parts can change.',
        ],
        bullets: [
          'Primary user: who will use the product most often?',
          'Job to be done: what task are they trying to complete?',
          'Current friction: what makes that task slow or unreliable?',
          'Desired outcome: what observable change would make the project worthwhile?',
        ],
      },
      {
        heading: 'Choose a measurable first release',
        paragraphs: [
          'A first release should prove one important workflow from beginning to end. Separate the smallest useful release from the longer-term product vision. This reduces estimation ambiguity and gives stakeholders a clear way to decide what belongs in the first phase.',
          'Avoid vague success statements such as “make it easy.” Choose a measure the team can actually observe, such as successful task completion, fewer manual handoffs, or the percentage of requests routed to the right queue. Record the baseline if you have one; if you do not, make measurement part of the launch plan.',
        ],
        bullets: [
          'Must have: required for the primary user to complete the core workflow.',
          'Should have: valuable, but the workflow can launch without it.',
          'Later: ideas to revisit after real users provide evidence.',
        ],
      },
      {
        heading: 'Describe behavior with acceptance criteria',
        paragraphs: [
          'For each must-have feature, write what the user does, what the system should do, and how the team will verify the result. Acceptance criteria turn opinions into testable outcomes.',
          'For example: “When a signed-in customer submits a support request with a valid email address, the request appears in the support queue with its category and timestamp. If the email is missing, the form explains what needs to be corrected and does not submit.” This is more useful than “add a contact form.”',
        ],
      },
      {
        heading: 'List content, data, and integrations',
        paragraphs: [
          'Projects often wait on content, access, or decisions rather than code. Identify who supplies product text, images, user records, and credentials for third-party systems. Say whether data needs to be imported and who can approve that import.',
          'For each integration, name the system, the information that moves in each direction, and what should happen when the external service is unavailable. Never put passwords, API keys, or private customer data in a project brief; share access through an agreed secure channel.',
        ],
      },
      {
        heading: 'Make non-functional requirements explicit',
        paragraphs: [
          'Reliability, privacy, accessibility, performance, and support affect architecture and cost. State which requirements are essential rather than assuming they will be inferred from the design.',
        ],
        bullets: [
          'Account roles and the actions each role is allowed to perform.',
          'Sensitive information the product handles and how long it should be retained.',
          'Expected devices, languages, and accessibility needs.',
          'Backup, audit history, availability, and support expectations.',
        ],
      },
      {
        heading: 'Plan decisions and dependencies',
        paragraphs: [
          'Name the person who can approve scope, design, content, and launch decisions. Include fixed external dates, vendor dependencies, review windows, and any access that must be ready before work starts. A target date without decision owners or dependencies is not a reliable delivery plan.',
          'Ask the engineering team to identify assumptions and unknowns before treating an estimate as fixed. A short discovery phase can resolve high-risk questions before they become expensive changes.',
        ],
      },
      {
        heading: 'A one-page brief checklist',
        paragraphs: ['Before requesting an estimate, make sure your brief contains these items:'],
        bullets: [
          'Problem statement and primary audience.',
          'The single most important first-release workflow.',
          'Must-have features with acceptance criteria.',
          'Content and data sources, integrations, and their owners.',
          'Security, privacy, accessibility, and operational needs.',
          'Decision-makers, dependencies, target dates, and open questions.',
        ],
      },
    ],
  },
  {
    slug: 'ai-integration-readiness',
    title: 'An AI Integration Readiness Checklist for Product Teams',
    description: 'Evaluate the task, data, failure modes, human review, and measurement before adding an AI feature to a production product.',
    image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Abstract AI technology visualization for product planning',
    publishedAt: '2026-11-21',
    sections: [
      {
        heading: 'Pick a task where uncertainty is acceptable',
        paragraphs: [
          'AI is most useful when it helps with a bounded task such as drafting, classification, summarisation, or searching a known collection of material. Begin by writing down the user’s goal and the decision the software will help them make.',
          'If a wrong answer could affect someone’s safety, rights, finances, employment, or access to a service, do not treat a model response as the final decision. Add qualified human review and evaluate the legal requirements for the use case before building.',
        ],
      },
      {
        heading: 'Define what a good answer means',
        paragraphs: [
          'Collect representative examples of real requests and have a subject-matter expert describe acceptable answers, unacceptable answers, and cases where the system should decline or ask for clarification. This evaluation set gives the team something concrete to test after prompts or models change.',
          'Measure quality against the job, not whether an answer sounds polished. Depending on the task, useful checks may include factual support, correct routing, completeness, time saved, and the number of cases sent to a person.',
        ],
      },
      {
        heading: 'Map data and permission boundaries',
        paragraphs: [
          'List the data the feature needs, where it comes from, who is allowed to access it, and whether it contains personal, confidential, or regulated information. Send only the minimum context needed to the model provider and check that the provider’s terms and settings fit the use case.',
          'For retrieval features, confirm that search results respect each user’s permissions. A document that is available to one account must not become visible to another because it was placed in a shared index.',
        ],
      },
      {
        heading: 'Design safe failure behavior',
        paragraphs: ['A production AI feature needs a plan for uncertainty, missing data, provider outages, and harmful or irrelevant output. Define these behaviors before launch:'],
        bullets: [
          'Show when an answer is generated and provide source links when the product has reliable sources.',
          'Allow users to correct, retry, or escalate an answer to a human.',
          'Set a clear fallback when the model or retrieval service is unavailable.',
          'Avoid presenting a guess as a verified fact or an action as completed when it has not.',
        ],
      },
      {
        heading: 'Protect users and operations',
        paragraphs: [
          'Treat prompts and model responses as untrusted input. Validate structured output before it reaches business logic, keep secrets out of prompts and browser code, limit tool permissions, and log enough context to investigate failures without retaining unnecessary sensitive content.',
          'Make it clear to users when they are interacting with AI. Give them a practical way to reach a person when the feature cannot help.',
        ],
      },
      {
        heading: 'Pilot before broad release',
        paragraphs: [
          'Start with a small group and a narrow workflow. Review failures with the people who do the work, compare results against your evaluation examples, and track cost and latency as well as quality. Keep a rollback or feature-disable path ready.',
          'Expand only when the feature performs reliably for the intended task and the team can monitor it. Re-run the evaluation set whenever prompts, retrieval data, model providers, or permissions change.',
        ],
      },
      {
        heading: 'Readiness questions',
        paragraphs: ['A team is ready to plan an AI integration when it can answer these questions clearly:'],
        bullets: [
          'What user task will improve, and what evidence will show that?',
          'Which data is necessary, and who is allowed to see it?',
          'What does the system do when confidence or source quality is low?',
          'Who reviews consequential outcomes and handles escalations?',
          'How will quality, cost, latency, and incidents be monitored?',
        ],
      },
    ],
  },
  {
    slug: 'website-audit-checklist',
    title: 'A Practical Website Audit Checklist Before a Redesign',
    description: 'A structured way to review content, performance, accessibility, search visibility, forms, and analytics before changing a website.',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=85',
    imageAlt: 'Website performance and analytics dashboard on a laptop',
    publishedAt: '2026-11-21',
    sections: [
      {
        heading: 'Begin with the visitor’s goal',
        paragraphs: [
          'A redesign should solve a user or business problem, not just replace colors. List the important visitor tasks: compare a service, evaluate credibility, find an answer, contact the team, or complete an account action. Review the current paths for each task before proposing a new layout.',
          'Use analytics, support questions, sales conversations, and user testing as evidence. If a page receives little traffic but is essential to a customer journey, do not remove it based on traffic alone.',
        ],
      },
      {
        heading: 'Inventory pages and content',
        paragraphs: ['Create a simple spreadsheet with each URL, its audience, purpose, owner, last-reviewed date, and next action. Mark pages that are duplicated, outdated, empty, or based on temporary sample data.'],
        bullets: [
          'Keep pages that answer a distinct user need and are maintained.',
          'Combine overlapping pages when they offer the same information.',
          'Update or remove sample listings, placeholder copy, and unsupported claims.',
          'Redirect retired URLs to the closest useful replacement.',
        ],
      },
      {
        heading: 'Check the mobile experience',
        paragraphs: [
          'Test key pages on a narrow phone viewport and on a real device if possible. Check that navigation, buttons, forms, tables, and dialogs remain usable without horizontal scrolling. Ensure that the primary action is visible and that text remains readable at default zoom.',
        ],
      },
      {
        heading: 'Review performance and stability',
        paragraphs: [
          'Measure important page templates, not only the homepage. Inspect image dimensions and formats, unused scripts, slow third-party requests, layout shifts, and server response time. Prioritise fixes that affect frequently used journeys and repeat the measurements after changes.',
          'A performance report is a diagnostic, not a complete user experience review. Confirm that optimisation has not broken menus, forms, analytics, or assistive technology.',
        ],
      },
      {
        heading: 'Check accessibility and forms',
        paragraphs: ['Use the site with a keyboard and verify that focus is visible and follows a logical order. Check headings, labels, error messages, color contrast, alt text, and link purpose. For every form, test valid input, invalid input, network failure, success confirmation, and the privacy notice.'],
      },
      {
        heading: 'Review search and trust signals',
        paragraphs: [
          'Check that each important page has a clear title, a unique description, a canonical URL, and links from relevant parts of the site. Confirm that robots rules and the sitemap match the pages you intend to publish.',
          'Use accurate company details, contact routes, service descriptions, and examples you can substantiate. Do not publish invented client results, testimonials, listings, or claims to fill space.',
        ],
      },
      {
        heading: 'Validate analytics and conversion paths',
        paragraphs: [
          'Test that important events are recorded once, consent choices are respected where required, and form submissions reach the intended inbox or database. Follow the journey from landing page to confirmation and verify that every step gives the visitor clear feedback.',
        ],
      },
      {
        heading: 'Turn findings into a prioritized backlog',
        paragraphs: ['For every issue, record the affected page, evidence, user impact, owner, and a way to confirm the fix. Prioritise broken or misleading journeys first, then accessibility and security risks, then improvements supported by user evidence. Re-audit after release instead of treating a redesign as a one-time event.'],
      },
    ],
  },
];
