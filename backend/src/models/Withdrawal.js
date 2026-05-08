import mongoose from 'mongoose';

const withdrawalSchema = new mongoose.Schema({
  dietitian: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: [100, 'Minimum withdrawal amount is Rs. 100']
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'rejected'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['bank_transfer', 'esewa', 'khalti', 'ime_pay'],
    required: true
  },
  paymentDetails: {
    bankName: String,
    accountNumber: String,
    accountHolderName: String,
    phoneNumber: String,
    esewaId: String,
    khaltiId: String
  },
  transactionId: String,
  rejectionReason: String,
  processedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  processedAt: Date,
  notes: String
}, {
  timestamps: true
});

// Index for faster queries
withdrawalSchema.index({ dietitian: 1, status: 1 });
withdrawalSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Withdrawal', withdrawalSchema);
