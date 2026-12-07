import mongoose from 'mongoose';
import TouristPlace from '../models/TouristPlace.js';
import TourPackage from '../models/TourPackage.js';
import { validatePackageInput } from '../utils/packageValidation.js';

async function validateDestinations(values, response) {
  if (!values.destinations) return true;

  const foundCount = await TouristPlace.countDocuments({
    _id: { $in: values.destinations }
  });
  if (foundCount === values.destinations.length) return true;

  response.status(400).json({
    message: 'One or more selected tourist places do not exist.'
  });
  return false;
}

export async function listTourPackages(_request, response) {
  const packages = await TourPackage.find()
    .populate('destinations', 'name city country')
    .sort({ createdAt: -1 });
  return response.json({ data: packages });
}

export async function getTourPackage(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Tour package ID is invalid.' });
  }

  const tourPackage = await TourPackage.findById(request.params.id)
    .populate('destinations', 'name city country');
  if (!tourPackage) {
    return response.status(404).json({ message: 'Tour package was not found.' });
  }

  return response.json({ data: tourPackage });
}

export async function createTourPackage(request, response) {
  const { errors, values } = validatePackageInput(request.body);
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the form fields.', errors });
  }
  if (!(await validateDestinations(values, response))) return;

  const tourPackage = await TourPackage.create(values);
  await tourPackage.populate('destinations', 'name city country');
  return response.status(201).json({ data: tourPackage });
}

export async function updateTourPackage(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Tour package ID is invalid.' });
  }

  const { errors, values } = validatePackageInput(request.body, { partial: true });
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the form fields.', errors });
  }
  if (!(await validateDestinations(values, response))) return;

  const tourPackage = await TourPackage.findByIdAndUpdate(request.params.id, values, {
    returnDocument: 'after',
    runValidators: true
  }).populate('destinations', 'name city country');
  if (!tourPackage) {
    return response.status(404).json({ message: 'Tour package was not found.' });
  }

  return response.json({ data: tourPackage });
}

export async function deleteTourPackage(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Tour package ID is invalid.' });
  }

  const tourPackage = await TourPackage.findByIdAndDelete(request.params.id);
  if (!tourPackage) {
    return response.status(404).json({ message: 'Tour package was not found.' });
  }

  return response.json({ message: 'Tour package deleted successfully.' });
}
