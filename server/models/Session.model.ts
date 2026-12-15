import mongoose, { Document, Model, Schema, Types } from 'mongoose';

export type SessionType = 'circle' | 'connection';
export type SessionStatus = 'scheduled' | 'confirmed' | 'completed' | 'cancelled';

export interface ISessionProgressNote {
  _id?: Types.ObjectId;
  author: Types.ObjectId;
  summary: string;
  skillsPracticed: string[];
  recordedAt: Date;
}

export interface ISessionProgress {
  completionSummary: string;
  skillsPracticed: string[];
  notes: ISessionProgressNote[];
  completedAt?: Date;
}

/**
 * Sessions Collection
 * Linked exclusively to either a SkillCircle or an accepted Connection, tracking
 * topic, date/time, participants, status, and embedded progress information.
 */
export interface ISession extends Document {
  sessionType: SessionType;
  circle?: Types.ObjectId;
  connection?: Types.ObjectId;
  organizer: Types.ObjectId;
  topic: string;
  agenda: string;
  scheduledDate: Date;
  startTime: string;
  endTime: string;
  durationHours: number;
  location: string;
  participants: Types.ObjectId[];
  status: SessionStatus;
  progress: ISessionProgress;
  createdAt: Date;
  updatedAt: Date;
}

const sessionProgressNoteSchema = new Schema<ISessionProgressNote>({
  author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  summary: { type: String, required: true, trim: true, maxlength: 1000 },
  skillsPracticed: { type: [String], default: [] },
  recordedAt: { type: Date, default: Date.now },
});

const sessionProgressSchema = new Schema<ISessionProgress>(
  {
    completionSummary: { type: String, default: '', trim: true, maxlength: 1000 },
    skillsPracticed: { type: [String], default: [] },
    notes: { type: [sessionProgressNoteSchema], default: [] },
    completedAt: { type: Date },
  },
  { _id: false },
);

const sessionSchema = new Schema<ISession>(
  {
    sessionType: {
      type: String,
      enum: {
        values: ['circle', 'connection'],
        message: 'sessionType must be circle or connection.',
      },
      required: true,
    },
    circle: {
      type: Schema.Types.ObjectId,
      ref: 'SkillCircle',
      index: true,
    },
    connection: {
      type: Schema.Types.ObjectId,
      ref: 'Connection',
      index: true,
    },
    organizer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    topic: {
      type: String,
      required: [true, 'Session topic is required.'],
      trim: true,
      minlength: [3, 'Topic must be at least 3 characters.'],
      maxlength: [140, 'Topic cannot exceed 140 characters.'],
    },
    agenda: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Agenda cannot exceed 1000 characters.'],
    },
    scheduledDate: {
      type: Date,
      required: [true, 'Scheduled date is required.'],
      index: true,
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required.'],
      trim: true,
      maxlength: 32,
    },
    endTime: {
      type: String,
      required: [true, 'End time is required.'],
      trim: true,
      maxlength: 32,
    },
    durationHours: {
      type: Number,
      required: true,
      min: [0.25, 'Minimum session duration is 0.25 hours.'],
      max: [6, 'Maximum session duration is 6 hours.'],
    },
    location: {
      type: String,
      required: [true, 'Location is required.'],
      trim: true,
      maxlength: [160, 'Location cannot exceed 160 characters.'],
    },
    participants: {
      type: [{ type: Schema.Types.ObjectId, ref: 'User' }],
      required: true,
      validate: {
        validator: (arr: Types.ObjectId[]) => Array.isArray(arr) && arr.length >= 2,
        message: 'A learning session must include at least 2 participants.',
      },
    },
    status: {
      type: String,
      enum: {
        values: ['scheduled', 'confirmed', 'completed', 'cancelled'],
        message: 'Session status must be scheduled, confirmed, completed, or cancelled.',
      },
      default: 'scheduled',
      required: true,
    },
    progress: {
      type: sessionProgressSchema,
      default: () => ({ completionSummary: '', skillsPracticed: [], notes: [] }),
    },
  },
  {
    collection: 'sessions',
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

// Enforce exclusive reference invariant (circle XOR connection)
sessionSchema.pre('validate', function () {
  const hasCircle = Boolean(this.circle);
  const hasConnection = Boolean(this.connection);
  if (this.sessionType === 'circle' && (!hasCircle || hasConnection)) {
    this.invalidate('circle', 'Circle sessions must reference circleId only.');
  }
  if (this.sessionType === 'connection' && (!hasConnection || hasCircle)) {
    this.invalidate('connection', 'Connection sessions must reference connectionId only.');
  }
});

sessionSchema.index({ participants: 1, status: 1, scheduledDate: -1 });

export const SessionModel: Model<ISession> =
  (mongoose.models.Session as Model<ISession>) || mongoose.model<ISession>('Session', sessionSchema);
