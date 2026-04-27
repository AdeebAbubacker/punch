"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPushNotification = void 0;
const options_1 = require("firebase-functions/v2/options");
const https_1 = require("firebase-functions/v2/https");
const admin = __importStar(require("firebase-admin"));
const logger = __importStar(require("firebase-functions/logger"));
if (admin.apps.length === 0) {
    admin.initializeApp();
}
(0, options_1.setGlobalOptions)({ maxInstances: 10 });
/**
 * Validates the callable payload before sending an FCM message.
 * @param {unknown} data Raw callable request payload.
 * @return {NotificationPayload} Normalized notification payload.
 */
function parseNotificationPayload(data) {
    if (typeof data !== "object" || data === null) {
        throw new https_1.HttpsError("invalid-argument", "Request data must be a valid object.");
    }
    const { token, title, body } = data;
    if (typeof token !== "string" ||
        typeof title !== "string" ||
        typeof body !== "string") {
        throw new https_1.HttpsError("invalid-argument", "token, title, and body must all be strings.");
    }
    const trimmedToken = token.trim();
    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();
    if (!trimmedToken || !trimmedTitle || !trimmedBody) {
        throw new https_1.HttpsError("invalid-argument", "token, title, and body are required.");
    }
    return {
        token: trimmedToken,
        title: trimmedTitle,
        body: trimmedBody,
    };
}
exports.sendPushNotification = (0, https_1.onCall)(async (request) => {
    const { token, title, body } = parseNotificationPayload(request.data);
    try {
        const messageId = await admin.messaging().send({
            token,
            notification: { title, body },
            android: {
                priority: "high",
            },
            apns: {
                headers: {
                    "apns-priority": "10",
                },
            },
        });
        logger.info("Notification sent", { messageId });
        return { success: true, messageId };
    }
    catch (error) {
        logger.error("Failed to send notification", { error });
        throw new https_1.HttpsError("internal", "Failed to send notification");
    }
});
//# sourceMappingURL=index.js.map