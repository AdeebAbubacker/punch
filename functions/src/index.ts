import {setGlobalOptions} from "firebase-functions/v2/options";
import {onCall, HttpsError} from "firebase-functions/v2/https";
import {onSchedule} from "firebase-functions/v2/scheduler";
import * as admin from "firebase-admin";
import * as logger from "firebase-functions/logger";

if (admin.apps.length === 0) {
  admin.initializeApp();
}

setGlobalOptions({maxInstances: 10});

type NotificationPayload = {
  token: string;
  title: string;
  body: string;
};

const RANDOM_NOTIFICATION_TOPIC = "random_text_feed";
const RANDOM_NOTIFICATION_MESSAGES = [
  "Keep going. Tiny progress still counts.",
  "Time for a quick stretch and reset.",
  "A strong routine is built one step at a time.",
  "Drink some water and take a deep breath.",
  "Momentum loves consistency.",
  "You are closer than you think.",
  "Small effort now beats perfect effort later.",
  "Your next rep can change the whole day.",
];

/**
 * Validates the callable payload before sending an FCM message.
 * @param {unknown} data Raw callable request payload.
 * @return {NotificationPayload} Normalized notification payload.
 */
function parseNotificationPayload(data: unknown): NotificationPayload {
  if (typeof data !== "object" || data === null) {
    throw new HttpsError(
      "invalid-argument",
      "Request data must be a valid object."
    );
  }

  const {token, title, body} = data as Record<string, unknown>;

  if (
    typeof token !== "string" ||
    typeof title !== "string" ||
    typeof body !== "string"
  ) {
    throw new HttpsError(
      "invalid-argument",
      "token, title, and body must all be strings."
    );
  }

  const trimmedToken = token.trim();
  const trimmedTitle = title.trim();
  const trimmedBody = body.trim();

  if (!trimmedToken || !trimmedTitle || !trimmedBody) {
    throw new HttpsError(
      "invalid-argument",
      "token, title, and body are required."
    );
  }

  return {
    token: trimmedToken,
    title: trimmedTitle,
    body: trimmedBody,
  };
}

export const sendPushNotification = onCall(async (request) => {
  const {token, title, body} = parseNotificationPayload(request.data);

  try {
    const messageId = await admin.messaging().send({
      token,
      notification: {title, body},
      android: {
        priority: "high",
      },
      apns: {
        headers: {
          "apns-priority": "10",
        },
      },
    });
    logger.info("Notification sent", {messageId});
    return {success: true, messageId};
  } catch (error) {
    logger.error("Failed to send notification", {error});
    throw new HttpsError("internal", "Failed to send notification");
  }
});

// Runs in Firebase Cloud Functions via Cloud Scheduler every minute.
// This function is not called from the Flutter app.
export const sendRandomTopicNotification = onSchedule({
  schedule: "* * * * *",
  timeZone: "Asia/Kolkata",
}, async () => {
  const body =
    RANDOM_NOTIFICATION_MESSAGES[
      Math.floor(Math.random() * RANDOM_NOTIFICATION_MESSAGES.length)
    ];

  try {
    const messageId = await admin.messaging().send({
      topic: RANDOM_NOTIFICATION_TOPIC,
      notification: {
        title: "Random Reminder",
        body,
      },
      data: {
        title: "Random Reminder",
        body,
      },
      android: {
        priority: "high",
        notification: {
          channelId: "push_notifications",
        },
      },
      apns: {
        headers: {
          "apns-priority": "10",
        },
        payload: {
          aps: {
            sound: "default",
          },
        },
      },
    });

    logger.info("Random topic notification sent", {
      messageId,
      topic: RANDOM_NOTIFICATION_TOPIC,
      body,
    });
  } catch (error) {
    logger.error("Failed to send random topic notification", {error});
  }
});
