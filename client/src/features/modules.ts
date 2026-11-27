export interface PlatformModule {
  path: string
  title: string
  description: string
  requirements: string[]
}

export const modules: PlatformModule[] = [
  {
    path: '/account',
    title: 'Account & roles',
    description: 'One account, with a workflow for each role.',
    requirements: [
      'Registration, login, password reset, and account management',
      'Owner, seeker, and sharer onboarding; backend-assigned administrative access',
    ],
  },
  {
    path: '/profile',
    title: 'Profile & preferences',
    description: 'Lifestyle, budget, and accommodation preferences.',
    requirements: [
      'Education, profession, contact information, and profile visibility',
      'Sleep, cleanliness, cooking, smoking, noise, and visitors',
      'Optional sensitive preferences with user control and removal',
    ],
  },
  {
    path: '/listings',
    title: 'Rooms & properties',
    description: 'Available spaces and the details that matter.',
    requirements: [
      'Owner and sharer listing creation and editing',
      'Rent in BDT, utilities, room type, seats, facilities, images, availability, and occupant requirements',
      'Listing approval and moderation status',
    ],
  },
  {
    path: '/search',
    title: 'Search & location',
    description: 'Find accommodation near everyday destinations.',
    requirements: [
      'Area, budget, room type, availability, and facility filters',
      'University, college, school, and workplace destinations',
      'Maps and clearly labeled distance information when configured',
    ],
  },
  {
    path: '/matches',
    title: 'Compatibility',
    description: 'Explainable recommendations based on preferences.',
    requirements: [
      'Hard filters for budget, availability, and location',
      'Configurable weighted scoring and explanation of similarities and differences',
      'Essential and flexible preferences; recommendation feedback',
    ],
  },
  {
    path: '/verification',
    title: 'Verification',
    description: 'Phone, face, and identity review workflows.',
    requirements: [
      'OTP, consent-based selfie, and restricted document submission',
      'Pending, verified, rejected, and resubmission statuses',
      'No identity collection until secure backend storage and review are available',
    ],
  },
  {
    path: '/communication',
    title: 'Requests & messages',
    description: 'Coordinate the next step toward a shared home.',
    requirements: [
      'Send, accept, decline, and withdraw room requests',
      'In-platform conversations and notifications',
    ],
  },
  {
    path: '/safety',
    title: 'Reports & safety',
    description: 'Reporting and blocking tools for the community.',
    requirements: [
      'Report suspicious listings and users; block users',
      'Review and reputation features remain future scope',
    ],
  },
  {
    path: '/admin',
    title: 'Administration',
    description: 'Moderation, verification queues, and platform settings.',
    requirements: [
      'Backend-enforced administrative permissions',
      'Manage users, listings, reports, and verification queues',
      'Restricted document access and administrative audit records',
    ],
  },
]
