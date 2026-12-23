import express, { Express } from "express";
import {
  errorHandler,
  limit,
  requireAuth,
  requireAuthOrNot,
} from "../middlewares";
import {
  activityLogControllerInstance,
  backupControllerInstance,
  seriControllerInstance,
  seriDataControllerInstance,
  userControllerInstance,
} from "../controllers";
import { EUserRole } from "../data";
import { ROUTES } from "./route";

export const initRouters = (app: Express) => {
  const userRouter = express.Router();

  // Login
  userRouter.post(ROUTES.LOGIN, limit(), userControllerInstance.login);
  // logout
  userRouter.post(ROUTES.LOGOUT, limit(), userControllerInstance.logout);
  // Refresh token
  userRouter.post(
    ROUTES.REFRESH_TOKEN,
    limit(),
    userControllerInstance.refreshToken
  );

  // Search users
  userRouter.get(
    ROUTES.USERS,
    limit(),
    requireAuth(),
    userControllerInstance.searchUsers
  );
  // Get user info
  userRouter.get(
    ROUTES.USERS_USER,
    limit(),
    requireAuth(),
    userControllerInstance.getUser
  );
  // Get user series
  userRouter.get(
    ROUTES.USERS_USER_SERIES,
    limit(),
    requireAuth(),
    userControllerInstance.getUserSeries
  );
  // Change user info
  userRouter.put(
    ROUTES.USERS_USER,
    limit(),
    requireAuth(),
    userControllerInstance.changeUserInfo
  );
  // Change user password
  userRouter.put(
    ROUTES.USERS_USER_PASSWORD,
    limit(),
    requireAuth(),
    userControllerInstance.changePassword
  );
  // Delete user
  userRouter.delete(
    ROUTES.USERS_USER,
    limit(),
    requireAuth(EUserRole.ADMIN),
    userControllerInstance.deleteUser
  );
  // Create user request
  userRouter.post(
    ROUTES.USERS,
    limit(),
    requireAuthOrNot(EUserRole.ADMIN),
    userControllerInstance.registerUser
  );
  // Confirm user request
  userRouter.put(
    ROUTES.REQUESTS_REQUEST,
    limit(),
    requireAuth(EUserRole.ADMIN),
    userControllerInstance.confirmAccountRequest
  );
  // Delete user request
  userRouter.delete(
    ROUTES.REQUESTS_REQUEST,
    limit(),
    requireAuth(EUserRole.ADMIN),
    userControllerInstance.removeAccountRequest
  );
  // Get user requests
  userRouter.get(
    ROUTES.REQUESTS,
    limit(),
    requireAuth(EUserRole.ADMIN),
    userControllerInstance.getAccountRequestList
  );

  // Register new data
  userRouter.get(
    ROUTES.NEW_DATA,
    limit(),
    seriDataControllerInstance.registerData
  );
  // Re-authenticate admin before deleting measurement data (max 5 attempts / min)
  userRouter.post(
    ROUTES.DATA_DELETE_REAUTH,
    limit(5, 60 * 1000),
    requireAuth(EUserRole.ADMIN),
    seriDataControllerInstance.verifyDeleteReauth
  );
  // Count seri data matching filter (admin delete preview)
  userRouter.get(
    ROUTES.SERIES_SERI_DATA_COUNT,
    limit(),
    requireAuth(EUserRole.ADMIN),
    seriDataControllerInstance.countSeriData
  );
  // Delete seri data (admin + reauth token + exact seri confirmation)
  userRouter.delete(
    ROUTES.SERIES_SERI_DATA,
    limit(5, 10 * 1000),
    requireAuth(EUserRole.ADMIN),
    seriDataControllerInstance.deleteSeriData
  );
  // Get seri data by seri value and filter
  userRouter.get(
    ROUTES.SERIES_SERI_DATA,
    limit(),
    requireAuth(),
    seriDataControllerInstance.getSeriDataList
  );
  // Get latest seri data records for each seri
  userRouter.get(
    ROUTES.SERIES_DATA_LATEST,
    limit(),
    requireAuth(),
    seriDataControllerInstance.getLatestRecords
  );
  // Import series data
  userRouter.put(
    ROUTES.SERIES_DATA,
    limit(50),
    requireAuth(EUserRole.ADMIN),
    seriDataControllerInstance.importData
  );

  // Get seri
  userRouter.get(
    ROUTES.SERIES_SERI,
    limit(),
    requireAuth(),
    seriControllerInstance.getDetailSeri
  );
  // Search seri
  userRouter.get(
    ROUTES.SERIES,
    limit(),
    requireAuth(),
    seriControllerInstance.searchSeri
  );
  // Create new seri
  userRouter.post(
    ROUTES.SERIES,
    limit(),
    requireAuth(EUserRole.ADMIN),
    seriControllerInstance.createSeri
  );
  // Delete an seri
  userRouter.delete(
    ROUTES.SERIES_SERI,
    limit(),
    requireAuth(EUserRole.ADMIN),
    seriControllerInstance.removeSeri
  );
  // Update an seri
  userRouter.put(
    ROUTES.SERIES_SERI,
    limit(),
    requireAuth(EUserRole.ADMIN),
    seriControllerInstance.updateSeri
  );
  // Import series
  userRouter.put(
    ROUTES.SERIES,
    limit(),
    requireAuth(EUserRole.ADMIN),
    seriControllerInstance.importData
  );

  // Create backups
  userRouter.post(
    ROUTES.BACKUPS,
    limit(),
    requireAuth(EUserRole.ADMIN),
    backupControllerInstance.createBackup
  );
  // Get a backup
  userRouter.get(
    ROUTES.BACKUPS_BACKUP,
    limit(),
    requireAuth(EUserRole.ADMIN),
    backupControllerInstance.getBackup
  );
  // Get all backups
  userRouter.get(
    ROUTES.BACKUPS,
    limit(),
    requireAuth(EUserRole.ADMIN),
    backupControllerInstance.getAllBackups
  );
  // Get a backup detail
  userRouter.get(
    ROUTES.BACKUPS_BACKUP_DETAILS,
    limit(),
    requireAuth(EUserRole.ADMIN),
    backupControllerInstance.getBackupDetails
  );
  // Run backup
  userRouter.put(
    ROUTES.BACKUPS_BACKUP_RUN,
    limit(),
    requireAuth(EUserRole.ADMIN),
    backupControllerInstance.runBackup
  );
  // Cancel backup
  userRouter.put(
    ROUTES.BACKUPS_BACKUP_CANCEL,
    limit(),
    requireAuth(EUserRole.ADMIN),
    backupControllerInstance.cancelBackup
  );
  // Pending backup
  userRouter.put(
    ROUTES.BACKUPS_BACKUP_PENDING,
    limit(),
    requireAuth(EUserRole.ADMIN),
    backupControllerInstance.pendingBackup
  );
  // Pending backup
  userRouter.delete(
    ROUTES.BACKUPS_BACKUP,
    limit(),
    requireAuth(EUserRole.ADMIN),
    backupControllerInstance.removeBackup
  );
  // Download backup file
  userRouter.get(
    ROUTES.BACKUPS_BACKUP_FILES_UUID,
    limit(),
    requireAuth(EUserRole.ADMIN),
    backupControllerInstance.downloadDataFile
  );

  // Get activity logs (read-only audit trail for admins)
  userRouter.get(
    ROUTES.ACTIVITY_LOGS,
    limit(),
    requireAuth(EUserRole.ADMIN),
    activityLogControllerInstance.getActivityLogs
  );

  userRouter.use(errorHandler);
  app.use("/api", userRouter);
};
