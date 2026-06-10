import { RoleName } from '@prisma/client';

declare global {
  namespace Express {
    interface AuthUser {
      id: string;
      email: string;
      role: RoleName;
    }
    interface Request {
      user?: AuthUser;
    }
  }
}

export {};
