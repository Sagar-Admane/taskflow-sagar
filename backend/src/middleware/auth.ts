import type { Request, Response, NextFunction } from "express";
import { verifyToken } from "../utils/jwt";

export interface AuthRequest extends Request {
  user?: {
    user_id: string;
    user_email: string;
  };
}

export const authMiddleware = (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "unauthorized" });
    }

    const token = authHeader.substring(7);
    const decoded = verifyToken(token) as { user_id: string; user_email: string };

    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: "unauthorized" });
  }
};