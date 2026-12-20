'use strict';
const id = name => document.getElementById(name);
const ink='#122f33', green='#006b61', rust='#b54822', light='#ced8d2', dim='#466364';
function svg(parent, tag, attrs, content) {
  const node = document.createElementNS('http://www.w3.org/2000/svg',tag);
  for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
  if (content !== undefined) node.textContent=content;
  parent.append(node);
  return node;
}
function line(s,x1,y1,x2,y2,stroke=light,width=1,dash='none'){
  svg(s,'line',{x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-dasharray':dash});
}
function label(s,x,y,text,color=ink,size=13,anchor='middle',weight=500){
  return svg(s,'text',{x,y,fill:color,'font-size':size,'font-family':'Arial, sans-serif',
    'font-weight':weight,'text-anchor':anchor},text);
}
function drawBeats(){
  const s=id('beats');
  for(const [hz,y,color] of [[16.59,69,rust],[13.125,143,green]]){
    const Y=t=>y-43*Math.cos(Math.PI*hz*t/1000)**2;
    label(s,9,y-53,hz+' Hz',color,13,'start',700);
    line(s,9,y,353,y);
    let d='';
    for(let i=0;i<=500;i++) d+=(i?'L':'M')+(9+i*.688)+' '+Y(i*.4);
    svg(s,'path',{d,stroke:color,fill:'none','stroke-width':2.4});
    svg(s,'path',{d:d+'L353 '+y+'H9Z',fill:color,opacity:.08});
    svg(s,'circle',{cx:267,cy:Y(150),r:4.8,fill:color});
  }
  line(s,267,18,267,147,ink,1.25,'3 4');
  label(s,267,14,'150 ms',ink,13,'middle',700);
  label(s,9,161,'0',dim,12,'start');label(s,353,161,'200 ms',dim,12,'end');
}
drawBeats();

const examples={
  pair:{name:'Two strings',read:'13.13',tone:null,
    text:'The reader picks the strong line 13.125 Hz above the open string.'},
  prediction:{name:'One quiet tone added',read:'16.59',tone:16.59,
    text:'Both strings are unchanged. The reader picks the added tone, 12 dB quieter.'},
  control:{name:'Quiet tone moved',read:'13.12',tone:1.25,
    text:'The added tone is now beside the open line. The reader picks the strong line again.'}
};
let mode='pair';
function drawPeaks(){
  const s=id('peaks'), w=s.clientWidth;
  s.replaceChildren();
  const X=x=>26+x*(w-55)/16.59;
  line(s,6,130,w-6,130);
  for(const f of [0,5,10,13.125,16.59]){
    line(s,X(f),130,X(f),134,dim);
    label(s,X(f),151,f,dim,w<420?11:13);
  }
  const extra=examples[mode].tone;
  const target=mode==='prediction'?16.59:13.125;
  const stems=[[0,1,green],[13.125,1,green]];
  if(extra!==null)stems.push([extra,.25,rust]);
  for(const [f,amplitude,color] of stems){
    const x=X(f),y=130-amplitude*86;
    line(s,x,130,x,y,color,3.5);
    svg(s,'circle',{cx:x,cy:y,r:5,fill:color});
    if(target===f)svg(s,'circle',{cx:x,cy:y,r:10,stroke:color,fill:'none','stroke-width':1.6});
  }
  label(s,X(0),27,'Open',green,13,'middle',700);
  label(s,X(13.125),27,'Barred',green,13,'middle',700);
  if(extra!==null)label(s,X(extra),86,'Added',rust,13,extra===1.25?'start':'middle',700);
  s.setAttribute('aria-label',id('caption').textContent+' Readout '+examples[mode].read+' Hz.');
}
function refresh(){
  for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
  const e=examples[mode];
  id('which').textContent=e.name;
  id('reading').textContent=e.read+' Hz';
  id('caption').textContent=e.text;
  id('download').href='sound/'+mode+'.wav';
  id('reading').style.color=mode==='prediction'?rust:green;
  drawPeaks();
}
// Both guides isolate known components. The graph and archived readout always refer to the full signal.
const view=()=>id('listenMode').value;
const slow=()=>view()==='guide'||view()==='reader';
const duration=()=>slow()?8:2;
const hints={
  guide:'The guide keeps one reference tone and brings the added tone up to the same level. Listen for a steady note, a quick pulse, then a slow swell.',
  reader:'Hear the two lines the reader chose, slowed down and equally strong. The pulse speeds up in the middle example and returns to the same rate in the last.',
  seventh:'Only the seventh partials and any extra tone are playing. The added tone has one quarter of the amplitude of either string component.',
  full:'The original two-second test sounds. All sixteen string components are playing. The added tone may be hard to pick out.'
};
function guideGap(){
  if(view()==='guide')return examples[mode].tone;
  return mode==='prediction'?16.59:13.125;
}
function pulse(){
  const s=id('envelope');
  s.parentElement.hidden=!slow();
  if(!slow())return;
  const w=s.clientWidth;
  const delta=guideGap();
  const hz=delta===null?0:delta/4;
  const phase=(delta===null||delta===13.125)?0:.19;
  const text=hz===0?'Steady reference':hz<1?'One swell every 3.2 s':hz.toFixed(2)+' pulses per second';
  id('pulseText').textContent=text;
  s.setAttribute('aria-label','Amplitude of the listening guide. '+text);
  s.replaceChildren();
  let d='';
  const level=t=>hz===0?.71:Math.abs(Math.cos(Math.PI*hz*t+phase));
  for(const sign of [-1,1]){
    for(let j=0;j<=1400;j++){
      const u=sign<0?j/1400:1-j/1400;
      d+=(d?'L':'M')+(u*w).toFixed(2)+' '+(22+sign*18*level(u*span)).toFixed(2);
    }
  }
  svg(s,'path',{d:d+'Z',fill:hz===0?green:rust,opacity:.71});
  line(s,0,22,w,22,ink,.6);
  svg(s,'line',{id:'now',x1:0,x2:0,y1:0,y2:44,stroke:ink,'stroke-width':2.5});
}
let context,source,frame,token=0,span=8,sequence=null;
const cache=new Map();
function getBuffer(){
  const key=mode+view();
  if(cache.has(key))return cache.get(key);
  const buffer=context.createBuffer(1,48000*duration(),48000),channel=buffer.getChannelData(0);
  const tones=[];
  if(slow()){
    const gap=guideGap(), amp=gap===null?.16:.16/Math.SQRT2;
    tones.push([437.5,amp,0]);
    if(gap!==null)tones.push([(1750+gap)/4,amp,gap===13.125?0:.38]);
  }else{
    for(let h=1;h<=8;h++){
      if(view()==='seventh'&&h!==7)continue;
      const f=250*h;
      tones.push([f,.04,0],[f+2.37*h-.011*h*(h*h-4),.04,0]);
    }
    const extra=examples[mode].tone;
    if(extra!==null)tones.push([1750+extra,.01,.38]);
  }
  for(let j=0;j<channel.length;j++){
    let v=0;
    const phase=2*Math.PI*j/48000;
    for(const [freq,amp,phi] of tones)v+=amp*Math.cos(freq*phase+phi);
    channel[j]=Math.round(32767*v)/32767;
  }
  cache.set(key,buffer);
  return buffer;
}
function playing(active){
  id('play').setAttribute('aria-label',active?'Stop playback':'Play the example');
  id('icon').setAttribute('d',active?'M5 5H19V19H5Z':'M6 3L21 12L6 21Z');
  id('compare').textContent=sequence?'Stop comparison':'Play all three';
}
function progress(t){
  id('time').textContent=t.toFixed(2)+' / '+span.toFixed(2)+' s';
  const x=(100*t/span)+'%';
  id('fill').style.width=x;
  const now=id('now');
  if(now){now.setAttribute('x1',x);now.setAttribute('x2',x)}
}
function update(){
  span=sequence&&slow()?3.2:duration();
  id('listenHint').textContent=hints[view()];
  refresh();pulse();progress(0);playing(false);
}
function stop(){
  token++;
  sequence=null;
  cancelAnimationFrame(frame);
  if(source){
    const now=context.currentTime;
    source.node.onended=null;
    const g=source.gain.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(0,now,.004);
    source.node.stop(now+.025);
    source=null;
  }
  update();
}
async function playPart(){
  const request=++token;
  update();
  playing(true);
  id('error').textContent='';
  try{
    context ||= new (window.AudioContext||window.webkitAudioContext)();
    await context.resume();
    if(request!==token)return;
    const node=context.createBufferSource(),gain=context.createGain();
    node.buffer=getBuffer();
    node.connect(gain).connect(context.destination);
    const now=context.currentTime+.015;
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(.55,now+.012);
    gain.gain.setValueAtTime(.55,now+span-.04);
    gain.gain.linearRampToValueAtTime(0,now+span);
    node.onended=()=>{
      if(request!==token)return;
      source=null;cancelAnimationFrame(frame);
      if(sequence?.length){mode=sequence.shift();playPart();return}
      sequence=null;playing(false);progress(span);
    };
    node.start(now,0,span);
    source={node,gain};
    playing(true);
    const tick=()=>{
      progress(Math.min(span,Math.max(0,context.currentTime-now)));
      frame=requestAnimationFrame(tick);
    };
    tick();
  }catch{
    if(request!==token)return;
    stop();
    id('error').textContent='Playback is unavailable. Download the full sound to listen.';
  }
}
id('play').onclick=()=>{
  const wasPlaying=!!source||!!sequence;
  stop();
  if(!wasPlaying)playPart();
};
id('compare').onclick=()=>{
  const wasComparing=!!sequence;
  stop();
  if(wasComparing)return;
  mode='pair';
  sequence=['prediction','control'];
  playPart();
};
function change(){
  const again=!!source;
  stop();
  if(again)playPart();
}
for(const b of document.querySelectorAll('[data-mode]')){
  b.onclick=()=>{mode=b.dataset.mode;change()};
}
id('listenMode').onchange=change;
window.addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
update();

const guesses=document.querySelectorAll('[data-guess]');
function reveal(answer){
  for(const b of guesses)b.setAttribute('aria-pressed',String(b.dataset.guess===answer));
  id('answer').textContent=answer==='reset'?'':(answer==='S'?'Yes. ':'')+
    'The two recorded lines were 13.62 Hz apart. The stiffness estimate missed by 0.495 Hz. The harmonic estimate missed by 2.970 Hz.';
  id('show').textContent=answer==='reset'?'Show the measurement':'Hide the measurement';
}
for(const b of guesses)b.onclick=()=>reveal(b.dataset.guess);
id('show').onclick=()=>reveal(id('answer').textContent?'reset':'show');
const measurements=[
  ['A1',4.41,18.16],['A2',3.51,null],['A3',2.56,null],
  ['B1',3.42,9.70],['B2',3.78,10.44],['B3',3.53,10.18],
  ['B4',4.50,13.91],['B5',4.26,14.01],['B6',4.74,13.62]
];
function comparison(){
  const s=id('comparison'), w=s.clientWidth;
  s.replaceChildren();
  const X=d=>32+(w-94)*(d+4)/8;
  const digits=w<420?11:13;
  for(const v of [-4,-2,0,2,4]){
    line(s,X(v),31,X(v),333,v===0?ink:light,1,v===0?'4 3':'2 4');
    label(s,X(v),351,(v>0?'+':'')+v,dim,digits);
  }
  label(s,X(0),21,'Harmonic',dim,12);
  measurements.forEach(([name,g2,g7],i)=>{
    const row=svg(s,'g',{}),a=i<3;
    const y=48+33*i+(a?0:10),p=X(a?3.465:-3.465);
    const delta=g7===null?null:g7-3.5*g2;
    const value=delta===null?'unread':(delta>=0?'+':'−')+Math.abs(delta).toFixed(3);
    svg(row,'title',{},name+' · '+value+(delta===null?'':' Hz'));
    label(row,2,y+4,name,ink,digits,'start',700);
    line(row,X(-4),y,X(4),y,light);
    if(delta!==null){
      const x=X(delta);
      line(row,p,y,x,y,dim,1.5);
      svg(row,'circle',{cx:x,cy:y,r:5,fill:green});
    }
    svg(row,'path',{d:'M'+p+' '+(y-5.5)+'l5.5 5.5 -5.5 5.5 -5.5 -5.5Z',fill:rust,stroke:'#fffefa'});
    label(row,w-1,y+4,value,delta===null?dim:green,digits,'end',600);
  });
  line(s,2,135,w-1,135);
}
comparison();
window.addEventListener('resize',()=>{drawPeaks();comparison();pulse()});

const selected=new Set(), keys=[];
function worst(triple){
  return triple.map(extra=>{
    const [j,k]=triple.filter(h=>h!==extra).sort((a,b)=>a-b);
    return {extra,j,k,product:j*k*(k-j)};
  }).sort((a,b)=>a.product-b.product)[0];
}
function evaluate(){
  for(const b of keys)b.setAttribute('aria-pressed',String(selected.has(Number(b.textContent))));
  const box=id('score');
  if(selected.size<3){
    box.textContent=selected.size===0?'Pick three numbers to see where the opponent puts the extra tone.':
      selected.size===1?'Choose two more partials.':'Choose one more partial.';
    return;
  }
  const {extra,j,k,product}=worst([...selected]);
  box.textContent='The opponent puts the extra line at '+extra+'. That leaves '+j+' and '+k+
    '. Two possible values of c can still be '+(200/product).toFixed(3)+' millihertz apart. '+
    (product===56?'That’s as tight as you can make it.':'Can you make the gap smaller?');
}
for(let i=2;i<=8;i++){
  const b=document.createElement('button');
  b.type='button';b.textContent=String(i);b.setAttribute('aria-pressed','false');
  b.onclick=()=>{
    if(selected.has(i)) selected.delete(i);
    else{
      if(selected.size===3)selected.delete(selected.values().next().value);
      selected.add(i);
    }
    evaluate();
  };
  document.querySelector('.choices').append(b);
  keys.push(b);
}
id('reset').onclick=()=>{selected.clear();evaluate()};
id('optimum').onclick=()=>{selected.clear();[3,7,8].forEach(x=>selected.add(x));evaluate()};
