import type { Award, CabinetProfile, FaqItem, SiteSettings } from '../types/domain';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  heroTitle: 'Ganesha Model United Nations Club',
  heroSubtitle: 'ITB',
  locationName: 'Ganesha Campus',
  universityFullName: 'Institut Teknologi Bandung',
  locationAddress:
    'Jl. Ganesa No. 10, Lebak Siliwangi, Coblong, Bandung 40132, Jawa Barat. Bi-weekly council training approaching MUN conferences and institutional partnerships open to all faculties.',
  locationCoordinates: '-6.8915°, 107.6107°',
  locationMapUrl: 'https://maps.google.com/?q=Institut+Teknologi+Bandung+Ganesha',
  secretariatLabel: 'Student Center, Ganesha Campus',
  contactEmail: 'gmunc_itb@km.itb.ac.id',
  b2oSummary:
    'GMUNC ITB partners with corporations, NGOs, and policy institutions for CSR alignment, diplomatic workshops, and international delegation sponsorships.',
  instagramFeedUrl: '',
  socialLinks: {
    instagram: 'https://www.instagram.com/gmunc_itb/',
    linkedin: 'https://linkedin.com/company/ganesha-mun-club-itb'
  },
  memberGatewayLinks: [
    {
      id: 'notion',
      label: 'Notion Executive Hub',
      url: 'https://www.notion.so',
      description: 'Internal cabinet SOPs, training schedules, and delegation trackers.'
    },
    {
      id: 'forms',
      label: 'Delegation Forms',
      url: 'https://docs.google.com/forms',
      description: 'Conference sign-ups, training attendance, and internal submissions.'
    },
    {
      id: 'assets',
      label: 'Club Asset Repository',
      url: 'https://drive.google.com',
      description: 'Official GMUNC templates, MUN study guides, and club media assets.'
    }
  ]
};

export const DEFAULT_ADMINISTRATION: CabinetProfile = {
  tenureLabel: '2026 / 2027 Administration',
  headline: 'Principled Diplomacy Across Every Faculty',
  summary:
    'Led by ITB undergraduates from across faculties, the 2026/2027 cabinet runs bi-weekly council training approaching MUN conferences, delegation preparation, and diplomatic workshops.',
  groupPhotoUrl: '/images/cabinet-2026-2027.jpg',
  pillars: [
    {
      number: '01',
      title: 'Sanctuary',
      description:
        'A welcoming entry point where ITB students with zero prior MUN experience build fundamentals together through our semester-long Bridging orientation.'
    },
    {
      number: '02',
      title: 'Substance',
      description:
        'Objective, multi-dimensional geopolitical depth backed by competitive circuit achievements.'
    },
    {
      number: '03',
      title: 'Agility',
      description:
        'Adaptable leadership and fast-moving committee training that prepares delegates to think on their feet in crisis councils, shifting blocs, and real-world policy debates.'
    }
  ],
  pastCabinets: [
    {
      id: 'cabinet_2025_2026',
      tenureLabel: '2025 / 2026 Administration',
      headline: 'Expanding ITB’s Voice Across Regional & Global Circuits',
      summary:
        'Strengthened bi-weekly conference preparation and guided GMUNC ITB delegations across national and international Model UN circuits.',
      groupPhotoUrl: ''
    },
    {
      id: 'cabinet_2024_2025',
      tenureLabel: '2024 / 2025 Administration',
      headline: 'Deepening Research Rigour & Freshman Mentorship',
      summary:
        'Built structured mentorship pairing first-time ITB delegates with seasoned chairs ahead of national and regional MUN conferences.',
      groupPhotoUrl: ''
    }
  ]
};

/**
 * Intentionally empty: verified GMUNC ITB awards are stored exclusively in Firebase Firestore,
 * never hardcoded into source code or pushed to GitHub.
 */
export const DEFAULT_AWARDS: Award[] = [];

export const DEFAULT_FAQS: FaqItem[] = [
  {
    id: 'no-experience',
    question: 'Do I need prior Model UN, debate, or English-competition experience to join GMUNC ITB?',
    answer:
      'No prior MUN or debate experience is required. Through Bridging — our semester-long orientation covering MUN fundamentals, speech and research skills, organizational skills, and simulations — beginners learn from the ground up. English proficiency is helpful to have, but not required to join.'
  },
  {
    id: 'recruitment',
    question: 'When does open recruitment happen, and who can apply?',
    answer:
      'Open recruitment usually takes place after OSKM ITB in August or September during Open House Unit (OHU ITB). Freshmen, sophomores, and older cohorts across all faculties register and enter Bridging, our semester-long orientation period. Everyone must pass Bridging first to be inaugurated as an official member of GMUNC ITB.'
  },
  {
    id: 'training',
    question: 'What happens during bi-weekly training sessions approaching MUN conferences?',
    answer:
      'Prospective members first complete Bridging throughout their orientation semester, learning MUN fundamentals, speech and research skills, organizational skills, and simulations. Once inaugurated, members continue with general training and bi-weekly conference-specific simulations approaching the MUN circuits and councils they are joining.'
  },
  {
    id: 'conferences',
    question: 'How do members join national and international MUN delegations, and is funding available?',
    answer:
      'Registrations are coordinated through GMUNC so members can compete together as a delegation group or as individual delegates. ITB Ditmawa occasionally provides post-conference reimbursement upon submission of a full expense report, and additional fee or expense support can be discussed with GMUNC for eligible delegates.'
  },
  {
    id: 'campuses',
    question: 'Can students from any ITB faculty or campus (Ganesha, Jatinangor, or Cirebon) join?',
    answer:
      'Yes. GMUNC ITB is open to undergraduates across all faculties and all ITB campuses — Ganesha, Jatinangor, and Cirebon — from freshmen and sophomores to older cohorts.'
  },
  {
    id: 'partnerships',
    question: 'How can companies, NGOs, or other universities collaborate with or sponsor GMUNC ITB?',
    answer:
      'External partners can sponsor GMUNC delegations competing at national and international MUN conferences, or partner as sponsors for our flagship conference, ITBMUN. Reach our cabinet directly at gmunc_itb@km.itb.ac.id or via @gmunc_itb.'
  }
];
