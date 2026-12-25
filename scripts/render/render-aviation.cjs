const fs=require('node:fs'),path=require('node:path');
const {createCanvas}=require('@napi-rs/canvas');const {createApp,root}=require('../test/test-environment.cjs');
(async()=>{const app=createApp();try{
  const {win,canvasFor}=app,air=win.MemoAir,airlines=air.getAirlines(),aircraft=win.MemoAircraftPhotos.catalog;
  const out=path.join(root,'checks','2026-10-01');fs.mkdirSync(out,{recursive:true});await air.prepare(aircraft.map(p=>({aircraft:p.id,photoStyle:'photo'})));
  const contact=createCanvas(1800,Math.ceil(airlines.length/3)*390),c=contact.getContext('2d');c.fillStyle='#f3f5f0';c.fillRect(0,0,contact.width,contact.height);
  for(let i=0;i<airlines.length;i++){
    const t=airlines[i],data={...air.getData(),airline:t.id,flightNo:t.sample,passenger:'旅行者',date:'2026-10-01',aircraft:aircraft[i%aircraft.length].id,photoStyle:'photo'};
    const canvas=canvasFor(air.renderToCanvas(data));fs.writeFileSync(path.join(out,'boarding-'+t.code+'.png'),canvas.toBuffer('image/png'));
    const x=i%3*600,y=Math.floor(i/3)*390,s=Math.min(570/canvas.width,315/canvas.height);c.drawImage(canvas,x+(600-canvas.width*s)/2,y+12,canvas.width*s,canvas.height*s);
    c.fillStyle='#36563e';c.font='600 19px "Microsoft YaHei"';c.fillText(t.code+' '+t.nameZh,x+20,y+355);c.font='400 14px "Microsoft YaHei"';c.fillText(t.reference?'真实票样参考':'通用纪念版 · 待补票样',x+20,y+380);
  }
  fs.writeFileSync(path.join(out,'boarding-templates.png'),contact.toBuffer('image/png'));console.log('Rendered '+airlines.length+' boarding passes and contact sheet.');
}finally{app.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
