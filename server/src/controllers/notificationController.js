import Notification from "../models/Notification.js";

// @route   GET /api/notifications
export const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(20);
    const unread = await Notification.countDocuments({ user: req.user.id, isRead: false });

    res.status(200).json({ success: true, notifications, unread });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/notifications/read
export const markAllRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ user: req.user.id, isRead: false }, { isRead: true });
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};
