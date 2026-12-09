/**
 * Visible text for the shared matching forms (`MatchingProfile` and `ListingPublisher`). English
 * is the default; an app that has translations passes its own values in `labels`. Only the text
 * shown changes: stored values, option values and validation stay the same in every language.
 */
import type {
  ApartmentDetails,
  RentAudience,
  SmokingRequirement,
} from './matching'
import { apartmentSummary, smokingRequirements } from './matching'
import { formatCommuteLine } from './geo/studentRecommend'

/** Stored option values whose displayed text can be translated. */
export type MatchingOptionValue =
  | 'No'
  | 'Outside only'
  | 'Yes'
  | 'Early'
  | 'Normal'
  | 'Night'
  | 'Included'
  | 'Self catering'
  | 'Cylinder'
  | 'Line'
  | 'None'
  | 'Student'
  | 'Job holder'
  | 'Family'
  | 'Other'
  | 'Male'
  | 'Female'
  | 'Room for rent'
  | 'Apartment for rent'
  | 'Roommate needed'
  | 'seat'
  | 'room'
  | 'Wi-Fi'
  | 'Furnished'
  | 'Lift'
  | 'Generator'
  | 'Garage'
  | 'Shared kitchen'
  | 'Utensils'

export type MatchingEssentialKey =
  | 'smoking'
  | 'sleep'
  | 'cleanliness'
  | 'guests'
  | 'noise'
  | 'meal'
  | 'gas'
  | 'amenities'

export interface MatchingLabels {
  /** Option display text shared by both forms. */
  options: {
    noPreference: string
    any: string
    yes: string
    no: string
    text: Record<MatchingOptionValue, string>
  }
  habits: {
    acceptedSmoking: string
    yourSmoking: string
    householdSmoking: string
    preferredSleep: string
    usualSleep: string
    cleanliness: string
    guests: string
    noise: string
  }
  preferences: {
    householdLegend: string
    ownLegend: string
    meal: string
    gas: string
    preferredFacilities: string
    essentialNote: string
    essential: (key: MatchingEssentialKey) => string
  }
  profile: {
    loading: string
    heading: string
    intro: string
    aiSummary: string
    aiYourWords: string
    aiPlaceholder: string
    aiSuggesting: string
    aiSuggest: string
    aiNote: string
    suggestionFailed: string
    roomRequirements: string
    area: string
    minBudget: string
    maxBudget: string
    moveIn: string
    tenantType: string
    gender: string
    isStudent: string
    university: string
    chooseUniversity: string
    livingHabits: string
    save: string
    clear: string
    saved: string
    saveFailed: string
    cleared: string
  }
  apartment: {
    legend: string
    rooms: string
    bedrooms: string
    bathrooms: string
    balconies: string
    kitchens: string
    floor: string
    areaSqft: string
    livingRoom: string
    diningRoom: string
    notProvidedSelect: string
    summary: (apartment: ApartmentDetails) => string
  }
  listing: {
    editHeading: string
    publishOwnerHeading: string
    publishHeading: string
    intro: string
    needsCompletionNotice: string
    chooseProperty: string
    duplicateUnit: string
    saved: string
    publishFailed: string
    apartmentDetails: string
    roomDetails: string
    property: string
    selectProperty: string
    unitName: string
    unitPlaceholder: string
    rentalStatus: string
    rentalStatusOptions: Record<'available' | 'rented' | 'unavailable', string>
    rentalKind: string
    room: string
    apartment: string
    title: string
    area: string
    description: string
    rentApartment: string
    rent: string
    utilities: string
    deposit: string
    capacity: string
    seats: string
    apartmentAvailability: string
    available: string
    unavailable: string
    availableFrom: string
    availableUntil: string
    postType: string
    rentBasis: string
    apartmentPriceNote: string
    allowedTenantTypesNote: (types: string) => string
    allowedTenantType: string
    genderEligibility: string
    mealSystem: string
    gasType: string
    draftButton: string
    draftAdded: string
    draftFailed: string
    photos: string
    locationLegend: string
    rentTo: string
    rentAudience: Record<RentAudience, string>
    mapsKeyMissing: string
    nearbyUniversities: string
    km: string
    commuteLine: (n: {
      transitMin: number
      university: { shortName: string }
    }) => string
    smokingLegend: string
    smokingQuestion: string
    smokingRequirements: Record<SmokingRequirement, string>
    smokingNote: string
    includedFacilities: string
    householdConditions: string
    submit: string
    cancelEdit: string
    yourListings: string
    noListings: string
    unassignedProperty: string
    occupancy: Record<'available' | 'rented' | 'unavailable', string>
    rentOnlyNote: string
    month: string
    apartmentAvailable: string
    apartmentUnavailable: string
    seatsAvailable: (seats: number) => string
    status: Record<'pending' | 'approved' | 'rejected', string>
    smokingRequirementLine: (requirement: string) => string
    someDetailsMissing: string
    review: (reason: string) => string
    edit: string
    editing: string
  }
}

export const MATCHING_LABELS_EN: MatchingLabels = {
  options: {
    noPreference: 'No preference / unspecified',
    any: 'Any',
    yes: 'Yes',
    no: 'No',
    text: {
      No: 'No',
      'Outside only': 'Outside only',
      Yes: 'Yes',
      Early: 'Early',
      Normal: 'Normal',
      Night: 'Night',
      Included: 'Included',
      'Self catering': 'Self catering',
      Cylinder: 'Cylinder',
      Line: 'Line',
      None: 'None',
      Student: 'Student',
      'Job holder': 'Job holder',
      Family: 'Family',
      Other: 'Other',
      Male: 'Male',
      Female: 'Female',
      'Room for rent': 'Room for rent',
      'Apartment for rent': 'Apartment for rent',
      'Roommate needed': 'Roommate needed',
      seat: 'seat',
      room: 'room',
      'Wi-Fi': 'Wi-Fi',
      Furnished: 'Furnished',
      Lift: 'Lift',
      Generator: 'Generator',
      Garage: 'Garage',
      'Shared kitchen': 'Shared kitchen',
      Utensils: 'Utensils',
    },
  },
  habits: {
    acceptedSmoking: 'Accepted smoking habit',
    yourSmoking: 'Your smoking habit',
    householdSmoking: 'Household smoking habit',
    preferredSleep: 'Preferred sleep schedule',
    usualSleep: 'Usual sleep schedule',
    cleanliness: 'Cleanliness (1 relaxed, 5 very tidy)',
    guests: 'Guests (1 rarely, 5 frequently)',
    noise: 'Noise (1 quiet, 5 lively)',
  },
  preferences: {
    householdLegend: 'Household roommate preferences',
    ownLegend: 'Your preferred living conditions',
    meal: 'Meal preference',
    gas: 'Gas preference',
    preferredFacilities: 'Preferred facilities',
    essentialNote:
      'Essential conditions require an exact match. Unknown details cannot satisfy them.',
    essential: (key) => `${key} essential`,
  },
  profile: {
    loading: 'Loading preferences…',
    heading: 'Your matching profile',
    intro:
      'Your answers are private. Save them, then open My matches to see results based on your latest saved preferences. Area, monthly budget, move-in date and listing eligibility filter the results. Other preferences rank them; mark a condition Essential to require an exact match.',
    aiSummary: 'Describe what you want (Bangla, English or Banglish)',
    aiYourWords: 'Your words',
    aiPlaceholder:
      'e.g. Mirpur e ekta room chai, budget 6000-8000, ami student',
    aiSuggesting: 'Suggesting…',
    aiSuggest: 'Suggest my preferences',
    aiNote:
      'Suggestions fill the form. Review them, then save. AI never decides matches.',
    suggestionFailed: 'Suggestion failed.',
    roomRequirements: 'Room requirements',
    area: 'Preferred area or city',
    minBudget: 'Minimum monthly rent plus utilities (৳)',
    maxBudget: 'Maximum monthly rent plus utilities (৳)',
    moveIn: 'Move-in date (optional)',
    tenantType: 'Tenant type',
    gender: 'Gender (optional; only used for explicit listing eligibility)',
    isStudent: 'I am a student',
    university: 'Your university (used for commute estimates)',
    chooseUniversity: 'Choose a university',
    livingHabits: 'Your living habits',
    save: 'Save preferences',
    clear: 'Clear Preferences',
    saved: 'Preferences saved. Your matches are ready.',
    saveFailed: 'Unable to save.',
    cleared: 'Preferences cleared.',
  },
  apartment: {
    legend: 'Apartment layout',
    rooms: 'Total rooms (bedrooms and other living rooms)',
    bedrooms: 'Bedrooms',
    bathrooms: 'Bathrooms / washrooms',
    balconies: 'Balconies',
    kitchens: 'Kitchens',
    floor: 'Floor number (0 for ground floor)',
    areaSqft: 'Apartment size (sq ft)',
    livingRoom: 'Separate living room',
    diningRoom: 'Separate dining room',
    notProvidedSelect: 'Not provided — select an option',
    summary: apartmentSummary,
  },
  listing: {
    editHeading: 'Edit listing',
    publishOwnerHeading: 'Publish a room or apartment',
    publishHeading: 'Publish a room',
    intro:
      'Listing details and household preferences are public after approval. Every edit returns the post to review.',
    needsCompletionNotice:
      'This post contains unspecified details. Blank optional fields will be shown as Not provided. Original CSV information is preserved.',
    chooseProperty: 'Choose one of your properties before submitting.',
    duplicateUnit:
      'This room or apartment number already has a listing in this property. Edit that listing instead.',
    saved: 'Saved and submitted for admin review.',
    publishFailed: 'Unable to publish.',
    apartmentDetails: 'Apartment details',
    roomDetails: 'Room details',
    property: 'Property',
    selectProperty: 'Select a property',
    unitName: 'Room / apartment number or name',
    unitPlaceholder: 'e.g. Room 201 or Apartment 3A',
    rentalStatus: 'Rental status',
    rentalStatusOptions: {
      available: 'Available (including partly occupied rooms)',
      rented: 'Rented / fully occupied',
      unavailable: 'Unavailable / off market',
    },
    rentalKind: 'What would you like to rent out?',
    room: 'Room',
    apartment: 'Apartment',
    title: 'Title',
    area: 'Area and city',
    description: 'Description',
    rentApartment: 'Monthly rent for the whole apartment (৳)',
    rent: 'Monthly rent (৳)',
    utilities: 'Monthly utilities per advertised unit (৳)',
    deposit: 'One-time deposit (৳)',
    capacity: 'Total seats',
    seats: 'Available seats',
    apartmentAvailability: 'Apartment availability',
    available: 'Available',
    unavailable: 'Unavailable',
    availableFrom: 'Available from',
    availableUntil: 'Available until (optional)',
    postType: 'Post type',
    rentBasis: 'Rent basis',
    apartmentPriceNote:
      'Rent and utilities are for the entire apartment per month.',
    allowedTenantTypesNote: (types) =>
      `Allowed tenant types: ${types}. Selecting a type below replaces this list.`,
    allowedTenantType: 'Allowed tenant type (blank means any)',
    genderEligibility: 'Gender eligibility (blank means any)',
    mealSystem: 'Meal system',
    gasType: 'Gas type',
    draftButton: 'Draft description with AI',
    draftAdded: 'Draft description added. Check every fact before submitting.',
    draftFailed: 'Draft failed.',
    photos: 'Photos',
    locationLegend: 'Location and who can rent',
    rentTo: 'Rent to',
    rentAudience: {
      anyone: 'Anyone',
      students: 'Students only',
      'students-preferred': 'Students preferred',
      professionals: 'Professionals only',
    },
    mapsKeyMissing:
      'Map pins need the Google Maps key. Add VITE_GOOGLE_MAPS_API_KEY to this app’s environment.',
    nearbyUniversities:
      'Nearby universities (saved automatically; students see commute estimates):',
    km: 'km',
    commuteLine: formatCommuteLine,
    smokingLegend: 'Tenant smoking requirement',
    smokingQuestion: 'Who can rent this room or apartment?',
    smokingRequirements: { ...smokingRequirements },
    smokingNote:
      "This condition applies to this post only. Restricted posts appear in matching results only when the tenant's stated smoking habit satisfies the requirement. Unanswered habits cannot satisfy a restriction.",
    includedFacilities: 'Included facilities',
    householdConditions: 'Household conditions',
    submit: 'Submit for approval',
    cancelEdit: 'Cancel edit',
    yourListings: 'Your published and pending listings',
    noListings: 'No listings yet.',
    unassignedProperty: 'Unassigned property — edit to assign',
    occupancy: {
      available: 'available',
      rented: 'rented',
      unavailable: 'unavailable',
    },
    rentOnlyNote: '(rent only; utilities not specified)',
    month: 'month',
    apartmentAvailable: 'Apartment available',
    apartmentUnavailable: 'Apartment unavailable',
    seatsAvailable: (seats) => `${seats} seats available`,
    status: {
      pending: 'pending',
      approved: 'approved',
      rejected: 'rejected',
    },
    smokingRequirementLine: (requirement) =>
      `Tenant smoking requirement: ${requirement}`,
    someDetailsMissing: 'Some optional details are not provided.',
    review: (reason) => `Review: ${reason}`,
    edit: 'Edit',
    editing: 'Editing listing. Submit to request approval again.',
  },
}

const BN_ESSENTIAL: Record<MatchingEssentialKey, string> = {
  smoking: 'ধূমপান',
  sleep: 'ঘুমের সময়',
  cleanliness: 'পরিচ্ছন্নতা',
  guests: 'অতিথি',
  noise: 'শব্দ',
  meal: 'খাবার',
  gas: 'গ্যাস',
  amenities: 'সুবিধা',
}

function apartmentSummaryBn(a: ApartmentDetails) {
  const notProvided = 'দেওয়া হয়নি'
  const count = (v: number | null, label: string) =>
    v == null ? `${label}: ${notProvided}` : `${v}টি ${label}`
  const yesNo = (v: boolean | null) =>
    v == null ? notProvided : v ? 'আছে' : 'নেই'
  return [
    count(a.rooms, 'রুম'),
    count(a.bedrooms, 'বেডরুম'),
    count(a.bathrooms, 'বাথরুম'),
    count(a.balconies, 'বারান্দা'),
    count(a.kitchens, 'রান্নাঘর'),
    a.areaSqft == null ? `আয়তন: ${notProvided}` : `${a.areaSqft} বর্গফুট`,
    a.floor == null
      ? `তলা: ${notProvided}`
      : a.floor === 0
        ? 'নিচতলা'
        : `ফ্লোর ${a.floor}`,
    `বসার ঘর: ${yesNo(a.livingRoom)}`,
    `খাবার ঘর: ${yesNo(a.diningRoom)}`,
  ].join(' · ')
}

export const MATCHING_LABELS_BN: MatchingLabels = {
  options: {
    noPreference: 'কোনো পছন্দ নেই / উল্লেখ করা হয়নি',
    any: 'যেকোনো',
    yes: 'হ্যাঁ',
    no: 'না',
    text: {
      No: 'না',
      'Outside only': 'শুধু বাইরে',
      Yes: 'হ্যাঁ',
      Early: 'তাড়াতাড়ি',
      Normal: 'স্বাভাবিক',
      Night: 'রাত জাগা',
      Included: 'খাবারসহ',
      'Self catering': 'নিজে রান্না',
      Cylinder: 'সিলিন্ডার',
      Line: 'লাইনের গ্যাস',
      None: 'নেই',
      Student: 'শিক্ষার্থী',
      'Job holder': 'চাকরিজীবী',
      Family: 'পরিবার',
      Other: 'অন্যান্য',
      Male: 'পুরুষ',
      Female: 'নারী',
      'Room for rent': 'রুম ভাড়া',
      'Apartment for rent': 'অ্যাপার্টমেন্ট ভাড়া',
      'Roommate needed': 'রুমমেট প্রয়োজন',
      seat: 'সিট',
      room: 'রুম',
      'Wi-Fi': 'ওয়াই-ফাই',
      Furnished: 'আসবাবসহ',
      Lift: 'লিফট',
      Generator: 'জেনারেটর',
      Garage: 'গ্যারেজ',
      'Shared kitchen': 'শেয়ার্ড রান্নাঘর',
      Utensils: 'বাসনপত্র',
    },
  },
  habits: {
    acceptedSmoking: 'যে ধূমপানের অভ্যাস মেনে নেবেন',
    yourSmoking: 'আপনার ধূমপানের অভ্যাস',
    householdSmoking: 'বাসার সদস্যদের ধূমপানের অভ্যাস',
    preferredSleep: 'পছন্দের ঘুমের সময়সূচি',
    usualSleep: 'সাধারণ ঘুমের সময়সূচি',
    cleanliness: 'পরিচ্ছন্নতা (১ ঢিলেঢালা, ৫ খুব গোছানো)',
    guests: 'অতিথি (১ খুব কম, ৫ প্রায়ই)',
    noise: 'শব্দ (১ শান্ত, ৫ প্রাণবন্ত)',
  },
  preferences: {
    householdLegend: 'রুমমেট নিয়ে বাসার পছন্দ',
    ownLegend: 'আপনার পছন্দের থাকার পরিবেশ',
    meal: 'খাবারের পছন্দ',
    gas: 'গ্যাসের পছন্দ',
    preferredFacilities: 'পছন্দের সুবিধা',
    essentialNote:
      'আবশ্যক শর্তগুলো হুবহু মিলতে হবে। যে তথ্য জানা নেই, তা দিয়ে এই শর্ত পূরণ হয় না।',
    essential: (key) => `${BN_ESSENTIAL[key] ?? key} আবশ্যক`,
  },
  profile: {
    loading: 'পছন্দগুলো লোড হচ্ছে…',
    heading: 'আপনার ম্যাচিং প্রোফাইল',
    intro:
      'আপনার উত্তরগুলো গোপন থাকবে। সেভ করুন, তারপর “আমার ম্যাচ” খুলে সর্বশেষ সেভ করা পছন্দ অনুযায়ী ফলাফল দেখুন। এলাকা, মাসিক বাজেট, ওঠার তারিখ এবং পোস্টের যোগ্যতার শর্ত অনুযায়ী ফলাফল ফিল্টার হয়। অন্য পছন্দগুলো দিয়ে ফলাফল সাজানো হয়; কোনো শর্ত হুবহু মিলতে হলে সেটিকে আবশ্যক হিসেবে চিহ্নিত করুন।',
    aiSummary: 'আপনি কী চান লিখে জানান (বাংলা, ইংরেজি বা বাংলিশ)',
    aiYourWords: 'আপনার কথা',
    aiPlaceholder:
      'যেমন: Mirpur e ekta room chai, budget 6000-8000, ami student',
    aiSuggesting: 'সাজেশন তৈরি হচ্ছে…',
    aiSuggest: 'আমার পছন্দ সাজেস্ট করুন',
    aiNote:
      'সাজেশনগুলো ফর্মে বসে যাবে। দেখে নিয়ে তারপর সেভ করুন। ম্যাচের সিদ্ধান্ত কখনোই এআই নেয় না।',
    suggestionFailed: 'সাজেশন তৈরি করা যায়নি।',
    roomRequirements: 'রুমের চাহিদা',
    area: 'পছন্দের এলাকা বা শহর',
    minBudget: 'সর্বনিম্ন মাসিক ভাড়া ও ইউটিলিটি (৳)',
    maxBudget: 'সর্বোচ্চ মাসিক ভাড়া ও ইউটিলিটি (৳)',
    moveIn: 'ওঠার তারিখ (ঐচ্ছিক)',
    tenantType: 'ভাড়াটিয়ার ধরন',
    gender: 'লিঙ্গ (ঐচ্ছিক; শুধু পোস্টে উল্লেখ করা যোগ্যতার শর্তে ব্যবহৃত হয়)',
    isStudent: 'আমি একজন শিক্ষার্থী',
    university: 'আপনার বিশ্ববিদ্যালয় (যাতায়াতের সময় অনুমানে ব্যবহৃত হয়)',
    chooseUniversity: 'বিশ্ববিদ্যালয় বেছে নিন',
    livingHabits: 'আপনার থাকার অভ্যাস',
    save: 'পছন্দ সেভ করুন',
    clear: 'পছন্দ মুছে ফেলুন',
    saved: 'পছন্দ সেভ হয়েছে। আপনার ম্যাচ প্রস্তুত।',
    saveFailed: 'সেভ করা যায়নি।',
    cleared: 'পছন্দ মুছে ফেলা হয়েছে।',
  },
  apartment: {
    legend: 'অ্যাপার্টমেন্টের বিন্যাস',
    rooms: 'মোট রুম (বেডরুম ও অন্যান্য থাকার ঘর)',
    bedrooms: 'বেডরুম',
    bathrooms: 'বাথরুম / ওয়াশরুম',
    balconies: 'বারান্দা',
    kitchens: 'রান্নাঘর',
    floor: 'কত তলা (নিচতলার জন্য ০)',
    areaSqft: 'অ্যাপার্টমেন্টের আয়তন (বর্গফুট)',
    livingRoom: 'আলাদা বসার ঘর',
    diningRoom: 'আলাদা খাবার ঘর',
    notProvidedSelect: 'দেওয়া হয়নি — একটি বেছে নিন',
    summary: apartmentSummaryBn,
  },
  listing: {
    editHeading: 'পোস্ট সম্পাদনা করুন',
    publishOwnerHeading: 'রুম বা অ্যাপার্টমেন্ট প্রকাশ করুন',
    publishHeading: 'রুম প্রকাশ করুন',
    intro:
      'অনুমোদনের পর পোস্টের বিবরণ ও বাসার পছন্দগুলো সবাই দেখতে পাবেন। প্রতিবার সম্পাদনা করলে পোস্টটি আবার পর্যালোচনায় যায়।',
    needsCompletionNotice:
      'এই পোস্টে কিছু তথ্য উল্লেখ করা নেই। ফাঁকা ঐচ্ছিক ঘরগুলো “দেওয়া হয়নি” হিসেবে দেখানো হবে। মূল CSV তথ্য সংরক্ষিত আছে।',
    chooseProperty: 'জমা দেওয়ার আগে আপনার একটি প্রপার্টি বেছে নিন।',
    duplicateUnit:
      'এই প্রপার্টিতে এই রুম বা অ্যাপার্টমেন্ট নম্বরের একটি পোস্ট আগে থেকেই আছে। অনুগ্রহ করে সেই পোস্টটি সম্পাদনা করুন।',
    saved: 'সেভ হয়েছে এবং অ্যাডমিনের পর্যালোচনার জন্য জমা দেওয়া হয়েছে।',
    publishFailed: 'প্রকাশ করা যায়নি।',
    apartmentDetails: 'অ্যাপার্টমেন্টের বিবরণ',
    roomDetails: 'রুমের বিবরণ',
    property: 'প্রপার্টি',
    selectProperty: 'একটি প্রপার্টি বেছে নিন',
    unitName: 'রুম / অ্যাপার্টমেন্টের নম্বর বা নাম',
    unitPlaceholder: 'যেমন: রুম ২০১ বা অ্যাপার্টমেন্ট ৩এ',
    rentalStatus: 'ভাড়ার অবস্থা',
    rentalStatusOptions: {
      available: 'খালি আছে (আংশিক ভরা রুমসহ)',
      rented: 'ভাড়া হয়ে গেছে / পুরো ভরা',
      unavailable: 'খালি নেই / ভাড়ার জন্য নয়',
    },
    rentalKind: 'আপনি কী ভাড়া দিতে চান?',
    room: 'রুম',
    apartment: 'অ্যাপার্টমেন্ট',
    title: 'শিরোনাম',
    area: 'এলাকা ও শহর',
    description: 'বিবরণ',
    rentApartment: 'পুরো অ্যাপার্টমেন্টের মাসিক ভাড়া (৳)',
    rent: 'মাসিক ভাড়া (৳)',
    utilities: 'বিজ্ঞাপিত প্রতি ইউনিটের মাসিক ইউটিলিটি (৳)',
    deposit: 'এককালীন জামানত (৳)',
    capacity: 'মোট সিট',
    seats: 'খালি সিট',
    apartmentAvailability: 'অ্যাপার্টমেন্ট খালি আছে কি না',
    available: 'খালি আছে',
    unavailable: 'খালি নেই',
    availableFrom: 'যে তারিখ থেকে খালি',
    availableUntil: 'যে তারিখ পর্যন্ত খালি (ঐচ্ছিক)',
    postType: 'পোস্টের ধরন',
    rentBasis: 'ভাড়ার ভিত্তি',
    apartmentPriceNote: 'ভাড়া ও ইউটিলিটি পুরো অ্যাপার্টমেন্টের জন্য, প্রতি মাসে।',
    allowedTenantTypesNote: (types) =>
      `অনুমোদিত ভাড়াটিয়ার ধরন: ${types}। নিচে একটি ধরন বেছে নিলে এই তালিকা বদলে যাবে।`,
    allowedTenantType: 'অনুমোদিত ভাড়াটিয়ার ধরন (ফাঁকা মানে যেকোনো)',
    genderEligibility: 'লিঙ্গভিত্তিক যোগ্যতা (ফাঁকা মানে যেকোনো)',
    mealSystem: 'খাবারের ব্যবস্থা',
    gasType: 'গ্যাসের ধরন',
    draftButton: 'এআই দিয়ে বিবরণের খসড়া লিখুন',
    draftAdded: 'বিবরণের খসড়া যোগ হয়েছে। জমা দেওয়ার আগে প্রতিটি তথ্য মিলিয়ে নিন।',
    draftFailed: 'খসড়া তৈরি করা যায়নি।',
    photos: 'ছবি',
    locationLegend: 'অবস্থান ও কারা ভাড়া নিতে পারবেন',
    rentTo: 'যাঁদের ভাড়া দেবেন',
    rentAudience: {
      anyone: 'যে কেউ',
      students: 'শুধু শিক্ষার্থী',
      'students-preferred': 'শিক্ষার্থীদের অগ্রাধিকার',
      professionals: 'শুধু পেশাজীবী',
    },
    mapsKeyMissing:
      'ম্যাপে পিন বসাতে Google Maps কী প্রয়োজন। এই অ্যাপের এনভায়রনমেন্টে VITE_GOOGLE_MAPS_API_KEY যোগ করুন।',
    nearbyUniversities:
      'কাছাকাছি বিশ্ববিদ্যালয় (স্বয়ংক্রিয়ভাবে সেভ হয়; শিক্ষার্থীরা যাতায়াতের আনুমানিক সময় দেখতে পান):',
    km: 'কিমি',
    commuteLine: (n) =>
      `রিকশা/বাসে ${n.university.shortName} পর্যন্ত ${n.transitMin} মিনিট (আনুমানিক)`,
    smokingLegend: 'ভাড়াটিয়ার ধূমপান-সংক্রান্ত শর্ত',
    smokingQuestion: 'এই রুম বা অ্যাপার্টমেন্ট কারা ভাড়া নিতে পারবেন?',
    smokingRequirements: {
      any: 'কোনো বাধা নেই — ধূমপায়ী ও অধূমপায়ী সবাই স্বাগত',
      'non-smoker': 'শুধু অধূমপায়ী',
      'outside-only': 'ধূমপান শুধু বাইরে',
      smoker: 'শুধু ধূমপায়ী',
    },
    smokingNote:
      'এই শর্ত শুধু এই পোস্টের জন্য প্রযোজ্য। শর্তযুক্ত পোস্ট ম্যাচিং ফলাফলে তখনই দেখা যায়, যখন ভাড়াটিয়ার জানানো ধূমপানের অভ্যাস শর্তটি পূরণ করে। অভ্যাস জানানো না থাকলে শর্ত পূরণ হয় না।',
    includedFacilities: 'যেসব সুবিধা আছে',
    householdConditions: 'বাসার পরিবেশ',
    submit: 'অনুমোদনের জন্য জমা দিন',
    cancelEdit: 'সম্পাদনা বাতিল করুন',
    yourListings: 'আপনার প্রকাশিত ও অপেক্ষমাণ পোস্ট',
    noListings: 'এখনো কোনো পোস্ট নেই।',
    unassignedProperty: 'প্রপার্টি নির্ধারিত নয় — নির্ধারণ করতে সম্পাদনা করুন',
    occupancy: {
      available: 'খালি আছে',
      rented: 'ভাড়া হয়ে গেছে',
      unavailable: 'খালি নেই',
    },
    rentOnlyNote: '(শুধু ভাড়া; ইউটিলিটি উল্লেখ করা হয়নি)',
    month: 'মাস',
    apartmentAvailable: 'অ্যাপার্টমেন্ট খালি আছে',
    apartmentUnavailable: 'অ্যাপার্টমেন্ট খালি নেই',
    seatsAvailable: (seats) => `${seats}টি সিট খালি`,
    status: {
      pending: 'অপেক্ষমাণ',
      approved: 'অনুমোদিত',
      rejected: 'প্রত্যাখ্যাত',
    },
    smokingRequirementLine: (requirement) =>
      `ভাড়াটিয়ার ধূমপান-সংক্রান্ত শর্ত: ${requirement}`,
    someDetailsMissing: 'কিছু ঐচ্ছিক তথ্য দেওয়া হয়নি।',
    review: (reason) => `পর্যালোচনা: ${reason}`,
    edit: 'সম্পাদনা',
    editing: 'পোস্ট সম্পাদনা করছেন। আবার অনুমোদনের অনুরোধ করতে জমা দিন।',
  },
}
