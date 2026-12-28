/**
 * Produce a single finger path from a measured, folded sector on screen.
 * No assumption about placement, colour, controls or registration of the open disc.
 */
function basis({tip,radius,angle,turn}) {
  if (!Array.isArray(tip) || tip.length!==2 || ![tip[0],tip[1]].every(Number.isFinite) ||
      !Number.isFinite(angle) || !Number.isFinite(radius) || radius<=1 || ![1,-1].includes(turn))
    throw new RangeError('Check tip, radius, edge angle and turn');
  const a = angle*Math.PI/180;
  return [Math.cos(a),Math.sin(a)];
}

// Coordinate system: origin at the tip. u goes along the chosen straight edge.
// v goes into the folded sector. x and y are in unscaled viewport CSS pixels.
export function unproject(frame, [x,y]) {
  const [c,s] = basis(frame);
  if (![x,y].every(Number.isFinite)) throw new RangeError('Check the measured point');
  const dx = (x-frame.tip[0])/frame.radius, dy = (y-frame.tip[1])/frame.radius;
  return [dx*c+dy*s,frame.turn*(dy*c-dx*s)];
}

export const cuts = Object.freeze(['V','near','U','rim','far']);

/**
 * angle is clockwise in degrees from screen-right. turn=+1 when the second
 * straight edge lies 30° clockwise from the chosen edge, otherwise -1.
 * Positive pad extends the stroke outside. Negative pad starts and ends
 * inside, omitting any intermediate points closer to the edge.
 */
export function stroke(frame, kind, {pad=5,steps=20,reverse=false}={}) {
  const [c,s] = basis(frame);
  if (!cuts.includes(kind) || !Number.isFinite(pad) || pad <= -.09*frame.radius || pad > .25*frame.radius ||
      !Number.isInteger(steps) || steps<4 || steps>100 || steps%2 || typeof reverse!=='boolean')
    throw new RangeError('Check cut kind, approach and sampling');
  const {tip:[x,y],turn,radius} = frame;
  const arc = kind==='rim'||kind==='far';
  const path = [];
  function add(t,depth) {
    let u, v;
    if (arc) {
      const a = ((kind==='rim'?9.5:20.5)+5.5*t)*Math.PI/180;
      u=(1-depth)*Math.cos(a);
      v=(1-depth)*Math.sin(a);
    } else {
      u=(kind==='near' ? .34 : .55)+.105*t;
      v=depth;
    }
    const px = Math.round(x+radius*(u*c-turn*v*s));
    const py = Math.round(y+radius*(u*s+turn*v*c));
    if (!Number.isSafeInteger(px) || !Number.isSafeInteger(py)) throw new RangeError('Outside CSS coordinates');
    if (path.at(-1)?.[0]!==px || path.at(-1)?.[1]!==py) path.push([px,py]);
  }
  if (pad) add(-1,-pad/radius);
  for (let i=0; i<=steps; ++i) {
    const t = 2*i/steps-1;
    const depth = arc ? .10*(1-t*t)*(1+.60*t) : .09*(kind==='U'?1-t*t:1-Math.abs(t));
    if (depth*radius>=-pad) add(t,depth);
  }
  if (pad) add(1,-pad/radius);
  if (path.length<3) throw new RangeError('Insufficient resolution');
  return reverse ? path.reverse() : path;
}
