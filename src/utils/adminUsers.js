const sharedReflection = {
  detailSubtitle: 'User Profile & Monthly Reflection Data',
  themeOfTheMonth: 'Cultivating Mindfulness & Inner Stillness in Daily Tasks',
  lifeBalancingActivity: [
    {
      label: 'Morning Routine',
      text: '15-minute meditation followed by Scripture reading and light stretching. No phone for the first hour.',
    },
    {
      label: 'Spiritual Alignment',
      text: 'Weekly fellowship group and nightly prayer journal entries focusing on gratitude.',
    },
    {
      label: 'Physical Health',
      text: 'Daily 30-minute brisk walk in the park. Focusing on hydration (2L/day).',
    },
    {
      label: 'Leisure & Rest',
      text: 'Sunday afternoons dedicated to "No-Screens" reading and painting.',
    },
  ],
  limitingBeliefExercise: [
    { label: '01. Current Belief', text: "\"I don't have enough time to finish important projects.\"" },
    { label: '02. Emotional Impact', text: 'Constant anxiety, feeling behind, and procrastination.' },
    { label: '03. Origins', text: 'Learned during high-stress corporate environment in 2018.' },
    { label: '04. Evidence Against', text: 'I completed the rebranding project ahead of schedule last month.' },
    { label: '05. Alternative Truth', text: '"I have time for exactly what I prioritize most."' },
    { label: '06. Actionable Step', text: 'Start time-blocking the first 90 minutes of the day.' },
    { label: '07. Potential Obstacles', text: 'Unexpected emails and morning meetings.' },
    { label: '08. Support Needed', text: 'Asking the team to keep Slack quiet before 10 AM.' },
    { label: '09. Success Metric', text: 'Feeling a sense of peace at the end of the work day.' },
  ],
  monthlyPlanningCanvas: {
    gratitudes: [
      'The support of my local community garden.',
      'Morning coffee in complete silence.',
      'Progress on the user interface design.',
    ],
    achievements: [
      'Hit the 50-day streak on Bible app.',
      'Reduced social media usage by 40%.',
    ],
    actsOfKindness:
      "Paid for a stranger's coffee on Tuesday; sent hand-written encouragement notes to three former colleagues.",
    thoughtTransformation: {
      from: '"I\'m too tired to be productive."',
      to: '"Rest is a productive part of my cycle."',
    },
  },
  helpContacts: [
    { name: 'Dr. Sarah Jenkins', role: 'Therapist', type: 'phone' },
    { name: 'Mark Wilson', role: 'Spiritual Mentor', type: 'mail' },
    { name: 'Community Support Line', role: '24/7 Crisis Support', type: 'message' },
  ],
  supportImage:
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&q=80&w=600',
};

export const adminUsers = [
  {
    id: 1,
    name: 'John Doe',
    sub: 'Member since 2023',
    email: 'john.doe@example.com',
    lastUpdated: 'Oct 24, 2023, 14:22',
    status: 'ACTIVE',
    avatar: 'JD',
    memberSince: 'January 2023',
    img: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=120',
    ...sharedReflection,
  },
  {
    id: 2,
    name: 'Sarah Mitchell',
    sub: 'Premium Plan',
    email: 'smitchell@tech.org',
    lastUpdated: 'Oct 23, 2023, 09:15',
    status: 'INCOMPLETE',
    avatar: 'SM',
    memberSince: 'April 2024',
    img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=120',
    ...sharedReflection,
  },
  {
    id: 3,
    name: 'Alex Kinsley',
    sub: 'Organization Admin',
    email: 'a.kinsley@global.com',
    lastUpdated: 'Oct 21, 2023, 11:45',
    status: 'ACTIVE',
    avatar: 'AK',
    memberSince: 'June 2022',
    img: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&q=80&w=120',
    ...sharedReflection,
  },
  {
    id: 4,
    name: 'Marcus Thorne',
    sub: 'New User',
    email: 'mthorne@proton.me',
    lastUpdated: 'Oct 20, 2023, 16:50',
    status: 'ACTIVE',
    avatar: 'MT',
    memberSince: 'September 2024',
    img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=120',
    ...sharedReflection,
  },
  {
    id: 5,
    name: 'Lydia West',
    sub: 'Content Creator',
    email: 'lwest.design@work.com',
    lastUpdated: 'Oct 19, 2023, 08:02',
    status: 'INCOMPLETE',
    avatar: 'LW',
    memberSince: 'March 2024',
    img: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=120',
    ...sharedReflection,
  },
];

export const getAdminUserById = (id) =>
  adminUsers.find((user) => String(user.id) === String(id)) ?? adminUsers[0];
