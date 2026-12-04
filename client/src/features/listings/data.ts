export type PostType = 'Room for rent' | 'Roommate needed' | 'Sublet needed'
export interface Listing {
  id: string
  title: string
  area: string
  rent: number
  utilities?: number
  deposit?: number
  rentBasis?: string
  type: PostType
  author: string
  role: 'Owner' | 'Student'
  seats: number
  description: string
  amenities: string[]
  status: 'approved' | 'pending' | 'rejected'
  image: string
}
export const postTypes: PostType[] = [
  'Room for rent',
  'Roommate needed',
  'Sublet needed',
]
export const initialListings: Listing[] = [
  {
    id: '1',
    title: 'A bright room near your campus',
    area: 'Bashundhara R/A, Dhaka',
    rent: 8500,
    type: 'Room for rent',
    author: 'Green Nest Hostel',
    role: 'Owner',
    seats: 1,
    description:
      'A furnished single room in a shared student hostel. Shared kitchen and common area. Utilities are separate; discuss the full costs with the owner before arranging a visit.',
    amenities: ['Wi-Fi', 'Furnished', 'Shared kitchen'],
    status: 'approved',
    image: 'photo-1611892440504-42a792e24d32',
  },
  {
    id: '2',
    title: 'Looking for a roommate to share our place',
    area: 'Dhanmondi, Dhaka',
    rent: 5500,
    type: 'Roommate needed',
    author: 'Arif Rahman',
    role: 'Student',
    seats: 1,
    description:
      'We are students looking for someone to share a quiet, tidy flat. One seat is available in a shared room. Rent shown is per person, with utilities split separately.',
    amenities: ['Wi-Fi', 'Balcony', 'Shared kitchen'],
    status: 'approved',
    image: 'photo-1616486338812-3dadae4b4ace',
  },
  {
    id: '3',
    title: 'A cozy sublet for your next chapter',
    area: 'Uttara, Dhaka',
    rent: 7000,
    type: 'Sublet needed',
    author: 'Nusrat Jahan',
    role: 'Student',
    seats: 1,
    description:
      'A private room in our shared flat is available for a sublet. The room gets afternoon light and has access to a shared kitchen. Confirm dates and utility costs when enquiring.',
    amenities: ['Private room', 'Balcony', 'Lift'],
    status: 'approved',
    image: 'photo-1615874959474-d609969a20ed',
  },
  {
    id: '4',
    title: 'Settle into a comfortable student home',
    area: 'Mirpur, Dhaka',
    rent: 4500,
    type: 'Room for rent',
    author: 'Campus Living Hostel',
    role: 'Owner',
    seats: 2,
    description:
      'Two seats are available in a furnished shared room. A practical space for students, with shared dining and kitchen facilities. Listed rent is per seat.',
    amenities: ['Furnished', 'Wi-Fi', 'Dining area'],
    status: 'approved',
    image: 'photo-1590490360182-c33d57733427',
  },
  {
    id: '5',
    title: 'One room, a little more room for you',
    area: 'Mohammadpur, Dhaka',
    rent: 6000,
    type: 'Roommate needed',
    author: 'Samiul Islam',
    role: 'Student',
    seats: 1,
    description:
      'Looking for a considerate roommate for a shared apartment. We prefer a calm home with shared cleaning responsibilities. Rent shown is for one seat.',
    amenities: ['Balcony', 'Shared kitchen', 'Wi-Fi'],
    status: 'approved',
    image: 'photo-1505693416388-ac5ce068fe85',
  },
  {
    id: '6',
    title: 'A private room in a welcoming flat',
    area: 'Badda, Dhaka',
    rent: 7500,
    type: 'Sublet needed',
    author: 'Tanvir Ahmed',
    role: 'Student',
    seats: 1,
    description:
      'A private room for sublet in an occupied flat. Shared kitchen and living space. Please discuss availability and household preferences before visiting.',
    amenities: ['Private room', 'Lift', 'Shared kitchen'],
    status: 'approved',
    image: 'photo-1566665797739-1674de7a421a',
  },
  {
    id: '7',
    title: 'New student room in Bashundhara',
    area: 'Bashundhara R/A, Dhaka',
    rent: 6500,
    type: 'Room for rent',
    author: 'Green Nest Hostel',
    role: 'Owner',
    seats: 1,
    description:
      'New furnished room submitted for review. Utilities and availability to be confirmed.',
    amenities: ['Furnished', 'Wi-Fi'],
    status: 'pending',
    image: 'photo-1611892440504-42a792e24d32',
  },
]
// Additional illustrative posts for browsing before sign-in.
initialListings.push(
  ...([
    {
      id: '8',
      title: 'Sunny single room in a student hostel',
      area: 'Banani, Dhaka',
      rent: 9500,
      type: 'Room for rent',
      author: 'Banani Student Residence',
      role: 'Owner',
      seats: 2,
      description:
        'A sample accommodation post with a shared kitchen and space for studying. The displayed rent is per available room or seat; confirm the arrangement, utility costs, and move-in date with the poster before visiting.',
      amenities: ['Wi-Fi', 'Shared kitchen', 'Balcony'],
      status: 'approved',
      image: 'photo-1611892440504-42a792e24d32',
    },
    {
      id: '9',
      title: 'A study-friendly room near campus',
      area: 'Rajshahi',
      rent: 4200,
      type: 'Room for rent',
      author: 'Padma Student Home',
      role: 'Owner',
      seats: 1,
      description:
        'A sample accommodation post with a shared kitchen and space for studying. The displayed rent is per available room or seat; confirm the arrangement, utility costs, and move-in date with the poster before visiting.',
      amenities: ['Wi-Fi', 'Shared kitchen', 'Furnished'],
      status: 'approved',
      image: 'photo-1616486338812-3dadae4b4ace',
    },
    {
      id: '10',
      title: 'Roommate wanted for a calm shared flat',
      area: 'Sylhet',
      rent: 4800,
      type: 'Roommate needed',
      author: 'Rafi Hasan',
      role: 'Student',
      seats: 1,
      description:
        'A sample accommodation post with a shared kitchen and space for studying. The displayed rent is per available room or seat; confirm the arrangement, utility costs, and move-in date with the poster before visiting.',
      amenities: ['Wi-Fi', 'Shared kitchen', 'Balcony'],
      status: 'approved',
      image: 'photo-1615874959474-d609969a20ed',
    },
    {
      id: '11',
      title: 'Furnished sublet with a shared balcony',
      area: 'Chattogram',
      rent: 6800,
      type: 'Sublet needed',
      author: 'Maliha Rahman',
      role: 'Student',
      seats: 2,
      description:
        'A sample accommodation post with a shared kitchen and space for studying. The displayed rent is per available room or seat; confirm the arrangement, utility costs, and move-in date with the poster before visiting.',
      amenities: ['Wi-Fi', 'Shared kitchen', 'Furnished'],
      status: 'approved',
      image: 'photo-1590490360182-c33d57733427',
    },
    {
      id: '12',
      title: 'Budget-friendly hostel seat',
      area: 'Savar, Dhaka',
      rent: 3500,
      type: 'Room for rent',
      author: 'Campus Corner Hostel',
      role: 'Owner',
      seats: 1,
      description:
        'A sample accommodation post with a shared kitchen and space for studying. The displayed rent is per available room or seat; confirm the arrangement, utility costs, and move-in date with the poster before visiting.',
      amenities: ['Wi-Fi', 'Shared kitchen', 'Balcony'],
      status: 'approved',
      image: 'photo-1505693416388-ac5ce068fe85',
    },
    {
      id: '13',
      title: 'Share a bright apartment near university',
      area: 'Bashundhara R/A, Dhaka',
      rent: 6200,
      type: 'Roommate needed',
      author: 'Fahim Ahmed',
      role: 'Student',
      seats: 1,
      description:
        'A sample accommodation post with a shared kitchen and space for studying. The displayed rent is per available room or seat; confirm the arrangement, utility costs, and move-in date with the poster before visiting.',
      amenities: ['Wi-Fi', 'Shared kitchen', 'Furnished'],
      status: 'approved',
      image: 'photo-1566665797739-1674de7a421a',
    },
    {
      id: '14',
      title: 'Private room with space to study',
      area: 'Khulna',
      rent: 5000,
      type: 'Room for rent',
      author: 'City Student Lodge',
      role: 'Owner',
      seats: 2,
      description:
        'A sample accommodation post with a shared kitchen and space for studying. The displayed rent is per available room or seat; confirm the arrangement, utility costs, and move-in date with the poster before visiting.',
      amenities: ['Wi-Fi', 'Shared kitchen', 'Balcony'],
      status: 'approved',
      image: 'photo-1611892440504-42a792e24d32',
    },
    {
      id: '15',
      title: 'Short-term sublet in a shared flat',
      area: 'Dhanmondi, Dhaka',
      rent: 9000,
      type: 'Sublet needed',
      author: 'Sadia Islam',
      role: 'Student',
      seats: 1,
      description:
        'A sample accommodation post with a shared kitchen and space for studying. The displayed rent is per available room or seat; confirm the arrangement, utility costs, and move-in date with the poster before visiting.',
      amenities: ['Wi-Fi', 'Shared kitchen', 'Furnished'],
      status: 'approved',
      image: 'photo-1616486338812-3dadae4b4ace',
    },
    {
      id: '16',
      title: 'Comfortable shared room for students',
      area: 'Uttara, Dhaka',
      rent: 5800,
      type: 'Room for rent',
      author: 'Uttara Campus Home',
      role: 'Owner',
      seats: 1,
      description:
        'A sample accommodation post with a shared kitchen and space for studying. The displayed rent is per available room or seat; confirm the arrangement, utility costs, and move-in date with the poster before visiting.',
      amenities: ['Wi-Fi', 'Shared kitchen', 'Balcony'],
      status: 'approved',
      image: 'photo-1615874959474-d609969a20ed',
    },
    {
      id: '17',
      title: 'Looking for a tidy, considerate roommate',
      area: 'Mirpur, Dhaka',
      rent: 4000,
      type: 'Roommate needed',
      author: 'Nabil Rahman',
      role: 'Student',
      seats: 2,
      description:
        'A sample accommodation post with a shared kitchen and space for studying. The displayed rent is per available room or seat; confirm the arrangement, utility costs, and move-in date with the poster before visiting.',
      amenities: ['Wi-Fi', 'Shared kitchen', 'Furnished'],
      status: 'approved',
      image: 'photo-1590490360182-c33d57733427',
    },
    {
      id: '18',
      title: 'A quiet room close to city life',
      area: 'Mohammadpur, Dhaka',
      rent: 7200,
      type: 'Room for rent',
      author: 'Maple Residence',
      role: 'Owner',
      seats: 1,
      description:
        'A sample accommodation post with a shared kitchen and space for studying. The displayed rent is per available room or seat; confirm the arrangement, utility costs, and move-in date with the poster before visiting.',
      amenities: ['Wi-Fi', 'Shared kitchen', 'Balcony'],
      status: 'approved',
      image: 'photo-1505693416388-ac5ce068fe85',
    },
    {
      id: '19',
      title: 'An open seat in our friendly shared home',
      area: 'Badda, Dhaka',
      rent: 4500,
      type: 'Roommate needed',
      author: 'Imran Hossain',
      role: 'Student',
      seats: 1,
      description:
        'A sample accommodation post with a shared kitchen and space for studying. The displayed rent is per available room or seat; confirm the arrangement, utility costs, and move-in date with the poster before visiting.',
      amenities: ['Wi-Fi', 'Shared kitchen', 'Furnished'],
      status: 'approved',
      image: 'photo-1566665797739-1674de7a421a',
    },
  ] satisfies Listing[]),
)

export function filterListings(
  listings: Listing[],
  query: string,
  type: string,
  maxRent: number,
) {
  return listings.filter(
    (p) =>
      p.status === 'approved' &&
      (!type || p.type === type) &&
      p.rent + (p.utilities ?? 0) <= maxRent &&
      `${p.title} ${p.area} ${p.author}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
}
export const money = (value: number) =>
  new Intl.NumberFormat('en-BD').format(value)
