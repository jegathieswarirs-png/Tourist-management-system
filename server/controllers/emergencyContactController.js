import mongoose from 'mongoose';
import EmergencyContact from '../models/EmergencyContact.js';
import { validateEmergencyContactInput } from '../utils/emergencyContactValidation.js';

export async function listEmergencyContacts(request, response) {
  const contacts = await EmergencyContact.find({ user: request.auth.id })
    .sort({ createdAt: -1 });
  return response.json({ data: contacts });
}

export async function createEmergencyContact(request, response) {
  const { errors, values } = validateEmergencyContactInput(request.body);
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the emergency contact details.', errors });
  }

  const contact = await EmergencyContact.create({ ...values, user: request.auth.id });
  return response.status(201).json({ data: contact });
}

export async function updateEmergencyContact(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Emergency contact ID is invalid.' });
  }
  const { errors, values } = validateEmergencyContactInput(request.body, { partial: true });
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the emergency contact details.', errors });
  }

  const contact = await EmergencyContact.findOneAndUpdate(
    { _id: request.params.id, user: request.auth.id },
    { $set: values },
    { returnDocument: 'after', runValidators: true }
  );
  if (!contact) {
    return response.status(404).json({ message: 'Emergency contact was not found.' });
  }

  return response.json({ data: contact });
}

export async function deleteEmergencyContact(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Emergency contact ID is invalid.' });
  }
  const contact = await EmergencyContact.findOneAndDelete({
    _id: request.params.id,
    user: request.auth.id
  });
  if (!contact) {
    return response.status(404).json({ message: 'Emergency contact was not found.' });
  }

  return response.json({ message: 'Emergency contact deleted.' });
}
