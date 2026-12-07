import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import TourPackage from '../models/TourPackage.js';
import TouristPlace from '../models/TouristPlace.js';

const samples = [
  {
    place: {
      name: 'Ooty',
      city: 'Ooty',
      country: 'India',
      description: 'Explore the Nilgiri hills, tea gardens, and cool mountain scenery.',
      bestTimeToVisit: 'October to June',
      latitude: 11.4102,
      longitude: 76.695
    },
    tourPackage: {
      title: 'Ooty Hills & Tea Gardens',
      description: 'A relaxing Nilgiri getaway with tea-estate visits, botanical gardens, and scenic mountain viewpoints.',
      durationDays: 3,
      price: 12999,
      currency: 'INR',
      maxGroupSize: 12
    }
  },
  {
    place: {
      name: 'Kodaikanal',
      city: 'Kodaikanal',
      country: 'India',
      description: 'Discover the lakes, forest trails, and misty hill viewpoints of the Palani Hills.',
      bestTimeToVisit: 'April to June and September to October',
      latitude: 10.2381,
      longitude: 77.4892
    },
    tourPackage: {
      title: 'Kodaikanal Lakes & Hills',
      description: 'Enjoy lakeside time, peaceful forest walks, and panoramic viewpoints in the Palani Hills.',
      durationDays: 3,
      price: 11999,
      currency: 'INR',
      maxGroupSize: 12
    }
  },
  {
    place: {
      name: 'Munnar',
      city: 'Munnar',
      country: 'India',
      description: 'Visit Kerala highlands known for tea plantations, mountain scenery, and cool weather.',
      bestTimeToVisit: 'September to March',
      latitude: 10.0889,
      longitude: 77.0595
    },
    tourPackage: {
      title: 'Munnar Tea Country Escape',
      description: 'Take in Munnar tea-country scenery, rolling highlands, and unhurried time in the Western Ghats.',
      durationDays: 4,
      price: 16999,
      currency: 'INR',
      maxGroupSize: 12
    }
  },
  {
    place: {
      name: 'Goa',
      city: 'Panaji',
      country: 'India',
      description: 'Experience Goa beaches, heritage streets, and coastal culture.',
      bestTimeToVisit: 'November to February',
      latitude: 15.4909,
      longitude: 73.8278
    },
    tourPackage: {
      title: 'Goa Beaches & Heritage',
      description: 'Balance time on the coast with a look at Goa heritage, local markets, and relaxed seaside evenings.',
      durationDays: 4,
      price: 18999,
      currency: 'INR',
      maxGroupSize: 12
    }
  },
  {
    place: {
      name: 'Pondicherry',
      city: 'Puducherry',
      country: 'India',
      description: 'Explore Puducherry seaside promenades, historic quarters, and local cafes.',
      bestTimeToVisit: 'October to March',
      latitude: 11.9416,
      longitude: 79.8083
    },
    tourPackage: {
      title: 'Pondicherry Seaside & Heritage',
      description: 'Discover the seaside promenade, distinctive historic streets, and relaxed cafes of Puducherry.',
      durationDays: 3,
      price: 13999,
      currency: 'INR',
      maxGroupSize: 12
    }
  }
];

async function seedSamplePackages() {
  await connectDB();
  let createdPlaces = 0;
  let createdPackages = 0;

  for (const sample of samples) {
    let place = await TouristPlace.findOne({
      name: sample.place.name,
      city: sample.place.city,
      country: sample.place.country
    });

    if (!place) {
      place = await TouristPlace.create(sample.place);
      createdPlaces += 1;
    }

    const result = await TourPackage.updateOne(
      { title: sample.tourPackage.title },
      {
        $setOnInsert: {
          ...sample.tourPackage,
          destinations: [place._id]
        }
      },
      { upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
    if (result.upsertedCount) createdPackages += 1;
  }

  console.log(
    `Sample seeding complete: ${createdPlaces} tourist places and ${createdPackages} tour packages created; existing records were left unchanged.`
  );
}

try {
  await seedSamplePackages();
} catch (error) {
  console.error(`Sample package seeding failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
