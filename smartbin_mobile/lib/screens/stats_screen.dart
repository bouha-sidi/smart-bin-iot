import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../services/api.dart';
import '../utils/app_colors.dart';
import '../widgets/dashboard_header.dart';
import '../widgets/stat_card.dart';

class StatsScreen extends StatefulWidget {
  const StatsScreen({super.key});
  @override
  State<StatsScreen> createState() => _StatsScreenState();
}

class _StatsScreenState extends State<StatsScreen> {
  final api = Api();
  bool loading = true;
  String? error;
  Map<String, dynamic>? stats;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final auth = context.read<AuthProvider>();
    setState(() {
      loading = true;
      error = null;
    });
    try {
      stats = await api.getStats(auth.token!);
    } catch (e) {
      error = e.toString().replaceAll("Exception: ", "");
    } finally {
      setState(() => loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = stats ?? {};
    final total = (s["totalBins"] ?? 0) as int;
    final ok = (s["ok"] ?? 0) as int;
    final med = (s["med"] ?? 0) as int;
    final full = (s["full"] ?? 0) as int;
    final off = (s["offline"] ?? 0) as int;

    final sections = <PieChartSectionData>[
      if (ok > 0)
        PieChartSectionData(
          value: ok.toDouble(),
          color: AppColors.ok,
          radius: 72,
          title: "OK\n$ok",
        ),
      if (med > 0)
        PieChartSectionData(
          value: med.toDouble(),
          color: AppColors.med,
          radius: 72,
          title: "MED\n$med",
        ),
      if (full > 0)
        PieChartSectionData(
          value: full.toDouble(),
          color: AppColors.full,
          radius: 72,
          title: "FULL\n$full",
        ),
      if (off > 0)
        PieChartSectionData(
          value: off.toDouble(),
          color: AppColors.offline,
          radius: 72,
          title: "OFF\n$off",
        ),
    ];

    return Scaffold(
      backgroundColor: AppColors.bg,
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          children: [
            DashboardHeader(
              title: "Statistiques",
              subtitle: "Vue globale de l’état des poubelles",
              asset: "assets/images/dashboard.png",
              trailing: Row(
                children: [
                  ElevatedButton.icon(
                    onPressed: _load,
                    icon: const Icon(Icons.refresh, size: 18),
                    label: const Text("Actualiser"),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.white,
                      foregroundColor: AppColors.primary,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(14),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  if (loading)
                    const SizedBox(
                      height: 120,
                      child: Center(child: CircularProgressIndicator()),
                    ),
                  if (!loading && error != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 10),
                      child: Text("Erreur: $error"),
                    ),
                  if (!loading && error == null) ...[
                    GridView.count(
                      crossAxisCount: MediaQuery.of(context).size.width > 900
                          ? 3
                          : 2,
                      shrinkWrap: true,
                      physics: const NeverScrollableScrollPhysics(),
                      crossAxisSpacing: 12,
                      mainAxisSpacing: 12,
                      childAspectRatio: 2.9,
                      children: [
                        StatCard(
                          title: "Total",
                          value: total,
                          color: AppColors.primary,
                          icon: Icons.delete_outline,
                        ),
                        StatCard(
                          title: "OK",
                          value: ok,
                          color: AppColors.ok,
                          icon: Icons.check_circle_outline,
                        ),
                        StatCard(
                          title: "MED",
                          value: med,
                          color: AppColors.med,
                          icon: Icons.timelapse_rounded,
                        ),
                        StatCard(
                          title: "FULL",
                          value: full,
                          color: AppColors.full,
                          icon: Icons.warning_amber_rounded,
                        ),
                        StatCard(
                          title: "OFFLINE",
                          value: off,
                          color: AppColors.offline,
                          icon: Icons.wifi_off,
                        ),
                      ],
                    ),

                    const SizedBox(height: 14),

                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(
                          color: Colors.black.withOpacity(.06),
                        ),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            "Répartition",
                            style: TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                          const SizedBox(height: 12),
                          SizedBox(
                            height: 260,
                            child: PieChart(
                              PieChartData(
                                sectionsSpace: 2,
                                centerSpaceRadius: 54,
                                sections: sections,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
