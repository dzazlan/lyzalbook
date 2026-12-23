// Run without dependencies: node --test craft-design.test.cjs
// Exercises actual design models, canvas drawing commands, DOM markup and
// texture-cache invalidation. Device rendering is a separate smoke test.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=fs.readFileSync(__dirname+'/index.html','utf8'),js=html.split('<script>')[1].split('</script>')[0];
function fn(name){
 const re=new RegExp('^function '+name+'\\(', 'm'),m=re.exec(js);assert.ok(m,name);
 const start=m.index,first=js.indexOf('\n',start);
 if(js.slice(start,first).trim().endsWith('}'))return js.slice(start,first);
 const end=js.indexOf('\n}',first);assert.ok(end>=0,name);return js.slice(start,end+2);
}
const plain=o=>JSON.parse(JSON.stringify(o));
function harness(){
 const state={place:{},leaves:[{f:'cover',b:'inside'},{f:'p1',b:'p2'},{f:'p3',b:'p4'},{f:'endpaper',b:'back'}],p:2,texts:{coverName:"Aisha's",coverTitle:'Animal Album'}};
 let draws=0,canvases=0;
 const canvas=(w,h)=>{canvases++;const ctx=new Proxy({measureText:t=>({width:t.length*8}),createPattern:()=>({})},{get(o,k){if(k in o)return o[k];return (...args)=>{assert.ok(args.every(a=>typeof a!=='number'||Number.isFinite(a)),String(k)+' received nonfinite value');if(['fill','stroke','fillRect','drawImage'].includes(k))draws++;};}});return {width:w,height:h,getContext:()=>ctx,toDataURL:()=> 'data:image/png;base64,MOCK'+canvases};};
 const c=vm.createContext({state,Math,Map,Set,Object,console,pw:400,ph:600,fontVer:0,DEG:Math.PI/180,stickers:new Map(),
   tileCanvas:(w,h,draw)=>{const cv=canvas(w,h);draw(cv.getContext());return cv;},WASHI_TILES:[canvas(10,10),canvas(10,10)],WASHI_URL:['data:a','data:b'],
   DOODLES:{plane:'<svg></svg>'},WINGS_SVG:'<svg></svg>',PLANE:()=>'<svg></svg>',STAR_SVG:()=>'<svg></svg>',
   esc:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),NOISE_TILE:canvas(10,10),pageNumber:id=>id.startsWith('p')?+id.slice(1):null,
   diagTile:(a,b,w)=>canvas(w,w),dotTile:(a,b,w)=>canvas(w,w),ctx:canvas(400,600).getContext()});
 const model=js.slice(js.indexOf('const CUTE_ART ='),js.indexOf('function normalizeDesign('));
 const extras=js.slice(js.indexOf('const PAPER_KEYS='),js.indexOf('function designTape('));
 const defs=['normalizeDesign','bookDesign','defaultBookText','blendColor','colorInk','designVariables','motifArt','designTape','designPaperColor','pagePatternInk','paperHTML','coverAttributes','coverEmblem','coverStamps','coverBackEmblem','pageSpec','decorHTML','texKey','rng'];
 const source=model+'\nconst DESIGN_ART=new Map(),TAPE_CACHE=new Map();\n'+extras+'\n'+js.slice(js.indexOf('const TEXT_DEFAULTS ='),js.indexOf('const textVal ='))+'\n'+defs.map(fn).join('\n');
 vm.runInContext(source,c);return {run:s=>vm.runInContext(s,c),state,stats:()=>({draws,canvases})};
}
test('all new and legacy presets normalize to valid, backward-compatible settings',()=>{
 const h=harness();
 const n=h.run('Object.keys(DESIGN_PRESETS).length');assert.equal(n,17);
 const result=plain(h.run('Object.entries(DESIGN_PRESETS).map(([key,p])=>[key,normalizeDesign({...p,preset:key})])'));
 for(const [key,d] of result){assert.equal(d.preset,key);for(const k of ['cover','trim','paper','desk','pageAccent'])assert.match(d[k],/^#[a-f0-9]{6}$/);assert.ok(d.pageMotif);assert.ok(d.binding);}
 const old=plain(h.run("normalizeDesign({preset:'rainbow',cover:'#524663',motif:'rainbow',photo:'data:image/jpeg;base64,AAA='})"));
 assert.equal(old.cover,'#524663');assert.equal(old.motif,'rainbow');assert.equal(old.photo,'data:image/jpeg;base64,AAA=');assert.equal(old.pageMotif,'match');
});
test('all sticker pack entries are original canvas art with visible drawing operations',()=>{
 const h=harness();const keys=plain(h.run('Object.keys(CUTE_ART)'));assert.equal(keys.length,24);
 for(const k of keys){const before=h.stats().draws;assert.equal(h.run(`drawCuteArt('${k}',384).width`),384);assert.ok(h.stats().draws>before,k);}
 assert.equal(h.run('Object.values(STICKER_PACKS).every(p=>p.items.every(k=>!!CUTE_ART[k]))'),true);
 assert.equal(h.run('new Set(Object.values(STICKER_PACKS).flatMap(p=>p.items)).size'),24);
});
test('page overrides are validated, independent of the cover and inherited only by the selected page',()=>{
 const h=harness();h.run("state.design=normalizeDesign({...DESIGN_PRESETS.bunny,preset:'bunny'});state.pageDesigns={p2:normalizePageOverride({paper:'#aabbcc',pageMotif:'fox',pageNumbers:'hide',paperPattern:'waves',cover:'#000000',grain:'bogus'})}");
 assert.equal(h.run("pageDesign('p2').paper"),'#aabbcc');assert.equal(h.run("pageDesign('p1').paper"),'#fff7ef');assert.equal(h.run("pageDesign('cover').motif"),'bunny');
 assert.equal(h.run("pageDesign('p2').motif"),'bunny');assert.equal(h.run("pageDesign('p2').pageMotif"),'fox');
 assert.equal(h.run("pageDesign('p2').grain"),'textured');assert.equal(h.run("pageSpec('p2','back',pageDesign('p2')).n"),0);
 assert.equal(h.run("pageSpec('p2','back',pageDesign('p2')).doodle.motif"),'fox');
 assert.equal(h.run("pageSpec('p1','front',pageDesign('p1')).doodle.motif"),'bunny');
});
test('new print patterns and frames exist in DOM and generate shared canvas drawing commands',()=>{
 const h=harness();
 for(const p of ['hearts','stars','gingham','confetti','waves','flowers']){
  const before=h.stats().draws;const fragment=h.run(`(()=>{const d=normalizeDesign({paperPattern:'${p}',pageFrame:'double',pageAccent:'#c1a2be',paper:'#fff4ef'}),sp=pageSpec('p2','back',d);pageTextureExtras(ctx,d,sp,400,600);return paperHTML(sp,d);})()`);
  assert.match(fragment,/paper-extra/);assert.match(fragment,/paper-frame double/);assert.ok(h.stats().draws>before,p);
 }
});
test('all cover themes produce valid material/binding/cover text markup',()=>{
 const h=harness(),keys=plain(h.run('Object.keys(DESIGN_PRESETS)'));
 for(const key of keys){const markup=h.run(`decorHTML('cover','front',normalizeDesign({...DESIGN_PRESETS['${key}'],preset:'${key}'}),state.texts)`);
  assert.match(markup,/data-cover-layout="[^"]+" data-material="[^"]+" data-binding="[^"]+"/);
  assert.match(markup,/Aisha's/);assert.match(markup,/Animal Album/);assert.ok(!markup.includes('undefined'));
 }
 assert.match(h.run("decorHTML('cover','front',normalizeDesign({...DESIGN_PRESETS.bunny,preset:'bunny'}),state.texts)"),/binding-bow/);
});
test('editing one page invalidates that page curl cache but not neighboring page textures',()=>{
 const h=harness();const a=h.run("texKey('p1')"),b=h.run("texKey('p2')");
 h.run("state.pageDesigns={p2:normalizePageOverride({paperPattern:'hearts',pageAccent:'#ff99aa'})}");
 assert.equal(h.run("texKey('p1')"),a);assert.notEqual(h.run("texKey('p2')"),b);
});
test('sticker drawer persists true sticker blobs, customization paths and version remain connected',()=>{
 assert.match(js,/await saveSticker\(cut,bordered\(cut,1,borderColor\),CUTE_ART\[k\]\[0\],\{decorative:true\}\)/);
 assert.match(js,/await DB\.put\(dbRecord\(st\)\)/);assert.match(js,/pageDesigns:Object\.fromEntries/);
 assert.match(js,/\$\('#trayPacks'\)\.onclick=openStickerPacks/);
 assert.match(js,/APP_VERSION = '13\.0'/);
});
