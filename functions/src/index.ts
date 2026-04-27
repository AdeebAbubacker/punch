import {setGlobalOptions} from "firebase-functions/v2/options";
import {onCall, HttpsError} from "firebase-functions/v2/https";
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
