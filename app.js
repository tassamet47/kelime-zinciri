(function(){
'use strict';
var D=window.DATA,TR='tr-TR';
var WORDS=D.words.split(' '),SET=new Set(WORDS);
var PUZ=D.puzzles.split(' ').map(function(s){return s.split('-')});
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var $=function(id){return document.getElementById(id)};
var AL='ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ';

/* ---- sözlük grafiği ---- */
var buckets=new Map();
WORDS.forEach(function(w){for(var i=0;i<w.length;i++){var k=w.length+w.slice(0,i)+'*'+w.slice(i+1);var a=buckets.get(k);if(!a)buckets.set(k,a=[]);a.push(w)}});
function neighbors(w){var r=[];for(var i=0;i<w.length;i++){var a=buckets.get(w.length+w.slice(0,i)+'*'+w.slice(i+1))||[];for(var j=0;j<a.length;j++)if(a[j]!==w)r.push(a[j])}return r}
function solve(a,b){
  if(a===b)return [a];var par={};par[a]=null;var q=[a],h=0;
  while(h<q.length){var x=q[h++];var n=neighbors(x);for(var i=0;i<n.length;i++){var y=n[i];if(!(y in par)){par[y]=x;if(y===b){var p=[y];while(par[p[0]]!==null)p.unshift(par[p[0]]);return p}q.push(y)}}}
  return null;
}

/* ---- kayıt ---- */
var KEY='kelime-zinciri-v1';
function load(){try{var s=JSON.parse(localStorage.getItem(KEY));if(s&&s.days)return s}catch(e){}return {days:{},stats:{solved:0,played:0,streak:0,best:0,perfect:0,last:''}}}
var S=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

/* ---- tarih ---- */
function pad(n){return (n<10?'0':'')+n}
function keyOf(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function parseKey(k){var p=k.split('-');return new Date(+p[0],+p[1]-1,+p[2])}
function dayIdx(k){var p=k.split('-'),e=D.epoch.split('-');return Math.round((Date.UTC(+p[0],+p[1]-1,+p[2])-Date.UTC(+e[0],+e[1]-1,+e[2]))/864e5)}
function puzzleFor(k){var i=dayIdx(k),n=PUZ.length;var p=PUZ[((i%n)+n)%n];return (Math.floor(i/n)%2)?[p[1],p[0]]:[p[0],p[1]]}
var MONTHS=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
function dateLabel(k){var d=parseKey(k);return d.getDate()+' '+MONTHS[d.getMonth()]}
var TODAY=keyOf(new Date());

/* ---- yardımcılar ---- */
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function up(s){return s.toLocaleUpperCase(TR)}
function plural(n){return n+' hamle'}
function diffIdx(a,b){for(var i=0;i<a.length;i++)if(a[i]!==b[i])return i;return -1}

/* ---- görünüm ---- */
var view='home';
function show(v){
  view=v;['home','game','result','stats'].forEach(function(x){$('v-'+x).hidden=(x!==v)});
  var tabv=v==='game'||v==='result'?null:v;
  document.querySelectorAll('.tab').forEach(function(t){var on=t.dataset.view===(tabv==='home'?'home':tabv);t.classList.toggle('on',on);if(on)t.setAttribute('aria-current','page');else t.removeAttribute('aria-current')});
  $('tabs').hidden=(v==='game');
  window.scrollTo(0,0);
}

/* ---- karşılama ---- */
var heroTimer=null;
function wordTiles(w,cls,start){var d=el('div','hw '+(cls||''));d.style.setProperty('--n',w.length);for(var i=0;i<w.length;i++){var t=el('span','t',w[i]);t.style.setProperty('--i',start+i);d.appendChild(t)}return d}
function renderHero(p){
  var h=$('heroWords');h.innerHTML='';var n=Math.max(p[0].length,p[1].length);h.style.setProperty('--n',n);
  h.setAttribute('aria-label',p[0]+' → '+p[1]);
  h.appendChild(wordTiles(p[0],'',0));var ar=el('span','arrow','→');ar.style.setProperty('--n',p[0].length);h.appendChild(ar);h.appendChild(wordTiles(p[1],'tg',p[0].length));
  var path=solve(p[0],p[1]);var opt=path?path.length-1:0;
  clearInterval(heroTimer);var c=$('optCount');
  if(reduce){c.textContent=opt;return}
  var v=opt+9;c.textContent=v;
  setTimeout(function(){heroTimer=setInterval(function(){v--;c.textContent=v;if(v<=opt)clearInterval(heroTimer)},85)},450);
}
function renderHome(){
  var p=puzzleFor(TODAY);$('dayLabel').textContent='Bugünün zinciri · '+dateLabel(TODAY);
  renderHero(p);
  var d=S.days[TODAY],b=$('btnStart');
  if(d&&d.done){b.textContent='Sonucu gör';$('homeNote').textContent='Bugünkü zinciri tamamladın. Yeni zincir gece yarısı açılır.'}
  else if(d&&d.chain&&d.chain.length>1){b.textContent='Devam et · '+(d.chain.length-1)+' hamle';$('homeNote').textContent='Yarım kalan zincirin seni bekliyor.'}
  else{b.textContent='Başla';$('homeNote').textContent='Kayıt yok, reklam yok. İlerlemen yalnızca bu cihazda saklanır.'}
  var c=$('homeChips');c.innerHTML='';
  c.appendChild(el('span','chip','🔥 Seri: '+S.stats.streak+' gün'));
  c.appendChild(el('span','chip','✅ Çözülen: '+S.stats.solved));
  if(S.stats.perfect)c.appendChild(el('span','chip','⭐ Kusursuz: '+S.stats.perfect));
  renderChallenge();
}
var CH=null;
function parseHash(){
  var m=/[#&]m=([^&]+)/.exec(location.hash);if(!m)return null;
  var w;try{w=decodeURIComponent(m[1]).split('-')}catch(e){return null}
  if(w.length!==2)return null;w=w.map(up);if(!SET.has(w[0])||!SET.has(w[1])||w[0]===w[1]||w[0].length!==w[1].length)return null;
  if(!solve(w[0],w[1]))return null;var s=/[#&]s=(\d+)/.exec(location.hash);return {p:w,score:s?+s[1]:null};
}
function renderChallenge(){
  var b=$('challengeBanner');CH=parseHash();if(!CH){b.hidden=true;return}
  b.hidden=false;b.innerHTML='';
  b.appendChild(el('div','',(CH.score?'Bir arkadaşın '+CH.p[0]+' → '+CH.p[1]+' zincirini '+plural(CH.score)+'de çözdü. Sen kaç hamlede çözersin?':'Bir arkadaşın sana meydan okudu: '+CH.p[0]+' → '+CH.p[1]+'. Hızlı çözebilir misin?')));
  var bt=el('button','','Meydan okumayı kabul et');bt.type='button';bt.onclick=function(){startGame('challenge',CH.p,CH.score)};b.appendChild(bt);
}

/* ---- oyun durumu ---- */
var G=null,draft='',sel=0,hintPos=-1,revT=0;
function startGame(mode,p,friend){
  var path=solve(p[0],p[1]);
  G={mode:mode,start:p[0],target:p[1],path:path,opt:path.length-1,chain:[p[0]],hints:0,done:false,gave:false,friend:friend||null};
  if(mode==='daily'){var d=S.days[TODAY];if(d&&d.chain&&d.chain[0]===p[0]){G.chain=d.chain.slice();G.hints=d.hints||0;if(d.done){G.done=true;G.gave=!!d.gave;showResult();return}}}
  clearTimeout(revT);draft=G.chain[G.chain.length-1];sel=0;hintPos=-1;
  $('modeLabel').textContent=mode==='daily'?'Günlük · '+dateLabel(TODAY):mode==='free'?'Serbest oyun':mode==='oda'?'Yarış · '+OD.no+'. tur':'Meydan okuma';
  $('msg').textContent='';$('msg').className='msg';
  $('btnHint').hidden=mode==='oda';$('btnGive').textContent=mode==='oda'?'Bu turu geçelim':'🏳 Pes et';$('btnGive').disabled=false;$('yaris').hidden=mode!=='oda';
  show('game');renderGame();
  setMsg('Bir harfe dokun, yeni harfi seç: doğruysa hemen eklenir.','');
}
function last(){return G.chain[G.chain.length-1]}
function setMsg(t,c){var m=$('msg');m.textContent=t;m.className='msg'+(c?' '+c:'')}
function renderGame(bad,isNew){
  var lad=$('ladder'),n=G.start.length;lad.innerHTML='';lad.style.setProperty('--n',n);
  $('sMoves').textContent=G.chain.length-1;$('sOpt').textContent=G.opt;$('sHints').textContent=G.hints;
  function row(word,cls,no,prev){
    var r=el('div','lrow '+cls);var ci=prev?diffIdx(prev,word):-1;
    r.appendChild(el('span','no',no));
    for(var i=0;i<n;i++){var t=el('span','t',word[i]);t.style.setProperty('--i',i);if(i===ci)t.classList.add('ch');r.appendChild(t)}
    return r}
  function link(c,dash){var l=el('div','link'+(dash?' dash':''));l.style.setProperty('--c',c);return l}
  /* Son kelime ayrı bir satırda tekrar gösterilmez: düzenlenen satır son kelimenin kendisidir.
     Geçerli bir harf değişince eski kelime sabitlenir, yeni kelime bir alt satırda devam eder. */
  var L=G.chain.length,fixedN=G.done?L:L-1;
  for(var k=0;k<fixedN;k++){
    if(k)lad.appendChild(link(diffIdx(G.chain[k-1],G.chain[k])));
    var isEnd=G.done&&k===L-1;
    lad.appendChild(row(G.chain[k],'done'+(isEnd?' end':''),k?String(k):'▶',k?G.chain[k-1]:null));
  }
  if(!G.done){
    if(L>1)lad.appendChild(link(diffIdx(G.chain[L-2],G.chain[L-1])));
    var base=last(),prev=L>1?G.chain[L-2]:null,pc=prev?diffIdx(prev,base):-1;
    var r=el('div','lrow draft'+(bad?' bad':'')+(isNew?' new':''));r.appendChild(el('span','no',L>1?String(L-1):'▶'));
    for(var i=0;i<n;i++){
      var t=el('button','t',draft[i]);t.type='button';t.id='dt'+i;t.style.setProperty('--i',i);t.setAttribute('aria-label',(i+1)+'. harf: '+draft[i]+(i===sel?', seçili':''));
      if(i===sel)t.classList.add('sel');if(draft[i]!==base[i])t.classList.add('chg');else if(i===pc)t.classList.add('ch');if(draft[i]===G.target[i])t.classList.add('hit');if(i===hintPos)t.classList.add('hintp');
      (function(ix){t.onclick=function(){sel=ix;renderGame();markKeys()}})(i);r.appendChild(t)}
    lad.appendChild(r);lad.appendChild(link(0,true));
    var tr=el('div','lrow tg');tr.appendChild(el('span','no','⚑'));
    for(var j=0;j<n;j++)tr.appendChild(el('span','t',G.target[j]));
    lad.appendChild(tr);
  }
  $('btnUndo').disabled=G.chain.length<2||G.done;$('btnHint').disabled=G.done;
  var d=lad.querySelector('.draft');if(d&&isNew)d.scrollIntoView({block:'center',behavior:reduce?'auto':'smooth'});
  markKeys();
}
function markKeys(){document.querySelectorAll('.key[data-k]').forEach(function(k){k.classList.toggle('cur',!!G&&!G.done&&k.dataset.k===draft[sel])})}

function typeLetter(ch){
  if(!G||G.done)return;var base=last();hintPos=-1;
  clearTimeout(revT);
  if(ch===base[sel]){draft=base;setMsg('Bu harf zaten orada, farklı bir harf seç.','err');renderGame();return}
  var a=base.split('');a[sel]=ch;draft=a.join('');
  submit();
}
function resetDraft(){if(!G||G.done)return;draft=last();hintPos=-1;setMsg('','');renderGame()}
function submit(){
  if(!G||G.done)return;var base=last();
  if(draft===base){fail('Önce bir harfi değiştir.');return}
  if(!SET.has(draft)){fail('“'+draft+'” sözlükte yok.');return}
  if(G.chain.indexOf(draft)>=0){fail('“'+draft+'” zincirde zaten var.');return}
  clearTimeout(revT);
  G.chain.push(draft);hintPos=-1;
  if(draft===G.target){finish(true);return}
  persist();setMsg('✓ '+draft+' eklendi.','good');renderGame(false,true);odaAdim();
}
function fail(t){setMsg(t,'err');renderGame(true);clearTimeout(revT);var g=G;revT=setTimeout(function(){if(G===g&&!G.done){draft=last();renderGame()}},520);if(navigator.vibrate)try{navigator.vibrate(60)}catch(e){}}
function persist(){if(G.mode==='daily'){S.days[TODAY]={chain:G.chain.slice(),hints:G.hints,done:G.done,gave:G.gave,opt:G.opt,start:G.start,target:G.target};save()}}
function undo(){if(!G||G.done||G.chain.length<2)return;G.chain.pop();draft=last();hintPos=-1;persist();setMsg('Son hamle geri alındı.','');renderGame();odaAdim()}
function hint(){
  if(!G||G.done||G.mode==='oda')return;var p=solve(last(),G.target);
  if(!p){setMsg('Bu kelimeden hedefe yol yok. Bir hamleyi geri al.','err');return}
  var nx=p[1],i=diffIdx(last(),nx);G.hints++;sel=i;hintPos=i;draft=last();persist();
  setMsg('İpucu: '+(i+1)+'. harfi değiştir → '+nx[i],'tip');renderGame();
}
function giveUp(){
  if(!G||G.done)return;if(G.mode==='oda'){odaGec();return}if(!window.confirm('Pes edip çözümü görmek istiyor musun?'))return;
  G.chain=G.path.slice();G.gave=true;finish(false);
}
function finish(win){
  G.done=true;if(G.mode==='oda'){renderGame();odaVardi();return}
  if(G.mode==='daily'){
    var st=S.stats;st.played++;
    if(win&&!G.gave){st.solved++;var y=new Date(parseKey(TODAY));y.setDate(y.getDate()-1);st.streak=(st.last===keyOf(y))?st.streak+1:1;st.last=TODAY;if(st.streak>st.best)st.best=st.streak;if(G.chain.length-1===G.opt)st.perfect++}
    else st.streak=0;
    persist();
  }
  showResult();
}

/* ---- sonuç ---- */
function rating(extra){return extra===0?'Kusursuz zincir!':extra<=1?'Harika gidiyorsun!':extra<=3?'Güzel zincir!':'Zincir tamam!'}
function squares(){var m=G.chain.length-1,s='';for(var i=0;i<m;i++)s+=i<G.opt?'🟦':'🟧';return s}
function showResult(){
  odaDugme(false);
  var m=G.chain.length-1,win=!G.gave,extra=m-G.opt;
  $('rEyebrow').textContent=(G.mode==='daily'?'Günlük · '+dateLabel(TODAY):G.mode==='free'?'Serbest oyun':'Meydan okuma');
  $('rTitle').textContent=win?rating(extra):'Çözüm gösterildi';
  var w=$('rWords');w.innerHTML='';w.style.setProperty('--n',G.start.length);w.appendChild(wordTiles(G.start,'',0));var ar=el('span','arrow','→');ar.style.setProperty('--n',0);w.appendChild(ar);w.appendChild(wordTiles(G.target,'tg',0));
  $('rMine').previousElementSibling.textContent='Sen';$('rBest').textContent=plural(G.opt);$('rMine').textContent=win?plural(m):'—';
  var c=$('rChain');c.innerHTML='';
  G.chain.forEach(function(x,i){if(i)c.appendChild(el('span','','→'));c.appendChild(el('span','w'+(i===0?' s':i===G.chain.length-1?' e':''),x))});
  $('rSquares').textContent=win?squares():'';
  var meta=[];if(G.hints)meta.push('💡 '+G.hints+' ipucu');
  if(win&&G.friend)meta.push(m<G.friend?'Arkadaşını geçtin! ('+plural(G.friend)+')':m===G.friend?'Arkadaşınla berabere ('+plural(G.friend)+')':'Arkadaşın '+plural(G.friend)+'de çözmüştü');
  if(win&&extra===0)meta.push('Optimumu yakaladın ⭐');
  $('rMeta').textContent=meta.join(' · ');
  $('shareFb').hidden=true;
  $('btnShare').textContent=win?'Meydan oku & paylaş':'Zinciri paylaş';
  $('nextIn').textContent=G.mode==='daily'?'Yeni günlük zincir gece yarısı açılır.':'';
  show('result');
  if(win&&!G.reloaded)confetti(extra===0?160:90);
}
function shareUrl(){var b=location.href.split('#')[0];return b+'#m='+encodeURIComponent(G.start+'-'+G.target)+'&s='+(G.chain.length-1)}
function shareText(){
  var m=G.chain.length-1,t='🔗 Kelime Zinciri'+(G.mode==='daily'?' · '+dateLabel(TODAY):'')+'\n'+G.start+' → '+G.target+'\n';
  t+=G.gave?'Çözemedim, en iyi yol '+plural(G.opt)+'.\n':plural(m)+' (en iyi: '+G.opt+')'+(G.hints?' · 💡'+G.hints:'')+'\n'+squares()+'\n';
  return t+'Benden hızlı çözdün mü?\n'+shareUrl();
}
function copyText(t){
  if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(t);
  return new Promise(function(res,rej){try{var a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();var ok=document.execCommand('copy');a.remove();ok?res():rej()}catch(e){rej(e)}});
}
function shareFallback(t){
  var done=function(msg){$('shareMsg').textContent=msg;$('waLink').href='https://wa.me/?text='+encodeURIComponent(t);$('shareFb').hidden=false};
  copyText(t).then(function(){done('Panoya kopyalandı.')},function(){done('Kopyalanamadı, WhatsApp ile gönderebilirsin.')});
}
function cardBlob(){
  var go=function(){return new Promise(function(r){drawCard().toBlob(r,'image/png')})};
  if(document.fonts&&document.fonts.load)return Promise.all([document.fonts.load('700 40px "IBM Plex Mono"'),document.fonts.load('italic 800 40px "Fraunces"'),document.fonts.load('italic 600 40px "Fraunces"')]).then(go,go);
  return go();
}
function doShare(){
  var u=shareUrl();
  HG1X.share({heading:'Zincirini paylaş',title:'Kelime Zinciri',text:shareText().replace(u,'').trim(),url:u,filename:'kelime-zinciri.png',image:cardBlob});
}

/* ---- paylaşım kartı (PNG) ---- */
function drawCard(){
  var W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;var x=cv.getContext('2d');
  var g=x.createLinearGradient(0,0,W,H);x.fillStyle='#F4ECDD';x.fillRect(0,0,W,H);x.fillStyle='rgba(31,26,23,.07)';for(var gx=0;gx<W;gx+=14)for(var gy=0;gy<H;gy+=14){x.fillRect(gx,gy,2,2)}x.fillStyle='#D8402A';x.fillRect(0,0,W,16);
  x.textAlign='center';x.fillStyle='#D8402A';x.font='700 36px "IBM Plex Mono",monospace';x.fillText('KELİME ZİNCİRİ'+(G.mode==='daily'?' · '+dateLabel(TODAY).toLocaleUpperCase(TR):''),W/2,110);
  var m=G.chain.length-1,n=G.start.length,ts=Math.min(96,(W-160)/(n*2)-14);
  function tiles(w,cx,col){var tw=n*(ts+10)-10,x0=cx-tw/2;for(var i=0;i<n;i++){var xx=x0+i*(ts+10);x.fillStyle='#1F1A17';rr(x,xx+6,206,ts,ts*.9,10);x.fill();x.fillStyle=col;rr(x,xx,200,ts,ts*.9,10);x.fill();x.lineWidth=4;x.strokeStyle='#1F1A17';x.stroke();x.fillStyle=col==='#D8402A'?'#fff':'#1F1A17';x.font='700 '+Math.round(ts*.52)+'px "IBM Plex Mono",monospace';x.textBaseline='middle';x.fillText(w[i],xx+ts/2,200+ts*.46)}}
  tiles(G.start,W/2-(n*(ts+10))/2-40,'#FFF9EE');x.fillStyle='#D8402A';x.font='800 56px "Fraunces",serif';x.fillText('→',W/2,200+ts*.46);tiles(G.target,W/2+(n*(ts+10))/2+40,'#D8402A');
  x.textBaseline='alphabetic';x.fillStyle='#1F1A17';x.font='italic 800 84px "Fraunces",serif';
  x.fillText(G.gave?'Çözüm gösterildi':(m===G.opt?'Kusursuz zincir!':plural(m)+' ile bitti'),W/2,470);
  x.font='700 42px "IBM Plex Mono",monospace';x.fillStyle='#4A423B';x.fillText('En iyi: '+plural(G.opt)+(G.gave?'':'  ·  Sen: '+plural(m)),W/2,545);
  // zincir
  var ws=G.chain,cy=620,rowH=Math.min(70,(H-760)/ws.length),tw=44;
  ws.forEach(function(w,i){var y=cy+i*rowH;x.fillStyle=i===0?'#1F1A17':i===ws.length-1?'#D8402A':'#4A423B';x.font='700 '+Math.min(48,rowH*.72)+'px "IBM Plex Mono",monospace';x.fillText(w,W/2,y+rowH*.6);
    if(i){x.strokeStyle='#E8A80C';x.lineWidth=4;var yy=y-rowH*.12;rr(x,W/2-10,yy-8,20,rowH*.3,8);x.stroke()}});
  x.fillStyle='#4A423B';x.font='italic 600 36px "Fraunces",serif';x.fillText('Benden hızlı çözdün mü?',W/2,H-110);
  x.fillStyle='#D8402A';x.font='700 28px "IBM Plex Mono",monospace';x.fillText('Her Gün 1 Proje · hergun1site',W/2,H-60);
  return cv;
}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function saveCard(){ doShare(); }

/* ---- konfeti ---- */
function confetti(n){
  if(reduce)return;var cv=$('confetti'),c=cv.getContext('2d');cv.width=innerWidth;cv.height=innerHeight;
  var cols=['#D8402A','#E8A80C','#1F1A17','#2F7A55','#FFF9EE'],P=[];
  for(var i=0;i<n;i++)P.push({x:innerWidth/2,y:innerHeight*.35,vx:(Math.random()-.5)*14,vy:-Math.random()*13-3,s:5+Math.random()*7,r:Math.random()*6,vr:(Math.random()-.5)*.4,c:cols[i%cols.length]});
  var t0=performance.now();
  (function f(t){var e=t-t0;c.clearRect(0,0,cv.width,cv.height);
    P.forEach(function(p){p.vy+=.28;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;c.save();c.translate(p.x,p.y);c.rotate(p.r);c.fillStyle=p.c;c.globalAlpha=Math.max(0,1-e/3200);c.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);c.restore()});
    if(e<3200)requestAnimationFrame(f);else c.clearRect(0,0,cv.width,cv.height)})(t0);
}

/* ---- seri ---- */
function renderStats(){
  var s=S.stats;$('stStreak').textContent=s.streak;$('stBest').textContent=s.best;$('stSolved').textContent=s.solved;$('stPerfect').textContent=s.perfect;
  var c=$('cal');c.innerHTML='';
  for(var i=27;i>=0;i--){var d=new Date();d.setDate(d.getDate()-i);var k=keyOf(d),r=S.days[k],cl='';
    if(r&&r.done)cl=r.gave?'l':(r.chain.length-1===r.opt?'p':'w');
    var e=el('i',cl,String(d.getDate()));e.title=dateLabel(k);c.appendChild(e)}
}

/* ---- serbest ---- */
var lastFree=-1;
function freePlay(){
  var i;do{i=Math.floor(Math.random()*PUZ.length)}while(i===lastFree&&PUZ.length>1);lastFree=i;
  var p=PUZ[i].slice();if(Math.random()<.5)p.reverse();startGame('free',p);
}

/* ---- uzaktan yarış ---- */
// Herkese aynı iki kelime gelir, hedefe ilk varan turu alır. Sırayı odayı kuranın cihazı belirler.
var OD={no:0,skor:{},yer:{},gec:{},p:null,son:null};
var oda=new Oda({on:'kelime',max:8,isim:'Kelime Zinciri',baslik:'Arkadaşınla yarış',acik:'Odayı kur, linki gönder. Aynı iki kelime gelir, hedefe ilk varan kazanır.',davet:'Aynı iki kelimeyle yarışacaksınız. Adını yaz, gir.',basla:'Yarışı başlat',
  renk:{zemin:'#FFF9EE',yazi:'#1F1A17',ana:'#D8402A',anay:'#fff',alan:'#EADFCB',perde:'rgba(31,26,23,.6)',kose:'10px',font:"'Instrument Sans',system-ui,sans-serif",bas:"italic 800 30px/1.1 'Fraunces',Georgia,serif"}});
function odaDugme(on){['btnShare','btnCard'].forEach(function(x){$(x).hidden=on});var b=$('btnAgain');b.disabled=on&&!oda.ev;b.textContent=on?(oda.ev?'Sıradaki kelimeler':'Sıradaki tur bekleniyor'):'Yeni serbest zincir'}
function uzak(w){var p=solve(w,G.target);return p?p.length-1:null}
function yarisCiz(){var e=$('yaris');e.innerHTML='';oda.O.forEach(function(o){var y=OD.yer[o.id]||[0,G.opt],d=el('span','yr'+(o.id===oda.ben?' ben':'')+(o.var?'':' yok'));d.appendChild(el('b','',o.id===oda.ben?'Sen':o.ad));d.appendChild(el('i','',OD.gec[o.id]?'geçti':y[1]===0?'vardı':y[1]==null?'çıkmazda':y[1]+' adım kaldı'));e.appendChild(d)})}
function odaTurKur(){var L=PUZ.filter(function(p){var n=solve(p[0],p[1]).length-1;return n>=3&&n<=5}),p;do{p=L[Math.floor(Math.random()*L.length)].slice()}while(OD.p&&OD.p.slice().sort().join()===p.slice().sort().join());if(Math.random()<.5)p.reverse();oda.oyun(1);var v={no:OD.no+1,p:p,skor:OD.skor};oda.yolla('tur',v);odaTur(v)}
function odaTur(v){OD.no=v.no;OD.p=v.p;OD.skor=v.skor;OD.yer={};OD.gec={};OD.son=null;oda.pencereKapat();startGame('oda',v.p);yarisCiz();setMsg('Hedefe ilk sen var.','')}
function bildir(t,m,f){if(oda.ev)f(m,'h');else oda.yolla(t,m)}
function odaAdim(){if(G.mode!=='oda')return;bildir('yer',{no:OD.no,y:[G.chain.length-1,uzak(last())]},odaYer)}
function odaYay(){if(oda.ev)oda.yolla('durum',{no:OD.no,yer:OD.yer,gec:OD.gec});yarisCiz()}
function odaYer(m,id){if(m.no!==OD.no||OD.son)return;OD.yer[id]=m.y;odaYay()}
function odaGec(){$('btnGive').disabled=true;bildir('gec',{no:OD.no},odaGecti);setMsg('Herkes geçince yeni kelimeler gelir. Bu arada oynamaya devam edebilirsin.','')}
function odaGecti(m,id){if(m.no!==OD.no||OD.son)return;OD.gec[id]=1;odaYay();gecBak()}
function gecBak(){if(oda.ev&&!OD.son&&G&&G.mode==='oda'&&oda.varlar.every(function(o){return OD.gec[o.id]}))odaBitir(null,G.path)}
function odaVardi(){setMsg('Vardın!','good');bildir('vardi',{no:OD.no,z:G.chain},odaVaran)}
function odaVaran(m,id){if(m.no!==OD.no||OD.son)return;var z=m.z;if(!Array.isArray(z)||z[0]!==OD.p[0]||z[z.length-1]!==OD.p[1]||!z.every(function(w,i){return SET.has(w)&&(!i||neighbors(z[i-1]).indexOf(w)>=0)}))return;odaBitir(id,z)}
function odaBitir(id,z){if(id)OD.skor[id]=(OD.skor[id]||0)+1;OD.son={no:OD.no,p:OD.p,id:id,ad:id?(oda.kisi(id)||{}).ad:'',z:z,skor:OD.skor};oda.yolla('sonuc',OD.son);odaSonuc(OD.son)}
function odaSonuc(v){var benim=v.id===oda.ben;OD.no=v.no;OD.p=v.p;OD.skor=v.skor;OD.son=v;oda.pencereKapat();clearTimeout(revT);var opt=solve(v.p[0],v.p[1]);G={mode:'oda',start:v.p[0],target:v.p[1],path:opt,opt:opt.length-1,chain:v.z,hints:0,done:true,gave:true};showResult();
  $('rEyebrow').textContent='Yarış · '+v.no+'. tur';$('rTitle').textContent=!v.id?'Bu tur geçildi':benim?'Kazandın!':v.ad+' kazandı';$('rMine').textContent=v.id?plural(v.z.length-1):'—';$('rMine').previousElementSibling.textContent=v.id?(benim?'Sen':v.ad):'Kazanan';
  $('rMeta').textContent=oda.O.map(function(o){return (o.id===oda.ben?'Sen':o.ad)+' '+(v.skor[o.id]||0)}).join(' · ');$('nextIn').textContent='';odaDugme(true);if(benim)confetti(110)}
oda.dinle('basla',function(){OD.no=0;OD.skor={};OD.son=null;odaTurKur()}).dinle('tur',odaTur).dinle('yer',odaYer).dinle('gec',odaGecti).dinle('vardi',odaVaran).dinle('sonuc',odaSonuc)
  .dinle('durum',function(v){if(v.no!==OD.no||!G||G.mode!=='oda')return;OD.yer=v.yer;OD.gec=v.gec;if(!G.done||view==='game')yarisCiz()})
  .dinle('liste',function(){if(G&&G.mode==='oda'&&view==='game')yarisCiz()}).dinle('cikti',function(id,o,tam){oda.bildir(o.ad+(tam?' çıktı':' koptu, dönebilir'));gecBak()})
  .dinle('katil',function(id){if(oda.oyunda&&!OD.son)oda.yolla('tur',{no:OD.no,p:OD.p,skor:OD.skor},id)})
  .dinle('geri',function(id){if(!oda.oyunda)return;if(OD.son)oda.yolla('sonuc',OD.son,id);else oda.yolla('sur',{no:OD.no,p:OD.p,skor:OD.skor},id)}).dinle('sur',function(v){if(!G||G.mode!=='oda'||v.no!==OD.no)odaTur(v);else if(G.done)odaVardi()})
  .dinle('bitti',function(n){if(G&&G.mode==='oda'){renderHome();show('home')}oda.bildir(n==='ev'?'Odayı kuran çıktı':'Bağlantı kurulamadı',4000)});
$('btnOda').onclick=function(){oda.pencere()};

/* ---- olaylar ---- */
function openDaily(){startGame('daily',puzzleFor(TODAY))}
$('btnStart').onclick=openDaily;
$('btnFree').onclick=freePlay;
$('btnBack').onclick=function(){if(oda.kod)oda.kapat();if(G&&G.mode==='daily')persist();renderHome();show('home')};
$('brand').onclick=function(e){e.preventDefault();if(oda.kod)oda.kapat();renderHome();show('home')};
$('btnHome').onclick=function(){if(oda.kod)oda.kapat();renderHome();show('home')};
$('btnAgain').onclick=function(){if(G&&G.mode==='oda'&&oda.kod){if(oda.ev)odaTurKur();return}freePlay()};
$('btnShare').onclick=doShare;
$('btnCard').onclick=saveCard;
$('btnHint').onclick=hint;$('btnUndo').onclick=undo;$('btnGive').onclick=giveUp;
$('btnReset').onclick=function(){if(window.confirm('Tüm ilerleme ve istatistikler silinsin mi?')){try{localStorage.removeItem(KEY)}catch(e){}S=load();renderStats();renderHome()}};
document.querySelectorAll('.tab').forEach(function(t){t.onclick=function(){var v=t.dataset.view;if(v==='home'){renderHome();show('home')}else if(v==='free')freePlay();else{renderStats();show('stats')}}});
window.addEventListener('hashchange',function(){if(view==='home')renderChallenge()});

/* klavye */
var rows=['ERTYUIOPĞÜ','ASDFGHJKLŞİ','ZCVBNMÖÇ'];
(function(){var kb=$('kb');rows.forEach(function(r,ri){var d=el('div','kr');
  r.split('').forEach(function(ch){var b=el('button','key',ch);b.type='button';b.dataset.k=ch;b.setAttribute('aria-label','Harf '+ch);d.appendChild(b)});
  kb.appendChild(d)})})();
$('kb').addEventListener('click',function(e){var b=e.target.closest('.key');if(!b)return;if(b.dataset.act==='enter')submit();else if(b.dataset.act==='reset')resetDraft();else typeLetter(b.dataset.k)});
document.addEventListener('keydown',function(e){
  if(view!=='game'||!G||G.done||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Enter'){if(document.activeElement&&document.activeElement.tagName==='BUTTON'&&document.activeElement.classList.contains('t')){}e.preventDefault();submit();return}
  if(e.key==='Backspace'||e.key==='Escape'){e.preventDefault();resetDraft();return}
  if(e.key==='ArrowLeft'){sel=(sel+G.start.length-1)%G.start.length;renderGame();return}
  if(e.key==='ArrowRight'){sel=(sel+1)%G.start.length;renderGame();return}
  if(e.key.length===1){var ch=e.key==='i'?'İ':e.key==='ı'?'I':up(e.key);if(AL.indexOf(ch)>=0){e.preventDefault();typeLetter(ch)}}
});

/* açılış animasyonu: KELİME harf harf ZİNCİR'e dönüşür */
(function(){
  var box=$('intro');if(!box)return;if(reduce){box.remove();return}
  var A='KELİME',B='ZİNCİR',row=$('iRow'),T=[],tm=[],done=false;
  for(var i=0;i<6;i++){var t=el('span','t',A[i]);t.style.setProperty('--i',i);row.appendChild(t);T.push(t)}
  function end(){if(done)return;done=true;tm.forEach(clearTimeout);box.classList.add('out');setTimeout(function(){box.remove()},650)}
  box.addEventListener('click',end);
  [0,2,4,1,5,3].forEach(function(ix,k){tm.push(setTimeout(function(){var t=T[ix];t.classList.add('fl');setTimeout(function(){t.textContent=B[ix]},150)},650+k*190))});
  tm.push(setTimeout(end,2600));
})();

/* başlangıç */
renderHome();show('home');if(Oda.link())oda.pencere(Oda.link());
window.G={ready:true,oda:oda,OD:OD,solve:solve,yaz:typeLetter,sec:function(i){sel=i},get g(){return G}};
})();
