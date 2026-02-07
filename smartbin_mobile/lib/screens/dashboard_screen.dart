import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../services/api.dart';
import 'bin_details_screen.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  final api = Api();
  bool loading = true;
  String? error;
  List<dynamic> bins = [];

  @override
  void initState() {
    super.initState();
    _loadBins();
  }

  Future<void> _loadBins() async {
    final auth = context.read<AuthProvider>();

    setState(() {
      loading = true;
      error = null;
    });

    try {
      bins = await api.getBins(auth.token!);
    } catch (e) {
      error = e.toString().replaceAll("Exception: ", "");
    } finally {
      setState(() => loading = false);
    }
  }

  IconData _iconForStatus(String s) {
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

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final role = auth.user?["role"]?.toString() ?? "";
    final name = auth.user?["name"]?.toString() ?? "";

    return Scaffold(
      appBar: AppBar(
        title: Text("SmartBin ($role)"),
        actions: [
          IconButton(onPressed: _loadBins, icon: const Icon(Icons.refresh)),
          IconButton(
              onPressed: () => auth.logout(), icon: const Icon(Icons.logout)),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _loadBins,
        child: loading
            ? const Center(child: CircularProgressIndicator())
            : error != null
                ? ListView(
                    padding: const EdgeInsets.all(16),
                    children: [Text("Erreur: $error")],
                  )
                : ListView(
                    padding: const EdgeInsets.all(10),
                    children: [
                      if (name.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: Text("Bonjour $name 👋",
                              style: const TextStyle(fontSize: 16)),
                        ),
                      ...bins.map((b) {
                        final binId = b["binId"]?.toString() ?? "—";
                        final status = b["status"]?.toString() ?? "—";
                        final last = b["lastReading"];
                        final fill = last?["fillLevel"];

                        return Card(
                          child: ListTile(
                            leading: Icon(_iconForStatus(status)),
                            title: Text("$binId  •  $status"),
                            subtitle: Text("Fill: ${fill ?? "—"}%"),
                            trailing: const Icon(Icons.chevron_right),
                            onTap: () {
                              Navigator.push(
                                context,
                                MaterialPageRoute(
                                  builder: (_) =>
                                      BinDetailsScreen(binId: binId),
                                ),
                              );
                            },
                          ),
                        );
                      }),
                    ],
                  ),
      ),
    );
  }
}
