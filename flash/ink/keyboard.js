function decodeHex(text){const image=new Uint8Array(28672).fill(255);let end=0,base=0,eof=false;for(const line of text.trim().split(/\r?\n/)){if(!/^:[0-9A-Fa-f]+$/.test(line))throw new Stop('固件记录无效');const b=Uint8Array.from(line.slice(1).match(/../g),x=>parseInt(x,16));if(b.length!==b[0]+5||b.reduce((s,v)=>s+v,0)%256!==0)throw new Stop('键盘固件校验失败');const addr=(b[1]<<8)|b[2],n=b[0],type=b[3];if(type===0){if(base+addr+n>image.length)throw new Stop('固件大小超过可写区域');image.set(b.subarray(4,4+n),base+addr);end=Math.max(end,base+addr+n)}else if(type===1)eof=true;else if(type===4)base=((b[4]<<8)|b[5])*65536;else if(type===2)base=((b[4]<<8)|b[5])*16;else if(type!==3&&type!==5)throw new Stop('无法识别的固件格式')}if(!eof||!end)throw new Stop('固件不完整');return image.slice(0,Math.ceil(end/128)*128)}

async function keyboard(port,image,progress){
 let reader,writer;
 try {
  await port.open({baudRate:57600});
  reader=port.readable.getReader();
  writer=port.writable.getWriter();
  let buffer=[];async function command(bytes,n){await writer.write(Uint8Array.from(bytes));const deadline=Date.now()+2000;while(buffer.length<n){const wait=deadline-Date.now();if(wait<=0)throw new Stop('没有收到键盘回应，请重新复位后再选择端口。');let timer;try{const result=await Promise.race([reader.read(),new Promise((_,reject)=>timer=setTimeout(()=>reject(new Stop('没有收到键盘回应，请重新复位后再选择端口。')),wait))]);if(result.done)throw new Stop('串口已断开。');buffer.push(...result.value)}finally{clearTimeout(timer)}}return Uint8Array.from(buffer.splice(0,n))}
const cmd=c=>c.charCodeAt(0),ack=async b=>{if((await command(b,1))[0]!==13)throw new Stop('键盘拒绝了操作，请复位重试。')};
const id=new TextDecoder().decode(await command([cmd('S')],7));if(!/^(CATERIN|LUFACDC)$/i.test(id))throw new Stop('不支持此引导程序，已停止。');
const sig=await command([cmd('s')],3);if(sig[0]!==0x87||sig[1]!==0x95||sig[2]!==0x1e)throw new Stop('芯片型号不符，已停止写入。');
const bs=await command([cmd('b')],3);if(bs[0]!==89||((bs[1]<<8)|bs[2])<128)throw new Stop('不支持此写入方式。');
progress('键盘识别通过，准备写入', 0);await ack([cmd('P')]);await ack([cmd('e')]);
for(let i=0;i<image.length;i+=128){const word=i/2;await ack([cmd('A'),word>>8,word&255]);await ack([cmd('B'),0,128,cmd('F'),...image.subarray(i,i+128)]);progress('正在写入键盘', (i+128)*70/image.length)}
for(let i=0;i<image.length;i+=128){const word=i/2;await ack([cmd('A'),word>>8,word&255]);const bytes=await command([cmd('g'),0,128,cmd('F')],128);if(bytes.some((v,k)=>v!==image[i+k]))throw new Stop('读回校验失败，位置 '+i);progress('正在读回核对',70+(i+128)*29/image.length)}
await ack([cmd('L')]);try{await ack([cmd('E')]);return true}catch{return false}
 }finally{
  if(reader){try{await reader.cancel()}catch{}try{reader.releaseLock()}catch{}}
  if(writer){try{writer.releaseLock()}catch{}}
  try{await port.close()}catch{}
 }
}