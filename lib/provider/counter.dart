import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:tasks/provider/counter_provider.dart';
import 'package:tasks/service/notification_service.dart';
import 'package:cloud_functions/cloud_functions.dart';

class Counter extends StatelessWidget {
  const Counter({super.key});

  Future<void> _sendNotification(BuildContext context) async {
    try {
      final token = await NotificationService.getToken();
      if (token == null) {
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Could not get device token')),
          );
        }
        return;
      }

      await NotificationService.sendNotification(
        token: token,
        title: 'Hello from Flutter!',
        body: 'Button was pressed',
      );

      if (context.mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(const SnackBar(content: Text('Notification sent!')));
      }
    } on FirebaseFunctionsException catch (error) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(error.message ?? 'Failed to send notification'),
          ),
        );
      }
    } catch (_) {
      if (context.mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(const SnackBar(content: Text('Something went wrong')));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Scaffold(
        body: Builder(
          builder: (context) {
            return Column(
              children: [
                ElevatedButton(
                  onPressed: () {
                    context.read<CounterProvider>().increment();
                  },
                  child: const Text("Inc"),
                ),
                ElevatedButton(
                  onPressed: () {
                    context.read<CounterProvider>().decrement();
                  },
                  child: const Text("Dec"),
                ),
                Text("----- ${context.watch<CounterProvider>().counter} ----"),
                ElevatedButton(
                  onPressed: () => _sendNotification(context),
                  child: const Text("Send Notification"),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}
