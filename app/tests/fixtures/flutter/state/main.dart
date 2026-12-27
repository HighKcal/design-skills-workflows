import 'package:material_ui/material_ui.dart';

// Deliberately leave the text input connected while folded.
void main() => runApp(buildApp());

Widget buildApp() {
  bool alert = false, folded = false;
  bool? share = false;
  return MaterialApp(
    debugShowCheckedModeBanner: false,
    theme: ThemeData(fontFamily: 'NotoSansKR', platform: TargetPlatform.android),
    home: Scaffold(body: StatefulBuilder(builder: (context, update) {
      return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(height: 72, child: Center(child: Semantics(label: '알림',
          child: Switch(value: alert, onChanged: (v) => update(() => alert = v))))),
        SizedBox(height: 72, child: Center(child: Checkbox(
          semanticLabel: '공유', tristate: true, value: share,
          onChanged: (v) => update(() => share = v)))),
        SizedBox(height: 72, child: TextButton(
          onPressed: () => update(() => folded = !folded),
          child: Text(folded ? '펼치기' : '접기'))),
        Offstage(offstage: folded, child: TextField(
          onTapOutside: (_) {}, decoration: const InputDecoration(labelText: '메모'))),
      ]);
    })),
  );
}
