export type ServiceArtworkKey =
  | 'blockchain'
  | 'mobile-app'
  | 'web-development'
  | 'design'
  | 'marketing';

export interface FineTunedServiceItem {
  id: ServiceArtworkKey;
  title: string;
  artworkSide: 'left' | 'right';
  paragraphs: string[];
  inlineHighlightText?: string;
  inlineHighlightSuffix?: string;
  ctaLabel?: string;
  enquiryTopic: string;
}

export const DIGITAL_FINE_TUNED_HEADER = {
  titleWords: ['Digital', 'Fine', 'Tuned.'] as const,
  subtitle:
    'Our services are designed to empower your business to achieve its unique goals and desired outcomes. We craft streamline strategies that focus on delivering impactful results, helping turn your vision into reality.',
};

export const FINE_TUNED_SERVICES: readonly FineTunedServiceItem[] = [
  {
    id: 'blockchain',
    title: 'Blockchain',
    artworkSide: 'left',
    paragraphs: [
      'Blockchain technology is rapidly reshaping business processes. The growing demand for a decentralized environment stems from a need for simpler business operations and avant-garde development. So, our team of dedicated blockchain experts proficiently meets the Blockchain demands of our clients by providing Crowdfunding Services, ',
      'We, at Trade With Rose, try to make a positive differentiation in our client’s business.',
    ],
    inlineHighlightText: 'NFT Marketplace',
    inlineHighlightSuffix: ', as well as ICO Whitepaper Writing.',
    enquiryTopic: 'Blockchain & NFT Marketplace',
  },
  {
    id: 'mobile-app',
    title: 'Mobile App Development',
    artworkSide: 'right',
    paragraphs: [
      'We focus on creating user-friendly mobile apps helpful in improving the operational efficiency of business and enhancing customer engagement. Our mobile app developers have excellence in the field of iOS, Android, custom mobile-first apps, bespoke web to cloud and mobile integrations, and many other domains.',
    ],
    ctaLabel: 'Find out More',
    enquiryTopic: 'Mobile App Development',
  },
  {
    id: 'web-development',
    title: 'Web Development',
    artworkSide: 'left',
    paragraphs: [
      'Our proficient web developers create custom websites, web applications, web tools, and many more, tailored as per the needs of businesses and startups with the aim to boost business growth using the finest web technologies.',
    ],
    ctaLabel: 'Find out More',
    enquiryTopic: 'Web Development',
  },
  {
    id: 'design',
    title: 'Design',
    artworkSide: 'right',
    paragraphs: [
      'We know that simple designs can’t work. To attract customers, we have to be unique. That’s why our creative team develops engaging content by following all essential design steps. From conceptualizing and information architecture to building visual identity and UI/UX design, our team covers everything to offer you a captivating experience.',
    ],
    ctaLabel: 'Find out More',
    enquiryTopic: 'UI/UX & Brand Design',
  },
  {
    id: 'marketing',
    title: 'Marketing',
    artworkSide: 'left',
    paragraphs: [
      'Promoting your business in such a way that everyone notices your brand, understands its nature, and talks about it, resulting in the generation of leads, is the prime motive of our marketing experts. Our highly qualified marketing professionals use their experience combined with their knowledge, skills, and insight to deliver successful marketing outcomes for your brand.',
    ],
    ctaLabel: 'Find out More',
    enquiryTopic: 'Digital Marketing',
  },
];

export const FINE_TUNED_LETS_TALK = {
  heading: "Let's Talk",
  subtitle:
    'Unleash your digital potential through data and high performance digital marketing.',
  ctaLabel: "Let's Talk",
  enquiryTopic: 'Digital Services & Marketing Consultation',
};
