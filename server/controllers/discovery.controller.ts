import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/error.middleware';
import * as discoveryService from '../services/discovery.service';

export const discoverStudents = asyncHandler(async (req: Request, res: Response) => {
  const query = (req.validatedQuery ?? {}) as discoveryService.DiscoverStudentsFilter;
  const data = await discoveryService.discoverStudents(req.user!.id, query);
  res.status(200).json({ success: true, data });
});
