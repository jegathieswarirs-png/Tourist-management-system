import mongoose from 'mongoose';
import TouristPlace from '../models/TouristPlace.js';
import TransportOption from '../models/TransportOption.js';
import { validateTransportInput } from '../utils/transportValidation.js';

async function validateDestination(values, response) {
  if (!values.destination) return true;

  const exists = await TouristPlace.exists({ _id: values.destination });
  if (exists) return true;

  response.status(400).json({ message: 'The selected tourist place does not exist.' });
  return false;
}

export async function listTransportOptions(request, response) {
  const query = {};
  if (request.query.destinationId) {
    if (!mongoose.isValidObjectId(request.query.destinationId)) {
      return response.status(400).json({ message: 'Destination ID is invalid.' });
    }
    query.destination = request.query.destinationId;
  }

  const options = await TransportOption.find(query)
    .populate('destination', 'name city country')
    .sort({ mode: 1, provider: 1 });
  return response.json({ data: options });
}

export async function getTransportOption(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Transport option ID is invalid.' });
  }

  const option = await TransportOption.findById(request.params.id)
    .populate('destination', 'name city country');
  if (!option) {
    return response.status(404).json({ message: 'Transport option was not found.' });
  }

  return response.json({ data: option });
}

export async function createTransportOption(request, response) {
  const { errors, values } = validateTransportInput(request.body);
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the transport details.', errors });
  }
  if (!(await validateDestination(values, response))) return;

  const option = await TransportOption.create(values);
  await option.populate('destination', 'name city country');
  return response.status(201).json({ data: option });
}

export async function updateTransportOption(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Transport option ID is invalid.' });
  }

  const { errors, values } = validateTransportInput(request.body, { partial: true });
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the transport details.', errors });
  }
  if (!(await validateDestination(values, response))) return;

  const option = await TransportOption.findByIdAndUpdate(request.params.id, values, {
    returnDocument: 'after',
    runValidators: true
  }).populate('destination', 'name city country');
  if (!option) {
    return response.status(404).json({ message: 'Transport option was not found.' });
  }

  return response.json({ data: option });
}

export async function deleteTransportOption(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Transport option ID is invalid.' });
  }

  const option = await TransportOption.findByIdAndDelete(request.params.id);
  if (!option) {
    return response.status(404).json({ message: 'Transport option was not found.' });
  }

  return response.json({ message: 'Transport option deleted successfully.' });
}
