import 'package:flutter/material.dart';
import 'package:tasks/service/api_service.dart';

class PostProvider extends ChangeNotifier {
  bool isLoading = false;
  String error = "";
  final ApiService apiService = ApiService();
  List<dynamic> posts = [];

  Future<void> fetchPosts() async {
    try {
      isLoading = true;
      notifyListeners();
      posts = await apiService.fetchPosts();
    } catch (e) {
      rethrow;
    }
    isLoading = false;
    notifyListeners();
  }
}
