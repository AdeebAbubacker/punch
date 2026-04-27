import 'package:cloud_functions/cloud_functions.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

class NotificationService {
  static final _messaging = FirebaseMessaging.instance;
  static final _functions = FirebaseFunctions.instance;
  static final _localNotifications = FlutterLocalNotificationsPlugin();
  static const _randomNotificationTopic = 'random_text_feed';

  static const AndroidNotificationChannel _androidChannel =
      AndroidNotificationChannel(
        'push_notifications',
        'Push Notifications',
        description: 'Shows incoming push notifications while the app is open.',
        importance: Importance.max,
      );

  static Future<void> init() async {
    await _initialiseLocalNotifications();
    await _requestPermissions();
    await _messaging.setAutoInitEnabled(true);
    await _messaging.subscribeToTopic(_randomNotificationTopic);

    FirebaseMessaging.onMessage.listen(_showForegroundNotification);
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

  static Future<void> _initialiseLocalNotifications() async {
    const initializationSettings = InitializationSettings(
      android: AndroidInitializationSettings('@mipmap/ic_launcher'),
      iOS: DarwinInitializationSettings(
        requestAlertPermission: false,
        requestBadgePermission: false,
        requestSoundPermission: false,
        defaultPresentAlert: true,
        defaultPresentBadge: true,
        defaultPresentBanner: true,
        defaultPresentList: true,
        defaultPresentSound: true,
      ),
    );

    await _localNotifications.initialize(settings: initializationSettings);

    final androidImplementation = _localNotifications
        .resolvePlatformSpecificImplementation<
          AndroidFlutterLocalNotificationsPlugin
        >();
    await androidImplementation?.createNotificationChannel(_androidChannel);
  }

  static Future<void> _requestPermissions() async {
    final settings = await _messaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
    );

    final androidImplementation = _localNotifications
        .resolvePlatformSpecificImplementation<
          AndroidFlutterLocalNotificationsPlugin
        >();
    await androidImplementation?.requestNotificationsPermission();

    debugPrint(
      'Notification permission status: ${settings.authorizationStatus}',
    );
  }

  static Future<void> _showForegroundNotification(RemoteMessage message) async {
    final remoteNotification = message.notification;
    final title =
        remoteNotification?.title ?? message.data['title']?.toString();
    final body = remoteNotification?.body ?? message.data['body']?.toString();

    if (title == null && body == null) {
      return;
    }

    debugPrint('Foreground notification: $title - $body');

    await _localNotifications.show(
      id: message.hashCode,
      title: title,
      body: body,
      notificationDetails: const NotificationDetails(
        android: AndroidNotificationDetails(
          'push_notifications',
          'Push Notifications',
          channelDescription:
              'Shows incoming push notifications while the app is open.',
          importance: Importance.max,
          priority: Priority.high,
          icon: '@mipmap/ic_launcher',
        ),
        iOS: DarwinNotificationDetails(
          presentAlert: true,
          presentBadge: true,
          presentBanner: true,
          presentList: true,
          presentSound: true,
        ),
      ),
    );
  }
}
