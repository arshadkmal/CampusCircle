import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type ConnectionStatus = 'pending' | 'accepted' | 'declined';

/**
 * Connections Collection (User <-> User peer connection requests)
 */
export interface IConnection extends Document {
  sender: Types.ObjectId;
  receiver: Types.ObjectId;
  pairKey: string;
  status: ConnectionStatus;
  note: string;
  respondedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export function buildConnectionPairKey(userA: string, userB: string): string {
  return [userA, userB].sort().join(':');
}

const connectionSchema = new Schema<IConnection>(
  {
    sender: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sender reference is required.'],
      index: true,
    },
    receiver: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Receiver reference is required.'],
      index: true,
    },
    pairKey: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'accepted', 'declined'],
        message: 'Connection status must be pending, accepted, or declined.',
      },
      default: 'pending',
      required: true,
      index: true,
    },
    note: {
      type: String,
      default: '',
      trim: true,
      maxlength: [400, 'Connection note cannot exceed 400 characters.'],
    },
    respondedAt: {
      type: Date,
    },
  },
  {
    collection: 'connections',
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

connectionSchema.pre('validate', function () {
  if (this.sender && this.receiver) {
    if (this.sender.toString() === this.receiver.toString()) {
      this.invalidate('receiver', 'Sender and receiver cannot be the same user.');
    }
    this.pairKey = buildConnectionPairKey(this.sender.toString(), this.receiver.toString());
  }
});

// Atomically prevent duplicate pending or accepted connections in either direction (A->B or B->A)
connectionSchema.index(
  { pairKey: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ['pending', 'accepted'] } },
  },
);
connectionSchema.index({ receiver: 1, status: 1 });
connectionSchema.index({ sender: 1, status: 1 });

export const ConnectionModel: Model<IConnection> =
  (mongoose.models.Connection as Model<IConnection>) ||
  mongoose.model<IConnection>('Connection', connectionSchema);
