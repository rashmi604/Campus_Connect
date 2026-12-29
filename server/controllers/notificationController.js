import {
  deleteNotification,
  getUnreadCount,
  listNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/notificationService.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const listNotificationsHandler = async (req, res, next) => {
  try {
    const query = req.validated?.query || req.query;
    const result = await listNotifications(req.user.id, query);
    return sendSuccess(res, {
      message: 'Notifications fetched successfully.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

export const getUnreadCountHandler = async (req, res, next) => {
  try {
    const result = await getUnreadCount(req.user.id);
    return sendSuccess(res, {
      message: 'Unread count fetched.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

export const markNotificationReadHandler = async (req, res, next) => {
  try {
    const notification = await markNotificationAsRead(req.params.notificationId, req.user.id);
    return sendSuccess(res, {
      message: 'Notification marked as read.',
      notification,
    });
  } catch (error) {
    return next(error);
  }
};

export const markAllReadHandler = async (req, res, next) => {
  try {
    const result = await markAllNotificationsAsRead(req.user.id);
    return sendSuccess(res, {
      message: 'All notifications marked as read.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteNotificationHandler = async (req, res, next) => {
  try {
    const result = await deleteNotification(req.params.notificationId, req.user.id);
    return sendSuccess(res, {
      message: 'Notification deleted.',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};
