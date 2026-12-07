import mongoose from 'mongoose';
import ChecklistItem from '../models/ChecklistItem.js';
import { validateChecklistInput } from '../utils/checklistValidation.js';

export async function listChecklistItems(request, response) {
  const items = await ChecklistItem.find({ user: request.auth.id })
    .sort({ completed: 1, createdAt: -1 });
  return response.json({ data: items });
}

export async function createChecklistItem(request, response) {
  const { errors, values } = validateChecklistInput(request.body);
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the checklist item.', errors });
  }

  const item = await ChecklistItem.create({ ...values, user: request.auth.id });
  return response.status(201).json({ data: item });
}

export async function updateChecklistItem(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Checklist item ID is invalid.' });
  }

  const { errors, values } = validateChecklistInput(request.body, { partial: true });
  if (errors.length) {
    return response.status(400).json({ message: 'Please correct the checklist item.', errors });
  }

  const item = await ChecklistItem.findOneAndUpdate(
    { _id: request.params.id, user: request.auth.id },
    values,
    { returnDocument: 'after', runValidators: true }
  );
  if (!item) {
    return response.status(404).json({ message: 'Checklist item was not found.' });
  }

  return response.json({ data: item });
}

export async function deleteChecklistItem(request, response) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Checklist item ID is invalid.' });
  }

  const item = await ChecklistItem.findOneAndDelete({
    _id: request.params.id,
    user: request.auth.id
  });
  if (!item) {
    return response.status(404).json({ message: 'Checklist item was not found.' });
  }

  return response.json({ message: 'Checklist item deleted successfully.' });
}
