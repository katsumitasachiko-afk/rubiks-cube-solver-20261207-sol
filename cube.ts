// My Axis Orchard cube geometry and generated coordinate/pruning tables.
import { phaseOneDistances } from './native.ts';
export const FACES = 'URFDLB';
const N = [[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]];
const X = [[1,0,0],[0,0,-1],[1,0,0],[1,0,0],[0,0,1],[-1,0,0]];
const Y = [[0,0,1],[0,-1,0],[0,-1,0],[0,0,-1],[0,-1,0],[0,-1,0]];
const CORNERS = ['URF','UFL','ULB','UBR','DFR','DLF','DBL','DRB'];
const EDGES = ['UR','UF','UL','UB','DR','DF','DL','DB','FR','FL','BL','BR'];
const SOLVED = [...FACES].map(f => f.repeat(9)).join('');
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const key = (p,n) => p.join(',')+'/'+n.join(',');
const stickers = [], index = new Map();
for (let f=0; f<6; f++) for (let row=0; row<3; row++) for (let col=0; col<3; col++) {
  const p=N[f].map((v,k)=>v+(col-1)*X[f][k]+(row-1)*Y[f][k]);
  index.set(key(p,N[f]),stickers.length); stickers.push({p,n:N[f]});
}
const slots = names => names.map(name => {
  const ns=[...name].map(f=>N[FACES.indexOf(f)]);
  const p=[0,1,2].map(k=>ns.reduce((s,n)=>s+n[k],0));
  return ns.map(n=>index.get(key(p,n)));
});
const cs=slots(CORNERS), es=slots(EDGES);
export function decode(text) {
  const s=text.trim();
  if (!/^[URFDLB]{54}$/.test(s)) throw new Error('Expected 54 URFDLB facelets');
  for(let f=0;f<6;f++) if(s[f*9+4]!==FACES[f]) throw new Error('Incorrect centre');
  const c={cp:[],co:[],ep:[],eo:[]};
  for(const [names,positions,perm,ori] of [[CORNERS,cs,c.cp,c.co],[EDGES,es,c.ep,c.eo]]) {
    for(const pos of positions) {
      let found=false;
      for(let piece=0;piece<names.length&&!found;piece++) for(let o=0;o<pos.length;o++) {
        if([...names[piece]].every((v,k)=>s[pos[(k+o)%pos.length]]===v)) {
          perm.push(piece);ori.push(o);found=true;break;
        }
      }
      if(!found) throw new Error('Unrecognized cubie');
    }
    if(new Set(perm).size!==names.length) throw new Error('Duplicate cubie');
  }
  const parity=a=>a.reduce((p,v,i)=>p+a.slice(i+1).filter(w=>v>w).length,0)%2;
  if(c.co.reduce((a,b)=>a+b,0)%3 || c.eo.reduce((a,b)=>a+b,0)%2 || parity(c.cp)!==parity(c.ep)) throw new Error('Unreachable cube');
  return c;
}
export function encode(c) {
  const out=[...SOLVED];
  for(const [names,positions,perm,ori] of [[CORNERS,cs,c.cp,c.co],[EDGES,es,c.ep,c.eo]]) {
    for(let p=0;p<positions.length;p++) for(let k=0;k<positions[p].length;k++) out[positions[p][(k+ori[p])%positions[p].length]]=names[perm[p]][k];
  }
  return out.join('');
}
export function multiply(a,b) {
  return {cp:b.cp.map(p=>a.cp[p]),co:b.cp.map((p,k)=>(a.co[p]+b.co[k])%3),ep:b.ep.map(p=>a.ep[p]),eo:b.ep.map((p,k)=>a.eo[p]^b.eo[k])};
}
export function inverse(c) {
  const r={cp:[],co:[],ep:[],eo:[]};
  for(let p=0;p<8;p++){r.cp[c.cp[p]]=p;r.co[c.cp[p]]=(3-c.co[p])%3;}
  for(let p=0;p<12;p++){r.ep[c.ep[p]]=p;r.eo[c.ep[p]]=c.eo[p];}
  return r;
}
export const identity=()=>decode(SOLVED);
export const MOVES=[];
for(let f=0;f<6;f++) {
  const clockwise=v=>{const cr=cross(N[f],v),along=dot(N[f],v);return N[f].map((x,k)=>along*x-cr[k]);};
  const perm=[];
  for(let i=0;i<54;i++) {
    const s=stickers[i],j=dot(s.p,N[f])===1?index.get(key(clockwise(s.p),clockwise(s.n))):i;
    perm[j]=i;
  }
  let s=[...SOLVED];
  for(let power=0;power<3;power++){s=perm.map(i=>s[i]);MOVES.push(decode(s.join('')));}
}
export const turn=(c,m)=>multiply(c,MOVES[m]);
export function replay(c,moves){for(const m of moves)c=turn(c,m);return c;}
export const solved=c=>c.cp.every((v,i)=>v===i&&c.co[i]===0)&&c.ep.every((v,i)=>v===i&&c.eo[i]===0);
export const moveName=m=>FACES[(m/3)|0]+['','2',"'"][m%3];
export const inverseMove=m=>3*((m/3)|0)+2-m%3;
export const invertMoves=moves=>moves.slice().reverse().map(inverseMove);
export const rotations=[0,1,2].map(axis=>{
  const rotate=v=>{for(let k=0;k<axis;k++)v=[v[1],v[2],v[0]];return v;};
  const faces=N.map(n=>N.findIndex(v=>dot(v,rotate(n))===1)),back=[];
  faces.forEach((f,i)=>{back[f]=i;});
  const destinations=stickers.map(s=>index.get(key(rotate(s.p),rotate(s.n))));
  return {faces,back,destinations};
});
export function rotated(c,r){const s=encode(c),out=[];for(let i=0;i<54;i++)out[r.destinations[i]]=FACES[r.faces[FACES.indexOf(s[i])]];return decode(out.join(''));}
export function popcount(v){v-=(v>>>1)&0x55555555;v=(v&0x33333333)+((v>>>2)&0x33333333);return (((v+(v>>>4))&0x0f0f0f0f)*0x01010101)>>>24;}
export function rank(a,start=0,size=a.length,subtract=0){let value=0,used=0;for(let i=0;i<size;i++){const v=a[start+i]-subtract;value=value*(size-i)+v-popcount(used&((1<<v)-1));used|=1<<v;}return value;}
const factorial=[1];for(let n=1;n<=12;n++)factorial[n]=factorial[n-1]*n;
function unrank(value,n){const left=Array.from({length:n},(_,i)=>i),out=[];for(let k=n-1;k>=0;k--){const d=Math.floor(value/factorial[k]);value%=factorial[k];out.push(left.splice(d,1)[0]);}return out;}
export const P2=[0,1,2,4,7,9,10,11,13,16];
export const allowed=(face,last)=>face!==last&&face!==last-3;
export const masks=[0xf00];for(let m=0;m<4096;m++)if(m!==0xf00&&popcount(m)===4)masks.push(m);
export const maskRank=new Int16Array(4096).fill(-1);masks.forEach((m,i)=>{maskRank[m]=i;});
export const twistCoord=c=>c.co.slice(0,7).reduceRight((x,v)=>x*3+v,0);
export const flipCoord=c=>c.eo.slice(0,11).reduceRight((x,v)=>x*2+v,0);
export const sliceCoord=c=>maskRank[c.ep.reduce((x,v,i)=>x|(v>=8?1<<i:0),0)];
export const pack=(co,eo,sl)=>(co*2048+eo)*495+sl;
function orientationTransitions(count,radix,length,field){
  const table=new Uint16Array(count*18),digits=new Uint8Array(count*length);
  for(let code=0;code<count;code++){
    let v=code,sum=0;const a=[];
    for(let i=0;i<length-1;i++){a.push(v%radix);sum+=v%radix;v=Math.floor(v/radix);}
    a.push((radix-sum%radix)%radix);digits.set(a,code*length);
    for(let m=0;m<18;m++){
      const perm=field==='co'?MOVES[m].cp:MOVES[m].ep;let next=0;
      for(let i=length-2;i>=0;i--)next=next*radix+(a[perm[i]]+MOVES[m][field][i])%radix;
      table[code*18+m]=next;
    }
  }
  return {table,digits};
}
function permutationTransitions(n,moves,field,offset=0){const table=new Uint16Array(factorial[n]*moves.length);for(let code=0;code<factorial[n];code++){const a=unrank(code,n);for(let k=0;k<moves.length;k++){const p=MOVES[moves[k]][field];table[code*moves.length+k]=rank(Array.from({length:n},(_,i)=>a[p[i+offset]-offset]));}}return table;}
function distances(a,na,b,nb,width){const d=new Uint8Array(na*nb).fill(255),q=new Uint32Array(na*nb);let read=0,write=1;d[0]=0;while(read<write){const state=q[read++],ai=Math.floor(state/nb)*width,bi=state%nb*width,nd=d[state]+1;for(let m=0;m<width;m++){const next=a[ai+m]*nb+b[bi+m];if(d[next]===255){d[next]=nd;q[write++]=next;}}}return d;}

// The original Axis Orchard quotient: twist/slice classes under all 16
// axis-preserving spatial symmetries, carrying edge flip in that frame.
function phaseOneProjection(twist, flip, slice) {
  const coSym = new Uint16Array(16 * 2187), eoSym = new Uint16Array(16 * 2048);
  const slSym = new Uint16Array(16 * 495), eoDelta = new Uint16Array(16 * 495);
  const positions = names => names.map(name => [0, 1, 2].map(k => [...name].reduce((sum, f) => sum + N[FACES.indexOf(f)][k], 0)));
  const cpos = positions(CORNERS), epos = positions(EDGES);
  for (let s = 0; s < 16; s++) {
    function transform(v) {
      let [x, y, z] = v;
      if (s & 4) x = -x;
      if (s & 8) y = -y;
      for (let k = 0; k < (s & 3); k++) [x, z] = [z, -x];
      return [x, y, z];
    }
    const map = list => list.map(v => { const t = transform(v); return list.findIndex(w => w.every((x, k) => x === t[k])); });
    const cm = map(cpos), em = map(epos), sign = ((s & 4) === 0) === ((s & 8) === 0) ? 1 : 2;
    for (let code = 0; code < 2187; code++) {
      let value = code, sum = 0;
      const a = [], b = [];
      for (let i = 0; i < 7; i++) { a[i] = value % 3; sum += a[i]; value = Math.floor(value / 3); }
      a[7] = (3 - sum % 3) % 3;
      for (let i = 0; i < 8; i++) b[cm[i]] = a[i] * sign % 3;
      coSym[s * 2187 + code] = b.slice(0, 7).reduceRight((x, v) => x * 3 + v, 0);
    }
    for (let code = 0; code < 2048; code++) {
      let result = 0;
      for (let i = 0; i < 12; i++) {
        const bit = i === 11 ? popcount(code) % 2 : (code >>> i) & 1;
        if (bit && em[i] < 11) result |= 1 << em[i];
      }
      eoSym[s * 2048 + code] = result;
    }
    for (let sl = 0; sl < 495; sl++) {
      let mask = 0;
      for (let i = 0; i < 12; i++) if (masks[sl] & (1 << i)) mask |= 1 << em[i];
      slSym[s * 495 + sl] = maskRank[mask];
      eoDelta[s * 495 + sl] = s & 1 ? (mask ^ 0xf00) & 2047 : 0;
    }
  }
  const classes = new Int32Array(2187 * 495).fill(-1), representatives = [], stabilizers = [];
  for (let state = 0; state < classes.length; state++) {
    if (classes[state] !== -1) continue;
    const co = Math.floor(state / 495), sl = state % 495, cl = representatives.length;
    representatives.push(state);
    let stabilizer = 0;
    for (let s = 0; s < 16; s++) {
      const other = coSym[s * 2187 + co] * 495 + slSym[s * 495 + sl];
      classes[other] = cl;
      if (other === state) stabilizer |= 1 << s;
    }
    stabilizers.push(stabilizer);
  }
  const canonical = new Uint32Array(classes.length);
  for (let state = 0; state < classes.length; state++) {
    const co = Math.floor(state / 495), sl = state % 495, cl = classes[state];
    for (let s = 0; s < 16; s++) {
      if (coSym[s * 2187 + co] * 495 + slSym[s * 495 + sl] === representatives[cl]) { canonical[state] = cl * 16 + s; break; }
    }
  }
  const classMoves = new Uint32Array(representatives.length * 18), moveDelta = new Uint16Array(classMoves.length);
  for (let cl = 0; cl < representatives.length; cl++) {
    const co = Math.floor(representatives[cl] / 495), sl = representatives[cl] % 495;
    for (let m = 0; m < 18; m++) {
      const nextSl = slice[sl * 18 + m], code = canonical[twist[co * 18 + m] * 495 + nextSl];
      classMoves[cl * 18 + m] = code;
      moveDelta[cl * 18 + m] = eoDelta[(code & 15) * 495 + nextSl];
    }
  }
  const maximumDepth = 8;
  const projection=phaseOneDistances(classMoves,moveDelta,flip,eoSym,eoDelta,new Uint16Array(stabilizers),new Uint16Array(representatives.map(v=>v%495)),representatives.length,maximumDepth);
  return {...projection,canonical,coSym,eoSym,eoDelta,maximumDepth,classes:representatives.length};
}
let tables;
export function initialize(){
  if(tables)return tables;
  const co=orientationTransitions(2187,3,8,'co'),eo=orientationTransitions(2048,2,12,'eo');
  const twist=co.table,flip=eo.table,slice=new Uint16Array(495*18);
  for(let s=0;s<495;s++)for(let m=0;m<18;m++){let next=0;for(let i=0;i<12;i++)if(masks[s]&(1<<MOVES[m].ep[i]))next|=1<<i;slice[s*18+m]=maskRank[next];}
  const corner=permutationTransitions(8,Array.from({length:18},(_,i)=>i),'cp'),corner2=new Uint16Array(40320*10);
  for(let c=0;c<40320;c++)for(let k=0;k<10;k++)corner2[c*10+k]=corner[c*18+P2[k]];
  const edge2=permutationTransitions(8,P2,'ep'),slice2=permutationTransitions(4,P2,'ep',8);
  const phaseOne=phaseOneProjection(twist,flip,slice);
  tables={twist,flip,slice,corner,corner2,edge2,slice2,coDigits:co.digits,eoDigits:eo.digits,
    twistSlice:distances(twist,2187,slice,495,18),flipSlice:distances(flip,2048,slice,495,18),twistFlip:distances(twist,2187,flip,2048,18),
    cornerSlice:distances(corner2,40320,slice2,24,10),edgeSlice:distances(edge2,40320,slice2,24,10),
     phaseOne};
  return tables;
}
export function subgroup(c,maximum,budget){
  const t=initialize(),path=[];let work=0,stopped=false;
  const cp=rank(c.cp),ep=rank(c.ep,0,8),sl=rank(c.ep,8,4,8);
  const h=Math.max(t.cornerSlice[cp*24+sl],t.edgeSlice[ep*24+sl]);
  function dfs(c,e,s,left,last,depth){
    if(!left)return c===0&&e===0&&s===0;
    for(let k=0;k<10;k++){
      const m=P2[k],face=(m/3)|0;if(!allowed(face,last))continue;
      if(++work>budget){stopped=true;return false;}
      const nc=t.corner2[c*10+k],ne=t.edge2[e*10+k],ns=t.slice2[s*10+k];
      if(t.cornerSlice[nc*24+ns]>=left||t.edgeSlice[ne*24+ns]>=left)continue;
      path[depth]=m;if(dfs(nc,ne,ns,left-1,face,depth+1))return true;if(stopped)return false;
    }
    return false;
  }
  for(let length=h;length<=Math.min(18,maximum);length++){if(dfs(cp,ep,sl,length,-1,0))return {moves:path.slice(0,length),work};if(stopped)break;}
  return {moves:null,work};
}
export function twoPhase(root,incumbent,budget,firstOnly=false,maximum=18,order=0){
  const t=initialize(),p=t.phaseOne,p2=new Set(P2),path1=[],path2=[];
  let work=0,work2=0,endpoints=0,reachedDepth=0,answer=null,bound=incumbent,stopped=false;
  const edges=new Uint8Array(32*12);edges.set(root.ep);
  function strong(co,eo,sl){const code=p.canonical[co*495+sl],s=code&15;return p.distance[(code>>>4)*2048+(p.eoSym[s*2048+eo]^p.eoDelta[s*495+sl])];}
  function dfs2(c,e,s,left,last,depth){
    if(!left)return c===0&&e===0&&s===0;
    const ci=c*10,ei=e*10,si=s*10;
    for(let ki=0;ki<10;ki++){
      const k=order===2?(ki+4)%10:order?9-ki:ki;
      const m=P2[k],face=(m/3)|0;if(!allowed(face,last))continue;
      if(++work>budget){stopped=true;return false;}work2++;
      const nc=t.corner2[ci+k],ne=t.edge2[ei+k],ns=t.slice2[si+k];
      if(t.cornerSlice[nc*24+ns]>=left||t.edgeSlice[ne*24+ns]>=left)continue;
      path2[depth]=m;if(dfs2(nc,ne,ns,left-1,face,depth+1))return true;if(stopped)return false;
    }
    return false;
  }
  function finish(c,depth,last){
    if(depth&&p2.has(path1[depth-1]))return;
    endpoints++;
    const e=rank(edges,depth*12,8),s=rank(edges,depth*12+8,4,8);
    const lower=Math.max(t.cornerSlice[c*24+s],t.edgeSlice[e*24+s]);
    for(let length=lower;length<=Math.min(18,bound-depth-1);length++){
      if(dfs2(c,e,s,length,last,0)){answer=path1.slice(0,depth).concat(path2.slice(0,length));bound=answer.length;if(firstOnly)stopped=true;break;}
      if(stopped)break;
    }
  }
  function dfs1(co,eo,sl,cp,left,last,depth){
    if(!left){if(!co&&!eo&&!sl)finish(cp,depth,last);return;}
    const ci=co*18,ei=eo*18,si=sl*18,pi=cp*18;
    for(let fi=0;fi<6;fi++){
      const face=order===2?(fi+2)%6:order?5-fi:fi;if(!allowed(face,last))continue;
      for(let power=0;power<3;power++){
      if(++work>budget){stopped=true;return;}
      const m=face*3+(order===2?2-power:power),nc=t.twist[ci+m],ne=t.flip[ei+m],ns=t.slice[si+m];
      if(left<=p.maximumDepth+1&&(t.twistSlice[nc*495+ns]>=left||t.flipSlice[ne*495+ns]>=left||t.twistFlip[nc*2048+ne]>=left||strong(nc,ne,ns)>=left))continue;
      const ncp=t.corner[pi+m];
      const src=depth*12,dst=src+12,perm=MOVES[m].ep;
      for(let i=0;i<12;i++)edges[dst+i]=edges[src+perm[i]];
      path1[depth]=m;dfs1(nc,ne,ns,ncp,left-1,face,depth+1);if(stopped)return;
      }
    }
  }
  const co=twistCoord(root),eo=flipCoord(root),sl=sliceCoord(root),cp=rank(root.cp),lower=strong(co,eo,sl);
  for(let depth=lower;depth<=Math.min(maximum,bound-1)&&work<budget;depth++){reachedDepth=depth;dfs1(co,eo,sl,cp,depth,-1,0);if(stopped)break;}
  return {moves:answer,work,work2,endpoints,reachedDepth};
}
export function simplify(moves){const out=[];for(const m of moves){const face=(m/3)|0;let i=out.length-1;while(i>=0&&((out[i]/3)|0)!==face&&Math.abs(((out[i]/3)|0)-face)===3)i--;if(i>=0&&((out[i]/3)|0)===face){const power=(out[i]%3+m%3+2)%4;if(power)out[i]=face*3+power-1;else out.splice(i,1);}else out.push(m);}return out;}
