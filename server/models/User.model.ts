import mongoose, { Document, Model, Schema } from 'mongoose';

/**
 * Users Collection (Authentication & Account Identity Only)
 * Academic profile fields live in the 1-to-1 Profiles collection to avoid duplicating user data.
 */
export interface IUser extends Document {
  email: string;
  passwordHash: string;
  tokenVersion: number;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: {
      type: String,
      required: [true, 'College email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [160, 'Email cannot exceed 160 characters.'],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Enter a valid email address.'],
      index: true,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password hash is required.'],
      select: false,
    },
    // Incremented on logout or password change to revoke active JWTs without an extra collection
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    collection: 'users',
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  },
);

export const UserModel: Model<IUser> =
  (mongoose.models.User as Model<IUser>) || mongoose.model<IUser>('User', userSchema);
