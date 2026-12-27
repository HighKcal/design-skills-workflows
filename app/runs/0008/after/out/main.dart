import 'dart:math' as math;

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
    scaffoldBackgroundColor: _paper,
    colorSchemeSeed: _blue,
  ),
  home: const _Scoreboard(),
);

const _paper = Color(0xfff7f8fa);
const _ink = Color(0xff131e34);
const _muted = Color(0xff516079);
const _blue = Color(0xff2249c8);
const _sun = Color(0xffffd043);
const _white = Color(0xffffffff);

enum _Player {
  yuja('유자', _sun, _ink),
  bamtol('밤톨', _blue, _white);

  const _Player(this.name, this.field, this.face);
  final String name;
  final Color field, face;

  _Player get other => this == yuja ? bamtol : yuja;
}

// A point belongs to a person. Ends and service follow from the score.
class _Game {
  const _Game.start() : yuja = 0, bamtol = 0, last = null, previous = null;

  _Game.after(_Game before, _Player scorer)
      : last = scorer,
        previous = before,
        yuja = before.yuja + (scorer == _Player.yuja ? 1 : 0),
        bamtol = before.bamtol + (scorer == _Player.bamtol ? 1 : 0);

  final int yuja, bamtol;
  final _Player? last;
  final _Game? previous;

  int score(_Player person) => person == _Player.yuja ? yuja : bamtol;
  int get high => math.max(yuja, bamtol);
  bool get switched => high >= 5;
  bool get justSwitched => switched && previous?.switched == false;
  _Player get left => switched ? _Player.bamtol : _Player.yuja;
  _Player get leading => yuja > bamtol ? _Player.yuja : _Player.bamtol;
  _Player? get winner => high >= 11 && (yuja - bamtol).abs() >= 2 ? leading : null;

  bool get extended => yuja >= 10 && bamtol >= 10;
  _Player get server {
    final total = yuja + bamtol;
    final turns = extended ? 10 + total - 20 : total ~/ 2;
    return turns.isEven ? _Player.bamtol : _Player.yuja;
  }

  (IconData, String) get signal {
    if (winner != null) {
      final who = winner == _Player.yuja ? '밤톨이' : '유자가';
      return (Icons.sports_tennis_rounded, '연습 공은 $who 주워요');
    }
    if (justSwitched) {
      return (Icons.swap_horiz_rounded, '왼쪽은 밤톨, 오른쪽은 유자');
    }
    if (!switched) return (Icons.swap_horiz_rounded, '5점에서 한 번 자리 교대');
    if (extended && yuja == bamtol) {
      return (Icons.bolt_rounded, '듀스  ·  두 점 차로 승리');
    }
    if (high >= 10) return (Icons.flag_rounded, '${leading.name} 매치 포인트');
    return (Icons.sync_rounded, '2점마다 서브 교대');
  }
}

class _Scoreboard extends StatefulWidget {
  const _Scoreboard();
  @override
  State<_Scoreboard> createState() => _ScoreboardState();
}

class _ScoreboardState extends State<_Scoreboard> {
  _Game game = const _Game.start();
  final resultFocus = FocusNode(skipTraversal: true);

  @override
  void dispose() {
    resultFocus.dispose();
    super.dispose();
  }

  void point(bool left) {
    if (game.winner != null) return;
    final player = left ? game.left : game.left.other;
    final updated = _Game.after(game, player);
    // Keep a repeated activation from reaching Undo as the courts close.
    if (updated.winner != null) resultFocus.requestFocus();
    setState(() => game = updated);
  }

  void undo() {
    final previous = game.previous;
    if (previous != null) setState(() => game = previous);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: LayoutBuilder(builder: (context, box) {
        final wide = box.maxWidth >= 650;
        final short = box.maxHeight < 570;
        final pad = wide ? 24.0 : 14.0;
        final gap = wide ? 16.0 : 10.0;
        final head = short ? 60.0 : wide ? 92.0 : 86.0;
        final undoHeight = short ? 50.0 : 62.0;
        final bottom = short ? 8.0 : wide ? 20.0 : 18.0;

        Widget court(bool left) => Expanded(
          child: _Court(
            game: game,
            left: left,
            wide: wide,
            onTap: game.winner == null ? () => point(left) : null,
          ),
        );

        final rollback = SizedBox(
          height: undoHeight,
          width: wide ? 284 : double.infinity,
          child: _Undo(last: game.last, onTap: game.last == null ? null : undo),
        );

        return Padding(
          padding: EdgeInsets.fromLTRB(pad, 0, pad, bottom),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            SizedBox(height: head, child: Focus(
              focusNode: resultFocus,
              skipTraversal: true,
              includeSemantics: false,
              child: _Callout(game: game, wide: wide),
            )),
            Expanded(child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [court(true), SizedBox(width: gap), court(false)],
            )),
            if (wide) ...[
              SizedBox(height: bottom),
              Row(children: [
                Expanded(child: Align(
                  alignment: Alignment.centerLeft,
                  child: _Signal(game: game),
                )),
                const SizedBox(width: 20),
                rollback,
              ]),
            ] else ...[
              SizedBox(height: short ? 40 : 62, child: Center(child: _Signal(game: game))),
              rollback,
            ],
          ]),
        );
      }),
    ),
  );
}

Text _words(String text, double size, Color color, {
  FontWeight weight = FontWeight.w800,
  TextScaler? scaler,
}) =>
    Text(text, textScaler: scaler, maxLines: 1, softWrap: false, style: TextStyle(
      fontSize: size, fontWeight: weight, color: color, height: 1.22,
      letterSpacing: -size * .025,
    ));

class _Callout extends StatelessWidget {
  const _Callout({required this.game, required this.wide});
  final _Game game;
  final bool wide;

  @override
  Widget build(BuildContext context) {
    final winner = game.winner;
    final serving = game.server;
    final call = winner == null ? '${serving.name} 서브' : '${winner.name} 승리';
    final format = winner != null
        ? '경기 종료'
        : game.justSwitched
            ? '자리 교대'
            : game.extended ? '1점마다 서브 교대' : '단식  ·  11점제';

    return Semantics(
      container: true,
      liveRegion: true,
      label: winner == null ? '다음 서브 ${serving.name}, $format' : '$format, $call',
      child: ExcludeSemantics(child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 4),
        child: Row(children: [
          Expanded(flex: 13, child: Align(
            alignment: Alignment.centerLeft,
            child: FittedBox(fit: BoxFit.scaleDown, child: Row(children: [
              if (winner == null)
                CustomPaint(size: Size.square(wide ? 50 : 41), painter: _Racket(serving))
              else
                Icon(Icons.emoji_events_rounded, size: wide ? 50 : 41, color: _ink),
              SizedBox(width: wide ? 12 : 8),
              _words(call, wide ? 34 : 28, _ink, weight: FontWeight.w900),
            ])),
          )),
          const SizedBox(width: 8),
          Expanded(flex: 9, child: Align(
            alignment: Alignment.centerRight,
            child: FittedBox(fit: BoxFit.scaleDown, child:
              _words(format, wide ? 19 : 16, game.justSwitched ? _blue : _muted,
                weight: game.justSwitched ? FontWeight.w900 : FontWeight.w700)),
          )),
        ]),
      )),
    );
  }
}

class _Signal extends StatelessWidget {
  const _Signal({required this.game});
  final _Game game;

  @override
  Widget build(BuildContext context) {
    final (icon, label) = game.signal;
    final tone = game.justSwitched || game.high >= 10 ? _ink : _muted;
    return FittedBox(fit: BoxFit.scaleDown, child: Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, color: tone, size: 23),
        const SizedBox(width: 6),
        _words(label, 16, tone, weight: FontWeight.w700),
      ],
    ));
  }
}

class _Undo extends StatelessWidget {
  const _Undo({required this.last, required this.onTap});
  final _Player? last;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final fg = last == null ? const Color(0xff798395) : _ink;
    final label = last == null ? '마지막 1점 취소' : '${last!.name} 1점 취소';
    return OutlinedButton(
      onPressed: onTap,
      style: OutlinedButton.styleFrom(
        foregroundColor: fg,
        backgroundColor: _white,
        disabledBackgroundColor: const Color(0xffeef0f4),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18)),
        side: BorderSide(color: last == null ? const Color(0xffdde1e9) : const Color(0xffbdc6d5)),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 8),
        animationDuration: Duration.zero,
      ),
      child: FittedBox(fit: BoxFit.scaleDown, child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(Icons.undo_rounded, color: fg, size: 25),
        const SizedBox(width: 8),
        _words(label, 18, fg),
      ])),
    );
  }
}

class _Court extends StatelessWidget {
  const _Court({
    required this.game,
    required this.left,
    required this.wide,
    required this.onTap,
  });

  final _Game game;
  final bool left, wide;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final player = left ? game.left : game.left.other;
    final score = game.score(player);
    final winner = game.winner;
    final serving = winner == null && game.server == player;
    final side = left ? '왼쪽' : '오른쪽';
    final state = winner == player ? ', 승리' : serving ? ', 다음 서브' : '';
    final radius = BorderRadius.circular(wide ? 32 : 25);
    final color = player.face;

    return Semantics(
      container: true,
      button: onTap != null,
      enabled: onTap == null ? null : true,
      label: '$side ${player.name}, $score점$state',
      hint: onTap == null ? null : '${player.name} 1점 추가',
      child: Material(
        color: player.field,
        animationDuration: Duration.zero,
        borderRadius: radius,
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: onTap,
          canRequestFocus: onTap != null,
          splashFactory: NoSplash.splashFactory,
          highlightColor: color.withAlpha(39),
          focusColor: color.withAlpha(18),
          child: ExcludeSemantics(child: LayoutBuilder(
            builder: (context, box) {
              final focused = onTap != null && Focus.maybeOf(context)?.hasPrimaryFocus == true;
              // Set a common display size from the longer score, even at large text scales.
              final digits = game.high.toString().length;
              final size = math.min(box.maxHeight * .39, (box.maxWidth - 20) / (.58 * digits));
              final picture = wide ? 72.0 : 62.0;
              final face = CustomPaint(
                size: Size.square(picture),
                painter: _PlayerMark(player, serving),
              );
              final name = _words(player.name, wide ? 38 : 32, color, weight: FontWeight.w900);

              final panel = Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Expanded(flex: 34, child: Center(child: Padding(
                  padding: const EdgeInsets.fromLTRB(10, 14, 10, 0),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: wide
                        ? Row(mainAxisSize: MainAxisSize.min, children: [face, const SizedBox(width: 12), name])
                        : Column(mainAxisSize: MainAxisSize.min, children: [face, const SizedBox(height: 6), name]),
                  ),
                ))),
                Expanded(flex: 39, child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 6),
                  child: FittedBox(fit: BoxFit.scaleDown,
                    child: _words('$score', size, color,
                      weight: FontWeight.w900, scaler: TextScaler.noScaling)),
                )),
                Expanded(flex: 27, child: Center(child: Padding(
                  padding: const EdgeInsets.fromLTRB(14, 8, 14, 18),
                  child: FittedBox(fit: BoxFit.scaleDown, child:
                    winner == null
                      ? Container(
                          alignment: Alignment.center,
                          width: wide ? 156 : 110,
                          height: wide ? 72 : 66,
                          decoration: BoxDecoration(
                            color: color,
                            borderRadius: BorderRadius.circular(42),
                          ),
                          child: FittedBox(fit: BoxFit.scaleDown,
                            child: _words('+1', 32, player.field, weight: FontWeight.w900)),
                        )
                      : winner == player
                          ? Row(mainAxisSize: MainAxisSize.min, children: [
                              Icon(Icons.emoji_events_rounded, color: color, size: 32),
                              const SizedBox(width: 5),
                              _words('승리', 26, color),
                            ])
                          : const SizedBox.shrink(),
                  ),
                ))),
              ]);
              return DecoratedBox(
                position: DecorationPosition.foreground,
                decoration: BoxDecoration(
                  borderRadius: radius,
                  border: focused ? Border.all(color: color, width: 4) : null,
                ),
                child: panel,
              );
            },
          )),
        ),
      ),
    );
  }
}

class _Racket extends CustomPainter {
  const _Racket(this.server);
  final _Player server;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 48);
    final paint = Paint()..color = _ink;
    canvas.save();
    canvas.translate(21, 21);
    canvas.rotate(.72);
    canvas.drawRRect(RRect.fromLTRBR(-4, 8, 4, 28, const Radius.circular(2)), paint);
    canvas.drawOval(const Rect.fromLTWH(-14, -17, 28, 32), paint);
    paint.color = server.field;
    canvas.drawOval(const Rect.fromLTWH(-11.5, -14.5, 23, 26.5), paint);
    paint.color = _ink;
    canvas.drawRect(const Rect.fromLTWH(-9.5, 8, 19, 3), paint);
    canvas.restore();

    paint.color = _ink;
    canvas.drawCircle(const Offset(40, 29), 5.9, paint);
    paint.color = server.other.field;
    canvas.drawCircle(const Offset(40, 29), 3.7, paint);
    paint..color = _ink..strokeCap = StrokeCap.round..strokeWidth = 2.2;
    canvas.drawLine(const Offset(4, 9), const Offset(8, 12), paint);
    canvas.drawLine(const Offset(10, 3), const Offset(13, 7), paint);
  }

  @override
  bool shouldRepaint(_Racket oldDelegate) => oldDelegate.server != server;
}

class _PlayerMark extends CustomPainter {
  const _PlayerMark(this.player, this.serving);
  final _Player player;
  final bool serving;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 72);
    final fill = Paint();
    final edge = Paint()
      ..color = _ink
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..strokeWidth = 3;
    void shape(Path p, Color color) {
      canvas.drawPath(p, fill..color = color);
      canvas.drawPath(p, edge);
    }

    if (player == _Player.yuja) {
      shape(Path()
        ..moveTo(35, 18)
        ..quadraticBezierTo(29, 5, 15, 6)
        ..quadraticBezierTo(17, 19, 35, 18)
        ..close(), const Color(0xff44ac6e));
      canvas.drawLine(const Offset(35, 22), const Offset(39, 10), edge);
      shape(Path()
        ..moveTo(36, 21)
        ..cubicTo(14, 15, 2, 34, 9, 51)
        ..cubicTo(16, 71, 57, 71, 63, 51)
        ..cubicTo(70, 34, 58, 15, 36, 21)
        ..close(), const Color(0xffff9e24));
      fill.color = const Color(0xffffe278);
      canvas.drawOval(const Rect.fromLTWH(17, 27, 7.5, 4.2), fill);
      canvas.drawCircle(const Offset(28, 27), 1.7, fill);
    } else {
      final nut = Path()
        ..moveTo(36, 6)
        ..cubicTo(34, 15, 8, 20, 7, 42)
        ..cubicTo(6, 56, 17, 65, 36, 65)
        ..cubicTo(55, 65, 66, 56, 65, 42)
        ..cubicTo(64, 20, 40, 16, 36, 6)
        ..close();
      shape(nut, const Color(0xffb95a31));
      canvas.save();
      canvas.clipPath(nut);
      canvas.drawOval(const Rect.fromLTWH(4, 29, 64, 46), fill..color = const Color(0xffffd6a2));
      canvas.restore();
      canvas.drawPath(nut, edge);
      edge..color = const Color(0xffffbd81)..strokeWidth = 2.8;
      canvas.drawLine(const Offset(25, 24), const Offset(29, 21), edge);
      edge.color = _ink;
    }

    fill.color = _ink;
    for (final x in [24.0, 48.0]) {
      canvas.drawOval(Rect.fromCenter(center: Offset(x, 42), width: 4.6, height: 7), fill);
    }
    edge.strokeWidth = 2.5;
    canvas.drawPath(Path()..moveTo(32, 46)..quadraticBezierTo(36, 51, 40, 46), edge);
    fill.color = const Color(0xfff47956);
    for (final x in [19.0, 53.0]) {
      canvas.drawOval(Rect.fromCenter(center: Offset(x, 49), width: 8, height: 4), fill);
    }

    if (serving) {
      canvas.drawCircle(const Offset(63, 11), 7, fill..color = _white);
      canvas.drawCircle(const Offset(63, 11), 7, edge);
      edge..color = player.face..strokeWidth = 2.3;
      canvas.drawLine(const Offset(49, 5), const Offset(52, 7), edge);
      canvas.drawLine(const Offset(48, 13), const Offset(51, 13), edge);
    }
  }

  @override
  bool shouldRepaint(_PlayerMark oldDelegate) =>
      oldDelegate.player != player || oldDelegate.serving != serving;
}
