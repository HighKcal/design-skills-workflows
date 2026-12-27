import 'dart:math' as math;

import 'package:flutter/foundation.dart' show defaultTargetPlatform, kIsWeb;
import 'package:flutter/semantics.dart';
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

const _paper = Color(0xfffaf9f5);
const _ink = Color(0xff11213c);
const _muted = Color(0xff516079);
const _blue = Color(0xff244ed2);
const _sun = Color(0xffffd03b);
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
  _Player get left => switched ? _Player.bamtol : _Player.yuja;
  _Player get leading => yuja > bamtol ? _Player.yuja : _Player.bamtol;
  _Player? get winner => high >= 11 && (yuja - bamtol).abs() >= 2 ? leading : null;

  bool get extended => yuja >= 10 && bamtol >= 10;
  _Player get server {
    final total = yuja + bamtol;
    final turns = extended ? 10 + (total - 20) : total ~/ 2;
    return turns.isEven ? _Player.bamtol : _Player.yuja;
  }
}

// The tested Linux bridge exposes label changes without announcing live
// regions. Keep platform announcements on mobile, including Android.
bool _notifyLinux(BuildContext context) =>
    !kIsWeb && defaultTargetPlatform == TargetPlatform.linux &&
    MediaQuery.supportsAnnounceOf(context);

// Two snapshots describe one real action, including an undo. Rendering an
// earlier score again must never replay its original change of ends.
class _Change {
  const _Change(this.before, this.after, this.player);
  final _Game before, after;
  final _Player player;

  int get from => before.score(player);
  int get to => after.score(player);
  bool get cancelled => to < from;
  String? get swap => before.switched == after.switched
      ? null
      : after.switched ? '지금 자리를 바꿔 주세요' : '처음 자리로 돌아가 주세요';
  String get action => cancelled ? '1점 취소됨' : '득점';
  String get call {
    final left = after.left;
    final right = left.other;
    final winner = after.winner;
    return [
      '${player.name} $action',
      if (swap != null) swap!,
      if (before.winner != null) '경기 재개',
      '왼쪽 ${left.name} ${after.score(left)}점, 오른쪽 ${right.name} ${after.score(right)}점',
      if (winner == null) '${after.server.name} 서브'
      else '${winner.name} 승리, ${winner.other.name} 공 줍기',
    ].join('. ');
  }

  String get spoken => '${player.name} $action, $from점에서 $to점으로'
      '${swap == null ? '' : ', $swap'}';
}

class _Scoreboard extends StatefulWidget {
  const _Scoreboard();
  @override
  State<_Scoreboard> createState() => _ScoreboardState();
}

class _ScoreboardState extends State<_Scoreboard> {
  _Game game = const _Game.start();
  _Change? change;
  final resultFocus = FocusNode(skipTraversal: true);
  final leftFocus = FocusNode();
  final rightFocus = FocusNode();
  final undoFocus = FocusNode();

  @override
  void dispose() {
    leftFocus.dispose();
    rightFocus.dispose();
    undoFocus.dispose();
    resultFocus.dispose();
    super.dispose();
  }

  void apply(_Game next, _Player player) {
    if (next.winner != null) resultFocus.requestFocus();
    final edit = _Change(game, next, player);
    setState(() {
      change = edit;
      game = next;
    });
    if (_notifyLinux(context) && SemanticsBinding.instance.semanticsEnabled) {
      SemanticsService.sendAnnouncement(View.of(context), edit.call, Directionality.of(context));
    }
  }

  void point(bool left) {
    if (game.winner != null) return;
    final player = left ? game.left : game.left.other;
    apply(_Game.after(game, player), player);
  }

  void undo() {
    if (game.previous != null) apply(game.previous!, game.last!);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: LayoutBuilder(builder: (context, box) {
        final wide = box.maxWidth >= 650;
        final short = box.maxHeight < 575;
        final scale = _typeScale(context);
        final pad = wide ? 24.0 : 14.0;
        final gap = wide ? 16.0 : 10.0;
        final bottom = short ? 8.0 : wide ? 20.0 : 16.0;
        final head = short ? 78.0 : wide ? 92.0 : 84.0;
        final compact = !wide && (scale > 1.2 || box.maxWidth < 340);
        final strip = compact ? 94.0 : short ? 54.0 : 72.0;
        final keyHeight = wide && scale > 1.2 ? 82.0 : short ? 56.0 : 64.0;

        // A pending press no longer refers to the same scoring decision after a
        // second input or a fold. Keep the semantic containers and focus nodes.
        final turn = ValueKey((game, box.biggest, MediaQuery.viewPaddingOf(context), strip, keyHeight));

        Widget court(bool left) => Expanded(
          child: _Court(
            game: game,
            gesture: turn,
            left: left,
            focusNode: left ? leftFocus : rightFocus,
            wide: wide,
            onTap: game.winner == null ? () => point(left) : null,
          ),
        );

        final event = _Record(change: change, wide: wide);
        final rollback = SizedBox(
          height: keyHeight,
          width: wide ? math.min(352, box.maxWidth * .42) : double.infinity,
          child: Semantics(container: true, child: _Undo(
            key: turn, game: game, focus: undoFocus, onTap: game.last == null ? null : undo,
          )),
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
                Expanded(child: SizedBox(height: keyHeight, child: event)),
                const SizedBox(width: 20),
                rollback,
              ]),
            ] else ...[
              SizedBox(height: strip, child: event),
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
}) => Text(text, textScaler: scaler, maxLines: 1, softWrap: false,
  style: TextStyle(
    fontSize: size, fontWeight: weight, color: color, height: 1.2,
    letterSpacing: -size * .025,
  ));

double _typeScale(BuildContext context) =>
    MediaQuery.textScalerOf(context).scale(16) / 16;

Widget _fit(Widget child, {Alignment align = Alignment.center}) => FittedBox(
  fit: BoxFit.scaleDown, alignment: align, child: child,
);

class _Callout extends StatelessWidget {
  const _Callout({required this.game, required this.wide});
  final _Game game;
  final bool wide;

  @override
  Widget build(BuildContext context) {
    final winner = game.winner;
    final hero = winner ?? game.server;
    final call = '${hero.name} ${winner == null ? '서브' : '승리'}';
    final caption = winner != null
        ? '경기 종료'
        : game.high < 10
            ? '단식 · 11점제'
            : game.yuja == game.bamtol ? '듀스' : '${game.leading.name} 매치 포인트';
    final rule = '${game.extended ? 1 : 2}점마다 서브 교대';
    final scale = _typeScale(context);
    final graphic = (wide ? 58.0 : 46.0) * math.pow(scale, .74);
    return Semantics(
      container: true,
      liveRegion: !_notifyLinux(context),
      label: winner == null
          ? '다음 서브 ${hero.name}, $caption, $rule'
          : '$call, $caption',
      child: ExcludeSemantics(child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 9),
        child: Row(children: [
          Expanded(flex: 56, child: _fit(
            Row(mainAxisSize: MainAxisSize.min, children: [
              CustomPaint(size: Size.square(graphic),
                painter: _Emblem(hero, winner != null)),
              SizedBox(width: (wide ? 14 : 8) * scale),
              _words(call, wide ? 38 : 29, _ink, weight: FontWeight.w900),
            ]), align: Alignment.centerLeft,
          )),
          const SizedBox(width: 8),
          Expanded(flex: 44, child: _fit(Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.end,
            children: [
              _words(caption, wide ? 21 : 16, _ink),
              if (winner == null) ...[
                SizedBox(height: 4 * scale),
                _words(rule, wide ? 18 : 14, _muted, weight: FontWeight.w700),
              ],
            ],
          ), align: Alignment.centerRight)),
        ]),
      )),
    );
  }
}

class _Record extends StatelessWidget {
  const _Record({required this.change, required this.wide});
  final _Change? change;
  final bool wide;

  @override
  Widget build(BuildContext context) {
    final edit = change;
    final align = wide ? Alignment.centerLeft : Alignment.center;
    final size = wide ? 20.0 : 17.0;
    final scale = _typeScale(context);
    final icon = scale * size;

    Widget swap(String label, Color ink) => Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(Icons.swap_horiz_rounded, size: icon * 1.4, color: ink),
        SizedBox(width: 4 * scale),
        _words(label, size, ink),
      ],
    );

    if (edit == null) {
      const start = '먼저 5점을 따면 자리 교대';
      return Semantics(
        container: true, liveRegion: !_notifyLinux(context), label: start,
        child: ExcludeSemantics(child: _fit(swap(start, _muted), align: align)),
      );
    }
    final player = edit.player;
    final result = Row(mainAxisSize: MainAxisSize.min, children: [
      CustomPaint(
        size: Size.square((wide ? 39 : 32) * scale),
        painter: _Portrait(player),
      ),
      SizedBox(width: 6 * scale),
      _words('${player.name} ${edit.action}', size, _ink),
      SizedBox(width: 10 * scale),
      Container(
        decoration: BoxDecoration(
          color: player.field, borderRadius: BorderRadius.circular(10 * scale)),
        padding: EdgeInsets.symmetric(horizontal: 9 * scale, vertical: 4 * scale),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          _words('${edit.from}', size + 1, player.face),
          Padding(padding: EdgeInsets.symmetric(horizontal: 3 * scale),
            child: Icon(Icons.arrow_forward_rounded, size: icon, color: player.face)),
          _words('${edit.to}', size + 1, player.face, weight: FontWeight.w900),
        ]),
      ),
    ]);
    final move = edit.swap;
    Widget row = result;
    if (move != null) {
      final ends = swap(move, _ink);
      row = !wide || scale > 1.2
          ? Column(mainAxisSize: MainAxisSize.min, children: [
              result, SizedBox(height: 3 * scale), ends,
            ])
          : Row(mainAxisSize: MainAxisSize.min, children: [
              result,
              Container(width: 1.5 * scale, height: 20 * scale,
                color: const Color(0xffccd1dc),
                margin: EdgeInsets.symmetric(horizontal: (wide ? 20 : 11) * scale)),
              ends,
            ]);
    }
    return Semantics(
      container: true, liveRegion: !_notifyLinux(context), label: edit.spoken,
      child: ExcludeSemantics(child: Padding(
        padding: EdgeInsets.symmetric(vertical: wide || move != null ? 4 : 8),
        child: _fit(row, align: align),
      )),
    );
  }
}

class _Undo extends StatelessWidget {
  const _Undo({super.key, required this.game, required this.focus, required this.onTap});
  final FocusNode focus;
  final _Game game;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final last = game.last;
    final scale = _typeScale(context);
    final fg = last == null ? const Color(0xff697486) : _ink;
    final label = last == null
        ? '마지막 득점 취소'
        : game.score(last) == 1
            ? '${last.name} 첫 득점 취소'
            : '${last.name} ${game.score(last)}번째 득점 취소';
    // The same action can change ends or reopen the match. Name that consequence
    // inside the button so it cannot be mistaken for the last result.
    final previous = game.previous;
    final consequence = previous == null ? null
        : previous.left != game.left
            ? '취소하면 왼쪽 ${previous.left.name} · 오른쪽 ${previous.left.other.name}'
            : game.winner != null
                ? '취소하면 경기 재개 · ${previous.server.name} 서브'
                : null;
    return OutlinedButton(
      focusNode: focus,
      onPressed: onTap,
      style: OutlinedButton.styleFrom(
        foregroundColor: fg,
        backgroundColor: _white,
        disabledBackgroundColor: const Color(0xffeceef2),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        side: BorderSide(width: 1.5,
          color: last == null ? const Color(0xffdfe2e8) : const Color(0xffaab3c2)),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 8),
        animationDuration: Duration.zero,
      ),
      child: Semantics(
        label: consequence == null ? label : '$label. $consequence',
        excludeSemantics: true,
        child: _fit(Column(mainAxisSize: MainAxisSize.min, children: [
          Row(mainAxisSize: MainAxisSize.min, children: [
            Icon(Icons.undo_rounded, color: fg, size: (consequence == null ? 25 : 21) * scale),
            SizedBox(width: 9 * scale),
            _words(label, 18, fg),
          ]),
          if (consequence != null) ...[
            SizedBox(height: 3 * scale),
            _words(consequence, 14, _muted, weight: FontWeight.w700),
          ],
        ])),
      ),
    );
  }
}

class _Court extends StatelessWidget {
  const _Court({
    required this.game,
    required this.gesture,
    required this.left,
    required this.focusNode,
    required this.wide,
    required this.onTap,
  });
  final _Game game;
  final Key gesture;
  final bool left, wide;
  final FocusNode focusNode;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final player = left ? game.left : game.left.other;
    final score = game.score(player);
    final winner = game.winner;
    final serving = winner == null && game.server == player;
    final side = left ? '왼쪽' : '오른쪽';
    final state = winner == player
        ? ', 승리'
        : winner != null ? ', 공 줍기' : serving ? ', 다음 서브' : '';
    final radius = BorderRadius.circular(wide ? 32 : 26);
    final color = player.face;
    final scale = _typeScale(context);
    final arrows = wide || scale <= 1.15;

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
          key: gesture,
          onTap: onTap,
          focusNode: focusNode,
          canRequestFocus: onTap != null,
          splashFactory: NoSplash.splashFactory,
          highlightColor: color.withAlpha(32),
          focusColor: color.withAlpha(18),
          child: ExcludeSemantics(child: LayoutBuilder(
            builder: (context, box) {
              final focused = onTap != null && Focus.maybeOf(context)?.hasPrimaryFocus == true;
              final digits = game.high.toString().length;
              final size = math.min(box.maxHeight * .41, (box.maxWidth - 16) / (.58 * digits));
              final inset = wide ? 22.0 : 14.0;
              final arrowSize = scale * (wide ? 24 : 18);
              final direction = Row(mainAxisSize: MainAxisSize.min, children: [
                if (left && arrows) Icon(Icons.arrow_back_rounded, size: arrowSize, color: color),
                if (left && arrows) SizedBox(width: 3 * scale),
                _words(side, wide ? 21 : 16, color),
                if (!left && arrows) SizedBox(width: 3 * scale),
                if (!left && arrows) Icon(Icons.arrow_forward_rounded, size: arrowSize, color: color),
              ]);
              final label = !serving ? const SizedBox.shrink() : Container(
                decoration: BoxDecoration(
                  color: color, borderRadius: BorderRadius.circular(30)),
                padding: EdgeInsets.symmetric(horizontal: (wide ? 18 : 11) * scale, vertical: 6 * scale),
                child: _words('서브', wide ? 21 : 16, player.field,
                  weight: FontWeight.w900),
              );
              final pose = CustomPaint(
                size: Size(wide ? 146 : 139, wide ? 116 : 111),
                painter: _Pose(player, left, serving, winner == player),
              );
              final name = _words(player.name, wide ? 42 : 31, color, weight: FontWeight.w900);

              // Taller feedback at large text sizes must not make the score smaller.
              final bonus = scale <= 1.2 ? 0 : wide ? 4 : 3;
              final panel = Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Expanded(flex: 12, child: Padding(
                  padding: EdgeInsets.fromLTRB(inset, 9, inset, 2),
                  child: Row(children: [
                    Expanded(child: _fit(left ? direction : label, align: Alignment.centerLeft)),
                    SizedBox(width: arrows ? 4 : 9),
                    Expanded(child: _fit(left ? label : direction, align: Alignment.centerRight)),
                  ]),
                )),
                Expanded(flex: (wide ? 28 : 32) - bonus, child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 5),
                  child: _fit(wide
                    ? Row(mainAxisSize: MainAxisSize.min, children: [
                        pose, const SizedBox(width: 12), name,
                      ])
                    : Column(mainAxisSize: MainAxisSize.min, children: [
                        pose, const SizedBox(height: 4), name,
                      ])),
                )),
                Expanded(flex: (wide ? 38 : 35) + bonus, child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 5),
                  child: _fit(_words('$score', size, color,
                    weight: FontWeight.w900, scaler: TextScaler.noScaling)),
                )),
                Expanded(flex: wide ? 22 : 21, child: Padding(
                  padding: EdgeInsets.fromLTRB(inset, 6, inset, 16),
                  child: _fit(winner == null
                    ? Container(
                        alignment: Alignment.center,
                        width: wide ? 176 : 120,
                        height: wide ? 68 : 64,
                        decoration: BoxDecoration(
                          color: color, borderRadius: BorderRadius.circular(42),
                        ),
                        child: _fit(_words('+1', 33, player.field, weight: FontWeight.w900)),
                      )
                    : Row(mainAxisSize: MainAxisSize.min, children: [
                        CustomPaint(
                          size: Size.square((wide ? 46 : 38) * scale),
                          painter: _Emblem(player, winner == player, basket: winner != player),
                        ),
                        SizedBox(width: 5 * scale),
                        _words(winner == player ? '승리' : '공 줍기', wide ? 24 : 21, color),
                      ])),
                )),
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

// Small screen-printed illustrations use the same face, grip and ball in the
// court, the service call and the record of the last action.
class _Drawing {
  _Drawing(this.c);
  final Canvas c;
  final fill = Paint();
  final stroke = Paint()
    ..style = PaintingStyle.stroke
    ..strokeCap = StrokeCap.round
    ..strokeJoin = StrokeJoin.round;

  void path(Path shape, Color color, [double edge = 2.8]) {
    c.drawPath(shape, fill..color = color);
    if (edge > 0) c.drawPath(shape, stroke..color = _ink..strokeWidth = edge);
  }

  void oval(double x, double y, double w, double h, Color color, [double edge = 0]) {
    path(Path()..addOval(Rect.fromCenter(center: Offset(x,y), width: w, height: h)),
      color, edge);
  }

  void line(double x, double y, double endX, double endY, Color color, double width) {
    c.drawLine(Offset(x, y), Offset(endX, endY), stroke..color = color..strokeWidth = width);
  }

  void face(_Player player, {bool happy = false}) {
    if (player == _Player.yuja) {
      path(Path()
        ..moveTo(35, 18)
        ..quadraticBezierTo(29, 4, 14, 5)
        ..quadraticBezierTo(16, 20, 35, 18)
        ..close(), const Color(0xff48bd76));
      line(35, 22, 39, 10, _ink, 3);
      final fruit = Path()
        ..moveTo(36, 21)
        ..cubicTo(14, 15, 2, 34, 9, 51)
        ..cubicTo(16, 71, 57, 71, 63, 51)
        ..cubicTo(70, 34, 58, 15, 36, 21)
        ..close();
      path(fruit, const Color(0xffff8d27));
      c.save();
      c.clipPath(fruit);
      oval(34, 36, 60, 48, const Color(0xffffae24));
      c.restore();
      c.drawPath(fruit, stroke..color = _ink..strokeWidth = 2.8);
      oval(20, 29, 7, 4, const Color(0xffffe893));
      oval(28, 27, 3.5, 3.5, const Color(0xffffe893));
    } else {
      final nut = Path()
        ..moveTo(36, 6)
        ..cubicTo(34, 15, 8, 20, 7, 42)
        ..cubicTo(6, 56, 17, 65, 36, 65)
        ..cubicTo(55, 65, 66, 56, 65, 42)
        ..cubicTo(64, 20, 40, 16, 36, 6)
        ..close();
      path(nut, const Color(0xffb25532));
      c.save();
      c.clipPath(nut);
      oval(36, 52, 64, 46, const Color(0xffffc383));
      oval(35, 45, 61, 32, const Color(0xffffd8a6));
      c.restore();
      c.drawPath(nut, stroke..color = _ink..strokeWidth = 2.8);
      line(24, 24, 29, 21, const Color(0xffffbd81), 2.8);
    }
    for (final x in [25.0, 49.0]) {
      if (happy) {
        c.drawPath(Path()..moveTo(x - 4, 43)..quadraticBezierTo(x, 35, x + 4, 43),
          stroke..color = _ink..strokeWidth = 2.8);
      } else {
        oval(x, 42, 4.9, 7.3, _ink);
        oval(x + .8, 40.8, 1.4, 1.4, _white);
      }
      oval(x + (x < 36 ? -4 : 4), 49, 8.5, 4.5, const Color(0xffff7756));
    }
    if (happy) {
      path(Path()..moveTo(32, 46)..lineTo(42, 46)
        ..cubicTo(42, 55, 32, 55, 32, 46)..close(), const Color(0xffef6656), 2);
    } else {
      c.drawPath(Path()..moveTo(33, 46)..quadraticBezierTo(37, 51, 41, 46),
        stroke..color = _ink..strokeWidth = 2.5);
    }
  }

  void bat(Color rubber) {
    path(Path()..addRRect(RRect.fromLTRBR(-4.3, 10, 4.3, 34, const Radius.circular(2))),
      const Color(0xffffcf87), 3.2);
    final blade = Path()
      ..moveTo(-8, 15)
      ..cubicTo(-21, 9, -20, -19, 0, -19)
      ..cubicTo(20, -19, 21, 9, 8, 15)
      ..close();
    path(blade, rubber, 3.2);
    line(-8, 15, 8, 15, _ink, 3.2);
    c.drawArc(const Rect.fromLTWH(-11,-13,22,23), 3.4, .7, false,
      stroke..color = _white.withAlpha(185)..strokeWidth = 2.8);
  }

  void sparkle(double x, double y, Color color) {
    path(Path()..moveTo(x, y - 8)..lineTo(x + 2.5, y - 2.5)
      ..lineTo(x + 7.5, y)..lineTo(x + 2.5, y + 2.5)
      ..lineTo(x, y + 8)..lineTo(x - 2.5, y + 2.5)
      ..lineTo(x - 7.5, y)..lineTo(x - 2.5, y - 2.5)..close(), color, 0);
  }
}

class _Portrait extends CustomPainter {
  const _Portrait(this.player);
  final _Player player;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 72);
    _Drawing(canvas).face(player);
  }

  @override
  bool shouldRepaint(_Portrait oldDelegate) => oldDelegate.player != player;
}

class _Emblem extends CustomPainter {
  const _Emblem(this.player, this.win, {this.basket = false});
  final _Player player;
  final bool win, basket;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 56);
    final pen = _Drawing(canvas);
    if (basket) {
      pen.oval(28, 13, 16, 16, _white, 3);
      pen.oval(16, 20, 16, 16, _white, 3);
      pen.oval(40, 20, 16, 16, _white, 3);
      pen.path(Path()..moveTo(6, 22)..lineTo(50, 22)..lineTo(44, 48)
        ..lineTo(12, 48)..close(), const Color(0xffff704e), 3);
      pen.line(5, 22, 51, 22, _ink, 4);
      for (final x in [19.0, 28.0, 37.0]) {
        pen.line(x, 30, x, 40, _ink, 3);
      }
    } else if (win) {
      pen.path(Path()
        ..moveTo(9, 13)..lineTo(47, 13)
        ..quadraticBezierTo(47, 29, 28, 29)
        ..quadraticBezierTo(9, 29, 9, 13)..close(), _sun);
      pen.oval(28, 19, 29, 12, _paper, 2.6);
      pen.path(Path()..moveTo(14, 8)..lineTo(42, 8)
        ..quadraticBezierTo(42, 31, 31, 34)
        ..lineTo(31, 40)..lineTo(39, 43)..lineTo(39, 48)
        ..lineTo(17, 48)..lineTo(17, 43)..lineTo(25, 40)
        ..lineTo(25, 34)..quadraticBezierTo(14, 31, 14, 8)
        ..close(), _sun);
      pen.line(20, 14, 21, 21, _white, 2.6);
      pen.sparkle(49, 35, _blue);
    } else {
      canvas.save();
      canvas.translate(26, 23);
      canvas.rotate(.68);
      pen.bat(player.field);
      canvas.restore();
      pen.oval(46, 41, 14, 14, _white, 3);
      pen.line(4, 9, 8, 13, _ink, 2.6);
      pen.line(12, 3, 14, 8, _ink, 2.6);
    }
  }

  @override
  bool shouldRepaint(_Emblem oldDelegate) =>
      oldDelegate.player != player || oldDelegate.win != win || oldDelegate.basket != basket;
}

class _Pose extends CustomPainter {
  const _Pose(this.player, this.left, this.serving, this.win);
  final _Player player;
  final bool left, serving, win;

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 148);
    if (!left) {
      canvas.translate(148, 0);
      canvas.scale(-1, 1);
    }
    final pen = _Drawing(canvas);
    pen.oval(73, 108, 88, 10, _ink.withAlpha(45));
    // Legs, canvas trainers and the arm holding the bat.
    for (final x in [58.0, 85.0]) {
      pen.line(x, 82, x, 101, _ink, 5.6);
      pen.oval(x + 3.5, 102.5, 21, 11.5, _white, 3.2);
      pen.line(x - 4, 104, x + 11, 104, _ink, 1.5);
    }
    pen.line(44, 68, 24, 76, _ink, 5);
    canvas.save();
    canvas.translate(19, 46);
    canvas.rotate(-.30);
    pen.bat(const Color(0xffff514e));
    canvas.restore();
    pen.oval(28, 72, 16, 16, _white, 3);
    pen.line(34, 70, 31, 71, _ink, 1.5);

    if (serving || win) {
      pen.line(97, 70, 122, 63, _ink, 5);
      pen.path(Path()..moveTo(117, 65)
        ..quadraticBezierTo(110, 53, 117, 53)
        ..lineTo(122, 57)..lineTo(135, 53)
        ..cubicTo(145, 52, 139, 65, 129, 67)
        ..quadraticBezierTo(122, 70, 117, 65)..close(), _white, 3);
      if (serving) {
        pen.oval(126, 24, 21, 21, _white, 3.3);
        pen.line(122, 40, 124, 46, player.face, 2.7);
        pen.line(131, 39, 131, 43, player.face, 2.7);
      } else {
        pen.sparkle(125, 27, _white);
        pen.sparkle(26, 17, _white);
        pen.line(133, 38, 138, 34, player.face, 3);
      }
    } else {
      pen.line(100, 65, 117, 75, _ink, 5);
      pen.oval(118, 75, 17, 17, _white, 3);
      pen.line(111, 72, 115, 73, _ink, 1.6);
    }
    canvas.translate(24, 3);
    canvas.scale(1.33);
    pen.face(player, happy: win);
  }

  @override
  bool shouldRepaint(_Pose oldDelegate) =>
      oldDelegate.player != player || oldDelegate.left != left ||
      oldDelegate.win != win || oldDelegate.serving != serving;
}
