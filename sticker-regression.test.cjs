// Run: node --test sticker-regression.test.cjs
// Tests the real inline gesture/geometry functions with a deterministic frame clock.
// Browser shader rendering and iPad touch hardware still need a device smoke test.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
const script = html.split('<script>')[1].split('</script>')[0];
function fn(name) {
  const match = script.match(new RegExp('^function ' + name + '\\([^]*?\\n}', 'm'));
  assert.ok(match, 'missing ' + name);
  return match[0];
}
function harness() {
  let clock = 0;
  const frames = [];
  function el(rect) {
    return {style:{setProperty(k,v){this[k]=v;}}, children:[], parentNode:null, get firstChild(){return this.children[0];},
      append(child){child.remove();child.parentNode=this;this.children.push(child);},
      remove(){if(this.parentNode){this.parentNode.children=this.parentNode.children.filter(x=>x!==this);this.parentNode=null;}},
      getAttribute(k){return this[k]??null;},setAttribute(k,v){this[k]=v;},getBoundingClientRect(){return rect;}};
  }
  const left=el({left:100,top:100,width:400,height:600,bottom:700}), right=el({left:500,top:100,width:400,height:600,bottom:700});
  const originEl=el(), otherEl=el(), ids={'#brandName':el(),'#brandTitle':el(),'.brand':el()};
  const state={p:1, leaves:[{b:'left'},{f:'right'}], place:{s:{page:'left',x:.5,y:.5,s:.5,r:0,z:1,label:false}},trayOpen:false};
  const st={url:'blob:sticker',w:200,h:100,gl:{a:1,b:2}};
  const noop=()=>{}, rendered=[];
  const c=vm.createContext({console,Math,Number,innerWidth:1000,innerHeight:800,state,faceEls:{left,right},stickers:new Map([['s',st]]),pw:400,ph:600,
    DEG:Math.PI/180,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),N:()=>2,
    book:{getBoundingClientRect:()=>({left:100,top:100,width:800,height:600,bottom:700})},
    trayEl:{getBoundingClientRect:()=>({top:750}),classList:{toggle:noop,remove:noop}},
    document:{createElement:()=>el(),title:''},$:sel=>ids[sel],textVal:k=>state.texts?.[k]??({coverName:"Lyzal's",coverTitle:'STICKER BOOK'})[k],
    dragLayer:{hasPointerCapture:()=>false},stickCv:{style:{display:'none'}},
    StickCurl:{ok:true,draw:o=>rendered.push(o.sheets[0]),clear:noop,del:noop},
    sfx:new Proxy({},{get:()=>noop}),performance:{now:()=>clock},requestAnimationFrame:cb=>frames.push(cb),setTimeout:noop,
    renderStickers:noop,renderTray:noop,autoCollapse:noop,landingTwinkles:noop,stickerElById:()=>originEl,save:noop,setTray:noop,stickerTex:()=>st.gl,
    originEl,otherEl,st,rendered,gest:null,sdrag:null,lastDrag:null,placementTrace:null});
  const names=['bookRect','pageAt','overTray','placementAt','showPlacement','clearPlacement','savePlacement','applyPl',
    'curlGeom','startStick','moveDrag','toLocal','flatStickGeom','stickGeom','heldPlacement','layTarget','renderStick',
    'fullyPeeled','stickLoop','startLay','finishStick','endDrag','cancelStickerActivity','updateBrand'];
  vm.runInContext('const easeIO = u => u < 0 ? 0 : u > 1 ? 1 : .5 - .5 * Math.cos(Math.PI * u);\n'+names.map(fn).join('\n'),c);
  const run=s=>vm.runInContext(s,c);
  const tick=(count=1)=>{for(let i=0;i<count;i++){clock+=16;const active=frames.splice(0);active.forEach(cb=>cb(clock));}};
  const begin=(x=240,y=400,phase='peel')=>run(`gest={id:'s',el:originEl,from:'page',mode:'drag',origin:{...state.place.s}};startStick(gest,st,300,400,200,0,${x},${y},'${phase}');`);
  return {run,tick,begin,c,state,originEl,ids,rendered};
}
const plain=o=>JSON.parse(JSON.stringify(o));
test('full inline JavaScript parses',()=>new vm.Script(script));
test('stationary or resized stickers always face forward for every grab direction',()=>{
  const {run}=harness();
  const g=run(`(()=>{
    for(let i=0;i<32;i++){const a=i*Math.PI/16,n0={x:Math.cos(a),y:Math.sin(a)};
      for(const w of [42,200,420])for(const phase of ['peel','restick','free','hold','fly','home','settle','tray','lay']){
        const d={w,ar:.5,n0,phase,C:{x:1,y:2},P:{x:1,y:2},lay:1};
        const g=stickGeom(d);
        for(const [x,y] of [[0,0],[w,0],[0,w*.5],[w,w*.5]])if((x-g.A0.x)*g.n.x+(y-g.A0.y)*g.n.y>0)return {i,w,phase};
      }
    } return null;
  })()`);
  assert.equal(g,null);
});
test('left-edge peel holds face up; trace precisely matches saved cross-page drop',()=>{
  const {run,tick,begin,state,originEl}=harness();
  begin(); run('moveDrag(700,400)');tick(45);
  assert.equal(run('sdrag.phase'),'hold');
  assert.equal(run('fullyPeeled(sdrag,stickGeom(sdrag))'),false);
  const pl=plain(run('heldPlacement(sdrag)'));
  assert.equal(pl.page,'right');
  assert.equal(run('placementTrace.parentNode===faceEls.right'),true);
  assert.equal(parseFloat(run('placementTrace.style.left'))/100,pl.x);
  run('const release=gest;gest=null;endDrag(700,400,release,false)');tick(60);
  const {z,label,...saved}=state.place.s;
  assert.deepEqual(plain(saved),pl);assert.equal(label,false);
  assert.equal(run('sdrag'),null);assert.equal(run('placementTrace'),null);
  assert.equal(run('stickCv.style.display'),'none');assert.equal(run('StickCurl.ok'),true);assert.equal(originEl.style.visibility,'');
});
test('quick releases settle on intended page; incomplete peel returns to origin',()=>{
  let h=harness(), before=plain(h.state.place.s);
  h.begin();h.run('moveDrag(252,400)');h.tick(1);h.run('const g=gest;gest=null;endDrag(252,400,g,false)');h.tick(100);
  assert.deepEqual(plain(h.state.place.s),before);assert.equal(h.run('sdrag'),null);
  h=harness();h.begin();h.run('const g=gest;gest=null;endDrag(700,400,g,false)');h.tick(70);
  assert.equal(h.state.place.s.page,'right');assert.equal(h.run('sdrag'),null);
});
test('interruption clears overlay and trace, restores original, stale RAF cannot draw a new drag',()=>{
  const h=harness(), before=plain(h.state.place.s);
  h.begin();h.run('moveDrag(700,400)');h.tick(45);
  h.run('cancelStickerActivity()');
  assert.deepEqual(plain(h.state.place.s),before);
  assert.equal(h.run('placementTrace'),null);assert.equal(h.originEl.style.visibility,'');assert.equal(h.run('stickCv.style.display'),'none');
  h.run('st.gl={a:3,b:4}');h.begin();const previous=h.rendered.length;h.tick(1);
  assert.equal(h.rendered.length-previous,1);
});
test('cancelled and off-book drops never save a false destination',()=>{
  for(const cancel of [true,false]){
    const h=harness(), before=plain(h.state.place.s);h.begin();h.run('moveDrag(700,400)');h.tick(45);
    h.run(`const g=gest;gest=null;endDrag(980,400,g,${cancel})`);h.tick(100);
    assert.deepEqual(plain(h.state.place.s),before);assert.equal(h.run('sdrag'),null);assert.equal(h.run('placementTrace'),null);
  }
});
test('tray-size growth and shrink remain front-facing and guide is cleared after release',()=>{
  const h=harness();delete h.state.place.s;
  h.run("gest={id:'s',el:originEl,from:'tray',mode:'drag'};startStick(gest,st,300,780,40,0,282,780,'hold');sdrag.wT=168;sdrag.offX=sdrag.offY=0;moveDrag(700,400)");
  h.tick(60);assert.equal(h.run('sdrag.phase'),'hold');assert.equal(h.run('fullyPeeled(sdrag,stickGeom(sdrag))'),false);
  const pl=plain(h.run('heldPlacement(sdrag)'));h.run('const g=gest;gest=null;endDrag(700,400,g,false)');h.tick(60);
  assert.equal(h.state.place.s.s,pl.s);assert.equal(h.state.place.s.page,'right');assert.equal(h.run('placementTrace'),null);
});
test('header and document title follow personalized and reset names',()=>{
  const h=harness();
  h.state.texts={coverName:"Aisha's",coverTitle:'Dinosaur Album'};
  h.run('updateBrand()');assert.equal(h.ids['#brandName'].textContent,"Aisha's");assert.equal(h.ids['#brandTitle'].textContent,'Dinosaur Album');
  assert.equal(h.run('document.title'),"Aisha's Dinosaur Album");
  h.state.texts={};h.run('updateBrand()');assert.equal(h.run('document.title'),"Lyzal's Sticker Book");
});
