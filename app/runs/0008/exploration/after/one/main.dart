import 'package:material_ui/material_ui.dart';

void main() => runApp(buildApp());

Widget buildApp() => MaterialApp(
  locale: const Locale('ko','KR'),
  supportedLocales: const [Locale('ko','KR')],
  localizationsDelegates: GlobalMaterialLocalizations.delegates,
  debugShowCheckedModeBanner: false,
  theme: ThemeData(fontFamily:'NotoSansKR', platform: TargetPlatform.android),
  home: const Match(),
);

class Match extends StatefulWidget {
  const Match({super.key});
  @override
  State<Match> createState() => Log();
}

class Log extends State<Match> {
  final List<int> points = [];
  static const names = ['유자','밤톨'];
  int count(int p) => points.where((i)=> i == p).length;
  bool get flip => count(0) >= 5 || count(1) >=5;
  int get server => (points.length < 20 ? points.length ~/ 2 : points.length).isEven ? 1 : 0;
  int? get win {
    for (int p=0;p<2;p++) {
      if (count(p) >=11 && count(p) - count(1-p) >=2) return p;
    }
    return null;
  }
  String get phase => win!=null?'경기 종료':count(0)>=10 && count(1)>=10?'듀스':flip?'자리 교대 완료':'먼저 5점에 자리 교대';
  void add(int p) {if(win==null)setState(()=>points.add(p));}
  void undo() {if(points.isNotEmpty)setState(()=>points.removeLast());}
  Widget line(String value, double size, Color color) => FittedBox(
    fit:BoxFit.scaleDown,
    child:Text(value,style:TextStyle(color:color,fontWeight:FontWeight.w800,fontSize:size,height:1.22)),
  );
  static const ink = Color(0xff132040);
  static const gold = Color(0xffffd547);
  static const blue = Color(0xff2246be);
  static const white = Color(0xffffffff);
  static const fog = Color(0xfff0f2f7);
  List<int> get order => flip ? [1,0] : [0,1];
  Widget side(int p) {
    final bg = p==0? gold : blue, fg=p==0 ? ink : white;
    return Expanded(child:Padding(
      padding:const EdgeInsets.symmetric(horizontal:4),
      child:Material(color:bg,borderRadius:BorderRadius.circular(24),clipBehavior:Clip.antiAlias,child:InkWell(
        onTap:win==null ? ()=>add(p) : null,
        child:Column(mainAxisAlignment:MainAxisAlignment.spaceEvenly,children:[
          line(names[p],32,fg),
          SizedBox(height:40,child: Center(child:win==p || (win==null && server==p) ? DecoratedBox(
            decoration:BoxDecoration(color:fg,borderRadius:BorderRadius.circular(20)),
            child:Padding(padding:const EdgeInsets.fromLTRB(16,6,16,8),child:line(win==p?'승리':'다음 서브',18,bg))) : const SizedBox())),
          Flexible(child:Padding(padding:const EdgeInsets.symmetric(horizontal:5),child:line('${count(p)}',150,fg))),
          if(win==null)Container(width:76,height:76,alignment:Alignment.center,
            decoration:BoxDecoration(shape:BoxShape.circle,border:Border.all(width:2,color:fg)),
            child:line('+1',30,fg)),
        ])),
      )));
  }
  @override
  Widget build(BuildContext context) => Scaffold(backgroundColor:fog,body:SafeArea(child:Padding(
    padding:const EdgeInsets.fromLTRB(10,24,10,20),
    child:Column(children:[
      Padding(padding:const EdgeInsets.symmetric(horizontal:8),child:Row(children:[
        line('금요 탁구',22,ink), const Spacer(),line('단식 · 11점제',15,ink),
      ])),
      const SizedBox(height:24),
      Expanded(child:Row(crossAxisAlignment:CrossAxisAlignment.stretch,children:order.map(side).toList())),
      SizedBox(height:58,child:Center(child:line(phase,16,ink))),
      SizedBox(width:double.infinity,height:60,child:OutlinedButton(onPressed:points.isEmpty ? null : undo,
        child:line(points.isEmpty?'마지막 점수 취소':'${names[points.last]} 1점 취소',18,points.isEmpty?Colors.grey:ink))),
    ]),
  )));
}
