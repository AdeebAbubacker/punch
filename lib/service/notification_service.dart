import 'package:cloud_functions/cloud_functions.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';

class NotificationService {
  static final _messaging = FirebaseMessaging.instance;
  static final _functions = FirebaseFunctions.instance;

  static Future<void> init() async {
    await _messaging.requestPermission();
    await _messaging.setAutoInitEnabled(true);

    // Handle foreground notifications
    FirebaseMessaging.onMessage.listen((RemoteMessage message) {
      final notification = message.notification;
      if (notification != null) {
        debugPrint(
          'Foreground notification: '
          '${notification.title} - ${notification.body}',
        );
      }
    });
  }

  static Future<String?> getToken() async {
    return _messaging.getToken();
  }

  static Future<void> sendNotification({
    required String token,
    required String title,
    required String body,
  }) async {
    final callable = _functions.httpsCallable('sendPushNotification');
    await callable.call(<String, String>{
      'token': token,
      'title': title,
      'body': body,
    });
  }
}
