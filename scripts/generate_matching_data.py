"""Reproducible fictional fixtures; never uploads to Firebase. Standard library only."""
import argparse
import json
import random
from pathlib import Path

AREAS = [('Bashundhara R/A, Dhaka', 5000, 12000), ('Mirpur, Dhaka', 3000, 8000), ('Dhanmondi, Dhaka', 5000, 14000), ('Uttara, Dhaka', 4500, 11000), ('Rajshahi', 2500, 6500), ('Sylhet', 3500, 8000), ('Chattogram', 3500, 10000), ('Khulna', 2500, 7000)]
FACILITIES = ['Wi-Fi', 'Furnished', 'Lift', 'Generator', 'Garage', 'Shared kitchen', 'Utensils']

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
        kind = rng.choice(['Room for rent','Roommate needed','Sublet needed'])
        listings.append(dict(id=f'synthetic-room-{i}', matchingVersion=1, title=f'Fictional room {i+1}', area=area, rent=rent, utilities=rng.choice([500,750,1000,1500]), deposit=rent*rng.choice([1,2]), rentBasis='seat', capacity=capacity, seats=rng.randint(0,capacity), availableFrom='2026-12-01', availableUntil='2027-06-30' if kind=='Sublet needed' else '', tenantType=rng.choice(['','Student','Job holder','Family']), gender=rng.choice(['','','Male','Female']), type=kind, authorUid=f'synthetic-poster-{i%200}', authorName=f'Fictional poster {i%200}', authorRole='Owner' if kind=='Room for rent' else 'Student', description='Synthetic development fixture. Not a real room or person.', amenities=rng.sample(FACILITIES,rng.randint(1,5)), meal=rng.choice(['Included','Self catering']), gas=rng.choice(['Cylinder','Line','None']), habits=habits(), preferences=preferences(), status=rng.choice(['approved']*8+['pending','rejected']), rejectionReason=''))
    return dict(synthetic=True, seed=seed, profiles=profiles, listings=listings)

if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--users',type=int,default=5000)
    parser.add_argument('--rooms',type=int,default=2000)
    parser.add_argument('--seed',type=int,default=42)
    parser.add_argument('--output',type=Path,default=Path('.demo-data/matching.json'))
    args=parser.parse_args()
    if args.users < 0 or args.rooms < 0: parser.error('Counts must be nonnegative')
    data=generate(args.users,args.rooms,args.seed)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    print(f'Generated {len(data["profiles"])} fictional profiles and {len(data["listings"])} fictional listings in {args.output}. No Firebase writes.')
