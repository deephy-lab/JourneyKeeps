/* Dated domestic/regional paper boarding-pass layouts, based on the locally
 * reviewed photos listed in assets/data/airlines-domestic.json. Photos replace
 * machine-readable areas in the keepsake edition; no usable barcode is made. */
(function () {
  'use strict';
  const FONT='"Microsoft YaHei",Arial,sans-serif', INK='#202d36', MUTED='#687782';
  function text(c,value,x,y,w,size=30,color=INK,weight=600,align='left') {
    const original=String(value==null?'':value); let label=original,n=size;
    c.save();c.fillStyle=color;c.textAlign=align;c.textBaseline='top';
    do {c.font=weight+' '+n+'px '+FONT;if(c.measureText(label).width<=w)break;n-=2;}while(n>16);
    while(label.length&&c.measureText(label).width>w)label=label.slice(0,-2)+'…';
    c.fillText(label,x,y);c.restore();
  }
  function fill(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function line(c,x,y,w,color='#d8dee1',h=2){fill(c,x,y,w,h,color);}
  function rect(c,x,y,w,h,color='#a4b3be',radius=0){c.strokeStyle=color;c.lineWidth=2;c.beginPath();if(radius&&c.roundRect)c.roundRect(x,y,w,h,radius);else c.rect(x,y,w,h);c.stroke();}
  function field(c,label,value,x,y,w,size=34,color=INK,labelColor=MUTED){text(c,label,x,y,w,17,labelColor,500);text(c,value||'—',x,y+27,w,size,color,600);}
  function dash(c,x,y,h){c.save();c.strokeStyle='#c4ccd1';c.setLineDash([8,9]);c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(x,y+h);c.stroke();c.restore();}
  function brand(c,t,x,y,w,color=INK,name){
    text(c,t.code,x,y,80,37,color,800);
    text(c,name||t.nameEn,x+86,y,w-86,27,color,700);
    text(c,t.nameZh,x+88,y+35,w-88,18,color,500);
  }
  function route(c,d,x,y,w,size=36){
    field(c,'自 FROM',(d.fromCity||'')+' '+(d.fromCode||''),x,y,w*.46,size);
    field(c,'至 TO',(d.toCity||'')+' '+(d.toCode||''),x+w*.53,y,w*.47,size);
  }
  function backdrop(c,d,x,y,w,h){
    if(d.photoStyle==='none')return;
    const photos=window.MemoAircraftPhotos;
    if(!photos)return;
    photos.draw(c,d,x,y,w,h);
    // The photo is a keepsake background, not a separate card. Keep the whole
    // aircraft visible while washing it enough for ticket fields to stay clear.
    fill(c,x,y,w,h,d.photoStyle==='photo'?'rgba(255,255,255,.58)':'rgba(255,255,255,.16)');
    const topWash=c.createLinearGradient(x,y,x,y+h);
    topWash.addColorStop(0,'rgba(255,255,255,.72)');topWash.addColorStop(.28,'rgba(255,255,255,.36)');topWash.addColorStop(.58,'rgba(255,255,255,.04)');topWash.addColorStop(1,'rgba(255,255,255,.14)');
    c.fillStyle=topWash;c.fillRect(x,y,w,h);
    const sideWash=c.createLinearGradient(x,y,x+w,y);
    sideWash.addColorStop(0,'rgba(255,255,255,.34)');sideWash.addColorStop(.22,'rgba(255,255,255,.08)');sideWash.addColorStop(.72,'rgba(255,255,255,.04)');sideWash.addColorStop(1,'rgba(255,255,255,.30)');
    c.fillStyle=sideWash;c.fillRect(x,y,w,h);
    const aircraft=photos.get(d.aircraft);
    fill(c,x,y+h-35,w,35,'rgba(255,255,255,.78)');
    text(c,'飞机纪念影像 · '+(aircraft?aircraft.name:''),x+14,y+h-27,w-28,17,'#5d7078',500);
  }
  function panel(c,x,y,w,h,alpha=.70){fill(c,x,y,w,h,'rgba(255,255,255,'+alpha+')');}
  function memoryStripe(c,x,y,w,h,vertical=false){
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();fill(c,x,y,w,h,'rgba(232,235,235,.92)');
    c.strokeStyle='#c4c9c9';c.lineWidth=5;
    for(let i=-h;i<w+h;i+=24){c.beginPath();c.moveTo(x+i,y+h);c.lineTo(x+i+h,y);c.stroke();}
    fill(c,x+w*.23,y,w*.54,h,'rgba(242,244,243,.96)');
    if(vertical){c.translate(x+w/2,y+h/2);c.rotate(-Math.PI/2);text(c,'JOURNEYKEEPS · 纪念留白 · NOT A BARCODE',0,-10,h-18,15,'#737f81',600,'center');}
    else text(c,'JOURNEYKEEPS · 纪念留白 · NOT A BARCODE',x+w/2,y+h/2-9,w*.52,15,'#737f81',600,'center');
    c.restore();
  }
  function footer(c,d,color,w=1800,h=800){
    fill(c,0,h-79,w,79,'#f6f7f6');line(c,0,h-79,w,color,3);
    text(c,'起飞 '+(d.departure||'—')+'  ·  登机 '+(d.boarding||'—')+'  ·  登机口 '+(d.gate||'—')+'  ·  航站楼 '+(d.terminal||'—')+'  ·  座位 '+(d.seat||'—')+'  ·  '+(d.cabin||'')+(d.group?' · 组别 '+d.group:'')+(d.sequence?' · 序号 '+d.sequence:''),32,h-65,w-64,17,MUTED,500);
    text(c,'纪念票 · NOT VALID FOR TRAVEL',32,h-34,w*.62,19,color,600);
    text(c,d.memoNo||'JOURNEYKEEPS',w-32,h-31,w*.34,16,MUTED,500,'right');
  }
  function smallStub(c,d,t,x,w,opts={}){
    const pad=26,inner=w-pad*2,y=opts.start||144,color=opts.color||INK;
    text(c,opts.title||(d.sequence?'序号 SEQ. '+d.sequence:'旅客联 PASSENGER COPY'),x+pad,y,inner,16,color,600);
    field(c,'姓名 NAME',d.passenger,x+pad,y+45,inner,25,color);
    field(c,'航班 FLIGHT',d.flightNo,x+pad,y+134,inner,35,color);
    field(c,'日期 DATE',d.date,x+pad,y+223,inner,27,color);
    field(c,'目的地 TO',(d.toCode||'')+' '+(d.toCity||''),x+pad,y+307,inner,28,color);
    field(c,'座位 SEAT',d.seat,x+pad,y+397,inner,64,color);
    if(!opts.noGate)field(c,'登机口 GATE',d.gate,x+pad,y+502,inner,32,color);
  }
  function airChina(c,d,t){
    const W=1800,H=800,blue='#183f78',red='#c82b3c',sx=1370;
    fill(c,0,0,W,H,'#f9f8f3');
    fill(c,0,0,W,112,blue);fill(c,0,108,W,6,red);
    text(c,'中国国际航空  AIR CHINA',74,25,560,30,'#fff',700);
    text(c,'STAR ALLIANCE MEMBER',646,37,315,17,'#dce5f0',500);
    text(c,'ECONOMY CLASS  经济舱',992,27,330,25,'#fff',600);
    text(c,'AIR CHINA',sx+38,22,315,31,'#fff',700);
    text(c,'登机牌  BOARDING PASS',sx+38,65,330,19,'#fff',500);
    dash(c,sx,119,608);
    backdrop(c,d,62,125,sx-100,586);
    panel(c,72,135,1238,128,.68);
    panel(c,72,278,1238,247,.60);
    panel(c,72,544,1238,151,.48);
    c.save();c.translate(28,650);c.rotate(-Math.PI/2);text(c,'请于起飞前到达登机口 · GATE CLOSES BEFORE DEPARTURE',0,0,520,16,'#69747b',500);c.restore();

    field(c,'姓名 NAME',d.passenger,94,150,420,38);
    field(c,'航班 FLIGHT',d.flightNo,570,150,220,37);
    field(c,'日期 DATE',d.date,824,150,285,31);
    field(c,'舱位 CLASS',d.cabin,1138,150,150,25);
    field(c,'自 FROM',(d.fromCity||'')+'  '+(d.fromCode||''),94,291,474,39);
    field(c,'至 TO',(d.toCity||'')+'  '+(d.toCode||''),604,291,474,39);
    text(c,(d.fromCode||'ORG')+'  →  '+(d.toCode||'DST'),1284,307,190,25,blue,700,'right');
    rect(c,94,400,285,111,blue,9);field(c,'登机口 GATE',d.gate,113,415,246,51,INK,blue);
    rect(c,414,400,345,111,blue,9);field(c,'登机时间 BOARDING',d.boarding,433,415,307,42,INK,blue);
    rect(c,794,400,313,111,blue,9);field(c,'座位号 SEAT NO.',d.seat,813,415,275,57,INK,blue);
    field(c,'登机顺序 SEQ.',d.sequence||'—',1142,411,147,27,INK,blue);
    field(c,'座位区域 SEATING AREA',d.group||'—',94,558,420,38);
    memoryStripe(c,552,552,653,77);
    text(c,'本条为不可扫描的纪念占位',552,640,653,16,'#677378',500,'center');

    panel(c,sx+20,129,390,566,.84);
    field(c,'姓名 NAME',d.passenger,sx+42,146,345,29);
    field(c,'自 FROM',(d.fromCity||'')+' '+(d.fromCode||''),sx+42,241,345,29);
    field(c,'至 TO',(d.toCity||'')+' '+(d.toCode||''),sx+42,335,345,29);
    field(c,'航班 FLIGHT',d.flightNo,sx+42,430,164,32);
    field(c,'日期 DATE',d.date,sx+224,430,163,25);
    field(c,'座位号 SEAT NO.',d.seat,sx+42,528,164,54);
    field(c,'舱位 CLASS',d.cabin,sx+224,534,163,25);
    text(c,'AIR CHINA · 旅客联',sx+42,649,345,22,red,700);

    fill(c,0,720,W,35,'#e6e7e5');
    text(c,'登机口于起飞前关闭 · GATES CLOSE BEFORE DEPARTURE · 请以机场现场信息为准',76,728,sx-120,16,'#5d686d',500);
    fill(c,0,755,W,45,blue);
    text(c,'纪念票 · NOT VALID FOR TRAVEL',74,767,710,18,'#fff',600);
    text(c,d.memoNo||'JOURNEYKEEPS',W-42,767,500,17,'#fff',500,'right');
  }
  function eastern(c,d,t){
    const blue='#153b77',red='#a93040',sx=300;
    fill(c,0,0,1800,108,blue);text(c,'登机牌',30,26,255,27,'#fff');text(c,'BOARDING PASS',30,65,255,17,'#fff',500);
    brand(c,t,340,22,890,'#fff');text(c,'CHINA EASTERN · 纪念版',1747,38,630,24,'#fff',600,'right');
    dash(c,sx,122,578);backdrop(c,d,322,122,1424,575);panel(c,329,132,800,340,.64);panel(c,1229,132,524,534,.74);smallStub(c,d,t,0,sx,{start:136,noGate:true});
    field(c,'旅客 PASSENGER',d.passenger,338,139,635,32);
    field(c,'航班 FLIGHT',d.flightNo,338,245,310,41);
    field(c,'日期 DATE',d.date,698,245,418,32);
    route(c,d,338,353,780,29);
    field(c,'序号 SEQUENCE',d.sequence||d.memoNo,1245,146,500,24);
    field(c,'座位 SEAT',d.seat,1245,233,225,68);
    field(c,'舱位 CLASS',d.cabin,1500,239,245,26);
    rect(c,1245,350,223,105,red);field(c,'登机口 GATE',d.gate,1262,366,190,44,INK,red);
    rect(c,1500,350,245,105,red);field(c,'登机时间 BOARDING',d.boarding,1517,366,211,38,INK,red);
    memoryStripe(c,338,626,782,56);
    text(c,'登机口信息请以现场显示为准',1245,505,500,20,red,500);
    text(c,'GATE SUBJECT TO CHANGE',1245,537,500,20,red,600);
    field(c,'起飞 DEPARTURE',d.departure,1245,598,225,33);field(c,'航站楼 TERMINAL',d.terminal,1500,598,245,32);
    footer(c,d,blue);
  }
  function xiamen(c,d,t){
    const blue='#147fb1',gold='#957336',sx=420;
    fill(c,0,0,1800,115,'#dbeaf1');brand(c,t,34,23,365,blue);brand(c,t,466,23,815,blue);text(c,'登机牌 BOARDING PASS',1750,43,645,28,blue,600,'right');
    dash(c,sx,129,574);backdrop(c,d,444,126,1302,569);panel(c,455,137,1292,335,.66);
    [['航班 FLIGHT',d.flightNo],['日期 DATE',d.date],['到达站 DEST.',d.toCode],['座位 SEAT',d.seat],['登机口 GATE',d.gate]].forEach((a,i)=>field(c,a[0],a[1],44,157+i*106,330,i===3?54:33));
    field(c,'姓名 NAME',d.passenger,466,153,1250,41);
    field(c,'航班 FLIGHT',d.flightNo,466,266,350,40);
    field(c,'日期 DATE',d.date,881,266,373,33);
    field(c,'到达站 DEST.',(d.toCode||'')+' '+(d.toCity||''),1310,266,436,32);
    field(c,'登机时间 BOARDING',d.boarding,466,380,350,43,INK,gold);
    field(c,'登机口 GATE',d.gate,881,380,373,45,INK,gold);
    field(c,'座位 SEAT',d.seat,1310,380,230,46,INK,gold);
    field(c,'舱位 CLASS',d.cabin,1570,380,176,26,INK,gold);
    route(c,d,466,521,950,33);memoryStripe(c,466,625,1280,57);text(c,'XIAMENAIR',1740,650,500,34,blue,700,'right');
    footer(c,d,blue);
  }
  function juneyao(c,d,t){
    const wine='#731b42',gold='#b99454',sx=1270;
    fill(c,0,0,1800,105,wine);brand(c,t,40,18,1070,'#fff');brand(c,t,sx+28,19,477,'#fff');dash(c,sx,120,580);
    backdrop(c,d,28,119,1198,578);panel(c,38,126,1190,409,.65);
    text(c,'温暖随行  享所未想',45,130,1150,24,wine,700);
    rect(c,45,188,290,94,'#9b8290');field(c,'航班 FLIGHT',d.flightNo,61,201,257,39);
    field(c,'到达站 DEST.',(d.toCity||'')+' '+(d.toCode||''),385,194,555,35);field(c,'舱位 CLASS',d.cabin,990,194,230,27);
    field(c,'日期 DATE',d.date,45,319,290,30);
    rect(c,385,316,276,101,wine);field(c,'登机口 GATE',d.gate,402,329,242,51);
    field(c,'登机时间 BOARDING',d.boarding,719,328,365,40);
    field(c,'座位 SEAT',d.seat,45,431,290,56);
    field(c,'姓名 NAME',d.passenger,385,446,833,34);
    field(c,'出发 FROM',(d.fromCode||'')+' '+(d.fromCity||''),45,570,290,25);
    memoryStripe(c,385,632,833,54);
    smallStub(c,d,t,sx,530,{start:139,noGate:true,color:wine});
    fill(c,0,700,1800,22,'#d6bb83');text(c,'请留意登机口及登机时间 · YOUR JOURNEY, YOUR KEEPSAKE',40,702,1710,15,'#624d31',500);
    footer(c,d,wine);
  }
  function hainan(c,d,t){
    const red='#b32727',sx=1275;
    const g=c.createLinearGradient(0,0,1800,0);g.addColorStop(0,'#c71d25');g.addColorStop(.21,'#e33828');g.addColorStop(.53,'#f0c66f');g.addColorStop(1,'#e67426');c.fillStyle=g;c.fillRect(0,0,1800,110);
    brand(c,t,44,22,950,'#fff');text(c,'BOARDING PASS / 登机牌',1738,42,670,25,'#7b3e25',600,'right');dash(c,sx,125,576);backdrop(c,d,27,123,1208,574);panel(c,36,136,1186,368,.65);
    field(c,'航班 FLIGHT',d.flightNo,46,156,330,40,INK,red);field(c,'日期 DATE',d.date,451,156,330,31,INK,red);field(c,'舱位 CLASS',d.cabin,855,156,359,27,INK,red);
    route(c,d,46,277,1168,34);
    [['登机时间 BOARDING',d.boarding],['登机口 GATE',d.gate],['座位 SEAT',d.seat]].forEach((a,i)=>{const x=46+i*406;rect(c,x,390,356,94,red);field(c,a[0],a[1],x+15,402,326,39,INK,red);});
    field(c,'旅客 PASSENGER',d.passenger,46,525,570,32,INK,red);
    field(c,'出发时间 DEPARTURE',d.departure,46,618,570,32,INK,red);
    memoryStripe(c,654,628,560,56);
    smallStub(c,d,t,sx,525,{start:140,noGate:true});
    footer(c,d,red);
  }
  function southern(c,d,t){
    const blue='#244770',gold='#b9a677',red='#bd4a4c',sx=1360;
    fill(c,0,0,1800,112,blue);line(c,0,110,1800,gold,8);brand(c,t,46,25,1130,'#fff');
    c.save();c.translate(1792,105);c.rotate(Math.PI);text(c,'CHINA SOUTHERN',20,18,383,24,'#fff',700);text(c,'中国南方航空',20,54,383,18,'#fff',600);c.restore();
    dash(c,sx,135,565);backdrop(c,d,28,128,1297,569);panel(c,37,139,1281,349,.66);
    field(c,'航班 FLIGHT',d.flightNo,47,155,363,40);field(c,'到达站 DEST.',(d.toCode||'')+' '+(d.toCity||''),473,155,459,33);
    field(c,'日期 DATE',d.date,47,267,363,33);field(c,'姓名 NAME',d.passenger,473,267,459,31);
    field(c,'舱位 CLASS',d.cabin,47,378,363,28);field(c,'出发 FROM',(d.fromCode||'')+' '+(d.fromCity||''),473,378,459,29);
    rect(c,993,146,319,408,red,13);
    [['登机口 GATE',d.gate],['登机时间 BOARDING',d.boarding],['座位 SEAT',d.seat]].forEach((a,i)=>field(c,a[0],a[1],1016,169+i*122,273,i===0?59:48,INK,red));
    memoryStripe(c,47,629,884,55);
    text(c,'请留意登机口变更',993,588,319,20,red,500);text(c,'GATE MAY CHANGE',993,619,319,20,red,600);
    smallStub(c,d,t,sx,440,{start:140,noGate:true});footer(c,d,blue);
  }
  function sichuan(c,d,t){
    const red='#a83032',sx=1460;
    fill(c,0,0,1800,110,'#ddd9d6');brand(c,t,46,25,1060,'#5a5553');text(c,'ECONOMY CLASS · 纪念版',1750,45,740,26,'#625c59',600,'right');dash(c,sx,126,572);
    backdrop(c,d,28,121,1380,576);panel(c,36,135,1369,375,.66);
    field(c,'航班 FLIGHT',d.flightNo,46,148,350,42);field(c,'姓名 NAME',d.passenger,468,148,624,35);field(c,'舱位 CLASS',d.cabin,1137,148,267,28);
    route(c,d,46,258,1358,37);
    rect(c,46,385,1358,117,red,14);
    [['登机口 GATE',d.gate],['登机时间 BOARDING',d.boarding],['座位 SEAT',d.seat]].forEach((a,i)=>{const x=46+i*1358/3;field(c,a[0],a[1],x+22,399,405,52,INK,red);if(i)dash(c,x,397,91);});
    memoryStripe(c,46,630,1358,55);
    smallStub(c,d,t,sx,340,{start:142,noGate:true});
    fill(c,sx+28,667,284,35,red);text(c,'ETKT · 纪念',sx+46,674,247,20,'#fff',600);
    footer(c,d,red);
  }
  function shenzhen(c,d,t){
    const sx=1315,black='#202325',paper='#f7f6ef',mono='"Courier New",Consolas,monospace';
    fill(c,0,0,1800,800,paper);
    // Hong Kong Airport Services thermal stock: sparse monospaced main coupon
    // and a narrow passenger stub, as shown on the reviewed ZH9096 sample.
    backdrop(c,d,24,105,sx-52,568);
    fill(c,24,105,sx-52,568,d.photoStyle==='none'?'rgba(247,246,239,.92)':'rgba(247,246,239,.55)');
    text(c,'ECONOMY CLASS',78,42,390,33,black,500);
    text(c,'SHENZHEN AIRLINES',487,42,560,33,black,500);
    text(c,'BOARDING PASS',900,100,355,44,black,700,'right');
    dash(c,sx,20,684);

    c.save();c.font='600 34px '+mono;c.fillStyle=black;c.textBaseline='top';
    c.font='600 39px '+mono;c.fillText((d.flightNo||'ZH0000')+'   '+(d.date||'—'),78,260);
    c.font='600 30px '+mono;c.fillText('ETKT',78,345);
    c.font='500 26px '+mono;c.fillStyle='#4e5658';c.fillText('Please be at boarding gate BEFORE '+(d.boarding||'—'),78,480);
    c.fillText('Gate and time are subject to airport display.',78,540);
    c.font='700 40px '+mono;c.fillStyle=black;c.fillText(d.toCode||'DST',1110,628);c.restore();
    text(c,d.passenger||'旅客',78,177,700,34,black,600);
    text(c,d.cabin||'ECONOMY',78,392,700,30,black,600);

    fill(c,sx+1,0,484,800,'rgba(250,249,244,.96)');
    text(c,'HAS',1745,35,390,42,black,800,'right');
    text(c,'Hong Kong Airport Services',1745,82,390,17,black,500,'right');
    text(c,'香港机场地勤服务',1745,108,390,16,black,500,'right');
    text(c,d.passenger||'旅客',1360,161,355,31,black,700);
    text(c,(d.fromCity||'')+'  '+(d.fromCode||''),1360,238,355,32,black,600);
    text(c,(d.toCity||'')+'  '+(d.toCode||''),1360,303,355,32,black,600);
    text(c,(d.flightNo||'ZH0000')+'  '+(d.date||'—'),1360,382,355,31,black,700);
    text(c,'BOARDING  '+(d.boarding||'—'),1360,432,355,23,black,500);
    field(c,'CLASS',d.cabin,1360,506,116,28,black);
    field(c,'GATE',d.gate,1497,506,94,35,black);
    field(c,'SEAT',d.seat,1607,494,119,68,black);
    text(c,(d.sequence||'001')+'  ETKT',1360,623,224,31,black,600);
    text(c,'STAR ALLIANCE',1742,677,322,19,'#4f5656',600,'right');
    footer(c,d,black);
  }
  function spring(c,d,t){
    const green='#1e5b38',red='#b44037',sx=1240;
    fill(c,0,0,1800,112,green);brand(c,t,42,23,1050,'#fff');brand(c,t,sx+28,23,500,'#fff');dash(c,sx,130,570);backdrop(c,d,27,122,1167,575);panel(c,37,137,1152,374,.66);
    field(c,'航班 FLIGHT',d.flightNo,45,156,523,41);field(c,'日期 DATE',d.date,695,156,490,32);
    field(c,'姓名 NAME',d.passenger,45,264,565,33);field(c,'到达站 DEST.',(d.toCode||'')+' '+(d.toCity||''),695,264,490,32);
    rect(c,45,373,1140,127,'#9ea6a2');
    [['登机口 GATE',d.gate],['座位 SEAT',d.seat],['登机时间 BOARDING',d.boarding]].forEach((a,i)=>{const x=45+i*380;field(c,a[0],a[1],x+21,391,334,46);if(i)dash(c,x,387,100);});
    text(c,'登机闸口于起飞前关闭',45,539,505,25,red,600);text(c,'PLEASE BE AT THE GATE',45,580,505,22,red,600);text(c,'开启下一段旅途',45,638,505,23,green,500);
    memoryStripe(c,613,631,572,55);
    smallStub(c,d,t,sx,560,{start:144,noGate:true});footer(c,d,green);
  }
  function cathay(c,d,t){
    const green='#335953',sx=1380;
    text(c,'CATHAY PACIFIC',48,39,975,42,'#3f4f4e',600);text(c,'ECONOMY',1308,54,342,22,MUTED,500,'right');text(c,'CX',1430,45,315,44,green,600);
    dash(c,sx,133,567);backdrop(c,d,124,117,1212,580);panel(c,130,137,1199,370,.66);
    fill(c,48,188,58,439,'#f1f3f2');c.save();c.translate(88,615);c.rotate(-Math.PI/2);text(c,'JOURNEYKEEPS  /  FLIGHT MEMORY',0,0,425,17,MUTED,500);c.restore();
    field(c,'PASSENGER / 旅客',d.passenger,139,156,1190,33);
    field(c,'FLIGHT',d.flightNo,139,278,350,53);field(c,'BOARDING TIME',d.boarding,556,278,361,52);field(c,'GATE',d.gate,1005,278,319,52);
    field(c,'ROUTE',(d.fromCode||'')+' > '+(d.toCode||''),139,405,342,39);field(c,'DATE',d.date,556,405,361,31);field(c,'DEPARTURE',d.departure,1005,405,160,32);field(c,'TERMINAL',d.terminal,1193,405,135,32);
    smallStub(c,d,t,sx,420,{start:155,noGate:true});footer(c,d,green);
  }
  function eva(c,d,t){
    const green='#1d6049',sx=1280;
    text(c,'ECONOMY CLASS',46,38,850,28,INK,700);text(c,'ZONE / 区 '+(d.group||'—'),sx+33,37,429,27,INK,600);dash(c,sx,119,580);backdrop(c,d,27,109,1193,588);panel(c,36,119,1181,353,.66);
    field(c,'GATE',d.gate,46,130,343,68);field(c,'BOARDING TIME',d.boarding,439,130,405,63);field(c,'SEAT',d.seat,911,130,306,68);
    field(c,'PASSENGER',d.passenger,46,271,600,34);
    text(c,(d.fromCode||'')+' – '+(d.toCode||''),1217,279,535,61,INK,700,'right');text(c,(d.fromCity||'')+' / '+(d.toCity||''),1217,359,535,23,MUTED,500,'right');
    field(c,'FLIGHT / DATE',d.flightNo+' / '+d.date,46,390,627,33);
    text(c,'EVA AIR',46,605,533,47,green,700);text(c,'A STAR ALLIANCE MEMBER',48,666,550,18,MUTED,500);
    memoryStripe(c,674,627,543,56);
    field(c,'NAME',d.passenger,sx+33,159,432,27);field(c,'FLIGHT / DATE',d.flightNo+' / '+d.date,sx+33,269,432,29);field(c,'ROUTE',(d.fromCode||'')+' – '+(d.toCode||''),sx+33,379,432,35);field(c,'SEAT',d.seat,sx+33,492,432,63);field(c,'TERMINAL',d.terminal,sx+33,619,432,32);
    footer(c,d,green);
  }
  function chinaAirlines(c,d,t){
    const blue='#304878',pink='#efe1e8',rose='#a45d7c',sx=1330;
    text(c,'CHINA AIRLINES',46,43,600,34,blue,700);text(c,'BOARDING PASS',1273,41,615,36,INK,700,'right');text(c,'CHINA AIRLINES',sx+27,48,416,26,blue,700);
    dash(c,sx,132,568);backdrop(c,d,123,118,1165,579);panel(c,132,139,1147,372,.66);fill(c,46,180,61,446,'#f6f0f4');c.save();c.translate(89,614);c.rotate(-Math.PI/2);text(c,'JOURNEYKEEPS · FLIGHT MEMORY',0,0,418,17,rose,500);c.restore();
    field(c,'旅客 PASSENGER',d.passenger,139,159,1133,35);
    field(c,'FLIGHT / DATE',d.flightNo+' / '+d.date,139,271,539,33);field(c,'FROM / 出发',(d.fromCode||'')+' '+(d.fromCity||''),752,271,520,31);
    fill(c,139,389,1133,108,pink);field(c,'登机口 GATE',d.gate,160,402,312,44);field(c,'登机时间 BOARDING',d.boarding,529,402,331,43);field(c,'舱位 CLASS',d.cabin,933,402,315,30);
    field(c,'旅客 NAME',d.passenger,sx+27,151,416,25);field(c,'FLIGHT',d.flightNo,sx+27,246,416,38);field(c,'TO',(d.toCode||'')+' '+(d.toCity||''),sx+27,345,416,30);field(c,'座位 SEAT',d.seat,sx+27,451,416,68);field(c,'日期 DATE',d.date,sx+27,584,416,30);
    footer(c,d,blue);
  }
  const renderers={CA:airChina,CZ:southern,MU:eastern,HU:hainan,MF:xiamen,'3U':sichuan,ZH:shenzhen,'9C':spring,HO:juneyao,CX:cathay,BR:eva,CI:chinaAirlines};
  // The selected physical samples use a horizontal coupon or horizontal
  // coupon-and-stub structure; the user-provided CA sample is also landscape.
  function size(){return {width:1800,height:800};}
  function draw(canvas,d,t){
    const dim=size(t),c=canvas.getContext('2d');c.setTransform(canvas.width/dim.width,0,0,canvas.height/dim.height,0,0);c.clearRect(0,0,dim.width,dim.height);c.save();fill(c,0,0,dim.width,dim.height,'#fff');
    (renderers[t.code]||eastern)(c,d,t);c.restore();return canvas;
  }
  window.MemoDomesticRenderer={size,draw};
})();
