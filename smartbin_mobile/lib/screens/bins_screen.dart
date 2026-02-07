import 'dart:async';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api.dart';
import 'bin_details_screen.dart';

class BinsScreen extends StatefulWidget {
  const BinsScreen({super.key});

  @override
  State<BinsScreen> createState() => _BinsScreenState();
}

class _BinsScreenState extends State<BinsScreen> {
  final api = Api();
  bool loading = true;
  String? error;

  List<dynamic> bins = [];
  List<dynamic> filtered = [];

  String search = "";
  String statusFilter = "ALL";

  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _loadBins();
    _timer = Timer.periodic(
        const Duration(seconds: 12), (_) => _loadBins(silent: true));
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _loadBins({bool silent = false}) async {
    final auth = context.read<AuthProvider>();

    if (!silent) {
      setState(() {
        loading = true;
        error = null;
      });
    }

    try {
      bins = await api.getBins(auth.token!);
      _applyFilter();
    } catch (e) {
      error = e.toString().replaceAll("Exception: ", "");
    } finally {
      if (!silent) setState(() => loading = false);
      if (silent) setState(() {}); // refresh UI quietly
    }
  }

  void _applyFilter() {
    final s = search.toLowerCase().trim();
    filtered = bins.where((b) {
      final binId = (b["binId"] ?? "").toString().toLowerCase();
      final zone = (b["zone"] ?? "").toString().toLowerCase();
      final status = (b["status"] ?? "—").toString();

      final matchSearch = s.isEmpty || binId.contains(s) || zone.contains(s);
      final matchStatus = statusFilter == "ALL" || status == statusFilter;
      return matchSearch && matchStatus;
    }).toList();
  }

  Color _statusColor(String s) {
    switch (s) {
      case "FULL":
        return const Color(0xFFEF4444);
      case "MED":
        return const Color(0xFFF59E0B);
      case "OK":
        return const Color(0xFF22C55E);
      case "OFFLINE":
        return const Color(0xFF64748B);
      default:
        return Colors.black38;
    }
  }

  IconData _statusIcon(String s) {
    switch (s) {
      case "FULL":
        return Icons.warning_amber_rounded;
      case "MED":
        return Icons.timelapse_rounded;
      case "OK":
        return Icons.check_circle_outline;
      case "OFFLINE":
        return Icons.wifi_off;
      default:
        return Icons.device_unknown;
    }
  }

  Widget _chip(String label, String value) {
    final active = statusFilter == value;
    return ChoiceChip(
      label: Text(label),
      selected: active,
      onSelected: (_) {
        setState(() {
          statusFilter = value;
          _applyFilter();
        });
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final role = auth.user?["role"]?.toString() ?? "";

    return Scaffold(
      appBar: AppBar(
        title: Text("Bins ($role)"),
        actions: [
          IconButton(onPressed: _loadBins, icon: const Icon(Icons.refresh)),
          IconButton(
              onPressed: () => auth.logout(), icon: const Icon(Icons.logout)),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _loadBins,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            // Search
            TextField(
              decoration: const InputDecoration(
                hintText: "Rechercher par binId ou zone…",
                prefixIcon: Icon(Icons.search),
                border: OutlineInputBorder(),
              ),
              onChanged: (v) {
                setState(() {
                  search = v;
                  _applyFilter();
                });
              },
            ),
            const SizedBox(height: 12),

            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                _chip("Tous", "ALL"),
                _chip("OK", "OK"),
                _chip("MED", "MED"),
                _chip("FULL", "FULL"),
                _chip("OFFLINE", "OFFLINE"),
              ],
            ),

            const SizedBox(height: 14),

            if (loading)
              const SizedBox(
                  height: 200,
                  child: Center(child: CircularProgressIndicator())),
            if (!loading && error != null) Text("Erreur: $error"),

            if (!loading && error == null) ...[
              Text("${filtered.length} bin(s)",
                  style: const TextStyle(color: Colors.black54)),
              const SizedBox(height: 10),
              ...filtered.map((b) {
                final binId = b["binId"]?.toString() ?? "—";
                final zone = (b["zone"] ?? "").toString();
                final status = (b["status"] ?? "—").toString();
                final last = b["lastReading"];
                final fill = last?["fillLevel"];
                final fillText = fill == null ? "—" : "$fill%";

                return Container(
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: Colors.black.withOpacity(.06)),
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: _statusColor(status).withOpacity(.12),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: Icon(_statusIcon(status),
                            color: _statusColor(status)),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Text(binId,
                                    style: const TextStyle(
                                        fontSize: 16,
                                        fontWeight: FontWeight.w900)),
                                const SizedBox(width: 8),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 10, vertical: 4),
                                  decoration: BoxDecoration(
                                    color:
                                        _statusColor(status).withOpacity(.12),
                                    borderRadius: BorderRadius.circular(999),
                                  ),
                                  child: Text(
                                    status,
                                    style: TextStyle(
                                      fontWeight: FontWeight.w800,
                                      color: _statusColor(status),
                                      fontSize: 12,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 6),
                            Text(zone.isEmpty ? "Zone: —" : "Zone: $zone",
                                style: const TextStyle(color: Colors.black54)),
                          ],
                        ),
                      ),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(fillText,
                              style: const TextStyle(
                                  fontSize: 16, fontWeight: FontWeight.w900)),
                          const SizedBox(height: 6),
                          TextButton(
                            onPressed: () {
                              Navigator.push(
                                context,
                                MaterialPageRoute(
                                    builder: (_) =>
                                        BinDetailsScreen(binId: binId)),
                              );
                            },
                            child: const Text("Détails"),
                          ),
                        ],
                      ),
                    ],
                  ),
                );
              }),
            ],
          ],
        ),
      ),
    );
  }
}
