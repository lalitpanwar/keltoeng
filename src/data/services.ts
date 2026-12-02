export type Service = {
  slug: string;
  image: string;
  title: string;
  tagline: string;
  icon: string;
  summary: string;
  intro: string;
  capabilities: string[];
  deliverables: string[];
  tech: string[];
  related: string[];
};

export const services: Service[] = [
  {
    slug: 'field-services',
    image: '/images/field.webp',
    title: 'Field Services',
    tagline: 'Radio Base Installation, Commissioning & Integration',
    icon: 'lucide:radio-tower',
    summary: 'Radio base installation, commissioning and integration, tested and documented to a zero-defect standard.',
    intro:
      'Network quality is won or lost at the cell site. Our crews install, commission and integrate radio equipment across 2G to 5G, then test, troubleshoot and document every site with a safety-first, zero-defect mindset. We work across the major OEM platforms, including Ericsson, Nokia and Samsung.',
    capabilities: [
      'Radio base installation, commissioning and integration',
      'GSM/2G, UMTS/3G, LTE/4G and 5G technologies',
      'Macro, micro and small cell sites',
      'CRAN, cell on wheels (COW) and special event deployments',
      'DAS, in-building and private network installs',
      'Backhaul and router installation',
      'Troubleshooting, call testing and drive testing',
    ],
    deliverables: ['Installation and commissioning records', 'Call and drive-test results', 'Site photo documentation', 'As-built packages'],
    tech: ['5G', '4G LTE', '3G / 2G', 'Small cell', 'DAS', 'CRAN', 'Ericsson', 'Nokia', 'Samsung'],
    related: ['noc-services', 'outside-plant-engineering', 'professional-services'],
  },
  {
    slug: 'outside-plant-engineering',
    image: '/images/osp.webp',
    title: 'Outside Plant Engineering',
    tagline: 'Research, Survey, Planning, Designing, Drafting, Permitting',
    icon: 'lucide:cable',
    summary: 'Outside plant networks engineered from research and field survey to permit-ready drawings.',
    intro:
      'Good outside plant starts with good information. We combine engineering tools and disciplined processes to research routes, survey the field, plan and design the network, draft construction drawings and prepare permit packages, so projects move smoothly from concept to build.',
    capabilities: [
      'Research and desktop route analysis',
      'Field surveys and right-of-way review',
      'Network planning and design',
      'Drafting and AutoCAD design',
      'Permit drawings and permitting support',
    ],
    deliverables: ['Route and design packages', 'Permit drawing sets', 'Bills of material', 'As-built drawings'],
    tech: ['Fiber', 'Aerial & underground', 'AutoCAD', 'GIS'],
    related: ['field-services', 'professional-services', 'noc-services'],
  },
  {
    slug: 'noc-services',
    image: '/images/noc.webp',
    title: 'NOC Services',
    tagline: '24/7 Monitoring & Control',
    icon: 'lucide:activity',
    summary: 'Round-the-clock monitoring and control that keeps your network available and performing.',
    intro:
      'We treat your network as our own. Our in-house Network Operations Center monitors and controls networks around the clock, checks KPIs and acts quickly on degradations, available as a complete end-to-end managed service.',
    capabilities: [
      '24/7 network monitoring and control',
      'Network KPI checks and trend reporting',
      'Radio frequency (RF) support',
      'Network optimization',
      'Alarm management and escalation',
    ],
    deliverables: ['Daily health checks', 'Incident and outage reports', 'KPI dashboards', 'Optimization recommendations'],
    tech: ['Monitoring', 'KPI analytics', 'RF support', 'Managed services'],
    related: ['field-services', 'professional-services', 'outside-plant-engineering'],
  },
  {
    slug: 'professional-services',
    image: '/images/pro.webp',
    title: 'Professional Services',
    tagline: 'Resource Management & Staffing',
    icon: 'lucide:users',
    summary: 'Project management, back-office support and expert staffing for network programs.',
    intro:
      'Programs succeed when the right people and processes are in place. Our subject-matter experts manage projects end to end, support the back office and assemble high-performance teams quickly across telecom and adjacent infrastructure sectors.',
    capabilities: [
      'End-to-end project management',
      'Back-end office support',
      'Financials and project closeouts',
      'Resource management and staffing',
      'Expertise across wireless, wireline and ICT',
      'Oil & gas and solar energy support',
    ],
    deliverables: ['Project plans and status reports', 'Staffing shortlists', 'Financial tracking', 'Closeout packages'],
    tech: ['Wireless', 'Wireline', 'ICT', 'Oil & Gas', 'Solar Energy'],
    related: ['field-services', 'noc-services', 'outside-plant-engineering'],
  },
];

export const bySlug = (slug: string) => services.find((s) => s.slug === slug)!;
