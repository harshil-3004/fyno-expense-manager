const Notification = require('../models/Notification');
const asyncHandler = require('../middleware/asyncHandler');

/**
 * @desc    Get user in-app notifications
 * @route   GET /api/app/notifications
 * @access  Private / Public Optional
 */
const getUserNotifications = asyncHandler(async (req, res) => {
  const userId = req.user ? req.user._id : null;
  const isPremium = req.user ? req.user.isPremium === true : false;

  // Filter: sendInApp is true or not explicitly false, status is sent, and not deleted by this user
  const query = {
    sendInApp: { $ne: false },
    status: 'sent',
  };

  const targetConditions = [{ target: 'everyone' }];
  if (isPremium) {
    targetConditions.push({ target: 'premium' });
  } else {
    targetConditions.push({ target: 'regular' });
  }

  if (userId) {
    targetConditions.push({ target: 'user', targetUserId: userId });

    query.$and = [
      { $or: targetConditions },
      { deletedBy: { $ne: userId } },
    ];
  } else {
    query.target = 'everyone';
  }

  const notifications = await Notification.find(query)
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const formatted = notifications.map((notif) => {
    const isRead = userId
      ? (notif.readBy || []).some((r) => r.userId && r.userId.toString() === userId.toString())
      : false;

    return {
      id: `server_${notif._id}`,
      dbId: notif._id,
      title: notif.title,
      message: notif.message,
      imageUrl: notif.imageUrl || '',
      type: notif.type || 'announcement',
      createdAt: notif.createdAt || notif.sentAt || notif.updatedAt,
      read: isRead,
      isServer: true,
    };
  });

  res.json(formatted);
});

/**
 * @desc    Mark all in-app notifications as read
 * @route   POST /api/app/notifications/read-all
 * @access  Private
 */
const markAllUserNotificationsAsRead = asyncHandler(async (req, res) => {
  if (!req.user) {
    return res.json({ message: 'No user session' });
  }

  const userId = req.user._id;
  const isPremium = req.user.isPremium === true;

  const targetConditions = [{ target: 'everyone' }, { target: 'user', targetUserId: userId }];
  if (isPremium) targetConditions.push({ target: 'premium' });
  else targetConditions.push({ target: 'regular' });

  // Find all in-app notifications not read by this user
  const unreadNotifs = await Notification.find({
    sendInApp: { $ne: false },
    status: 'sent',
    $or: targetConditions,
    'readBy.userId': { $ne: userId },
  });

  const now = new Date();
  const updatePromises = unreadNotifs.map((notif) =>
    Notification.findByIdAndUpdate(notif._id, {
      $addToSet: { readBy: { userId, readAt: now } },
    })
  );

  await Promise.all(updatePromises);

  res.json({ message: 'All in-app notifications marked as read.' });
});

/**
 * @desc    Delete single in-app notification for user
 * @route   DELETE /api/app/notifications/:id
 * @access  Private
 */
const deleteUserNotification = asyncHandler(async (req, res) => {
  if (!req.user) {
    return res.json({ message: 'Notification removed locally' });
  }

  const rawId = req.params.id.replace('server_', '');

  await Notification.findByIdAndUpdate(rawId, {
    $addToSet: { deletedBy: req.user._id },
  });

  res.json({ message: 'Notification deleted from user inbox.' });
});

module.exports = {
  getUserNotifications,
  markAllUserNotificationsAsRead,
  deleteUserNotification,
};
