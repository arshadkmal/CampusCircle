import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type SkillType = 'teach' | 'learn';
export type SkillProficiency = 'Beginner' | 'Intermediate' | 'Advanced';

/**
 * Skills Collection (Many-to-1 with Users)
 * Stores each teach or learn skill associated with a student.
 */
export interface ISkill extends Document {
  user: Types.ObjectId;
  name: string;
  normalizedName: string;
  category: string;
  type: SkillType;
  proficiency: SkillProficiency;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

const skillSchema = new Schema<ISkill>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required.'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Skill name is required.'],
      trim: true,
      minlength: [2, 'Skill name must be at least 2 characters.'],
      maxlength: [80, 'Skill name cannot exceed 80 characters.'],
    },
    normalizedName: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required.'],
      trim: true,
      maxlength: [60, 'Category cannot exceed 60 characters.'],
    },
    type: {
      type: String,
      enum: {
        values: ['teach', 'learn'],
        message: 'Skill type must be either teach or learn.',
      },
      required: [true, 'Skill type is required.'],
    },
    proficiency: {
      type: String,
      enum: {
        values: ['Beginner', 'Intermediate', 'Advanced'],
        message: 'Proficiency must be Beginner, Intermediate, or Advanced.',
      },
      required: [true, 'Proficiency level is required.'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [400, 'Description cannot exceed 400 characters.'],
    },
  },
  {
    collection: 'skills',
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

skillSchema.pre('validate', function () {
  if (this.name) {
    this.normalizedName = this.name.trim().toLowerCase();
  }
});

// Prevent duplicate skill entries in the same teach/learn list for a user
skillSchema.index({ user: 1, normalizedName: 1, type: 1 }, { unique: true });
// Accelerate matching & discovery lookups by skill name + type + proficiency
skillSchema.index({ normalizedName: 1, type: 1, proficiency: 1 });

export const SkillModel: Model<ISkill> =
  (mongoose.models.Skill as Model<ISkill>) || mongoose.model<ISkill>('Skill', skillSchema);
