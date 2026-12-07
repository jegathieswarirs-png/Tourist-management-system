import mongoose from 'mongoose';
import Hotel from '../models/Hotel.js';
import TouristPlace from '../models/TouristPlace.js';
import TourPackage from '../models/TourPackage.js';
import { validatePlaceInput } from '../utils/placeValidation.js';

export async function listTouristPlaces(_request, response) {
  const places = await TouristPlace.find().sort({ createdAt: -1 });
  return response.json({ data: places });
}

export async function getTouristPlace(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Tourist place ID is invalid.' });
  }

  const place = await TouristPlace.findById(request.params.id);
  if (!place) {
    return response.status(404).json({ message: 'Tourist place was not found.' });
  }

  return response.json({ data: place });
}

export async function createTouristPlace(request, response) {
  const { errors, values } = validatePlaceInput(request.body);
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the form fields.', errors });
  }

  const place = await TouristPlace.create(values);
  return response.status(201).json({ data: place });
}

export async function updateTouristPlace(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Tourist place ID is invalid.' });
  }

  const { errors, values } = validatePlaceInput(request.body, { partial: true });
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the form fields.', errors });
  }

  const place = await TouristPlace.findByIdAndUpdate(request.params.id, values, {
    returnDocument: 'after',
    runValidators: true
  });
  if (!place) {
    return response.status(404).json({ message: 'Tourist place was not found.' });
  }

  return response.json({ data: place });
}

export async function deleteTouristPlace(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Tourist place ID is invalid.' });
  }

  const place = await TouristPlace.findById(request.params.id);
  if (!place) {
    return response.status(404).json({ message: 'Tourist place was not found.' });
  }

  const [linkedPackage, linkedHotel] = await Promise.all([
    TourPackage.exists({ destinations: place._id }),
    Hotel.exists({ destination: place._id })
  ]);
  if (linkedPackage || linkedHotel) {
    return response.status(409).json({
      message: 'Remove linked tour packages and hotels before deleting this place.'
    });
  }

  await TouristPlace.findByIdAndDelete(place._id);
  return response.json({ message: 'Tourist place deleted successfully.' });
}
