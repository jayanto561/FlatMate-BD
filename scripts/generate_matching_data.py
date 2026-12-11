"""Reproducible fictional fixtures; never uploads to Firebase. Standard library only."""
import argparse
import json
import random
from pathlib import Path

AREAS = [('Bashundhara R/A, Dhaka', 5000, 12000), ('Mirpur, Dhaka', 3000, 8000), ('Dhanmondi, Dhaka', 5000, 14000), ('Uttara, Dhaka', 4500, 11000), ('Rajshahi', 2500, 6500), ('Sylhet', 3500, 8000), ('Chattogram', 3500, 10000), ('Khulna', 2500, 7000)]
FACILITIES = ['Wi-Fi', 'Furnished', 'Lift', 'Generator', 'Garage', 'Shared kitchen', 'Utensils']

# Campus-centre coordinates also used by shared/src/geo/universities.ts (DIU = Ashulia campus).
DIU = (23.8786, 90.3214)
AREA_POINTS = {
    'Ashulia, Savar': DIU,
    'Savar, Dhaka': (23.8583, 90.2667),
    'Dhanmondi, Dhaka': (23.7465, 90.3760),
    'Mirpur, Dhaka': (23.8223, 90.3654),
    'Uttara, Dhaka': (23.8759, 90.3795),
}

def generate_lab_demo(seed=42):
    """Small, deterministic final-lab fixture plan. Never writes to Firebase."""
    rng = random.Random(seed)
    names = ['Amina Rahman','Nabila Islam','Sadia Ahmed','Tanjim Hasan','Mehedi Karim',
             'Rafiul Alam','Nusrat Jahan','Farhan Chowdhury','Mim Akter','Sakib Hossain']
    areas = ['Ashulia, Savar','Savar, Dhaka','Dhanmondi, Dhaka','Mirpur, Dhaka','Uttara, Dhaka']
    universities = ['diu','ju','du','buet','diu','nsu','ju','diu','du','diu']
    habits_list = [
        dict(smoking='No', sleep='Early', cleanliness=5, guests=2, noise=2),
        dict(smoking='No', sleep='Normal', cleanliness=4, guests=3, noise=3),
        dict(smoking='Outside only', sleep='Night', cleanliness=3, guests=1, noise=4),
        dict(smoking='No', sleep='Night', cleanliness=4, guests=4, noise=2),
        dict(smoking='Yes', sleep='Normal', cleanliness=2, guests=3, noise=4),
        dict(smoking='No', sleep='Early', cleanliness=3, guests=2, noise=1),
        dict(smoking='Outside only', sleep='Normal', cleanliness=5, guests=1, noise=3),
        dict(smoking='No', sleep='Night', cleanliness=2, guests=4, noise=5),
        dict(smoking='Yes', sleep='Early', cleanliness=4, guests=2, noise=2),
        dict(smoking='No', sleep='Normal', cleanliness=3, guests=5, noise=3),
    ]
    profiles = []
    for i, name in enumerate(names):
        h = habits_list[i]
        pref = dict(h)
        pref.update(meal=['Included','Self catering','', 'Self catering','Included'][i % 5],
                    gas=['Line','Cylinder','Line','', 'None'][i % 5],
                    amenities=[['Wi-Fi','Shared kitchen'],['Furnished'],['Wi-Fi','Utensils'],['Lift','Generator'],['Shared kitchen','Furnished']][i % 5],
                    essential=['smoking'] if i == 0 else [])
        profiles.append(dict(id=f'demo-client-{i+1:02}', name=name,
            email=f'client{i+1:02}@demo.flatmate.test', role='client', status='suspended' if i == 9 else 'active',
            occupation='Student', gender=['Female','Female','Female','Male','Male','Male','Female','Male','Female','Male'][i],
            area=areas[i % 5], minBudget=[2500,3500,4000,5000,4500,3000,5500,6000,3500,5000][i],
            maxBudget=[9000,10000,12000,11000,9500,8000,13000,15000,9000,12000][i],
            moveIn='2027-01-01', habits=h, preferences=pref, isStudent=True, universityId=universities[i]))
    owners = [dict(id=f'demo-owner-{i+1:02}', name=n, email=f'owner{i+1:02}@demo.flatmate.test', role='owner', status='active')
              for i,n in enumerate(['Rumana Sultana','Kamal Uddin','Farzana Yasmin','Arif Mahmud','Sharmeen Akter'])]
    # 10 Ashulia pins clustered around DIU (five comfortably inside the 5 km radius);
    # remaining 20 span Savar, Dhanmondi, Mirpur and Uttara and are outside the radius.
    pins = [(23.8797,90.3228),(23.8738,90.3181),(23.8842,90.3244),(23.8670,90.3140),(23.8891,90.3281),
            (23.8624,90.3385),(23.9001,90.3452),(23.8507,90.3009),(23.9062,90.3108),(23.8572,90.3503)]
    listings = []
    categories = ['Room for rent','Roommate needed','Apartment for rent']
    for i in range(30):
        area = areas[i // 6]
        if i < 10:
            lat,lng = pins[i]
            area='Ashulia, Savar'
        else:
            base=AREA_POINTS[area]
            lat=base[0]+(rng.random()-0.5)*0.018
            lng=base[1]+(rng.random()-0.5)*0.018
        kind=categories[i % 3]
        owner=i % 5
        cap=1 if kind == 'Apartment for rent' else 2 + (i % 3)
        seats=0 if i in (14,29) else (1 if kind == 'Apartment for rent' else (cap if i not in (10,11) else 1))
        rent=2500 + (i*500)%12501
        if i in (14,18):
            # Keep these hard-filter examples otherwise eligible for test profiles in their areas.
            rent=6000
        amenities=[FACILITIES[(i+j)%len(FACILITIES)] for j in range(2 + i%3)]
        h=habits_list[(i+owner)%len(habits_list)]
        if i == 8:
            # Deliberately low but still eligible score for the first profile.
            h=dict(smoking='No', sleep='Night', cleanliness=1, guests=5, noise=5)
        prefs=dict(h, meal=['Included','Self catering',''][i%3], gas=['Line','Cylinder','None'][i%3], amenities=amenities[:2], essential=[])
        status='pending' if i in (20,21,22,23,24) else ('rejected' if i in (25,26) else 'approved')
        if i in (27,28): status='approved'
        title=f'DEMO · {area.split(",")[0]} {kind.lower()} #{i+1:02}'
        if i == 20:
            title='DEMO · Edited and re-approved Savar apartment #21'
        listing=dict(id=f'demo-listing-{i+1:02}', title=title,
            area=area, rent=rent, utilities=None if i in (18,19) else [0,500,800,1200][i%4], deposit=rent if i%2==0 else rent*2,
            rentBasis='apartment' if kind=='Apartment for rent' else 'seat', rentalKind='apartment' if kind=='Apartment for rent' else 'room',
            apartment=dict(rooms=3,bedrooms=2,bathrooms=1,balconies=1,kitchens=1,floor=2,areaSqft=950,livingRoom=True,diningRoom=False) if kind=='Apartment for rent' else None,
            smokingRequirement=['any','non-smoker','outside-only','smoker'][i%4], propertyId=f'demo-property-{owner+1:02}', unitName=f'Unit {i+1:02}',
            occupancyStatus='available' if seats>0 else 'rented', needsCompletion=False, allowedTenantTypes=[], capacity=cap,seats=seats,
            availableFrom='2026-12-15',availableUntil='',tenantType='',gender='' if i == 14 else ['','Female','Male','Other'][i%4],type=kind,
            authorUid=f'demo-owner-{owner+1:02}', authorName=owners[owner]['name'],authorRole='Owner',
            description='DEMO LISTING — fictional accommodation details for university lab testing; not a real rental.',
            amenities=amenities,meal=['Included','Self catering',''][i%3],gas=['Line','Cylinder','None'][i%3],habits=h,preferences=prefs,
            status=status,rejectionReason='DEMO: listing details require correction.' if status=='rejected' else '',
            location=dict(lat=lat,lng=lng), address=area, rentAudience=['anyone','students','students-preferred','professionals'][i%4],
            nearbyUniversities=['diu'] if i<10 else [], photos=[f'/demo-assets/room-{(i%2)+1}.jpg'],
            )
        listings.append(listing)
    # Keep explicit score demonstrations for the seeded primary client: compatible, mixed, mismatch.
    return dict(synthetic=True, seed=seed, demoVersion=1, universities=[
        dict(id='diu',name='Daffodil International University',shortName='DIU',lat=23.8786,lng=90.3214,city='Ashulia',active=True),
        dict(id='ju',name='Jahangirnagar University',shortName='JU',lat=23.8824,lng=90.2671,city='Savar',active=True),
        dict(id='du',name='University of Dhaka',shortName='DU',lat=23.7331,lng=90.3911,city='Dhaka',active=True),
        dict(id='buet',name='Bangladesh University of Engineering and Technology',shortName='BUET',lat=23.7267,lng=90.3925,city='Dhaka',active=True),
        dict(id='nsu',name='North South University',shortName='NSU',lat=23.8152,lng=90.4257,city='Dhaka',active=True)],
        profiles=profiles, owners=owners, listings=listings)

def generate(users=5000, rooms=2000, seed=42):
    rng = random.Random(seed)
    def habits():
        return dict(smoking=rng.choice(['No', 'Outside only', 'Yes']), sleep=rng.choice(['Early', 'Normal', 'Night']), cleanliness=rng.randint(1, 5), guests=rng.randint(1, 5), noise=rng.randint(1, 5))
    def preferences():
        p = habits()
        p.update(meal=rng.choice(['', 'Included', 'Self catering']), gas=rng.choice(['', 'Cylinder', 'Line']), amenities=rng.sample(FACILITIES, rng.randint(0, 3)), essential=[])
        return p
    profiles = []
    for i in range(users):
        area, low, high = rng.choice(AREAS)
        budget = rng.randrange(low, high + 1, 500) + 1500
        profiles.append(dict(id=f'synthetic-user-{i}', occupation=rng.choice(['Student','Job holder','Family']), gender=rng.choice(['Male','Female','Other','']), area=area, minBudget=0, maxBudget=budget, moveIn='2027-01-01', habits=habits(), preferences=preferences()))
    listings = []
    for i in range(rooms):
        area, low, high = rng.choice(AREAS)
        capacity = rng.randint(1, 4)
        rent = rng.randrange(low, high + 1, 500)
        kind = rng.choice(['Room for rent','Roommate needed'])
        listings.append(dict(id=f'synthetic-room-{i}', matchingVersion=1, title=f'Fictional room {i+1}', area=area, rent=rent, utilities=rng.choice([500,750,1000,1500]), deposit=rent*rng.choice([1,2]), rentBasis='seat', capacity=capacity, seats=rng.randint(0,capacity), availableFrom='2026-12-01', availableUntil='', tenantType=rng.choice(['','Student','Job holder','Family']), gender=rng.choice(['','','Male','Female']), type=kind, authorUid=f'synthetic-poster-{i%200}', authorName=f'Fictional poster {i%200}', authorRole='Owner' if kind=='Room for rent' else 'Student', description='Synthetic development fixture. Not a real room or person.', amenities=rng.sample(FACILITIES,rng.randint(1,5)), meal=rng.choice(['Included','Self catering']), gas=rng.choice(['Cylinder','Line','None']), habits=habits(), preferences=preferences(), status=rng.choice(['approved']*8+['pending','rejected']), rejectionReason=''))
    return dict(synthetic=True, seed=seed, profiles=profiles, listings=listings)

if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--users',type=int,default=5000)
    parser.add_argument('--rooms',type=int,default=2000)
    parser.add_argument('--seed',type=int,default=42)
    parser.add_argument('--lab-demo',action='store_true',help='Create the compact 10-client, 5-owner, 30-listing final-lab plan.')
    parser.add_argument('--force',action='store_true',help='Allow replacing the chosen lab-demo JSON fixture.')
    parser.add_argument('--output',type=Path,default=Path('.demo-data/matching.json'))
    args=parser.parse_args()
    if args.users < 0 or args.rooms < 0: parser.error('Counts must be nonnegative')
    if args.lab_demo:
        if args.output == Path('.demo-data/matching.json'):
            args.output = Path('.demo-data/final-lab-demo.json')
        data=generate_lab_demo(args.seed)
        if args.output.exists() and not args.force:
            try:
                current=json.loads(args.output.read_text())
            except (OSError, json.JSONDecodeError):
                current=None
            if current == data:
                print(f'Fixture already matches deterministic seed {args.seed}: {args.output}. No file overwritten and no Firebase writes.')
                raise SystemExit(0)
            parser.error(f'{args.output} already exists with different content; choose another --output or pass --force to replace it.')
    else:
        data=generate(args.users,args.rooms,args.seed)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    print(f'Generated {len(data["profiles"])} fictional profiles and {len(data["listings"])} fictional listings in {args.output}. No Firebase writes.')
