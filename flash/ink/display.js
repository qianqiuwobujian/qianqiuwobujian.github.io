function validateBin(bytes){
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const u16=at=>view.getUint16(at,true),u32=at=>view.getUint32(at,true);
 if(bytes.length!==5541776||[0,0x10000].some(p=>bytes[p]!==0xe9||u16(p+12)!==9)||(bytes[3]>>4)!==4)
  throw new Stop('需要 EE05 中文版 0.2 的完整合并固件。');
 const partitions=[[0x9000,0x5000],[0xe000,0x2000],[0x10000,0x7e0000],[0x7f0000,0x10000]];
 partitions.forEach(([start,size],i)=>{
  const p=0x8000+32*i;
  if(u16(p)!==0x50aa||u32(p+4)!==start||u32(p+8)!==size)throw new Stop('分区表不匹配，已停止。');
 });
 return bytes;
}
async function loadDriver(){
 const urls=['https://cdn.jsdelivr.net/npm/@espressif/esptool-js@0.8.2/bundle.js','https://unpkg.com/@espressif/esptool-js@0.8.2/bundle.js'];
 for(const url of urls){
  let timer;
  try{
   const m=await Promise.race([import(url),new Promise((_,reject)=>timer=setTimeout(reject,15000))]);
   if(m.ESPLoader&&m.Transport)return m;
  }catch{}finally{clearTimeout(timer)}
 }
 throw new Stop('无法载入乐鑫烧录工具，请检查网络后重试。');
}
async function display(port,image,progress,driver){
 const transport=new driver.Transport(port,false);
 try{
  const loader=new driver.ESPLoader({transport,baudrate:115200,debugLogging:false,terminal:{clean(){},write(){},writeLine(){}}});
  await loader.detectChip();
  if(loader.chip?.CHIP_NAME!=='ESP32-S3'||loader.secureDownloadMode)
   throw new Stop('请连接普通开发模式的 ESP32-S3 显示板。没有写入。');
  const info=await loader.getSecurityInfo();
  if(info.chipId!==9||(info.flags&5)||!Number.isInteger(info.flashCryptCnt)||info.flashCryptCnt.toString(2).split('1').length%2===0)
   throw new Stop('芯片安全配置不适用，已停止。');
  await loader.chip.postConnect?.(loader);
  await loader.runStub();
  if(await loader.detectFlashSize()!=='16MB')throw new Stop('未识别到 16 MB 闪存，已停止。请核对显示板型号。');
  progress('已识别 ESP32-S3，准备写入',0);
  await loader.writeFlash({fileArray:[{data:image,address:0}],flashSize:'keep',flashMode:'keep',flashFreq:'keep',
    eraseAll:false,compress:true,reportProgress(_,written,total){
      if(total>0)progress(written>=total?'正在核对写入结果':'正在写入显示板',Math.min(99,99*written/total));
    }});
  try{await loader.after('hard_reset');return true}catch{return false}
 }finally{try{await transport.disconnect()}catch{}}
}