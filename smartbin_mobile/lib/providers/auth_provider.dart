import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../services/api.dart';

class AuthProvider extends ChangeNotifier {
  final Api api;
  AuthProvider(this.api);

  String? token;
  Map<String, dynamic>? user;

  bool loading = false;
  String? error;

  bool get isLoggedIn => token != null && token!.isNotEmpty;

  Future<void> loadSaved() async {
    final sp = await SharedPreferences.getInstance();
    token = sp.getString("token");

    final email = sp.getString("email");
    final role = sp.getString("role");
    final name = sp.getString("name");

    if (email != null && email.isNotEmpty) {
      user = {"email": email, "role": role ?? "", "name": name ?? ""};
    }
    notifyListeners();
  }

  Future<void> login(String email, String password) async {
    try {
      loading = true;
      error = null;
      notifyListeners();

      final data = await api.login(email, password);
      token = data["token"]?.toString();
      user = (data["user"] as Map?)?.cast<String, dynamic>();

      if (token == null || token!.isEmpty) {
        throw Exception("Token missing in response");
      }

      final sp = await SharedPreferences.getInstance();
      await sp.setString("token", token!);
      await sp.setString("email", user?["email"]?.toString() ?? "");
      await sp.setString("role", user?["role"]?.toString() ?? "");
      await sp.setString("name", user?["name"]?.toString() ?? "");
    } catch (e) {
      error = e.toString().replaceAll("Exception: ", "");
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  Future<void> logout() async {
    final sp = await SharedPreferences.getInstance();
    await sp.clear();
    token = null;
    user = null;
    notifyListeners();
  }
}
