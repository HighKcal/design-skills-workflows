import 'package:material_ui/material_ui.dart';

void main() => runApp(buildApp());
Widget buildApp() => MaterialApp(
  debugShowCheckedModeBanner: false,
  theme: ThemeData(fontFamily: 'NotoSansKR'),
  home: const Swap(),
);

class Swap extends StatefulWidget {
  const Swap({super.key});
  @override
  State<Swap> createState() => _SwapState();
}

class _SwapState extends State<Swap> with SingleTickerProviderStateMixin {
  late final clock = AnimationController(
    vsync: this, duration: const Duration(milliseconds: 800),
  );
  final events = <String>[];
  String report = '';

  @override
  void dispose() {
    clock.dispose();
    super.dispose();
  }

  void record(String action, String name) {
    events.add('${(clock.value * 800).round()} ms    $action    $name');
  }

  Widget target(String name, double x, Color color) => Positioned(
    left: x, top: 220, width: 100, height: 100,
    child: Listener(
      onPointerDown: (_) => record('down', name),
      onPointerUp: (_) => record('up', name),
      onPointerCancel: (_) => record('cancel', name),
      child: GestureDetector(
        onTap: () => record('tap', name),
        child: ColoredBox(color: color, child: Center(
          child: Text(name, style: const TextStyle(color: Colors.white, fontSize: 30)),
        )),
      ),
    ),
  );

  Widget command(double x, String label, VoidCallback onTap) => Positioned(
    left: x, top: 560, width: 100, height: 60,
    child: GestureDetector(onTap: onTap, child: ColoredBox(
      color: const Color(0xffe2e8f0), child: Center(child: Text(label)),
    )),
  );

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: Colors.white,
    body: AnimatedBuilder(animation: clock, builder: (context, _) => Stack(children: [
      target('A', 30 + 200 * clock.value, const Color(0xffae3b24)),
      target('B', 230 - 200 * clock.value, const Color(0xff185ca6)),
      Positioned(left: 30, top: 368, child: Text(report, style: const TextStyle(fontSize: 19))),
      command(20, '처음', () => setState(() {
        clock.reset();
        events.clear();
        report = '';
      })),
      command(130, '교환', () => clock.forward(from: 0)),
      command(240, '기록', () => setState(() => report = events.isEmpty ? '기록 없음' : events.join('\n'))),
    ])),
  );
}
