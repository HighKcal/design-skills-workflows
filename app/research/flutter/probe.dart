// One Flutter view, full-window captures and synthetic framework input.
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import 'main.dart' as subject;
import 'semantics.dart';

typedef RowData = Map<String, dynamic>;
final screen = GlobalKey();
final out = Platform.environment['PROBE_OUTPUT']!;
final sdk = Platform.environment['PROBE_RUNTIME']!;
final job = jsonDecode(File(Platform.environment['PROBE_JOB']!).readAsStringSync()) as RowData;
const keys = <String, LogicalKeyboardKey>{
  'TAB': LogicalKeyboardKey.tab, 'SPACE': LogicalKeyboardKey.space,
  'ENTER': LogicalKeyboardKey.enter, 'ESCAPE': LogicalKeyboardKey.escape,
  'LEFT': LogicalKeyboardKey.arrowLeft, 'RIGHT': LogicalKeyboardKey.arrowRight,
  'UP': LogicalKeyboardKey.arrowUp, 'DOWN': LogicalKeyboardKey.arrowDown,
  'HOME': LogicalKeyboardKey.home, 'END': LogicalKeyboardKey.end,
  'PAGEUP': LogicalKeyboardKey.pageUp, 'PAGEDOWN': LogicalKeyboardKey.pageDown,
  'DELETE': LogicalKeyboardKey.delete, 'BACKSPACE': LogicalKeyboardKey.backspace,
  'A': LogicalKeyboardKey.keyA,
};

void saveJson(String name, Object value) {
  File('$out/$name.json').writeAsStringSync(jsonEncode(value) + '\n');
}

List<double>? rect(Rect r) =>
    r.isFinite ? [r.left, r.top, r.width, r.height] : null;
List<int> selection(TextSelection s) => [s.baseOffset, s.extentOffset];
double number(dynamic value) => (value as num).toDouble();
Offset point(List value, [int i = 0]) => Offset(number(value[i]), number(value[i + 1]));

Future<void> fonts() async {
  for (final f in {'NotoSansKR': 'NotoSansKR.ttf', 'MaterialIcons': 'MaterialIcons-Regular.otf'}.entries) {
    final bytes = File('$sdk/${f.value}').readAsBytesSync();
    await (FontLoader(f.key)..addFont(Future.value(ByteData.sublistView(bytes)))).load();
  }
}

List<RowData> boxes(RenderRepaintBoundary boundary) {
  final rows = <RowData>[];
  void visit(RenderObject node, int? parent) {
    final index = rows.length;
    rows.add({
      'type': node.runtimeType.toString(),
      'parent': parent,
      if (node is RenderBox && node.hasSize)
        'rect': rect(MatrixUtils.transformRect(node.getTransformTo(boundary), Offset.zero & node.size)),
      if (node is RenderAnimatedOpacity) 'opacity': node.opacity.value,
      if (node is RenderParagraph) ...{
        'text': node.text.toPlainText(includeSemanticsLabels: false),
        'exceeded': node.didExceedMaxLines,
      },
      if (node is RenderEditable && node.selection != null) 'selection': selection(node.selection!),
    });
    node.visitChildren((child) => visit(child, index));
  }
  visit(boundary, null);
  return rows;
}

List<RowData> editors(RenderRepaintBoundary boundary) {
  final onstage = find.byType(EditableText).evaluate().toSet();
  return [
    for (final e in find.byType(EditableText, skipOffstage: false).evaluate().cast<StatefulElement>())
      if (e.state case final EditableTextState state) {
        'onstage': onstage.contains(e),
        'focused': state.widget.focusNode.hasFocus,
        'obscured': state.widget.obscureText,
        if (!state.widget.obscureText) 'text': state.widget.controller.text,
        'selection': selection(state.widget.controller.selection),
        'composing': [
          state.widget.controller.value.composing.start,
          state.widget.controller.value.composing.end,
        ],
        'rect': onstage.contains(e) && state.renderEditable.hasSize
            ? rect(MatrixUtils.transformRect(state.renderEditable.getTransformTo(boundary),
                  Offset.zero & state.renderEditable.size))
            : null,
      },
  ];
}

Future<void> capture(WidgetTester t, String name) async {
  final boundary = screen.currentContext!.findRenderObject() as RenderRepaintBoundary;
  final view = t.view;
  final ratio = view.devicePixelRatio;
  final platform = t.platformDispatcher;
  final flags = platform.accessibilityFeatures;
  expect(boundary.size, view.physicalSize / ratio);
  final snap = <String, dynamic>{
    'size': [boundary.size.width, boundary.size.height],
    'dpr': ratio,
    'fontScale': platform.textScaleFactor,
    'brightness': platform.platformBrightness.name,
    'reducedMotion': flags.reduceMotion && flags.disableAnimations,
    'safe': [view.viewPadding.left / ratio, view.viewPadding.top / ratio,
             view.viewPadding.right / ratio, view.viewPadding.bottom / ratio],
    'keyboard': view.viewInsets.bottom / ratio,
    'hasClient': t.testTextInput.hasAnyClients,
    'requestedKeyboard': t.testTextInput.isVisible,
    'semantics': semanticsSnapshot(t),
    'boxes': boxes(boundary),
    'editors': editors(boundary),
  };
  final ok = await t.runAsync(() async {
    final image = await boundary.toImage(pixelRatio: ratio);
    try {
      final png = (await image.toByteData(format: ui.ImageByteFormat.png))!;
      File('$out/$name.png').writeAsBytesSync(Uint8List.sublistView(png));
      snap['pixels'] = [image.width, image.height];
    } finally {
      image.dispose();
    }
    return true;
  });
  expect(ok, isTrue);
  saveJson(name, snap);
}

void setInsets(WidgetTester t, List safe, double keyboard) {
  final ratio = t.view.devicePixelRatio;
  final left = number(safe[0]) * ratio, top = number(safe[1]) * ratio;
  final right = number(safe[2]) * ratio, bottom = number(safe[3]) * ratio;
  t.view.viewPadding = FakeViewPadding(left: left, top: top, right: right, bottom: bottom);
  t.view.viewInsets = FakeViewPadding(bottom: keyboard * ratio);
  t.view.padding = FakeViewPadding(left: left, top: top, right: right,
      bottom: math.max(0.0, bottom - keyboard * ratio));
}

void accessibility(WidgetTester t, bool reduce) {
  t.platformDispatcher.accessibilityFeaturesTestValue = FakeAccessibilityFeatures(
    deterministicCursor: true, reduceMotion: reduce, disableAnimations: reduce,
  );
}

void main() {
  // A terminated engine before the last frame must not look like a completed test.
  final guard = Timer(const Duration(seconds: 75), () => exit(3));
  AutomatedTestWidgetsFlutterBinding.ensureInitialized();
  tearDownAll(guard.cancel);
  testWidgets('Replay synthetic input in one view', (t) async {
    final result = await t.runAsync(() async {
      await fonts();
      return true;
    });
    expect(result, isTrue);
    final trace = <RowData>[];
    final now = t.binding.clock.now();
    final ratio = number(job['dpr']);
    void size(List value) {
      t.view.physicalSize = Size(number(value[0]), number(value[1])) * ratio;
    }
    addTearDown(t.view.reset);
    addTearDown(t.platformDispatcher.clearAllTestValues);
    t.view.devicePixelRatio = ratio;
    size(job['size']);
    t.platformDispatcher.localesTestValue = const [Locale('ko', 'KR')];
    t.platformDispatcher.localeTestValue = const Locale('ko', 'KR');
    accessibility(t, false);
    List safe = [0, 0, 0, 0];
    double keyboard = 0;
    setInsets(t, safe, keyboard);
    await t.pumpWidget(RepaintBoundary(key: screen, child: subject.buildApp()));
    await t.pump();
    expect(t.takeException(), isNull);
    TestGesture? contact;
    for (final row in job['actions'] as List) {
      final op = (row as RowData).keys.single;
      final arg = row[op];
      final event = <String, dynamic>{'action': op};
      switch (op) {
        case 'tap':
          await t.tapAt(point(arg));
        case 'longPress':
          await t.longPressAt(point(arg));
        case 'drag':
          final start = point(arg);
          await t.timedDragFrom(start, point(arg, 2) - start, Duration(milliseconds: arg[4]));
        case 'down':
          contact = await t.startGesture(point(arg));
        case 'move':
          await contact!.moveTo(point(arg));
        case 'up':
          await contact!.up();
          contact = null;
        case 'cancel':
          await contact!.cancel();
          contact = null;
        case 'key':
          final shift = arg.startsWith('SHIFT+') as bool;
          if (shift) await t.sendKeyDownEvent(LogicalKeyboardKey.shiftLeft);
          try {
            event['handled'] = await t.sendKeyEvent(keys[arg.split('+').last]!);
          } finally {
            if (shift) await t.sendKeyUpEvent(LogicalKeyboardKey.shiftLeft);
          }
        case 'edit':
          expect(t.testTextInput.hasAnyClients, isTrue, reason: 'Focus an editor before editing.');
          final text = arg['text'] as String;
          final List sel = arg['selection'] ?? [text.length, text.length];
          final List? composing = arg['composing'];
          t.testTextInput.updateEditingValue(TextEditingValue(text: text,
              selection: TextSelection(baseOffset: sel[0], extentOffset: sel[1]),
              composing: composing == null ? TextRange.empty :
                  TextRange(start: composing[0], end: composing[1])));
        case 'imeAction':
          expect(t.testTextInput.hasAnyClients, isTrue);
          await t.testTextInput.receiveAction(TextInputAction.values.byName(arg));
        case 'resize':
          size(arg);
        case 'safe':
          safe = arg;
          setInsets(t, safe, keyboard);
        case 'keyboard':
          keyboard = number(arg);
          setInsets(t, safe, keyboard);
        case 'fontScale':
          t.platformDispatcher.textScaleFactorTestValue = number(arg);
        case 'reducedMotion':
          accessibility(t, arg);
        case 'brightness':
          t.platformDispatcher.platformBrightnessTestValue = ui.Brightness.values.byName(arg);
        case 'shot':
          event['name'] = arg;
          await capture(t, arg);
        case 'pump':
          await t.pump(Duration(milliseconds: arg));
        case 'settle':
          event['frames'] = await t.pumpAndSettle(const Duration(milliseconds: 16),
              EnginePhase.sendSemanticsUpdate, Duration(milliseconds: arg));
        default:
          throw StateError('Unknown event $op');
      }
      if (!const {'shot', 'pump', 'settle'}.contains(op)) await t.pump();
      expect(t.takeException(), isNull, reason: 'Event ${trace.length + 1} ($op)');
      event['ms'] = t.binding.clock.now().difference(now).inMilliseconds;
      trace.add(event);
    }
    saveJson('trace', trace);
  });
}
