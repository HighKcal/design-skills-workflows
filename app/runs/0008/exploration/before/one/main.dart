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
  Widget half(int p) => Expanded(child:GestureDetector(
    onTap:()=>add(p),
    child:Container(decoration: BoxDecoration(color:colors[p],borderRadius:BorderRadius.circular(22)),
      child:Column(mainAxisAlignment:MainAxisAlignment.spaceEvenly,children:[
        label(names[p],33),
        SizedBox(height:40,child:Center(child:finish?label(score(p)>score(1-p)?'승리':'',20):server==p?label('● 서브',20):const SizedBox())),
        FittedBox(child:label('${score(p)}',135)),
        const SizedBox(height:8),
        if(!finish)const Icon(Icons.add_circle, size:68),
      ]))));
  @override
  Widget build(BuildContext context) => Scaffold(backgroundColor:const Color(0xfffaf7ed),body:SafeArea(child:Padding(
    padding:const EdgeInsets.all(14), child:Column(crossAxisAlignment:CrossAxisAlignment.stretch,children:[
      SizedBox(height:68,child:Center(child:label('금요 탁구',23))),
      Expanded(child:Row(crossAxisAlignment:CrossAxisAlignment.stretch,children:[half(players.first),const SizedBox(width:10),half(players.last)])),
      SizedBox(height:65,child:Center(child:label(finish?'경기 종료':swap?'자리를 바꿨어요':'첫 5점에 자리 교대',17))),
      SizedBox(height:56,child:cancelButton()),
    ]))));
}