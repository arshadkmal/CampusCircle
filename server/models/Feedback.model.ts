import mongoose, { Document, Model, Schema, Types } from 'mongoose';

/**
 * Feedback Collection
 * Stores peer ratings (1-5) and comments tied strictly to completed learning sessions.
 */
export interface IFeedback extends Document {
  fromUser: Types.ObjectId;
  toUser: Types.ObjectId;
  session: Types.ObjectId;
  rating: number;
  comment: string;
  createdAt: Date;
  updatedAt: Date;
}

const feedbackSchema = new Schema<IFeedback>(
  {
    fromUser: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'fromUser reference is required.'],
      index: true,
    },
    toUser: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'toUser reference is required.'],
      index: true,
    },
    session: {
      type: Schema.Types.ObjectId,
      ref: 'Session',
      required: [true, 'Associated session reference is required.'],
      index: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required.'],
      min: [1, 'Rating must be at least 1.'],
      max: [5, 'Rating cannot exceed 5.'],
      validate: {
        validator: Number.isInteger,
        message: 'Rating must be a whole number between 1 and 5.',
      },
    },
    comment: {
      type: String,
      required: [true, 'Feedback comment is required.'],
      trim: true,
      minlength: [10, 'Comment must be at least 10 characters.'],
      maxlength: [1000, 'Comment cannot exceed 1000 characters.'],
    },
  },
  {
    collection: 'feedback',
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

feedbackSchema.pre('validate', function () {
  if (this.fromUser && this.toUser && this.fromUser.toString() === this.toUser.toString()) {
    this.invalidate('toUser', 'Students cannot submit feedback for themselves.');
  }
});

// Prevent duplicate feedback from the same user to the same recipient for the same session
feedbackSchema.index({ session: 1, fromUser: 1, toUser: 1 }, { unique: true });
feedbackSchema.index({ toUser: 1, createdAt: -1 });

export const FeedbackModel: Model<IFeedback> =
  (mongoose.models.Feedback as Model<IFeedback>) ||
  mongoose.model<IFeedback>('Feedback', feedbackSchema);
