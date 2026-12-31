'use strict';
class Stop extends Error {}
const $=id=>document.getElementById(id);
const isKey=document.body.dataset.board==='keyboard';
const expected=isKey?'1fba967668d17f4c3847e1ccc707912341269b6962bf528a0e601d38e8de324c':'438b3dbe7af7be87633f9450b2fb90305ed63d4485fa0c0fa00e051b8e59776a';
const filename=isKey?'pro-micro-cn.hex':'ee05-cn-full.bin';
const supported=window.isSecureContext&&!!navigator.serial&&!!window.crypto?.subtle;
let image=null,driver=null,busy=false,loading=false;
function show(message,state=''){
 $('status').textContent=message;
 $('panel').dataset.state=state;
}
function sync(){
 $('go').disabled=busy||!image||!$('accept').checked||!supported;
 $('accept').disabled=busy||!image||!supported;
 $('file').disabled=$('retry').disabled=busy||loading;
}
function progress(message,n){
 $('bar').hidden=false;
 $('bar').value=n;
 show(message+' · '+Math.floor(n)+'%　请勿拔线','running');
}
async function check(data){
 if(data.length!==(isKey?44044:5541776))throw new Stop('文件大小不符。请使用本页指定的 0.2 版固件。');
 const digest=await crypto.subtle.digest('SHA-256',data);
 const actual=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 if(actual!==expected)throw new Stop('文件校验不通过。为防止刷错，已停止。');
 if(!isKey)return validateBin(data);
 const decoded=decodeHex(new TextDecoder().decode(data));
 if(decoded.length!==15744)throw new Stop('键盘固件长度不符。');
 return decoded;
}
async function prepare(file){
 if(busy||loading)return;
 image=null;loading=true;$('accept').checked=false;sync();
 $('bar').hidden=true;$('fallback').hidden=true;$('retry').hidden=true;
 show(file?'正在检查本地文件…':'正在获取固件…');
 let got=false;
 try{
  let data;
  if(file){
   if(file.size!==(isKey?44044:5541776))throw new Stop('请选择 '+filename+'，请勿选择压缩包。');
   data=await file.arrayBuffer();
  }else{
   const r=await fetch('../firmware/'+filename,{cache:'no-store',signal:AbortSignal.timeout(30000)});
   if(!r.ok)throw new Stop('没有取到在线固件，可重试或选择本地文件。');
   data=await r.arrayBuffer();
  }
  const bytes=await check(new Uint8Array(data));
  got=true;
  if(!isKey&&!driver&&supported){
    show('固件校验通过，正在加载乐鑫烧录工具…');
    driver=await loadDriver();
  }
  image=bytes;
  show('固件校验通过。'+(supported?'请核对板子型号后勾选确认。':'请在电脑上使用新版 Chrome 或 Edge。'),'ready');
 }catch(err){
  $('fallback').hidden=got;$('retry').hidden=false;
  show(err instanceof Stop?err.message:'无法读取固件，请刷新重试或选择本地文件。','error');
 }finally{loading=false;sync()}
}
$('accept').onchange=sync;
$('retry').onclick=()=>prepare();
$('file').onchange=async event=>{const f=event.target.files[0];event.target.value='';if(f)await prepare(f)};
$('go').onclick=async()=>{
 if(!supported||busy||!image||!$('accept').checked)return;
 busy=true;sync();$('bar').hidden=true;
 let selected=false;
 try{
  show('请选择这块板对应的串口。','running');
  const port=await navigator.serial.requestPort();
  selected=true;
  show('正在识别开发板，请勿拔线…','running');
  const reset=isKey?await keyboard(port,image,progress):await display(port,image,progress,driver);
  $('bar').hidden=false;$('bar').value=100;
  show('写入完成，校验通过。'+(reset?'请等待开发板重启。':'请拔下数据线再重新连接。'),'ready');
 }catch(e){
  $('bar').hidden=true;
  show(!selected&&e.name==='NotFoundError'?'已取消，没有写入。':e instanceof Stop?e.message:
   /MD5/i.test(e.message)?'写入后校验失败，请重新烧录。':
   isKey?'未完成。请重新复位键盘板，选择新出现的端口。如果有其他软件或网页连着这块板子，先关掉它们。':'未完成。请检查数据线、端口和下载模式后重试。','error');
 }finally{busy=false;$('accept').checked=false;sync()}
};
window.addEventListener('beforeunload',e=>{if(busy){e.preventDefault();e.returnValue=''}});
$('compat').hidden=!!supported;
sync();
if(window.crypto?.subtle)prepare();else show('请通过安全网址打开本页。','error');