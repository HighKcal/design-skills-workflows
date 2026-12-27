import 'dart:math' as math;
import 'package:material_ui/material_ui.dart';

void main() => runApp(buildApp());

Widget buildApp() => MaterialApp(
  locale: const Locale('ko', 'KR'),
  supportedLocales: const [Locale('ko', 'KR')],
  localizationsDelegates: GlobalMaterialLocalizations.delegates,
  debugShowCheckedModeBanner: false,
  theme: ThemeData(
    brightness: Brightness.dark,
    platform: TargetPlatform.android,
    fontFamily: 'NotoSansKR',
    scaffoldBackgroundColor: ink,
    colorSchemeSeed: const Color(0xffbeaaff),
  ),
  home: const RallyTable(),
);

const ink = Color(0xff191921);
const snow = Color(0xfffffdf4);
const quiet = Color(0xffc3c2cf);
const coral = Color(0xfffa543e);

enum Player {
  yuja('유자', Color(0xffffd14b)),
  bamtol('밤톨', Color(0xffbba8ff));

  const Player(this.title, this.tint);
  final String title;
  final Color tint;
  Player get other => this == yuja ? bamtol : yuja;
}

class Score {
  const Score(this.yuja, this.bamtol);

  final int yuja, bamtol;
  int points(Player who) => who == Player.yuja ? yuja : bamtol;
  Score add(Player who) => who == Player.yuja
      ? Score(yuja + 1, bamtol)
      : Score(yuja, bamtol + 1);

  int get total => yuja + bamtol;
  int get high => math.max(yuja, bamtol);
  Player get left => high < 5 ? Player.yuja : Player.bamtol;
  Player get leader => yuja > bamtol ? Player.yuja : Player.bamtol;
  Player? get winner => high >= 11 && (yuja - bamtol).abs() >= 2 ? leader : null;
  bool get extended => yuja >= 10 && bamtol >= 10;
  bool get matchPoint => high >= 10 && yuja != bamtol && winner == null;

  Player get server {
    // 10 대 10까지는 두 점씩 열 차례를 모두 채운다.
    final turns = extended ? 10 + total - 20 : total ~/ 2;
    return turns.isEven ? Player.bamtol : Player.yuja;
  }
}

class RallyTable extends StatefulWidget {
  const RallyTable({super.key});
  @override
  State<RallyTable> createState() => _TableState();
}

class _TableState extends State<RallyTable> {
  final history = <Score>[const Score(0, 0)];
  Score get score => history.last;
  bool get canUndo => history.length > 1;
  bool justSwapped = false;
  bool reopenedEnds = false;

  void award(Player who) {
    if (score.winner != null) return;
    setState(() {
      final next = score.add(who);
      justSwapped = next.left != score.left;
      history.add(next);
      reopenedEnds = false;
    });
  }

  void undo() {
    if (!canUndo) return;
    setState(() {
      final removed = history.removeLast();
      justSwapped = false;
      reopenedEnds = score.left != removed.left;
    });
  }

  (IconData, String) get notice {
    final winner = score.winner;
    if (winner != null) {
      return (Icons.sports_tennis_rounded,
          winner == Player.yuja ? '밤톨이 공을 주워요' : '유자가 공을 주워요');
    }
    if (justSwapped) return (Icons.swap_horiz_rounded, '지금 자리를 바꿔 주세요!');
    if (reopenedEnds) return (Icons.swap_horiz_rounded, '자리 교대 취소 · 왼쪽은 유자');
    if (score.high < 5) return (Icons.swap_horiz_rounded, '먼저 5점을 따면 자리 교대');
    if (score.matchPoint) {
      return (Icons.flag_rounded, '${score.leader.title} 매치 포인트');
    }
    if (score.extended) return (Icons.sync_rounded, '두 점 차가 나면 승리');
    return (Icons.sync_rounded, '${2 - score.total % 2}점 뒤 서브 교대');
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: LayoutBuilder(builder: (context, space) {
        final wide = space.maxWidth > 600 && space.maxWidth > space.maxHeight;
        final h = space.maxHeight;
        final margin = wide ? 26.0 : 14.0;
        final target = score.winner ?? score.server;
        final undoPlayer = !canUndo ? null :
            score.yuja == history[history.length - 2].yuja ? Player.bamtol : Player.yuja;
        Widget half(Player p, String side) => Expanded(
          child: ScorePad(
            player: p,
            side: side,
            points: score.points(p),
            digits: score.high.toString().length,
            serving: p == score.server && score.winner == null,
            winner: score.winner,
            wide: wide,
            onTap: () => award(p),
          ),
        );
        final status = _Notice(
          value: notice,
          urgent: justSwapped || reopenedEnds || score.matchPoint,
          wide: wide,
        );
        final cancel = _Undo(
          player: undoPlayer,
          onTap: canUndo ? undo : null,
        );
        return Padding(
          padding: EdgeInsets.symmetric(horizontal: margin),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            SizedBox(
              height: math.min(wide ? 116.0 : 126.0, h * (wide ? .184 : .166)),
              child: _Header(
                player: target, finished: score.winner != null, wide: wide,
                extended: score.extended,
              ),
            ),
            Expanded(
              child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                half(score.left, '왼쪽'),
                SizedBox(width: wide ? 18 : 10),
                half(score.left.other, '오른쪽'),
              ]),
            ),
            if (wide)
              SizedBox(
                height: math.min(112.0, h * .17),
                child: Row(children: [
                  Expanded(child: status),
                  const SizedBox(width: 18),
                  Expanded(child: SizedBox(height: math.min(66.0, h * .12), child: cancel)),
                ]),
              )
            else ...[
              SizedBox(height: math.min(72.0, h * .094), child: status),
              SizedBox(height: math.min(64.0, h * .083), child: cancel),
              SizedBox(height: math.min(20.0, h * .026)),
            ],
          ]),
        );
      }),
    ),
  );
}

TextStyle type(double size, Color color, [FontWeight weight = FontWeight.w800]) =>
    TextStyle(fontSize: size, color: color, height: 1.24,
        letterSpacing: -size * .035, fontWeight: weight);

class _Header extends StatelessWidget {
  const _Header({required this.player, required this.finished,
    required this.wide, required this.extended});
  final Player player;
  final bool finished, wide, extended;

  @override
  Widget build(BuildContext context) {
    final caption = finished ? '경기 종료' :
        extended ? '듀스  ·  1점마다 서브 교대' : '금요 탁구  ·  11점 단식';
    final role = finished ? '승리' : '서브';
    return Semantics(
      container: true, header: true, liveRegion: true, excludeSemantics: true,
      label: '$caption. ${player.title} $role',
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: wide ? 8 : 6, vertical: 6),
        child: Row(children: [
          Expanded(
            child: FittedBox(
              alignment: Alignment.centerLeft,
              fit: BoxFit.scaleDown,
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(caption, style: type(wide ? 17 : 15, quiet, FontWeight.w600)),
                const SizedBox(height: 5),
                Text.rich(TextSpan(children: [
                  TextSpan(text: player.title, style: TextStyle(color: player.tint)),
                  TextSpan(text: ' $role'),
                ]), style: type(wide ? 42 : 35, snow, FontWeight.w900)),
              ]),
            ),
          ),
          const SizedBox(width: 6),
          SizedBox(
            width: wide ? 148 : 116,
            child: FittedBox(
              fit: BoxFit.contain,
              child: CustomPaint(
                size: const Size(132, 104),
                painter: _Symbol(player.tint, finished),
              ),
            ),
          ),
        ]),
      ),
    );
  }
}

class ScorePad extends StatelessWidget {
  const ScorePad({super.key, required this.player, required this.side,
    required this.points, required this.digits, required this.serving,
    required this.winner, required this.wide, required this.onTap});
  final Player player;
  final String side;
  final int points, digits;
  final bool serving, wide;
  final Player? winner;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final live = winner == null;
    final won = player == winner;
    final name = player.title;
    final role = live ? (serving ? ', 서브' : '') : (won ? ', 승리' : ', 패배');
    final portrait = FittedBox(
      child: CustomPaint(
        size: const Size(132, 112),
        painter: _Face(player, serving, won),
      ),
    );
    final label = FittedBox(
      fit: BoxFit.scaleDown,
      child: Text(name, style: type(wide ? 40 : 31, ink, FontWeight.w900)),
    );
    final curve = BorderRadius.circular(wide ? 32 : 26);
    return Semantics(
      container: true,
      excludeSemantics: true,
      label: '$side, $name, ${points}점$role',
      button: live,
      enabled: live ? true : null,
      hint: live ? '$name 1점 추가' : null,
      onTap: live ? onTap : null,
      child: Material(
        key: ValueKey(player),
        color: player.tint,
        borderRadius: curve,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          borderRadius: curve, excludeFromSemantics: true,
          onTap: live ? onTap : null,
          highlightColor: const Color(0x22000000),
          splashColor: const Color(0x50ffffff),
          focusColor: const Color(0x80ffffff),
          child: Padding(
            padding: EdgeInsets.fromLTRB(
              wide ? 16 : 11, wide ? 10 : 16, wide ? 16 : 11, wide ? 15 : 12,
            ),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              if (wide)
                Expanded(
                  flex: 27,
                  child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                    Flexible(child: portrait),
                    const SizedBox(width: 10),
                    Flexible(child: label),
                  ]),
                )
              else ...[
                Expanded(flex: 30, child: portrait),
                Expanded(flex: 12, child: label),
              ],
              Expanded(
                flex: wide ? 53 : 41,
                child: LayoutBuilder(builder: (context, box) {
                  final digitWidth = math.min(box.maxWidth / digits, box.maxHeight * .57);
                  final width = digitWidth * points.toString().length;
                  final height = math.min(box.maxHeight, box.maxWidth / (.425 * digits));
                  return Center(
                    child: SizedBox(
                      width: width, height: height,
                      child: FittedBox(
                        fit: BoxFit.fill,
                        child: Text('$points',
                          textScaler: TextScaler.noScaling,
                          style: const TextStyle(
                            color: ink, fontWeight: FontWeight.w900,
                            fontSize: 184, height: 1.04, letterSpacing: -5,
                          ),
                        ),
                      ),
                    ),
                  );
                }),
              ),
              Expanded(
                flex: wide ? 20 : 17,
                child: Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      color: live ? ink : const Color(0x16000000),
                      borderRadius: BorderRadius.circular(18),
                    ),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                      child: FittedBox(
                        fit: BoxFit.scaleDown,
                        child: Row(mainAxisSize: MainAxisSize.min, children: [
                          if (live || won)
                            Icon(live ? Icons.add_rounded : Icons.emoji_events_rounded,
                              color: live ? player.tint : ink,
                              size: live ? 34 : 27),
                          if (live || won) const SizedBox(width: 3),
                          Text(live ? '1점' : (won ? '승리' : '패배'),
                              style: type(wide ? 25 : 23, live ? player.tint : ink,
                                  FontWeight.w900)),
                        ]),
                      ),
                    ),
                  ),
                ),
              ),
            ]),
          ),
        ),
      ),
    );
  }
}

class _Notice extends StatelessWidget {
  const _Notice({required this.value, required this.urgent, required this.wide});
  final (IconData, String) value;
  final bool urgent, wide;

  @override
  Widget build(BuildContext context) {
    final color = urgent ? const Color(0xffffde78) : quiet;
    return Semantics(
      liveRegion: true,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 6),
        child: FittedBox(
          alignment: wide ? Alignment.centerLeft : Alignment.center,
          fit: BoxFit.scaleDown,
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            Icon(value.$1, size: wide ? 28 : 23, color: color),
            const SizedBox(width: 7),
            Text(value.$2, style: type(wide ? 20 : 16, color,
                urgent ? FontWeight.w800 : FontWeight.w600)),
          ]),
        ),
      ),
    );
  }
}

class _Undo extends StatelessWidget {
  const _Undo({required this.player, required this.onTap});
  final Player? player;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final color = player == null ? const Color(0xff9696a3) : snow;
    return OutlinedButton(
      style: OutlinedButton.styleFrom(
        side: const BorderSide(color: Color(0xff464650), width: 1.25),
        foregroundColor: snow,
        backgroundColor: const Color(0xff2b2b36),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 5),
      ),
      onPressed: onTap,
      child: FittedBox(
        fit: BoxFit.scaleDown,
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(Icons.undo_rounded, size: 25, color: color),
          const SizedBox(width: 9),
          Text(player == null ? '마지막 득점 취소' : '${player!.title} 득점 취소',
              style: type(18, color, FontWeight.w700)),
        ]),
      ),
    );
  }
}

abstract class _Sticker extends CustomPainter {
  Paint pen(Color color, double width) => Paint()
    ..color = color
    ..isAntiAlias = true
    ..style = PaintingStyle.stroke
    ..strokeCap = StrokeCap.round
    ..strokeJoin = StrokeJoin.round
    ..strokeWidth = width;

  void line(Canvas c, double x, double y, double x2, double y2, Color color,
      [double width = 3]) {
    c.drawLine(Offset(x, y), Offset(x2, y2), pen(color, width));
  }

  void dot(Canvas c, double x, double y, double r, Color color) =>
      c.drawCircle(Offset(x, y), r, Paint()..color = color);

  void shape(Canvas c, Path p, Color fill, [double width = 3.2]) {
    c.drawPath(p, Paint()..color = fill);
    if (width > 0) c.drawPath(p, pen(ink, width));
  }

  void spark(Canvas c, double x, double y, double r, Color color) {
    c.drawPath(Path()
      ..moveTo(x, y - r)..quadraticBezierTo(x + 1, y - 1, x + r * .82, y)
      ..quadraticBezierTo(x + 1, y + 1, x, y + r)
      ..quadraticBezierTo(x - 1, y + 1, x - r * .82, y)
      ..quadraticBezierTo(x - 1, y - 1, x, y - r)..close(),
      Paint()..color = color);
  }
}

class _Symbol extends _Sticker {
  _Symbol(this.tint, this.finished);
  final Color tint;
  final bool finished;

  @override
  void paint(Canvas c, Size size) {
    if (finished) {
      final handles = Path()
        ..moveTo(42, 26)..lineTo(23, 26)
        ..quadraticBezierTo(22, 54, 48, 55)
        ..moveTo(90, 26)..lineTo(109, 26)
        ..quadraticBezierTo(110, 54, 84, 55);
      c.drawPath(handles, pen(tint, 6));
      line(c, 66, 51, 66, 80, tint, 10);
      shape(c, Path()..moveTo(35, 19)..lineTo(97, 19)
        ..cubicTo(96, 48, 89, 67, 66, 67)
        ..cubicTo(43, 67, 36, 48, 35, 19)..close(), tint);
      line(c, 34, 19, 98, 19, snow, 6);
      line(c, 48, 83, 84, 83, tint, 8);
      line(c, 43, 92, 89, 92, snow, 5);
      spark(c, 66, 41, 14, ink);
      spark(c, 14, 64, 9, snow);
      spark(c, 117, 11, 8, tint);
      spark(c, 106, 74, 5, snow);
      return;
    }
    c.save();
    c.translate(80, 42);
    c.rotate(.65);
    final blade = Path()..addOval(const Rect.fromLTWH(-30, -35, 60, 67));
    c.drawPath(blade.shift(const Offset(3, 3)), Paint()..color = snow);
    shape(c, blade, tint, 2.6);
    c.drawPath(Path()..moveTo(-21, -10)..quadraticBezierTo(-18, -22, -8, -25),
      pen(const Color(0x88ffffff), 4.4));
    shape(c, Path()..moveTo(-12, 24)..lineTo(12, 24)
      ..lineTo(8, 39)..lineTo(10, 65)..quadraticBezierTo(1, 69, -10, 65)
      ..lineTo(-8, 39)..close(), const Color(0xffefab75), 2.6);
    line(c, -10, 27, 10, 27, ink, 3);
    line(c, 0, 32, 0, 63, const Color(0xff9e5236), 3.8);
    c.restore();
    dot(c, 27, 40, 11, snow);
    c.drawArc(const Rect.fromLTWH(19, 32, 16, 16), .23, 1.27, false,
      pen(const Color(0xffccc8d6), 2));
    line(c, 6, 56, 14, 50, quiet, 2.5);
    line(c, 11, 66, 26, 55, snow, 3.5);
    spark(c, 37, 14, 7, tint);
    spark(c, 105, 82, 9, snow);
    spark(c, 118, 66, 4, tint);
  }

  @override
  bool shouldRepaint(_Symbol old) => tint != old.tint || finished != old.finished;
}

class _Face extends _Sticker {
  _Face(this.player, this.serving, this.won);
  final Player player;
  final bool serving, won;

  @override
  void paint(Canvas c, Size size) {
    final fruit = player == Player.yuja;
    c.save();
    if (serving) c.translate(-8, 0);
    final path = fruit ? (Path()
      ..moveTo(64, 24)
      ..cubicTo(40, 18, 22, 39, 24, 64)
      ..cubicTo(24, 88, 45, 104, 67, 101)
      ..cubicTo(93, 103, 111, 84, 108, 60)
      ..cubicTo(106, 34, 88, 17, 64, 24)..close())
      : (Path()
      ..moveTo(66, 10)
      ..cubicTo(61, 22, 21, 31, 22, 68)
      ..cubicTo(23, 93, 42, 101, 66, 101)
      ..cubicTo(91, 101, 110, 92, 110, 67)
      ..cubicTo(110, 35, 79, 24, 66, 10)..close());
    c.save();
    c.clipPath(path);
    c.drawPaint(Paint()..color = (fruit ? const Color(0xffffac24) : const Color(0xffbd6e40)));
    if (fruit) {
      c.drawOval(const Rect.fromLTWH(21, 15, 82, 79),
        Paint()..color = const Color(0xffffe35a));
      for (final v in const [Offset(41, 82), Offset(48, 87), Offset(39, 90), Offset(89, 84)]) {
        dot(c, v.dx, v.dy, 1.6, const Color(0xffe78d12));
      }
    } else {
      c.drawOval(const Rect.fromLTWH(19, 6, 85, 84),
        Paint()..color = const Color(0xffda8c56));
      c.drawOval(const Rect.fromLTWH(18, 81, 97, 41),
        Paint()..color = const Color(0xffffd99c));
      for (final x in [45.0, 53.0, 62.0, 71.0, 80.0, 88.0]) {
        final y = 88.0 + (x - 66).abs() * .1;
        line(c, x, y, x + 1, y + 2.3, const Color(0xffd4945c), 2.2);
      }
    }
    shape(c, Path()
      ..moveTo(10, 44)..quadraticBezierTo(64, 29, 122, 44)
      ..lineTo(122, 58)..quadraticBezierTo(61, 43, 10, 58)
      ..close(), snow, 2.5);
    c.drawPath(Path()..moveTo(12, 51)..quadraticBezierTo(64, 36, 120, 51),
        pen(fruit ? const Color(0xff218564) : coral, 4));
    c.restore();
    c.drawPath(path, pen(ink, 3.5));

    if (fruit) {
      line(c, 65, 27, 69, 12, ink, 3.5);
      shape(c, Path()..moveTo(65, 23)..quadraticBezierTo(43, 26, 41, 8)
        ..quadraticBezierTo(62, 6, 65, 23)..close(),
        const Color(0xff54b866), 3);
    }
    for (final x in [49.0, 82.0]) {
      if (won) {
        c.drawPath(Path()..moveTo(x - 5, 64)..quadraticBezierTo(x, 54, x + 5, 64),
            pen(ink, 3.6));
      } else {
        line(c, x, 60, x, 66, ink, 5);
      }
    }
    for (final x in [39.0, 92.0]) {
      c.drawOval(Rect.fromCenter(center: Offset(x, 70), width: 12, height: 6.5),
          Paint()..color = (fruit ? const Color(0xffff7c49) : const Color(0xfff8ae89)));
    }
    c.drawPath(Path()..moveTo(59, 69)..quadraticBezierTo(65, won ? 81 : 77, 72, 69),
        pen(ink, 3.1));
    c.restore();

    if (serving) {
      c.save();
      c.translate(111, 69);
      c.rotate(.36);
      line(c, 0, 6, 0, 24, ink, 10);
      line(c, 0, 8, 0, 23, snow, 4);
      shape(c, Path()..addOval(const Rect.fromLTWH(-12, -16, 24, 29)), coral, 2.9);
      c.restore();
      dot(c, 111, 36, 7.7, ink);
      dot(c, 111, 36, 5.3, snow);
      line(c, 121, 45, 126, 43, ink, 2.3);
      line(c, 123, 51, 127, 52, ink, 2.3);
    } else {
      spark(c, 18, 34, 8, snow);
      spark(c, 112, 22, won ? 13 : 7, snow);
      if (won) {
        spark(c, 116, 89, 10, snow);
        spark(c, 11, 71, 6, snow);
      }
    }
  }

  @override
  bool shouldRepaint(_Face old) =>
      player != old.player || serving != old.serving || won != old.won;
}
