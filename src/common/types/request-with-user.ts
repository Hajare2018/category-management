import { Request } from 'express';

export interface RequestWithUser extends Request {
  // Mark `user` as required because guards (AuthGuard('jwt')) ensure it exists at runtime.
  user: {
    sub: string;
    email: string;
    isActive: boolean;
  };
}