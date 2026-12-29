export const GITHUB_REPO_URL = 'https://github.com/rashmi604/Campus_Connect';

export const NAV_ITEMS = [
  { label: 'Home', href: '#home', sectionId: 'home' },
  { label: 'Events', to: '/events', sectionId: 'events' },
  { label: 'Opportunities', to: '/opportunities', sectionId: 'opportunities' },
  { label: 'Announcements', to: '/announcements', sectionId: 'announcements' },
  { label: 'About', href: '#about', sectionId: 'about' },
];

export const PLATFORM_FEATURES = [
  {
    id: 'events',
    title: 'Discover Campus Events',
    description:
      'Browse fests, technical symposiums, seminars, and cultural nights in a single structured feed tailored to your campus calendar.',
    tag: 'Upcoming Module',
    icon: 'CalendarDays',
    accent: 'indigo',
  },
  {
    id: 'opportunities',
    title: 'Explore Opportunities',
    description:
      'Surface hackathons, hands-on workshops, coding competitions, and student internships before registration deadlines pass.',
    tag: 'Upcoming Module',
    icon: 'Compass',
    accent: 'violet',
  },
  {
    id: 'communities',
    title: 'Connect with Communities',
    description:
      'Follow student clubs, technical societies, and departmental chapters to keep updates and announcements out of scattered chats.',
    tag: 'Upcoming Module',
    icon: 'Users',
    accent: 'slate',
  },
  {
    id: 'activities',
    title: 'Manage Your Activities',
    description:
      'Track registrations, schedules, and participation history in one workspace designed around student and organizer workflows.',
    tag: 'Upcoming Module',
    icon: 'LayoutDashboard',
    accent: 'indigo',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Join CampusConnect',
    description:
      'Students, organizers, and campus admins will sign in with dedicated role-based access to the right workspace tools.',
    icon: 'UserPlus',
  },
  {
    step: '02',
    title: 'Discover Opportunities',
    description:
      'Filter upcoming events, hackathons, workshops, and internships by category, schedule, club, or academic interest.',
    icon: 'Search',
  },
  {
    step: '03',
    title: 'Participate and Grow',
    description:
      'Register seamlessly, stay updated with timely reminders, and build a clear record of campus involvement over time.',
    icon: 'Award',
  },
];

export const ILLUSTRATIVE_PREVIEW_ITEMS = [
  {
    id: 'sample-hackathon',
    category: 'Hackathon',
    title: 'Sample: Autumn Build Weekend',
    organizer: 'Coding & Systems Club',
    dateLabel: 'Format: 24-Hour Team Sprint',
    badgeTone: 'violet',
    status: 'Illustrative',
  },
  {
    id: 'sample-workshop',
    category: 'Workshop',
    title: 'Sample: Full-Stack API Design Lab',
    organizer: 'Web Development Society',
    dateLabel: 'Format: Hands-on Session',
    badgeTone: 'brand',
    status: 'Illustrative',
  },
  {
    id: 'sample-internship',
    category: 'Internship',
    title: 'Sample: Summer Engineering Fellowship',
    organizer: 'Career & Placement Cell',
    dateLabel: 'Format: External Listing',
    badgeTone: 'neutral',
    status: 'Illustrative',
  },
];

export const PLANNED_ROLES = [
  {
    name: 'Student',
    summary: 'Discover events, explore opportunities, and manage personal campus participation.',
    icon: 'GraduationCap',
  },
  {
    name: 'Organizer',
    summary: 'Publish club events, manage event listings, and coordinate student registrations.',
    icon: 'Megaphone',
  },
  {
    name: 'Admin',
    summary: 'Oversee campus communities, approve listings, and maintain platform governance.',
    icon: 'ShieldCheck',
  },
];

export const FOOTER_LINKS = {
  navigation: [
    { label: 'Home', href: '#home' },
    { label: 'Events', to: '/events' },
    { label: 'Opportunities', to: '/opportunities' },
    { label: 'Announcements', to: '/announcements' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'About', href: '#about' },
  ],
  foundation: [
    { label: 'React + Vite UI', href: '#about' },
    { label: 'Express REST API', href: '#system-status' },
    { label: 'MongoDB Ready', href: '#system-status' },
    { label: 'Platform Overview', href: '#discover' },
  ],
};

export const TECH_STACK_TAGS = ['React 19', 'Vite', 'Tailwind CSS', 'Node.js', 'Express', 'MongoDB'];
