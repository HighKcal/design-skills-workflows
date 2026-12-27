package org.tasks.probe
import kotlinx.coroutines.runBlocking
import org.tasks.data.TaskContainer
import org.tasks.data.SubtaskTrees
import org.tasks.data.entity.Task
import org.tasks.time.DateTimeUtils2

const val NEW=1_800_000_000_000L
const val OLD=1_700_000_000_000L
fun List<Task>.bits()=joinToString(""){ if(it.isCompleted) "1" else "0" }
fun List<Task>.dates()=map{ it.id to it.completionDate }
fun ListFixture.rows()=taskDao.all()
fun ListFixture.add(name:String,parent:Long=0L,whenDone:Long=0L,mod:Long=0L,ro:Boolean=false,del:Boolean=false) {
 taskDao.createNew(Task(title=name,remoteId="uid-"+name,parent=parent,completionDate=whenDone,modificationDate=mod,readOnly=ro,deletionDate=if(del) 1 else 0))
}
suspend fun ListFixture.tap(id:Long,mark:Boolean) {
 val row=TaskContainer(taskDao.fetch(id)!!)
 check(row.isCompleted!=mark)
 Holder(row,this).press()
 check(taskDao.fetch(id)!!.isCompleted==mark)
}
fun fresh(n:Int,mask:Int,coincident:Boolean=false):ListFixture {
 DateTimeUtils2.clock=NEW
 val f=ListFixture()
 f.add("P")
 repeat(n) { i ->
   val done=mask and (1 shl i) != 0
   val date=if(!done) 0L else if(coincident) NEW else OLD+i
   f.add(('A'+i).toString(),1L,date,if(done) date+1 else 0)
 }
 return f
}
fun stage(rows:List<Task>):String {
 val tree=SubtaskTrees()
 val root="unseen-root"
 tree.merge(root,42,rows.map{TaskContainer(if(it.id==1L) it.copy(parent=42) else it.copy(),if(it.id==1L) 0 else 1)})
 fun bits()=tree.rowsOf(root).joinToString(""){ if(it.completed)"1" else "0" }
 val start=tree.nodes.value
 check(bits()==rows.bits())
 val displaced=tree.setCompleted("uid-P",true)
 check(displaced.keys==setOf("uid-P"))
 check(bits()=="1".repeat(rows.size))
 tree.setCompleted("uid-P",false)
 check(tree.nodes.value==start)
 check(!tree.isRearranged(root))
 check(bits()==rows.bits())
 val staged = org.tasks.data.StagedSubtaskEdits(tree) { root }
 staged.edited(tree.setTitle("uid-P","edited"))
 staged.edited(tree.setCompleted("uid-P",true))
 check(tree.isRearranged(root) && bits()=="1".repeat(rows.size))
 staged.discard()
 check(tree.nodes.value==start && bits()==rows.bits())
 return bits()
}
suspend fun trial(n:Int,mask:Int,coincide:Boolean=false):List<Task> {
 val direct=fresh(n,mask,coincide)
 val before=direct.rows()
 direct.tap(1,true)
 val checked=direct.rows()
 val ids=direct.rec.ids.sorted()
 check(ids==before.filterNot { it.isCompleted }.map { it.id })
 check(checked==before.map { if(it.isCompleted) it else it.copy(completionDate=NEW,modificationDate=NEW+1) })
 direct.tap(1,false)
 val cleared=direct.rows()
 check(cleared.all { !it.isCompleted && it.completionDate==0L })
 val undo=fresh(n,mask,coincide)
 check(before==undo.rows())
 undo.tap(1,true)
 check(checked==undo.rows() && ids==undo.rec.ids.sorted())
 val action=undo.makeUndo()
 action.fire()
 val reverted=undo.rows()
 check(reverted.dates()==before.dates())
 check(reverted==before.map { if(it.id in ids) it.copy(modificationDate=NEW+2) else it })
 check(undo.bar.label=="실행 취소")
 check(undo.bar.text==if(ids.size==1)"할일 완료" else "${ids.size} 할일 완료")
 val draft=stage(before)
 println("n=$n mask=$mask equal_time=$coincide before=${before.bits()} after=${checked.bits()} ids=$ids message=${undo.bar.text} reopen=${cleared.bits()} undo=${reverted.bits()} draft=$draft")
 return checked
}
fun main()=runBlocking {
 val order=(1..4).flatMap { n -> (0 until (1 shl n)).map { n to it } }
 val cases=if(System.getProperty("reverse")=="true") order.reversed() else order
 for((n,mask) in cases) trial(n,mask)
 val collisionA=trial(1,0,true)
 val collisionB=trial(1,1,true)
 check(collisionA==collisionB)
 val collisionC=trial(2,1,true)
 val collisionD=trial(2,2,true)
 check(collisionC==collisionD)
 println("equal timestamp stress cases: full synthetic Task rows identical after P, undo restores distinct projections")
 val nested=ListFixture()
 nested.add("P");nested.add("A",1);nested.add("B",1);nested.add("C",2);nested.add("outside",0,OLD)
 nested.tap(1,true)
 nested.tap(4,false)
 check(nested.rows().bits()=="00101")
 println("uncheck grandchild P(A(C),B),outside -> ${nested.rows().bits()} in order P,A,B,C,outside")
 val leaf=fresh(2,1)
 leaf.tap(3,true)
 check(leaf.rows().bits()=="011")
 println("finish only remaining child: ${leaf.rows().bits()}")
 val mixed=ListFixture()
 mixed.add("P");mixed.add("A",1,OLD);mixed.add("B",1);mixed.add("readOnly",1,ro=true);mixed.add("deleted",1,del=true);mixed.add("other",0,OLD)
 val original=mixed.rows()
 mixed.tap(1,true)
 check(mixed.rec.ids.sorted()==listOf(1L,3L))
 check(mixed.rows().bits()=="111001")
 mixed.makeUndo().fire()
 check(mixed.rows().dates()==original.dates())
 check(mixed.db.alarmDao().removed==setOf(1L,3L))
 println("deleted/read-only/outside controls ${mixed.rows().bits()} | snooze deletion requests on ${mixed.db.alarmDao().removed.sorted()}")
}
