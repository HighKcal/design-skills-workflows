// Test-only controls. The manual announcement deliberately bypasses the
// support flag to check an isolated Linux receiver. Do not copy into an app.
import 'package:flutter/semantics.dart';
import 'package:material_ui/material_ui.dart';

void main() => runApp(buildApp());

Widget buildApp() => MaterialApp(
  debugShowCheckedModeBanner: false,
  theme: ThemeData(fontFamily: 'NotoSansKR'),
  home: const Notice(),
);

class Notice extends StatefulWidget {
  const Notice({super.key});
  @override
  State<Notice> createState() => _NoticeState();
}

class _NoticeState extends State<Notice> {
  bool packed = false;
  String get status => packed ? '짐 한 개' : '빈 가방';

  void change({required bool announce}) {
    setState(() => packed = !packed);
    if (announce) {
      SemanticsService.sendAnnouncement(View.of(context), status, TextDirection.ltr);
    }
  }

  @override
  Widget build(BuildContext context) {
    final support = MediaQuery.supportsAnnounceOf(context);
    return Scaffold(body: Padding(
      padding: const EdgeInsets.all(24),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        SizedBox(height: 64, child: Text('supportsAnnounce = $support')),
        SizedBox(height: 96, child: Semantics(
          container: true, liveRegion: true, label: status, excludeSemantics: true,
          child: Text(status, style: const TextStyle(fontSize: 32)),
        )),
        SizedBox(height: 64, child: FilledButton(
          onPressed: () => change(announce: false),
          child: const Text('화면 갱신'),
        )),
        const SizedBox(height: 20),
        SizedBox(height: 64, child: FilledButton(
          onPressed: () => change(announce: true),
          child: const Text('화면 갱신과 직접 공지'),
        )),
      ]),
    ));
  }
}
