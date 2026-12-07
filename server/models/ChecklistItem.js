import mongoose from 'mongoose';

const checklistItemSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    category: {
      type: String,
      enum: ['packing', 'documents', 'health', 'money', 'other'],
      default: 'packing'
    },
    notes: { type: String, trim: true, maxlength: 500, default: '' },
    completed: { type: Boolean, default: false }
  },
  { timestamps: true }
);

export default mongoose.model('ChecklistItem', checklistItemSchema);
