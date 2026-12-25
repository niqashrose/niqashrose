export type Web3ExtendedIconKind =
  | 'blockchain'
  | 'dapps'
  | 'nfts'
  | 'trading-bot'
  | 'tokenization'
  | 'wallet';

export interface Web3ExtendedOffering {
  id: Web3ExtendedIconKind;
  title: string;
  enquiryTopic: string;
}

export interface Web3PillarItem {
  id: 'blockchain' | 'decentralized' | 'security' | 'ai';
  title: string;
  description: string;
}

export interface Web3CoreServiceItem {
  id: 'metaverse' | 'wallets' | 'exchange' | 'nft-marketplace' | 'token-dev';
  title: string;
  summary: string;
  expandedText?: string;
  enquiryTopic: string;
}

export interface Web3CounterStat {
  id: 'experience' | 'professionals' | 'projects' | 'clients';
  value: string;
  label: string;
}

export interface Web3FirmHighlight {
  id: 'tech-team' | 'support' | 'resourceful' | 'result-oriented';
  title: string;
  subtitle: string;
  offsetClass: string;
}

export interface Web3FaqItem {
  id: string;
  question: string;
  intro: string;
  bullets?: string[];
  closing?: string;
}

export interface Web3WorkShowcaseItem {
  id: 'cubix' | 'aviont' | 'gamestter';
  title: string;
  tagline: string;
  accentColor: string;
  screenBadge: string;
  screenHeadline: string;
  screenSubline: string;
  enquiryTopic: string;
}

export interface Web3BriefFormState {
  name: string;
  email: string;
  phone: string;
  messenger: string;
  idea: string;
  budget: string;
  referral: string;
}

export const WEB3_HERO = {
  eyebrow: 'Web 3.0 Development',
  headline: 'Bring The Change',
  subtitle:
    'When you get the best Web 3.0 development, you get the best out of your business. Trade With Rose gives you the future of Internet technology.',
  ctaLabel: 'Talk to Our Expert',
} as const;

export const WEB3_INTRO = {
  heading: 'We Give The Best Development of WEB 3.0 Services',
  description:
    'Artificial intelligence, the semantic web, and qualities that are omnipresent could be incorporated into the construction of Web 3.0. The purpose of utilizing AI stems from the aspiration to deliver data to end consumers in a more timely and relevant manner. It is expected that a website that uses AI would be able to sift through massive amounts of data and present only the information that it believes a particular visitor will find useful.',
  ctaLabel: 'Book Consultation',
} as const;

export const WEB3_EXTENDED_SECTION = {
  heading: 'Extended Service Offerings',
  subtitle: 'Enhancing value with expanded service capabilities.',
} as const;

export const WEB3_EXTENDED_OFFERINGS: Web3ExtendedOffering[] = [
  {
    id: 'blockchain',
    title: 'Blockchain',
    enquiryTopic: 'Web 3.0 — Blockchain Engineering',
  },
  {
    id: 'dapps',
    title: 'Dapps Development',
    enquiryTopic: 'Web 3.0 — DApps Development',
  },
  {
    id: 'nfts',
    title: 'NFTs',
    enquiryTopic: 'Web 3.0 — NFT Architecture',
  },
  {
    id: 'trading-bot',
    title: 'Trading Bot Development',
    enquiryTopic: 'Web 3.0 — Automated Trading Bot Development',
  },
  {
    id: 'tokenization',
    title: 'Tokenization Development',
    enquiryTopic: 'Web 3.0 — Asset Tokenization Development',
  },
  {
    id: 'wallet',
    title: 'Wallet Development',
    enquiryTopic: 'Web 3.0 — Non-Custodial Wallet Development',
  },
];

export const WEB3_WHEN_SECTION = {
  heading: 'When You Need Web 3.0 Services',
  subtitle:
    'As a B2B software marketer, you could profit from this trend and join the ranks of the Web 3.0 pioneers. Start by reading up on the fundamentals of blockchain technology to understand the concept of Web 3.0.',
} as const;

export const WEB3_PILLARS: Web3PillarItem[] = [
  {
    id: 'blockchain',
    title: 'Blockchain',
    description:
      'The third generation of the web, also known as Web 3.0, will be decentralised in contrast to the earlier two generations of the internet, which both had centralised governance and application development. The usage of a distributed paradigm, in which there is no centralised authority, will enable applications and services.',
  },
  {
    id: 'decentralized',
    title: 'Decentralized',
    description:
      'The idea of decentralisation is not new. Three main network designs are often taken into account when developing a technological solution: centralised, distributed, and decentralised. Although decentralised networks are frequently used in blockchain technology, a blockchain application itself cannot be categorised as either decentralised or not.',
  },
  {
    id: 'security',
    title: 'Augmented Security',
    description:
      'A fundamental concept that emerged was the ability of a security guard to spot issues that are typically simple to miss as well as support other guards while they do difficult tasks.',
  },
  {
    id: 'ai',
    title: 'AI Enhancement',
    description:
      'Semantic Web and natural language processing-based technologies in Web 3.0 enables machines to comprehend information just like humans. A component of artificial intelligence (AI) called machine learning, which simulates human learning by using data and algorithms, can also be used in Web 3.0 to gradually increase accuracy. These abilities will lead to quicker and more relevant results.',
  },
];

export const WEB3_MID_BANNER = {
  eyebrow: "We Don't Just Claim, We Offer The Best Services",
  heading: 'Looking for Web 3.0 services and apps?',
  subtitle: 'Call us to get the solution. We offer the best Web 3.0 services in the industry.',
  ctaLabel: 'Discuss Your Project',
} as const;

export const WEB3_WHAT_WE_SERVE_HEADER = {
  eyebrow: 'What We Serve?',
  heading: 'Our Services That Matters!',
  subtitle:
    'These are the services that we offer and are going to bring change in your business productivity.',
} as const;

export const WEB3_CORE_SERVICES: Web3CoreServiceItem[] = [
  {
    id: 'metaverse',
    title: 'Metaverse Game Development',
    summary:
      'The growth of Metaverse in recent years is astounding, since the majority of business executives have a keen interest in expanding the virtual universe.',
    expandedText:
      'Your company should now independently launch in the Metaverse. In the world of technology, the Metaverse is becoming more well-known and beginning to enter new spheres. Our virtual reality setting offers a completely accurate representation of the physical world in the digital realm.',
    enquiryTopic: 'Web 3.0 — Metaverse Game Development',
  },
  {
    id: 'wallets',
    title: 'Web 3.0 Wallets',
    summary:
      'One of the first stages in learning about web3, cryptocurrencies, and blockchain technology is getting a wallet. Getting a wallet is a vital part of blockchain technology that we must comprehend.',
    enquiryTopic: 'Web 3.0 — Wallets Development',
  },
  {
    id: 'exchange',
    title: 'Web 3.0 Exchange Development',
    summary:
      "Development of Cryptocurrency Exchanges There is no longer a requirement for an intermediary with Web3. This indicates that, in contrast to Web 2.0, there isn't a single database that houses the state of the application. Additionally, there isn't a single web server that will house the backend logic.",
    enquiryTopic: 'Web 3.0 — Decentralized Exchange Development',
  },
  {
    id: 'nft-marketplace',
    title: 'NFT Creation and Marketplace',
    summary:
      "If there is anything we can help with, please get in touch. Our goal is to make NFTs and the crypto world accessible to everyone. Of course, we're here to listen if you have any questions, concerns, or suggestions concerning our platform or the NFTs we offer.",
    enquiryTopic: 'Web 3.0 — NFT Creation & Marketplace',
  },
  {
    id: 'token-dev',
    title: 'Token Development',
    summary:
      'To assist businesses in entering the expanding cryptocurrency industry, Trade With Rose provides mission-driven cryptocurrency development services. From ideation and invention through deployment and marketing of cryptocurrencies, our portfolio of services offers comprehensive support at every stage of the development of crypto coins.',
    expandedText:
      'To facilitate token transfers and keep track of balances, we have created and optimized ERC20, ERC223, ERC777, and ERC865 tokens with hack-proof built-in security features.',
    enquiryTopic: 'Web 3.0 — Custom Token Development',
  },
];

export const WEB3_COUNTERS: Web3CounterStat[] = [
  { id: 'experience', value: '12 +', label: 'Year of Experience' },
  { id: 'professionals', value: '50 +', label: 'Professionals' },
  { id: 'projects', value: '150 +', label: 'Projects Delivered' },
  { id: 'clients', value: '120 +', label: 'Happy Clients' },
];

export const WEB3_FIRM_HEADER = {
  heading: 'Catch The Best Web 3.0 Development Firm',
  subtitle: 'We Are The Best At What You Need!',
} as const;

export const WEB3_FIRM_HIGHLIGHTS: Web3FirmHighlight[] = [
  {
    id: 'tech-team',
    title: 'Best Tech Team',
    subtitle: 'Full-stack protocol, smart-contract & AI specialists',
    offsetClass: 'lg:mt-16',
  },
  {
    id: 'support',
    title: '24*7 Support',
    subtitle: 'Continuous monitoring & rapid engineering turnaround',
    offsetClass: 'lg:mt-0',
  },
  {
    id: 'resourceful',
    title: 'Resourceful',
    subtitle: 'End-to-end toolkits from whitepaper to mainnet',
    offsetClass: 'lg:mt-14',
  },
  {
    id: 'result-oriented',
    title: 'Result Oriented',
    subtitle: 'Built for security audits, liquidity & user adoption',
    offsetClass: 'lg:mt-0',
  },
];

export const WEB3_FAQS: Web3FaqItem[] = [
  {
    id: 'legal-obstacles',
    question: 'What Different Kinds Of Legal Obstacles Will Web 3.0 Have To Face?',
    intro:
      'Due to the fact that it is still a relatively new technology, it will surely meet issues and impediments in the legal system that are one of a kind and unusual.',
    bullets: [
      'NFT license issues',
      'Protection of intellectual property, infringement, and ownership concerns',
      'Compliance and regulatory concerns associated with non-traditional market areas',
      'Securities legislation',
      'Problems in laundering money',
      'Sanctions avoidance',
      'Problems with Gambling',
      'Administration of the virtual world',
      'Avatar-related legal issues',
      'Virtual advertising',
      'Protecting Your Information and Getting to Know Your Customers (KYC)',
      'Possession and control of real estate',
      'Respect for human rights and fulfillment of legal duties',
    ],
    closing:
      'Have one of our Web 3.0 experts provide you with a no-cost consultation to learn how you can solve these challenges and find out more.',
  },
  {
    id: 'why-choose',
    question: 'Why should you choose Trade With Rose as the business to handle your Web3 development?',
    intro:
      'Our Web3 solution experts collaborate with you to develop decentralized solutions that are ready for the future and make use of the possibilities offered by distributed ledger technology in the context of real-world applications. We make use of the very finest development procedures in order to respond effectively to any and all changes in requirements and to consistently guarantee timely project delivery. We constantly maintain a flexible approach to the implementation of our project development processes in order to meet your requirements. In order to provide our customers with access to the most cutting-edge technologies, we have formed strategic alliances with the most prominent blockchain technology providers and platforms in the world. We have over seven years of combined experience working in the blockchain and AI industries and deliver enterprise-grade platforms for digital startups, financial institutions, and global brands.',
  },
  {
    id: 'financial-costs',
    question: 'To what extent does the creation of a Web3 solution incur financial costs?',
    intro:
      'The price of launching a Web3 solution as well as the functionality that must be included are both determined by the solution configuration. Get in touch with us right away to obtain a cost estimate tailored to your requirements.',
  },
  {
    id: 'timeline',
    question: 'When will a Web3 solution be made available?',
    intro:
      "The time needed to deploy the Web 3.0 solution is determined by the solution's features and functions. The length of time it takes to design, test, and launch a functionality increases with its complexity.",
  },
];

export const WEB3_WORK_ITEMS: Web3WorkShowcaseItem[] = [
  {
    id: 'cubix',
    title: 'CubiX',
    tagline: 'Blockchain Based Fantasy Sports Platform',
    accentColor: '#38BDF8',
    screenBadge: 'ALL IN ONE SPORTS PLATFORM',
    screenHeadline: 'Decentralized Fantasy Leagues & NFT Pack Drops',
    screenSubline: 'Smart-contract tournament payouts & live match telemetry',
    enquiryTopic: 'Web 3.0 Case Inquiry — CubiX Sports Platform',
  },
  {
    id: 'aviont',
    title: 'AVIONT',
    tagline: '100% Decentralized P2P BUSD System',
    accentColor: '#FFDE1A',
    screenBadge: 'DECENTRALIZED FINANCE PROTOCOL',
    screenHeadline: '100% Decentralized System — Earn P2P BUSD',
    screenSubline: 'Audited liquidity routing & instant wallet settlements',
    enquiryTopic: 'Web 3.0 Case Inquiry — AVIONT DeFi System',
  },
  {
    id: 'gamestter',
    title: 'Gamestter',
    tagline: 'Next Gen Gaming Platform',
    accentColor: '#84CC16',
    screenBadge: 'NEXT GEN GAMING PLATFORM',
    screenHeadline: 'Play-to-Earn Arena & On-Chain Asset Economy',
    screenSubline: 'Low-latency tournament lobbies & token rewards engine',
    enquiryTopic: 'Web 3.0 Case Inquiry — Gamestter Gaming Platform',
  },
];

export const WEB3_BUDGET_OPTIONS = [
  'Undecided',
  '< $10,000',
  '$10,000 - $20,000',
  '$20,000 - $50,000',
  '$50,000 - $100,000',
  '> $100,000',
] as const;

export const WEB3_REFERRAL_OPTIONS = [
  'Choose an option here',
  'Google',
  'LinkedIn',
  'Facebook',
  'Instagram',
  'Twitter',
  'Referral',
  'Event/Conference',
  'Other',
] as const;

export function validateWeb3BriefForm(form: Web3BriefFormState): string | null {
  if (form.name.trim().length < 2) {
    return 'Please enter your name (at least 2 characters).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    return 'Please enter a valid email address.';
  }
  if (form.phone.replace(/[^\d+]/g, '').length < 6) {
    return 'Please enter a valid phone number.';
  }
  if (form.messenger.trim().length < 3) {
    return 'Please provide your WhatsApp or Telegram handle/number.';
  }
  if (form.idea.trim().length < 5) {
    return 'Please share a brief overview of your project idea.';
  }
  return null;
}
