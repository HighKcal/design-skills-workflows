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
  Widget number(int p){
    final fg=p==0 ? gold : const Color(0xff92d7ff);
    return Expanded(child:Column(mainAxisAlignment:MainAxisAlignment.center,children:[
      line(names[p],30,fg),
      Flexible(child:Padding(padding:const EdgeInsets.symmetric(horizontal:8),child:line('${count(p)}',148,white))),
    ]));
  }
  Widget pad(int p) => Expanded(child:Padding(padding:const EdgeInsets.symmetric(horizontal:5),
    child:FilledButton(
      style:FilledButton.styleFrom(backgroundColor:p==0 ? gold : const Color(0xff92d7ff),shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(24))),
      onPressed:win==null ? ()=>add(p) : null,
      child:line(win==null?'${names[p]} +1': win==p?'승리':'패배',25,win==null ? ink : white),
    )));
  @override
  Widget build(BuildContext context) => Scaffold(backgroundColor:ink,body:SafeArea(child:Padding(
    padding:const EdgeInsets.fromLTRB(12,24,12,16),
    child:Column(children:[
      Padding(padding:const EdgeInsets.symmetric(horizontal:8),child:Row(children:[
        line('금요 단식',20,white), const Spacer(),line('11점제',16,white),
      ])),
      const SizedBox(height:20),
      DecoratedBox(decoration:BoxDecoration(color:const Color(0x20ffffff),borderRadius:BorderRadius.circular(12)),
        child:Padding(padding:const EdgeInsets.all(14),child:Row(mainAxisAlignment:MainAxisAlignment.center,children:[
          line(win==null?'다음 서브   ':'경기 종료   ',18,white),line(win==null ? names[server] : '${names[win!]} 승리',28,(win??server)==0 ? gold : const Color(0xff92d7ff)),
        ]))),
      Expanded(child:Row(children:order.map(number).toList())),
      SizedBox(height:52,child:Center(child:line(phase,16,white))),
      SizedBox(height:124,child:Row(crossAxisAlignment:CrossAxisAlignment.stretch,children:order.map(pad).toList())),
      const SizedBox(height:12),
      SizedBox(height:64,width:double.infinity,child:TextButton(onPressed:points.isEmpty ? null : undo,
        child:line(points.isEmpty?'마지막 점수 취소':'${names[points.last]} 1점 취소',18,points.isEmpty?Colors.grey:white))),
    ]),
  )));
}
