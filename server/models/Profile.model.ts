import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type CourseOption = 'BCA' | 'MCA' | 'BSc IT';
export type AcademicYearOption = '1st Year' | '2nd Year' | '3rd Year';
export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export interface IAvailabilitySlot {
  day: DayOfWeek;
  morning: boolean;
  afternoon: boolean;
  evening: boolean;
}

export interface IProgressMilestone {
  _id?: Types.ObjectId;
  label: string;
  done: boolean;
  completedAt?: Date;
}

export interface IProgressTrackSubdoc {
  _id?: Types.ObjectId;
  skillName: string;
  accent: 'primary' | 'secondary' | 'tertiary';
  milestones: IProgressMilestone[];
  percent: number;
  createdAt?: Date;
}

/**
 * Profiles Collection (1-to-1 with Users)
 * Stores student academic details, bio, weekly availability, profile image reference,
 * and embedded personal learning milestone tracks without duplicating credentials.
 */
export interface IProfile extends Document {
  user: Types.ObjectId;
  name: string;
  college: string;
  course: CourseOption;
  academicYear: AcademicYearOption;
  bio: string;
  availability: IAvailabilitySlot[];
  profileImage: string;
  preferredMode: 'In-person & Hybrid' | 'In-person Only' | 'Online Only';
  publicDirectory: boolean;
  averageRating: number;
  ratingsCount: number;
  sessionsCompleted: number;
  progressTracks: IProgressTrackSubdoc[];
  createdAt: Date;
  updatedAt: Date;
}

const availabilitySlotSchema = new Schema<IAvailabilitySlot>(
  {
    day: {
      type: String,
      enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      required: true,
    },
    morning: { type: Boolean, default: false },
    afternoon: { type: Boolean, default: false },
    evening: { type: Boolean, default: false },
  },
  { _id: false },
);

const progressMilestoneSchema = new Schema<IProgressMilestone>({
  label: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
  done: { type: Boolean, default: false },
  completedAt: { type: Date },
});

const progressTrackSubdocSchema = new Schema<IProgressTrackSubdoc>({
  skillName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  accent: {
    type: String,
    enum: ['primary', 'secondary', 'tertiary'],
    default: 'tertiary',
  },
  milestones: { type: [progressMilestoneSchema], default: [] },
  percent: { type: Number, default: 0, min: 0, max: 100 },
  createdAt: { type: Date, default: Date.now },
});

export const DEFAULT_AVAILABILITY: IAvailabilitySlot[] = [
  { day: 'Mon', morning: false, afternoon: true, evening: false },
  { day: 'Tue', morning: false, afternoon: true, evening: false },
  { day: 'Wed', morning: false, afternoon: true, evening: false },
  { day: 'Thu', morning: false, afternoon: true, evening: false },
  { day: 'Fri', morning: false, afternoon: false, evening: false },
];

const profileSchema = new Schema<IProfile>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required.'],
      unique: true, // Strictly enforces 1-to-1 relationship with Users
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Full name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters.'],
      maxlength: [100, 'Name cannot exceed 100 characters.'],
    },
    college: {
      type: String,
      required: [true, 'College name is required.'],
      trim: true,
      default: 'Microtek College',
      maxlength: [120, 'College name cannot exceed 120 characters.'],
    },
    course: {
      type: String,
      enum: {
        values: ['BCA', 'MCA', 'BSc IT'],
        message: 'Course must be BCA, MCA, or BSc IT.',
      },
      required: [true, 'Course is required.'],
    },
    academicYear: {
      type: String,
      enum: {
        values: ['1st Year', '2nd Year', '3rd Year'],
        message: 'Academic year must be 1st Year, 2nd Year, or 3rd Year.',
      },
      required: [true, 'Academic year is required.'],
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: [600, 'Bio cannot exceed 600 characters.'],
    },
    availability: {
      type: [availabilitySlotSchema],
      default: () => DEFAULT_AVAILABILITY.map((slot) => ({ ...slot })),
      validate: {
        validator: (slots: IAvailabilitySlot[]) => Array.isArray(slots) && slots.length <= 7,
        message: 'Availability cannot have more than 7 day entries.',
      },
    },
    profileImage: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Profile image path cannot exceed 500 characters.'],
      validate: {
        validator: (val: string) => {
          if (!val) return true;
          if (val.startsWith('/') && !val.startsWith('//') && !val.includes('..')) return true;
          try {
            return new URL(val).protocol === 'https:';
          } catch {
            return false;
          }
        },
        message: 'Profile image must be a relative path or HTTPS URL.',
      },
    },
    preferredMode: {
      type: String,
      enum: ['In-person & Hybrid', 'In-person Only', 'Online Only'],
      default: 'In-person & Hybrid',
    },
    publicDirectory: {
      type: Boolean,
      default: true,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    sessionsCompleted: {
      type: Number,
      default: 0,
      min: 0,
    },
    progressTracks: {
      type: [progressTrackSubdocSchema],
      default: [],
    },
  },
  {
    collection: 'profiles',
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Indexes supporting Student Discovery & Matching queries
profileSchema.index({ college: 1, course: 1, publicDirectory: 1 });
profileSchema.index({ averageRating: -1, sessionsCompleted: -1 });
profileSchema.index({ name: 'text', bio: 'text', college: 'text' });

export const ProfileModel: Model<IProfile> =
  (mongoose.models.Profile as Model<IProfile>) || mongoose.model<IProfile>('Profile', profileSchema);
