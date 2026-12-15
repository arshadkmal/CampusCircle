import { AppError } from '../middleware/error.middleware';
import {
  buildConnectionPairKey,
  ConnectionModel,
  ConnectionStatus,
  IConnection,
} from '../models/Connection.model';
import { UserModel } from '../models/User.model';
import { loadPublicProfileMap, PublicProfileSummary } from '../utils/profileHydrator';

function serializeConnection(
  conn: IConnection,
  profileMap: Map<string, PublicProfileSummary>,
) {
  const senderId = conn.sender.toString();
  const receiverId = conn.receiver.toString();
  return {
    id: conn._id.toString(),
    sender: profileMap.get(senderId) ?? { id: senderId },
    receiver: profileMap.get(receiverId) ?? { id: receiverId },
    status: conn.status,
    note: conn.note,
    respondedAt: conn.respondedAt,
    createdAt: conn.createdAt,
    updatedAt: conn.updatedAt,
  };
}

export async function sendConnectionRequest(
  senderId: string,
  receiverId: string,
  note = '',
) {
  if (senderId === receiverId) {
    throw new AppError(400, 'You cannot send a connection request to yourself.', 'SELF_CONNECTION');
  }

  const receiver = await UserModel.findById(receiverId).select('_id');
  if (!receiver) {
    throw new AppError(404, 'Target student not found.', 'NOT_FOUND');
  }

  const pairKey = buildConnectionPairKey(senderId, receiverId);
  const existing = await ConnectionModel.findOne({
    pairKey,
    status: { $in: ['pending', 'accepted'] },
  });

  if (existing) {
    if (existing.status === 'accepted') {
      throw new AppError(409, 'You are already connected with this student.', 'ALREADY_CONNECTED');
    }
    throw new AppError(
      409,
      'A pending connection request already exists between you and this student.',
      'DUPLICATE_REQUEST',
    );
  }

  const created = await ConnectionModel.create({
    sender: senderId,
    receiver: receiverId,
    pairKey,
    status: 'pending',
    note: note.trim(),
  });

  const profileMap = await loadPublicProfileMap([senderId, receiverId]);
  return serializeConnection(created, profileMap);
}

export async function listUserConnections(userId: string, statusFilter?: ConnectionStatus) {
  const query: Record<string, unknown> = {
    $or: [{ sender: userId }, { receiver: userId }],
  };
  if (statusFilter) {
    query.status = statusFilter;
  }

  const records = await ConnectionModel.find(query).sort({ updatedAt: -1 });
  const profileMap = await loadPublicProfileMap(
    records.flatMap((c) => [c.sender, c.receiver]),
  );

  const serialized = records.map((c) => serializeConnection(c, profileMap));

  return {
    all: serialized,
    incoming: serialized.filter((c) => c.status === 'pending' && c.receiver.id === userId),
    outgoing: serialized.filter((c) => c.status === 'pending' && c.sender.id === userId),
    accepted: serialized.filter((c) => c.status === 'accepted'),
    declined: serialized.filter((c) => c.status === 'declined'),
  };
}

export async function respondToConnectionRequest(
  connectionId: string,
  actingUserId: string,
  nextStatus: 'accepted' | 'declined',
) {
  const connection = await ConnectionModel.findById(connectionId);
  if (!connection) {
    throw new AppError(404, 'Connection request not found.', 'NOT_FOUND');
  }

  if (connection.receiver.toString() !== actingUserId) {
    throw new AppError(
      403,
      'Only the receiver of a connection request can accept or decline it.',
      'FORBIDDEN',
    );
  }

  if (connection.status !== 'pending') {
    throw new AppError(
      400,
      `Cannot ${nextStatus === 'accepted' ? 'accept' : 'decline'} a connection that is already ${connection.status}.`,
      'INVALID_STATUS_TRANSITION',
    );
  }

  connection.status = nextStatus;
  connection.respondedAt = new Date();
  await connection.save();

  const profileMap = await loadPublicProfileMap([connection.sender, connection.receiver]);
  return serializeConnection(connection, profileMap);
}

export async function removeOrCancelConnection(connectionId: string, actingUserId: string) {
  const connection = await ConnectionModel.findById(connectionId);
  if (!connection) {
    throw new AppError(404, 'Connection not found.', 'NOT_FOUND');
  }

  const isSender = connection.sender.toString() === actingUserId;
  const isReceiver = connection.receiver.toString() === actingUserId;

  if (!isSender && !isReceiver) {
    throw new AppError(403, 'You are not authorized to modify this connection.', 'FORBIDDEN');
  }

  if (connection.status === 'pending' && !isSender) {
    throw new AppError(
      403,
      'Only the sender can cancel a pending request. Receivers should decline it instead.',
      'FORBIDDEN',
    );
  }

  await connection.deleteOne();
}
