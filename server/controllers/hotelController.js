import mongoose from 'mongoose';
import Hotel from '../models/Hotel.js';
import TouristPlace from '../models/TouristPlace.js';
import { validateHotelInput } from '../utils/hotelValidation.js';

async function validateDestination(values, response) {
  if (!values.destination) return true;

  const exists = await TouristPlace.exists({ _id: values.destination });
  if (exists) return true;

  response.status(400).json({ message: 'The selected tourist place does not exist.' });
  return false;
}

export async function listHotels(_request, response) {
  const hotels = await Hotel.find()
    .populate('destination', 'name city country')
    .sort({ createdAt: -1 });
  return response.json({ data: hotels });
}

export async function getHotel(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Hotel ID is invalid.' });
  }

  const hotel = await Hotel.findById(request.params.id)
    .populate('destination', 'name city country');
  if (!hotel) {
    return response.status(404).json({ message: 'Hotel was not found.' });
  }

  return response.json({ data: hotel });
}

export async function createHotel(request, response) {
  const { errors, values } = validateHotelInput(request.body);
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the hotel details.', errors });
  }
  if (!(await validateDestination(values, response))) return;

  const hotel = await Hotel.create(values);
  await hotel.populate('destination', 'name city country');
  return response.status(201).json({ data: hotel });
}

export async function updateHotel(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Hotel ID is invalid.' });
  }

  const { errors, values } = validateHotelInput(request.body, { partial: true });
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the hotel details.', errors });
  }
  if (!(await validateDestination(values, response))) return;

  const hotel = await Hotel.findByIdAndUpdate(request.params.id, values, {
    returnDocument: 'after',
    runValidators: true
  }).populate('destination', 'name city country');
  if (!hotel) {
    return response.status(404).json({ message: 'Hotel was not found.' });
  }

  return response.json({ data: hotel });
}

export async function deleteHotel(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Hotel ID is invalid.' });
  }

  const hotel = await Hotel.findByIdAndDelete(request.params.id);
  if (!hotel) {
    return response.status(404).json({ message: 'Hotel was not found.' });
  }

  return response.json({ message: 'Hotel deleted successfully.' });
}
