import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api.dart';

class BinDetailsScreen extends StatefulWidget {
  final String binId;
  const BinDetailsScreen({super.key, required this.binId});

  @override
  State<BinDetailsScreen> createState() => _BinDetailsScreenState();
}

class _BinDetailsScreenState extends State<BinDetailsScreen> {
  final api = Api();
  bool loading = true;
  String? error;
  List<dynamic> history = [];

  @override
  void initState() {
    super.initState();
    _loadHistory();
  }

  Future<void> _loadHistory() async {
    final auth = context.read<AuthProvider>();
    setState(() {
      loading = true;
      error = null;
    });

    try {
      history = await api.getHistory(auth.token!, widget.binId, limit: 200);
    } catch (e) {
      error = e.toString().replaceAll("Exception: ", "");
    } finally {
      setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final df = DateFormat("dd/MM HH:mm");

    final latest = history.isNotEmpty ? history.last : null;
    final latestFill = latest?["fillLevel"];
    final latestInside = latest?["distanceInsideCm"];

    return Scaffold(
      appBar: AppBar(
        title: Text("Bin ${widget.binId}"),
        actions: [
          IconButton(onPressed: _loadHistory, icon: const Icon(Icons.refresh)),
          IconButton(
            icon: const Icon(Icons.check_circle),
            onPressed: () async {
              try {
                await api.markCollected(auth.token!, widget.binId,
                    note: "Collecté via Web");
                if (!mounted) return;
                ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text("✅ Collecté enregistré")));
              } catch (e) {
                if (!mounted) return;
                ScaffoldMessenger.of(context)
                    .showSnackBar(SnackBar(content: Text("❌ ${e.toString()}")));
              }
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _loadHistory,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                  color: Colors.white, borderRadius: BorderRadius.circular(16)),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text("Dernier état",
                      style:
                          TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
                  const SizedBox(height: 8),
                  Text("Fill: ${latestFill ?? "—"}%"),
                  Text("Inside: ${latestInside ?? "—"} cm"),
                ],
              ),
            ),
            const SizedBox(height: 12),
            if (loading)
              const SizedBox(
                  height: 200,
                  child: Center(child: CircularProgressIndicator())),
            if (!loading && error != null) Text("Erreur: $error"),
            if (!loading && error == null) ...[
              const Text("Historique",
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
              const SizedBox(height: 8),
              ...history.reversed.map((r) {
                final fill = r["fillLevel"];
                final inside = r["distanceInsideCm"];
                final outside = r["distanceOutsideCm"];
                final t = r["createdAt"] != null
                    ? df.format(DateTime.parse(r["createdAt"]).toLocal())
                    : "—";

                return Container(
                  margin: const EdgeInsets.only(bottom: 10),
                  padding: const EdgeInsets.all(12),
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
                          color: Colors.black.withOpacity(.05),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        alignment: Alignment.center,
                        child: Text("$fill%",
                            style:
                                const TextStyle(fontWeight: FontWeight.w900)),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(t,
                                style: const TextStyle(
                                    fontWeight: FontWeight.w800)),
                            const SizedBox(height: 4),
                            Text("Inside: $inside cm • Outside: $outside cm",
                                style: const TextStyle(color: Colors.black54)),
                          ],
                        ),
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
