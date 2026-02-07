import 'dart:convert';
import 'package:http/http.dart' as http;

class Api {
  // ✅ Flutter Web (Chrome) sur le même PC que le backend :
  static const String baseUrl = "http://127.0.0.1:3000";

  Future<Map<String, dynamic>> login(String email, String password) async {
    final uri = Uri.parse("$baseUrl/api/auth/login");

    final res = await http
        .post(
          uri,
          headers: {"Content-Type": "application/json"},
          body: jsonEncode({"email": email, "password": password}),
        )
        .timeout(const Duration(seconds: 12));

    if (res.statusCode != 200) {
      try {
        final j = jsonDecode(res.body);
        throw Exception(j["error"] ?? res.body);
      } catch (_) {
        throw Exception("HTTP ${res.statusCode}: ${res.body}");
      }
    }
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<List<dynamic>> getBins(String token) async {
    final uri = Uri.parse("$baseUrl/api/bins");
    final res = await http.get(uri, headers: {
      "Authorization": "Bearer $token"
    }).timeout(const Duration(seconds: 12));

    if (res.statusCode != 200) {
      throw Exception("getBins HTTP ${res.statusCode}: ${res.body}");
    }
    return jsonDecode(res.body) as List<dynamic>;
  }

  Future<Map<String, dynamic>> getStats(String token) async {
    final uri = Uri.parse("$baseUrl/api/stats");
    final res = await http.get(uri, headers: {
      "Authorization": "Bearer $token"
    }).timeout(const Duration(seconds: 12));

    if (res.statusCode != 200) {
      throw Exception("stats HTTP ${res.statusCode}: ${res.body}");
    }
    return jsonDecode(res.body) as Map<String, dynamic>;
  }

  Future<List<dynamic>> getHistory(String token, String binId,
      {int limit = 200}) async {
    final uri = Uri.parse("$baseUrl/api/readings/history/$binId?limit=$limit");
    final res = await http.get(uri, headers: {
      "Authorization": "Bearer $token"
    }).timeout(const Duration(seconds: 15));

    if (res.statusCode != 200) {
      throw Exception("history HTTP ${res.statusCode}: ${res.body}");
    }
    return jsonDecode(res.body) as List<dynamic>;
  }

  Future<void> markCollected(String token, String binId,
      {String note = ""}) async {
    final uri = Uri.parse("$baseUrl/api/collections");
    final res = await http
        .post(
          uri,
          headers: {
            "Authorization": "Bearer $token",
            "Content-Type": "application/json",
          },
          body: jsonEncode({"binId": binId, "note": note}),
        )
        .timeout(const Duration(seconds: 12));

    if (res.statusCode != 201) {
      throw Exception("collect HTTP ${res.statusCode}: ${res.body}");
    }
  }
}
