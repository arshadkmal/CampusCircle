import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/error.middleware';
import { ConnectionStatus } from '../models/Connection.model';
import * as connectionService from '../services/connection.service';

export const listConnections = asyncHandler(async (req: Request, res: Response) => {
  const rawStatus = typeof req.query.status === 'string' ? req.query.status : undefined;
  const statusFilter: ConnectionStatus | undefined =
    rawStatus === 'pending' || rawStatus === 'accepted' || rawStatus === 'declined'
      ? rawStatus
      : undefined;
  const data = await connectionService.listUserConnections(req.user!.id, statusFilter);
  res.status(200).json({ success: true, data });
});

export const sendRequest = asyncHandler(async (req: Request, res: Response) => {
  const connection = await connectionService.sendConnectionRequest(
    req.user!.id,
    req.body.receiverId,
    req.body.note,
  );
  res.status(201).json({ success: true, data: { connection } });
});

export const respondToRequest = asyncHandler(async (req: Request, res: Response) => {
  const connection = await connectionService.respondToConnectionRequest(
    String(req.params.id),
    req.user!.id,
    req.body.status,
  );
  res.status(200).json({ success: true, data: { connection } });
});

export const removeConnection = asyncHandler(async (req: Request, res: Response) => {
  await connectionService.removeOrCancelConnection(String(req.params.id), req.user!.id);
  res.status(200).json({ success: true, message: 'Connection removed.' });
});
