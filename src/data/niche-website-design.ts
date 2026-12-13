export interface NicheWebsiteDesignPage {
  slug: string;
  niche: string;
  title: string;
  description: string;
  headline: string;
  subheading: string;
  targetLocations: string;
  leadGoal: string;
  capabilities: { title: string; description: string }[];
  faqs: { question: string; answer: string }[];
}

export const nicheWebsiteDesignPages = {
  hvac: {
    slug: 'hvac-website-design',
    niche: 'HVAC contractors',
    title: 'HVAC Website Design Services | Get More Leads | Rdelab',
    description: 'HVAC website design built to turn local searches into calls and quote requests. Mobile-first, search-ready pages for your service area. Get a free quote.',
    headline: 'Expert HVAC Website Design for Michigan and Global Contractors',
    subheading: 'We build fast, mobile-first websites that help HVAC contractors explain their services, earn local trust, and turn nearby searches into booked jobs.',
    targetLocations: 'Michigan, across the United States, and the United Kingdom',
    leadGoal: 'more qualified service calls and quote requests',
    capabilities: [
      { title: 'Make urgent contact easy', description: 'Put tap-to-call actions, service request forms, and emergency-service details where mobile visitors can find them quickly.' },
      { title: 'Explain services and coverage', description: 'Organize heating, cooling, maintenance, and installation pages with clear service-area information for the places you actually serve.' },
      { title: 'Build local search foundations', description: 'Create crawlable service pages, useful metadata, and a technical structure ready for your local SEO strategy.' },
    ],
    faqs: [
      { question: 'What should an HVAC contractor website include?', answer: 'A clear service list, coverage areas, business contact details, mobile-friendly click-to-call options, and a straightforward way to request service or a quote.' },
      { question: 'Can you design an HVAC website for a Michigan service area?', answer: 'Yes. We can structure pages around the cities and service areas your team actually covers. We work remotely with businesses in Michigan and other US and UK markets.' },
      { question: 'How do I get a quote for HVAC website design?', answer: 'Use the form on this page to share your contact details and business type. We will follow up to understand your goals, pages, integrations, and timeline before preparing a project-specific quote.' },
    ],
  },
  dental: {
    slug: 'dental-website-design',
    niche: 'dental practices',
    title: 'Dental Web Design in Utah | Websites for Dentists | Rdelab',
    description: 'Dental web design for Utah practices. Improve local visibility with mobile-first pages that make appointment requests easier. Get a free quote.',
    headline: 'Expert Dental Website Design for Utah Dentists and Global Practices',
    subheading: 'We create clear, welcoming dental websites that help patients understand your services, find your practice, and request an appointment with confidence.',
    targetLocations: 'Utah, across the United States, and the United Kingdom',
    leadGoal: 'more relevant appointment requests from prospective patients',
    capabilities: [
      { title: 'Make care easy to understand', description: 'Present your services, provider information, office details, and patient guidance in a structured, accessible way.' },
      { title: 'Reduce friction to book', description: 'Design mobile-friendly appointment request paths, prominent contact options, and clear directions to your practice.' },
      { title: 'Support local discovery', description: 'Build page structure and metadata around the treatments and locations your practice genuinely serves.' },
    ],
    faqs: [
      { question: 'What makes a dental practice website effective?', answer: 'Patients should be able to understand your services, verify your practice details, find office information, and request an appointment without unnecessary steps.' },
      { question: 'Do you provide dental web design for Utah practices?', answer: 'Yes. We work remotely with dental practices in Utah and other US and UK markets, tailoring page content to each practice’s services and service area.' },
      { question: 'Can you add appointment requests to a dental website?', answer: 'We can plan and build an appointment request flow around your existing scheduling process and the tools your practice uses.' },
    ],
  },
  gym: {
    slug: 'gym-website-design',
    niche: 'gyms and fitness studios',
    title: 'Gym Website Design | More Membership Leads | Rdelab',
    description: 'Gym website design that showcases classes, memberships, and facilities. Turn local visits into trial requests with mobile-first pages. Get a quote.',
    headline: 'Expert Gym Website Design for US and UK Fitness Businesses',
    subheading: 'We build conversion-focused fitness websites that make classes, membership options, and trial sessions easy to explore on any device.',
    targetLocations: 'the United States, the United Kingdom, and global fitness brands',
    leadGoal: 'more trial-session inquiries and membership conversations',
    capabilities: [
      { title: 'Showcase your offer', description: 'Present memberships, class types, coaching, facilities, and schedules in a format prospective members can scan.' },
      { title: 'Convert interest into a visit', description: 'Give visitors a clear next step to book a trial, ask about membership, or contact your team.' },
      { title: 'Make the mobile experience work', description: 'Ensure important details and calls to action are easy to find for people comparing nearby fitness options on their phones.' },
    ],
    faqs: [
      { question: 'What should a gym website show to attract new members?', answer: 'Explain who the gym is for, what classes and facilities are available, how memberships work, where the gym is located, and how to arrange a visit or trial.' },
      { question: 'Can a gym website include class schedules and trial booking?', answer: 'Yes. We can design the site to display schedules and connect visitors to an appropriate trial or enquiry flow, based on your existing operations.' },
      { question: 'Do you work with fitness businesses in the US and UK?', answer: 'Yes. Rdelab works remotely with international businesses. We can plan pages around your locations, audience, and the membership options you offer.' },
    ],
  },
  urgentCare: {
    slug: 'urgent-care-website-design',
    niche: 'urgent care centers',
    title: 'Urgent Care Website Design | Orange County | Rdelab',
    description: 'Mobile-first urgent care websites for Orange County providers. Make services, locations, and contact options easy to find. Request a free quote.',
    headline: 'Expert Urgent Care Website Design for Orange County and Beyond',
    subheading: 'We design clear, accessible websites that help people find your center’s services, location, hours, and next-step contact information.',
    targetLocations: 'Orange County, California, across the United States, and the United Kingdom',
    leadGoal: 'more appropriate patient enquiries and easier access to center information',
    capabilities: [
      { title: 'Make essential information clear', description: 'Organize center locations, published hours, contact details, and service information so visitors can quickly understand where to go.' },
      { title: 'Design for mobile access', description: 'Keep directions, phone links, and relevant service details usable for people looking for care on a phone.' },
      { title: 'Build accessible service pages', description: 'Structure content so each center can explain its services and practical visit information clearly, without implying real-time availability.' },
    ],
    faqs: [
      { question: 'What information should an urgent care website make easy to find?', answer: 'Visitors should be able to find center locations, published hours, contact details, services offered, and any visit instructions provided by the center.' },
      { question: 'Can you design an urgent care website for Orange County?', answer: 'Yes. We can organize location and service information for Orange County providers and other markets. We do not represent that a website can confirm live wait times or clinical availability unless connected to a provider system.' },
      { question: 'How can an urgent care center request a website quote?', answer: 'Complete the page form with your contact details and project goals. We will discuss your locations, content, integrations, accessibility needs, and timeline before scoping the work.' },
    ],
  },
} satisfies Record<string, NicheWebsiteDesignPage>;
