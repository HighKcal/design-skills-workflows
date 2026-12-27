// Synthetic controls for the test shell. The first tap is deliberately intercepted.
import 'package:material_ui/material_ui.dart';

void main() => runApp(buildApp());

Widget buildApp() => MaterialApp(
  locale: const Locale('ko', 'KR'),
  supportedLocales: const [Locale('ko', 'KR')],
  localizationsDelegates: GlobalMaterialLocalizations.delegates,
  debugShowCheckedModeBanner: false,
  theme: ThemeData(
    platform: TargetPlatform.android,
    fontFamily: 'NotoSansKR',
    colorSchemeSeed: const Color(0xff14715b),
  ),
  home: const ListProbe(),
);

class ListProbe extends StatefulWidget {
  const ListProbe({super.key});

  @override
  State<ListProbe> createState() => _ListProbeState();
}

class _ListProbeState extends State<ListProbe> {
  final editor = TextEditingController();
  bool covered = true;
  int total = 0;
  int? selected;
  String? saved;

  @override
  void dispose() {
    editor.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final dim = MediaQuery.platformBrightnessOf(context) == Brightness.dark;
    final reduce = MediaQuery.disableAnimationsOf(context);
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            SizedBox(height: 60, child: Align(
              alignment: Alignment.centerLeft,
              child: Text('표시한 곳 $total', style: const TextStyle(fontSize: 22)),
            )),
            SizedBox(height: 58, child: TextField(
              controller: editor,
              autocorrect: false,
              decoration: const InputDecoration(
                hintText: '장소 입력',
                border: OutlineInputBorder(),
              ),
            )),
            const SizedBox(height: 12),
            SizedBox(height: 56, child: Stack(fit: StackFit.expand, children: [
              FilledButton.icon(
                icon: const Icon(Icons.bookmark_add_outlined),
                label: const Text('표시하기'),
                onPressed: () => setState(() {
                  total++;
                  saved = editor.text;
                }),
              ),
              if (covered) Listener(
                behavior: HitTestBehavior.opaque,
                onPointerDown: (_) => setState(() => covered = false),
              ),
            ])),
            const SizedBox(height: 16),
            SizedBox(height: 125, child: ListView.builder(
              padding: EdgeInsets.zero,
              primary: false,
              itemExtent: 50,
              itemCount: 22,
              itemBuilder: (context, index) => Semantics(
                selected: selected == index,
                child: TextButton(
                  onPressed: () => setState(() => selected = index),
                  child: Text('항목 $index'),
                ),
              ),
            )),
            const SizedBox(height: 20),
            Text('선택 ${selected ?? "없음"}'),
            Text('기록 ${saved ?? "없음"}'),
            Text('${dim ? "밤" : "낮"} · ${reduce ? "줄임" : "보통"}'),
            const OutlinedButton(onPressed: null, child: Text('비활성')),
            const MergeSemantics(child: Row(children: [Text('서쪽'), Text('동쪽')])),
            const Center(child: ExcludeSemantics(child: Text('좌표 대조'))),
          ]),
        ),
      ),
    );
  }
}
