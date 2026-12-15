import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type CircleStatus = 'forming' | 'active' | 'completed';
export type InvitationStatus = 'pending' | 'accepted' | 'declined';

export interface ICircleMember {
  user: Types.ObjectId;
  role: 'owner' | 'member';
  joinedAt: Date;
}

export interface ICircleInvitation {
  user: Types.ObjectId;
  invitedBy: Types.ObjectId;
  status: InvitationStatus;
  invitedAt: Date;
  respondedAt?: Date;
}

export interface ICircleNote {
  _id?: Types.ObjectId;
  author: Types.ObjectId;
  content: string;
  createdAt: Date;
}

/**
 * SkillCircles Collection
 * Enforces 3-6 confirmed members separately from pending invitation records.
 */
export interface ISkillCircle extends Document {
  owner: Types.ObjectId;
  title: string;
  targetSkill: string;
  focusSkills: string[];
  learningGoal: string;
  description: string;
  college: string;
  location: string;
  scheduleSummary: string;
  minMembers: number;
  maxMembers: number;
  circleStatus: CircleStatus;
  isPrivate: boolean;
  members: ICircleMember[];
  invitations: ICircleInvitation[];
  notes: ICircleNote[];
  createdAt: Date;
  updatedAt: Date;
}

const circleMemberSchema = new Schema<ICircleMember>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['owner', 'member'], default: 'member' },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const circleInvitationSchema = new Schema<ICircleInvitation>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined'],
      default: 'pending',
    },
    invitedAt: { type: Date, default: Date.now },
    respondedAt: { type: Date },
  },
  { _id: false },
);

const circleNoteSchema = new Schema<ICircleNote>({
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, trim: true, maxlength: 1000 },
  createdAt: { type: Date, default: Date.now },
});

const skillCircleSchema = new Schema<ISkillCircle>(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Circle owner reference is required.'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Skill Circle title is required.'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters.'],
      maxlength: [120, 'Title cannot exceed 120 characters.'],
    },
    targetSkill: {
      type: String,
      required: [true, 'Target skill is required.'],
      trim: true,
      minlength: [2, 'Target skill must be at least 2 characters.'],
      maxlength: [80, 'Target skill cannot exceed 80 characters.'],
      index: true,
    },
    focusSkills: {
      type: [String],
      default: [],
      validate: {
        validator: (skills: string[]) => Array.isArray(skills) && skills.length <= 8,
        message: 'A Skill Circle can have at most 8 focus skills.',
      },
    },
    learningGoal: {
      type: String,
      required: [true, 'Learning goal is required.'],
      trim: true,
      minlength: [10, 'Learning goal must be at least 10 characters.'],
      maxlength: [300, 'Learning goal cannot exceed 300 characters.'],
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters.'],
    },
    college: {
      type: String,
      required: true,
      trim: true,
      default: 'Microtek College',
      index: true,
    },
    location: {
      type: String,
      required: [true, 'Meeting location is required.'],
      trim: true,
      maxlength: [140, 'Location cannot exceed 140 characters.'],
    },
    scheduleSummary: {
      type: String,
      default: '',
      trim: true,
      maxlength: [120, 'Schedule summary cannot exceed 120 characters.'],
    },
    minMembers: {
      type: Number,
      default: 3,
      min: [3, 'Minimum confirmed members must be at least 3.'],
      max: [6, 'Minimum confirmed members cannot exceed 6.'],
    },
    maxMembers: {
      type: Number,
      default: 6,
      min: [3, 'Maximum confirmed members must be at least 3.'],
      max: [6, 'Maximum confirmed members cannot exceed 6.'],
    },
    circleStatus: {
      type: String,
      enum: {
        values: ['forming', 'active', 'completed'],
        message: 'Circle status must be forming, active, or completed.',
      },
      default: 'forming',
      required: true,
      index: true,
    },
    isPrivate: {
      type: Boolean,
      default: true,
    },
    members: {
      type: [circleMemberSchema],
      default: [],
      validate: {
        validator: (members: ICircleMember[]) => Array.isArray(members) && members.length <= 6,
        message: 'Confirmed members cannot exceed 6.',
      },
    },
    invitations: {
      type: [circleInvitationSchema],
      default: [],
    },
    notes: {
      type: [circleNoteSchema],
      default: [],
    },
  },
  {
    collection: 'skillcircles',
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

skillCircleSchema.pre('validate', function () {
  if (this.minMembers > this.maxMembers) {
    this.invalidate('minMembers', 'minMembers cannot exceed maxMembers.');
  }
  if (Array.isArray(this.members) && this.members.length > (this.maxMembers || 6)) {
    this.invalidate('members', 'Confirmed members cannot exceed maxMembers.');
  }
});

skillCircleSchema.index({ 'members.user': 1 });
skillCircleSchema.index({ 'invitations.user': 1, 'invitations.status': 1 });
skillCircleSchema.index({ college: 1, circleStatus: 1, targetSkill: 1 });

export const SkillCircleModel: Model<ISkillCircle> =
  (mongoose.models.SkillCircle as Model<ISkillCircle>) ||
  mongoose.model<ISkillCircle>('SkillCircle', skillCircleSchema);
