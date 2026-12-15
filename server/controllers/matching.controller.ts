import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/error.middleware';
import * as matchingService from '../services/matching.service';

export const getRecommendations = asyncHandler(async (req: Request, res: Response) => {
  const query = (req.validatedQuery ?? {}) as { limit?: number; sameCollegeOnly?: boolean };
  const recommendations = await matchingService.getRecommendationsForStudent(req.user!.id, query);
  res.status(200).json({
    success: true,
    data: {
      count: recommendations.length,
      recommendations,
    },
  });
});
