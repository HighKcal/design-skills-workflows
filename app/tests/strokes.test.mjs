import assert from 'node:assert/strict';
import test from 'node:test';
import {stroke, cuts, unproject} from '../research/cases/strokes.mjs';

const frame = {tip:[154,182],radius:200,angle:0,turn:1};

test('같은 양 끝의 V와 둥근 선, 꼭짓점 쪽의 V를 구분한다',()=>{
  const [v,near,u] = ['V','near','U'].map(kind=>stroke(frame,kind,{pad:0}));
  for (const shape of [v,u]) {
    assert.equal(shape.length,21);
    assert.deepEqual(shape[0],[243,182]);
    assert.deepEqual(shape[10],[264,200]);
    assert.deepEqual(shape[20],[285,182]);
  }
  assert.equal(u[5][1]-v[5][1],5);
  assert.deepEqual(near,v.map(([x,y])=>[x-42,y]));
  assert.deepEqual(stroke({...frame,turn:-1},'V',{pad:0}),v.map(([x,y])=>[x,364-y]));
});

test('양쪽 직선의 방향과 반지름이 달라도 원래 계산점의 반올림 오차 안에 있다',()=>{
  const radii=[97,138.25,180,216.5,332.75];
  for (const angle of [-180,-106.4,-.01,17,60,90,373]) for (const radius of radii)
    for (const turn of [-1,1]) for (const kind of cuts) {
      const sector = {angle,radius,turn,tip:[195.4,414.2]};
      const path=stroke(sector,kind,{pad:0});
      const samples=path.map(p=>unproject(sector,p));
      const norm=[];
      let j=-1;
      for (let i=0; i<21; i++) {
        const t=(i-10)/10;
        let a,b;
        if (kind==='rim'||kind==='far') {
          const theta=(kind==='rim'?4:15)+i*.55;
          const r=1-(1-t*t)*(.1+.06*t);
          a=Math.cos(theta*Math.PI/180)*r;
          b=Math.sin(theta*Math.PI/180)*r;
        } else {
          a=(kind==='near' ? .235 : .445)+i*.0105;
          b=(kind==='U' ? 1-t**2 : 1-Math.abs(t))*.09;
        }
        // Two consecutive ideal positions may round to the same CSS pixel.
        const errors = samples.map(([u,v])=>Math.hypot(u-a,v-b)*radius);
        const best = errors.indexOf(Math.min(...errors));
        assert.ok(best>=j && best<=j+1 && errors[best] <= Math.SQRT1_2+1e-8);
        j=best;
        const [u,v]=samples[j];
        norm.push([u,v]);
        assert.ok(u>0 && u/Math.sqrt(3)-v>.04);
      }
      assert.equal(j+1,samples.length);
      if (kind==='rim'||kind==='far') {
        const difference=Math.hypot(...norm[5])-Math.hypot(...norm[15]);
        assert.ok(difference>.03 && difference<.06);
      }
    }
});

test('경계에 닿거나 안팎을 넘나드는 양 끝 및 반대 방향을 따로 시험한다',()=>{
  for (const turn of [1,-1]) for (const kind of cuts) for (const pad of [5,0,-2]) {
    const sector = {...frame,turn,angle:-30};
    const path = stroke(sector,kind,{pad});
    assert.deepEqual(stroke(sector,kind,{pad,reverse:true}),[...path].reverse());
    const inset = path.map(p=>{
      const [u,v]=unproject(sector,p);
      return frame.radius*(kind==='rim'||kind==='far'?1-Math.hypot(u,v):v);
    });
    assert.ok(Math.abs(inset[0]+pad)<.71 && Math.abs(inset.at(-1)+pad)<.71);
    assert.ok(inset.slice(1,-1).every(d=>d>=Math.max(0,-pad)-.71));
    assert.equal(path.length,new Set(path.map(p=>p.join())).size);
  }
});

test('작은 호의 인접한 점은 반올림 뒤 같은 좌표에서 한 번만 접촉한다',()=>{
  const path=stroke({angle:-180,radius:97,turn:1,tip:[195.4,414.2]},'rim',{pad:0});
  assert.equal(path.length,19);
  assert.equal(new Set(path.map(String)).size,19);
});

test('잘못된 면과 표본 수, 방향과 경계 폭은 거절한다',()=>{
  for (const invalid of [{radius:0},{angle:NaN},{turn:0},{tip:[22]},{tip:Array(2)}]) {
    assert.throws(()=>stroke({...frame,...invalid},'rim'),RangeError);
  }
  assert.throws(()=>stroke(frame,'other'),RangeError);
  assert.throws(()=>unproject(frame,[5]),RangeError);
  for (const invalid of [{pad:Infinity},{pad:-20},{steps:1},{steps:7},{reverse:1}])
    assert.throws(()=>stroke(frame,'U',invalid),RangeError);
});
