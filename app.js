const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
let timer;
function toast(t){clearTimeout(timer);$('#msg').textContent=t;timer=setTimeout(()=>$('#msg').textContent='',1700)}
function get(k){try{return JSON.parse(localStorage.getItem('qq-'+k))||[]}catch{return []}}
function set(k,v){try{localStorage.setItem('qq-'+k,JSON.stringify(v))}catch{toast('此浏览器无法保存进度')}}
let saved=get('books');
function sync(){
 $('#total').textContent=saved.length;
 all('[data-save]').forEach(b=>{b.setAttribute('aria-pressed',saved.includes(b.dataset.save))});
}
sync();
all('[data-save]').forEach(b=>b.onclick=()=>{
 let id=b.dataset.save;let on=!saved.includes(id);
 saved=on?[...saved,id]:saved.filter(k=>k!==id);
 set('books',saved);sync();toast(on?'已收藏到本机':'已取消收藏');filter()
})
addEventListener('pageshow',()=>{saved=get('books');sync();filter()});
let pos=0;
function show(delta){
 const list=all('.show');pos=(pos+delta+list.length)%list.length;
 list.forEach((s,i)=>s.hidden=i!==pos);$('#pos').textContent='0'+(pos+1);$('.rail b').style.width=(pos+1)*25+'%';
}
all('.controls button').forEach((b,i)=>b.onclick=()=>show(i?1:-1))
let x=0,y=0;
$('.hero')?.addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});
$('.hero')?.addEventListener('touchend',e=>{let dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-y))show(dx<0?1:-1)},{passive:true});
const search=$('#search'),params=new URLSearchParams(location.search);
let cat=params.get('cat')||'全部',books=params.has('saved');
const norm=s=>s.toLowerCase().replace(/[\s\-·]/g,'');
function filter(){
 if(!search)return;
 let n=0;
 all('article').forEach(a=>{
 let ok=(!books||saved.includes(a.dataset.id))&&(cat==='全部'||cat===a.dataset.cat)&&norm(a.dataset.key).includes(norm(search.value));
 a.hidden=!ok;if(ok)n++;
 });
 $('#count').textContent=n;
 $('#empty').hidden=n>0;
 $('#empty h3').textContent=books&&!saved.length?'点项目图片右上角的书签，就能收藏到这里。':'没有找到匹配的项目';
 all('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',cat===b.dataset.filter));
 let q=new URLSearchParams();if(books)q.set('saved','1');if(cat!=='全部')q.set('cat',cat);if(search.value)q.set('q',search.value);
 history.replaceState(null,'',location.pathname+(q.size?'?'+q:'')+location.hash)
}
if(search){
 search.value=params.get('q')||'';
 if(books){$('.hero').hidden=true;$('#projects').style.marginTop='32px';$('.heading h2').firstChild.textContent='我的收藏 ';$('.saved').href='/#projects';$('.saved span').textContent='全部项目';$('.saved').setAttribute('aria-label','全部项目')}
 search.oninput=filter;all('[data-filter]').forEach(b=>b.onclick=()=>{cat=b.dataset.filter;filter()});
 $('#reset').onclick=()=>location.href='/#projects';filter()
}
const parts=all('[data-part]'),key='parts'+location.pathname;
function progress(){
 let checked=parts.filter(c=>c.checked).map(c=>c.dataset.part);
 $('.progress span').textContent='本机已备齐 '+checked.length+' / '+parts.length+' 项';set(key,checked)
}
if(parts.length){let done=get(key);parts.forEach(c=>{c.checked=done.includes(c.dataset.part);c.onchange=progress});progress();$('#clear').onclick=()=>{parts.forEach(c=>c.checked=false);progress()}}
all('[data-copy],[data-share]').forEach(b=>b.onclick=async()=>{
 let t=b.dataset.copy||location.origin+location.pathname;
 try{await navigator.clipboard.writeText(t);toast('已复制')}catch{prompt('复制以下内容',t)}
});
const dlg=$('dialog'),viewer=$('.viewer');
if(dlg){
 all('.diagram').forEach(b=>b.onclick=()=>{
 viewer.classList.remove('zoom');$('.viewer img').src=b.dataset.src;
 $('dialog span').textContent=b.innerText;$('dialog a').href=b.dataset.src;dlg.showModal();
 })
 $('dialog button').onclick=()=>dlg.close();dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
 $('.viewer img').onclick=e=>{let r=e.target.getBoundingClientRect(),xx=e.offsetX/r.width,yy=e.offsetY/r.height;viewer.classList.toggle('zoom');viewer.scrollLeft=viewer.scrollWidth*xx-viewer.clientWidth/2;viewer.scrollTop=viewer.scrollHeight*yy-viewer.clientHeight/2}
}
if($('aside')){
 let links=all('aside a');function mark(){let a=links.filter(a=>$(a.hash).getBoundingClientRect().top<=100).pop()||links[0];links.forEach(b=>b.classList.toggle('active',a===b))}mark();addEventListener('scroll',mark,{passive:true})
}
