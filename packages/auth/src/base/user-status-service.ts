import { Context } from '@aiva/actions';
import { Collection, Model } from '@aiva/database';

export interface UserStatusCheckResult {
  allowed: boolean;
  status: string;
  statusInfo: {
    title: string;
    color: string;
    allowLogin: boolean;
  };
  errorMessage: string;
  isExpired: boolean;
}

export interface UserStatusCache {
  userId: number;
  status: string;
  expireAt: Date | null;
  previousStatus: string | null;
  lastChecked: Date;
}

export interface IUserStatusService {
  checkUserStatus(userId: number): Promise<UserStatusCheckResult>;

  setUserStatusCache(userId: number, data: UserStatusCache): Promise<void>;

  getUserStatusFromCache(userId: number): Promise<UserStatusCache | null>;

  getUserStatusCacheKey(userId: number): string;

  restoreUserStatus(userId: number): Promise<void>;

  clearUserStatusCache(userId: number): Promise<void>;

  recordStatusHistoryIfNotExists(params: {
    userId: number;
    fromStatus: string;
    toStatus: string;
    reason: string | null;
    expireAt: Date | null;
    operationType: 'manual' | 'auto' | 'system';
    createdBy: number | null;
    transaction?: any;
  }): Promise<void>;
}
