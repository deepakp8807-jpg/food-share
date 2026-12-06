import Food from '../models/Food.js';
import Notification from '../models/Notification.js';

const EXPIRY_WARNING_WINDOW_MS = 2 * 60 * 60 * 1000; // 2 hours

export async function createNotificationSafe(payload) {
  try { 
    return await Notification.create(payload);
  } catch (error) { 
    console.warn('Notification creation warning:', error.message);
    return null;  
  }
}

export async function runExpiryCheck() {
  const now = new Date();

  // 1. Mark expired active listings as Expired
  const expiredFoods = await Food.find({
    status: { $in: ['Available', 'Requested', 'Reserved'] },
    expiryDate: { $lte: now },
  });

  let expiredCount = 0;
  for (const food of expiredFoods) {
    food.status = 'Expired';
    await food.save();
    expiredCount += 1;
  }

  // 2. Send expiry reminder notifications for foods expiring within 2 hours
  const warningThreshold = new Date(now.getTime() + EXPIRY_WARNING_WINDOW_MS);
  const expiringSoonFoods = await Food.find({
    status: { $in: ['Available', 'Requested'] },
    expiryDate: { $gt: now, $lte: warningThreshold },
    expiryReminderSent: { $ne: true },
  });

  let reminderCount = 0;
  for (const food of expiringSoonFoods) {
    const minutesLeft = Math.max(
      1,
      Math.round((new Date(food.expiryDate).getTime() - now.getTime()) / 60000)
    );

    await createNotificationSafe({
      recipient: food.donor,
      type: 'expiry_reminder',
      title: 'Food Expiry Reminder',
      message: `"${food.name}" expires in about ${minutesLeft} minute${
        minutesLeft === 1 ? '' : 's'
      }. Coordinate pickup soon to prevent waste.`,
      relatedFood: food._id,
    });

    food.expiryReminderSent = true;
    await food.save();
    reminderCount += 1;
  }

  return { expiredCount, reminderCount };
}

export function startExpiryScheduler(intervalMs = 60_000) {
  runExpiryCheck().catch((err) => {
    console.warn('Initial expiry check warning:', err.message);
  });

  const timer = setInterval(() => {
    runExpiryCheck().catch((err) => {
      console.warn('Scheduled expiry check warning:', err.message);
    });
  }, intervalMs);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  return timer;
}
