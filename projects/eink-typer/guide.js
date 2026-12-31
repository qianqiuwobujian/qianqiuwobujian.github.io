(()=>{
'use strict';
const photos={cover:'','case-fit':'',pcb:'',led:'','flash-result':'',hinge:'',typing:'',phone:''};
if(photos.cover&&document.querySelector('[data-cover]')){
 const image=new Image();image.onload=()=>{document.querySelector('[data-cover]').src=image.src;document.getElementById('covercaption').textContent='墨水屏打字机 · 成品'};image.src=photos.cover;
}
document.querySelectorAll('[data-slot]').forEach(f=>{const src=photos[f.dataset.slot];if(!src)return;const img=f.querySelector('img');img.onload=()=>f.hidden=false;img.src=src});
if(document.getElementById('keys')){
(()=>{const $=id=>document.getElementById(id);const row=['Ctrl','Fn','Alt','退格','空格','↑','↓','←','→','Esc'];
const info=['配合空格换行或确认。配合 A 全选、C 复制、V 粘贴。','配合方向键选择文字，配合空格切换数字和符号，配合 Ctrl 切换拼音和直输。','蓝牙连接电脑时，组合键由电脑上的软件处理。','删除光标前一个字。有拼音时先删拼音。','有候选时确认选字，平时输入空格。按住 Ctrl 再按空格可换行。','向上移动。输入拼音时上一页。','向下移动。输入拼音时下一页。','向左移动，或选择前一个候选。','向右移动，或选择后一个候选。','取消拼音、返回或打开菜单。长按两秒开启热点。'];
function show(i){row.forEach((name,j)=>{$('v'+j).textContent=name;$('k'+j).setAttribute('aria-pressed',String(i===j))});$('tip').textContent='第 '+(i+1)+' 颗 · '+row[i]+'　'+info[i]}
row.forEach((_,j)=>$('k'+j).onclick=()=>show(j));show(4);
})();
}
let closed=[];
window.addEventListener('beforeprint',()=>{closed=[...document.querySelectorAll('details:not([open])')];closed.forEach(d=>d.open=true)});
window.addEventListener('afterprint',()=>closed.forEach(d=>d.open=false));
document.querySelectorAll('[data-print]').forEach(b=>b.onclick=()=>window.print());
document.querySelectorAll('[data-png]').forEach(b=>b.onclick=async()=>{
 const title=b.textContent;
 try{
  b.disabled=true;b.textContent='正在生成…';
  const img=b.closest('figure').querySelector('img');await img.decode();
  const c=document.createElement('canvas');c.width=img.naturalWidth*2;c.height=img.naturalHeight*2;
  c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  const blob=await new Promise(ok=>c.toBlob(ok,'image/png'));
  if(!blob)throw Error();
  const u=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=u;a.download='墨水屏打字机-'+({overview:'接线总览','wire-key':'键盘局部图','wire-card':'读卡器局部图','wire-light':'灯光局部图','wire-bat':'外接充电板局部图',wiring:'信号接线图',power:'供电与照明',case:'打印件对照'})[b.dataset.png]+'.png';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),20000);
 }catch{alert('图片保存失败，请点击查看原图后另存。')}finally{b.textContent=title;b.disabled=false}
});
})();
(()=>{
 const btn=document.querySelector('[data-doc]');if(!btn)return;
 btn.onclick=async()=>{
 const node=document.createElement('div');
 for(const sel of ['.lead h1','.lead p','.lead figure','.alert','.body'])node.append(document.querySelector(sel).cloneNode(true));
 node.querySelectorAll('[hidden],.progress,.cp,.zoomHint,figcaption button,figcaption a[download]').forEach(e=>e.remove());
 node.querySelectorAll('tr').forEach(r=>{if(r.children.length===5)r.firstElementChild.remove()});
 node.querySelectorAll('table').forEach(t=>{t.style.cssText='border-collapse:collapse;width:100%'});
 node.querySelectorAll('td,th').forEach(t=>t.style.cssText='border:1px solid #ccd9d0;text-align:left;padding:6px;'+(t.tagName==='TH'?'background:#e4efe9;':''));
 node.querySelectorAll('h2,h3').forEach(h=>h.style.color='#146759');
 node.querySelectorAll('button.diagram').forEach(e=>e.replaceWith(...e.childNodes));
 node.querySelectorAll('details').forEach(e=>{let s=e.querySelector('summary'),h=document.createElement('h3');h.textContent=s.textContent;s.replaceWith(h);e.replaceWith(...e.childNodes)});
 node.querySelectorAll('.resource a,.quick a,.portals a').forEach(a=>{a.style.display='block';a.querySelectorAll('small,span').forEach(s=>s.before(document.createElement('br')));a.after(document.createElement('br'))});
 node.querySelectorAll('a').forEach(a=>a.setAttribute('href',a.href));
 node.querySelectorAll('img').forEach(i=>{i.src=i.src;i.width=610;i.style.cssText='max-width:100%;height:auto;display:block'});
 const box=document.createElement('div');box.style.cssText='position:fixed;left:-4000px;top:0;width:660px;';document.body.append(box);box.append(node);
 try{
  const plain=node.innerText,html=node.outerHTML;
  await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([html],{type:'text/html'}),'text/plain':new Blob([plain],{type:'text/plain'})})]);
  toast('已复制图文，若图片未带入可单独保存 PNG');
 }catch{
  const range=document.createRange(),sel=getSelection();range.selectNodeContents(node);sel.removeAllRanges();sel.addRange(range);
  try{if(!document.execCommand('copy'))throw Error();toast('已复制图文')}catch{alert('浏览器未授权复制，请选中正文复制，或用打印功能保存 PDF。')}finally{sel.removeAllRanges()}
 }finally{box.remove()}
 };
})();
(()=>{
 function jump(){
   const el=document.getElementById(location.hash.slice(1));if(!el)return;
   if(el.tagName==='DETAILS'){el.open=true;requestAnimationFrame(()=>el.scrollIntoView({block:'start'}))}
 }
 window.addEventListener('hashchange',jump);
 window.addEventListener('load',jump);
 document.querySelectorAll('a[href^="#"]').forEach(el=>el.addEventListener('click',()=>{if(el.hash===location.hash&&el.hash)jump()}));
})();