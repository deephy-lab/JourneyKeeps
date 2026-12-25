const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {createApp,root}=require('./test-environment.cjs');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function pixelDifference(a,b){
  const ac=a.getContext('2d').getImageData(0,0,a.width,a.height).data,bc=b.getContext('2d').getImageData(0,0,b.width,b.height).data;
  const step=Math.max(2,Math.floor(Math.min(a.width,a.height)/220));let changed=0,total=0,minX=a.width,maxX=-1,minY=a.height,maxY=-1;
  for(let y=0;y<a.height;y+=step)for(let x=0;x<a.width;x+=step){const i=(y*a.width+x)*4;total++;if(Math.abs(ac[i]-bc[i])+Math.abs(ac[i+1]-bc[i+1])+Math.abs(ac[i+2]-bc[i+2])>24){changed++;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}}
  return {ratio:changed/total,width:maxX<0?0:(maxX-minX)/a.width,height:maxY<0?0:(maxY-minY)/a.height};
}
(async()=>{
  const app=createApp();const {win,document,canvasFor}=app,air=win.MemoAir,checks=[];
  const check=(label,result)=>{assert.ok(result,label);checks.push(label);};
  const click=id=>document.getElementById(id).click();
  try{
    await app.flush();const airlines=air.getAirlines(),planes=win.MemoAircraftPhotos.catalog;
    check('页面初始化无异常',app.errors.length===0);
    check('24家航司、21款飞机数据完整',airlines.length===24&&planes.length===21);
    check('所有航司都有明确的实物来源',airlines.every(t=>t.reference&&(t.reference.url||t.reference.sourceType==='user-provided')&&fs.existsSync(path.join(root,t.reference.localImage))));
    check('所有飞机本地照片存在',planes.every(p=>p.reference.type==='photo'&&fs.existsSync(path.join(root,p.reference.localImage))));
    await air.prepare(planes.map(p=>({aircraft:p.id,photoStyle:'photo'})));
    check('21张飞机照片实际解码成功',planes.every(p=>win.MemoAircraftPhotos.status(p.id)==='ready'));
    const openPlanes=planes.filter(p=>win.MemoAircraftPhotos.isOpen(p.id)),defaultPlane=win.MemoAircraftPhotos.defaultId;
    check('仅开放 C909 与 C919，默认机型为 C909',openPlanes.map(p=>p.id).join(',')==='c909,c919'&&defaultPlane==='c909');
    const outputs=new Set();for(const t of airlines){const c=air.renderToCanvas({...air.getData(),airline:t.id,flightNo:t.sample});outputs.add(hash(canvasFor(c).toBuffer('image/png')));assert.ok(app.textFor(c).every(r=>Number(r.font.match(/([\d.]+)px/)?.[1]||0)<200),t.code+' 字号异常');}
    check('24家票面均可渲染且互不相同',outputs.size===24);
    for(const code of ['NH','AA','TG']){const t=airlines.find(x=>x.code===code),c=air.renderToCanvas({...air.getData(),airline:t.id});assert.ok(c.height>c.width,code+' 应保留竖向比例');}
    const airChina=airlines.find(x=>x.code==='CA'),caCanvas=air.renderToCanvas({...air.getData(),airline:airChina.id});
    check('国航按实物主联加右存根呈横版',caCanvas.width>caCanvas.height&&caCanvas.width/caCanvas.height>1.8);
    const shenzhen=airlines.find(x=>x.code==='ZH'),zhCanvas=air.renderToCanvas({...air.getData(),airline:shenzhen.id});
    const zhText=app.textFor(zhCanvas).map(item=>item.value).join(' ');
    check('深航使用香港HAS实物票骨架且不混入国航票纸',/SHENZHEN AIRLINES/.test(zhText)&&/Hong Kong Airport Services/.test(zhText)&&!/AIR CHINA/.test(zhText));
    check('全日空/美航/泰航保留样本竖票或长条',true);
    for(const t of airlines){air.setData({airline:t.id});const c=document.getElementById('airTicket');assert.equal(document.getElementById('airPreviewSize').textContent,c.width+' × '+c.height+' px · PNG');}
    check('24家预览尺寸提示与实际输出一致',true);
    check('航空公司标签关联可操作下拉框',document.querySelector('label[for="airAirline"]')?.control===document.getElementById('airAirline'));
    check('航司下拉按地区分组',document.querySelectorAll('#airAirline optgroup').length===3&&document.querySelectorAll('#airAirline option').length===24);
    outputs.clear();for(const p of openPlanes){const c=air.renderToCanvas({...air.getData(),aircraft:p.id,photoStyle:'photo'});outputs.add(hash(canvasFor(c).toBuffer('image/png')));}
    check('开放机型照片确实进入票面且互不相同',outputs.size===openPlanes.length);
    const fallbackHash=id=>hash(canvasFor(air.renderToCanvas({...air.getData(),aircraft:id,photoStyle:'photo'})).toBuffer('image/png'));
    check('未开放机型按默认开放机型绘制',planes.filter(p=>!win.MemoAircraftPhotos.isOpen(p.id)).every(p=>fallbackHash(p.id)===fallbackHash(defaultPlane)));
    for(const t of airlines){
      const base={...air.getData(),airline:t.id,aircraft:defaultPlane},withPhoto=canvasFor(air.renderToCanvas({...base,photoStyle:'wash'})),plain=canvasFor(air.renderToCanvas({...base,photoStyle:'none'})),diff=pixelDifference(withPhoto,plain);
      const portrait=withPhoto.height>withPhoto.width;
      assert.ok(diff.width>.58&&diff.height>(portrait ? .08 : .24)&&diff.ratio>(portrait ? .02 : .08),t.code+' 飞机底图覆盖不足 '+JSON.stringify(diff));
    }
    check('24家模板均使用大幅淡化飞机底图',true);
    outputs.clear();for(const style of ['wash','photo','none']){air.setData({photoStyle:style});outputs.add(hash(canvasFor(document.getElementById('airTicket')).toBuffer('image/png')));}
    check('柔和/较清晰/纯净三种背景生效',outputs.size===3);
    click('modeAir');document.getElementById('airAirline').value='lufthansa';document.getElementById('airAirline').dispatchEvent(new win.Event('change',{bubbles:true}));
    check('编辑区航司选择自动切换模板和航班前缀',air.getData().airline==='lufthansa'&&air.getData().flightNo.startsWith('LH'));
    check('页面不再提供航司登机牌图鉴',!document.getElementById('airTemplatesCard')&&!document.querySelector('[data-airline]')&&!document.getElementById('boardingReferenceDialog'));
    air.setData({photoStyle:'none'});
    document.querySelector('[data-aircraft="c919"]').click();await app.flush();
    check('机型卡片联动且恢复照片显示',air.getData().aircraft==='c919'&&air.getData().photoStyle==='wash'&&document.querySelector('[data-aircraft="c919"]').getAttribute('aria-pressed')==='true');
    document.querySelector('[data-aircraft="b747-400"]').click();await app.flush();
    check('未开放机型置灰且点击不切换',document.querySelector('[data-aircraft="b747-400"]').getAttribute('aria-disabled')==='true'&&document.querySelectorAll('.aircraft-photo-card[aria-disabled="true"]').length===19&&air.getData().aircraft==='c919');
    const makerCounts={COMAC:2,Airbus:8,Boeing:7,Embraer:2,Bombardier:1,ATR:1};
    check('全部制造商筛选',Object.entries(makerCounts).every(([maker,count])=>{document.querySelector(`[data-plane-maker="${maker}"]`).click();return document.querySelectorAll('.aircraft-photo-card:not([hidden])').length===count;}));
    document.querySelector('[data-plane-maker=""]').click();document.getElementById('aircraftSearch').value='四发';document.getElementById('aircraftSearch').dispatchEvent(new win.Event('input'));check('机型特征搜索',document.querySelectorAll('.aircraft-photo-card:not([hidden])').length===4);
    air.setData({photoStyle:'photo'});check('收藏机型与照片风格',air.save()===true&&air.getTickets()[0].aircraft==='c919'&&air.getTickets()[0].photoStyle==='photo');
    document.querySelector('#airTicketList button').click();air.setData({aircraft:'c909',photoStyle:'none'});air.save();check('收藏原位更新',air.getTickets().length===1&&air.getTickets()[0].aircraft==='c909'&&air.getTickets()[0].photoStyle==='none');
    [...document.querySelectorAll('#airTicketList button')].find(b=>b.textContent==='删除').click();air.undoDelete();check('删除撤销保留新字段',air.getTickets()[0].aircraft==='c909');
    document.getElementById('airJsonArea').value=JSON.stringify([{flightNo:'JL417',fromCode:'NRT',toCode:'ZRH',date:'2026-10-01'}]);click('btnAirApplyJSON');
    check('旧JSON缺省机型且识别国际航班',air.getTickets()[1].airline==='jal'&&air.getTickets()[1].aircraft==='c909'&&air.getTickets()[1].photoStyle==='wash');
    document.getElementById('airJsonArea').value=JSON.stringify([{flightNo:'CA1',fromCode:'PEK',toCode:'SHA',date:'2026-10-01',aircraft:'a380-800'}]);click('btnAirApplyJSON');
    check('导入未开放机型回退为 C909',air.getTickets()[2].aircraft==='c909');
    const before=air.getTickets().length;document.getElementById('airJsonArea').value='[null,{},[]]';click('btnAirApplyJSON');check('无效JSON拒绝',air.getTickets().length===before);
    air.setData({aircraft:'unknown',photoStyle:'bogus'});check('未知机型和风格回退一致',air.getData().aircraft==='c909'&&air.getData().photoStyle==='wash');
    air.setData({aircraft:'c919',airline:'ana',photoStyle:'photo'});
    const restored=createApp(app.snapshot());try{await restored.flush();check('刷新恢复航司机型背景和票夹',restored.win.MemoAir.getData().aircraft==='c919'&&restored.win.MemoAir.getData().airline==='ana'&&restored.win.MemoAir.getTickets()[0].photoStyle==='none');}finally{restored.close();}
    await air.download();check('竖票PNG实际编码并触发下载',app.downloads.some(d=>d.name.endsWith('.png')&&d.blob.size>30000));
    const zoomSnapshot=air.getData(),expectedZoom=canvasFor(air.renderToCanvas(zoomSnapshot)).toDataURL('image/png');
    document.querySelector('[data-zoom="air"]').click();air.setData({airline:'lufthansa',aircraft:'c919'});await app.flush();
    check('放大保持点击时的航司和照片快照',document.getElementById('zoomImage').src===expectedZoom&&document.getElementById('zoomDialog').open);
    const long=air.renderToCanvas({...air.getData(),airline:'lufthansa',passenger:'LONG PASSENGER NAME '.repeat(7),fromCity:'非常长的出发城市'.repeat(8)});check('长字段渲染不产生巨型字体',app.textFor(long).every(r=>r.width<2000));
    check('控件无重复ID',new Set([...document.querySelectorAll('[id]')].map(n=>n.id)).size===document.querySelectorAll('[id]').length);
    check('完整交互无脚本异常',app.errors.length===0);
  }finally{app.close();}
  const bad=createApp();try{
    const p=bad.win.MemoAircraftPhotos.catalog.find(p=>p.id==='c919'),original=bad.win.MemoAircraftPhotos.displayImage(p);p.art.localImage='assets/images/aircraft/photos/missing-test.jpg';
    await assert.rejects(()=>bad.win.MemoAircraftPhotos.prepare([{aircraft:'c919',photoStyle:'photo'}]),/飞机照片未能加载/);checks.push('照片缺失明确阻止无图导出');
    await bad.win.MemoAircraftPhotos.prepare([{aircraft:'c919',photoStyle:'none'}]);checks.push('纯净票面不依赖失败照片');
    p.art.localImage=original;await bad.win.MemoAircraftPhotos.prepare([{aircraft:'c919',photoStyle:'photo'}]);checks.push('加载失败后可重试恢复');
  }finally{bad.close();}
  console.log(checks.map(c=>'✓ '+c).join('\n'));console.log('\n'+checks.length+' 项检查通过（JSDOM + 实际 Canvas，不替代浏览器布局验收）。');
})().catch(error=>{console.error(error);process.exitCode=1;});
