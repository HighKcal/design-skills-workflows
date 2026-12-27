import 'package:material_ui/material_ui.dart';
void main() => runApp(buildApp());

Widget buildApp() => MaterialApp(
  locale: const Locale('ko','KR'),
  supportedLocales: const [Locale('ko','KR')],
  localizationsDelegates: GlobalMaterialLocalizations.delegates,
  debugShowCheckedModeBanner: false,
  theme: ThemeData(fontFamily:'NotoSansKR', colorSchemeSeed: const Color(0xff283530)),
  home: const Game(),
);
class Game extends StatefulWidget {
  const Game({super.key});
  @override
  State<Game> createState() => GameState();
}
class GameState extends State<Game> {
  List<int> points=[];
  List<String> names=['유자','밤톨'];
  List<Color> colors=[const Color(0xffffbb40),const Color(0xffb9afff)];
  int score(int p) => points.where((v)=>p==v).length;
  bool get swap => score(0)>=5 || score(1)>=5;
  bool get finish => (score(0)>=11||score(1)>=11)&&(score(0)-score(1)).abs()>=2;
  int get server => 1-(points.length>=20?points.length:points.length~/2)%2;
  void add(int p) { if(!finish)setState(()=>points.add(p)); }
  void undo() {if(points.isNotEmpty)setState(()=>points.removeLast());}
  Widget label(String s, double size) => Text(s, style:TextStyle(fontWeight:FontWeight.w800,fontSize:size,height:1.17,color: const Color(0xff212121)));
  List<int> get players => swap?[1,0]:[0,1];
  Widget cancelButton() => OutlinedButton.icon(
    onPressed: points.isEmpty?null:undo, icon:const Icon(Icons.undo),label:const Text('마지막 득점 취소',style:TextStyle(fontSize:17,fontWeight:FontWeight.w700)));
  Widget read(int p)=>Expanded(child:Column(children:[
    label(names[p],24),Expanded(child:FittedBox(fit:BoxFit.contain,child:label('${score(p)}',176))),
  ]));
  Widget button(int p)=>Expanded(child:FilledButton(style:FilledButton.styleFrom(
    shape:RoundedRectangleBorder(borderRadius:BorderRadius.circular(24)),backgroundColor:colors[p]),
    onPressed:finish?null:()=>add(p), child:Column(mainAxisAlignment:MainAxisAlignment.center,children:[
      const Icon(Icons.add,color:Color(0xff212121),size:50),label('${names[p]} 득점',20),
    ])));
  @override
  Widget build(BuildContext context) => Scaffold(backgroundColor:const Color(0xfffaf7ed),body:SafeArea(child:Padding(
    padding:const EdgeInsets.all(16),child:Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      SizedBox(height:73,child:Center(child:label(finish?'경기 종료':swap?'자리 교대 후':'5점에 자리 교대',17))),
      Expanded(flex:5,child:Row(mainAxisAlignment:MainAxisAlignment.center,children:[read(players.first),label('·',38),read(players.last)])),
      SizedBox(height:105,child:Center(child:label(finish?'${names[score(0)>score(1)?0:1]} 승리':'${names[server]} 서브',30))),
      Expanded(flex:4,child:Row(crossAxisAlignment:CrossAxisAlignment.stretch,children:[button(players.first),const SizedBox(width:10),button(players.last)])),
      const SizedBox(height:16),SizedBox(height:59,child:cancelButton())
    ]))));
}