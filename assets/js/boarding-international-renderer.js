/* International paper layouts redrawn from the verified, dated local samples.
 * Aircraft photographs are treated as a faded keepsake paper background; no
 * functional barcode, original identifiers, stamps or eligibility are copied. */
(function () {
  'use strict';
  const INK = '#202b30', MUTED = '#647176', FONT = '"Microsoft YaHei",Arial,sans-serif';
  function text(c,value,x,y,w,size=30,color=INK,weight=600,align='left') {
    c.save();c.textBaseline='top';c.textAlign=align;c.fillStyle=color;
    let str=String(value == null ? '' : value),n=size;
    while(n>16){c.font=weight+' '+n+'px '+FONT;if(c.measureText(str).width<=w)break;n-=1;}
    c.font=weight+' '+n+'px '+FONT;
    if(c.measureText(str).width>w){const chars=Array.from(str);while(chars.length&&c.measureText(chars.join('')+'…').width>w)chars.pop();str=chars.join('')+'…';}
    c.fillText(str,x,y);c.restore();
  }
  function fill(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function rule(c,x,y,w,color='#bec6c7',thick=2){fill(c,x,y,w,thick,color);}
  function line(c,x,y,x2,y2,dashed=false,color='#a8b4b7') {
    c.save();c.strokeStyle=color;c.lineWidth=2;if(dashed)c.setLineDash([8,9]);c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();c.restore();
  }
  function box(c,x,y,w,h,color='#59676e'){c.strokeStyle=color;c.lineWidth=2;c.strokeRect(x,y,w,h);}
  function field(c,label,value,x,y,w,size=37){text(c,label,x,y,w,19,MUTED,500);text(c,value||'—',x,y+28,w,size,INK,700);}
  function fields(c,list,x,y,w,sizes){list.forEach((f,i)=>field(c,f[0],f[1],x+i*w/list.length,y,w/list.length-20,sizes?.[i]||35));}
  function name(c,d,x,y,w){field(c,'NAME OF PASSENGER / 旅客',d.passenger,x,y,w,32);}
  function cities(d){return [(d.fromCity||'')+'  '+(d.fromCode||'ORG'),(d.toCity||'')+'  '+(d.toCode||'DST')];}
  function brand(c,t,x,y,w,size=34,color=INK){text(c,t.nameEn.toUpperCase(),x,y,w,size,color,800);}
  function route(c,d,x,y,w,size=40){const a=cities(d);text(c,a[0],x,y,w,size);text(c,a[1],x,y+size+19,w,size);}
  function tear(c,x,h){line(c,x,60,x,h-81,true);}
  function memoryCode(c,x,y,w,h,vertical=true) {
    // Deliberately textual placeholder, never a barcode or boarding credential.
    fill(c,x,y,w,h,'#f0f2f0');box(c,x,y,w,h,'#d5ddda');
    c.save();if(vertical){c.translate(x+w/2,y+h/2);c.rotate(-Math.PI/2);text(c,'JOURNEYKEEPS · 纪念',0,-10,h-20,19,'#85928b',500,'center');}
    else{text(c,'JOURNEYKEEPS · 纪念影像',x+w/2,y+h/2-10,w-20,18,'#85928b',500,'center');}c.restore();
  }
  function backdrop(c,d,x,y,w,h,wash=.7) {
    if(d.photoStyle==='none'||w<=0||h<=0)return false;
    const photos=window.MemoAircraftPhotos;if(!photos)return false;
    // The shared image helper contains the whole aircraft. Draw it as paper art,
    // then veil it so even the clearer mode remains subordinate to ticket data.
    c.save();c.filter='grayscale(10%) saturate(74%) contrast(88%) brightness(1.12)';
    photos.draw(c,{...d,photoStyle:'photo'},x,y,w,h);c.restore();
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
    const alpha=Math.min(.86,Math.max(.5,wash+(d.photoStyle==='wash'?.1:0)));
    fill(c,x,y,w,h,'rgba(255,255,255,'+alpha+')');
    const fade=c.createLinearGradient(x,y,x+w,y);
    fade.addColorStop(0,'rgba(255,255,255,.32)');
    fade.addColorStop(.42,'rgba(255,255,255,.05)');
    fade.addColorStop(1,'rgba(255,255,255,.24)');
    c.fillStyle=fade;c.fillRect(x,y,w,h);c.restore();
    return true;
  }
  function panel(c,d,x,y,w,h,alpha=.72) {
    if(d.photoStyle==='none')return;
    fill(c,x,y,w,h,'rgba(255,255,255,'+alpha+')');
  }
  function footer(c,d,w,h){
    fill(c,0,h-73,w,73,'#f8f9f7');rule(c,0,h-73,w,'#d2d9d5',2);
    const short=w<1100;
    const aircraft=window.MemoAircraftPhotos?.get(d.aircraft)?.name||'';
    const details='起飞 '+(d.departure||'—')+'  ·  登机 '+(d.boarding||'—')+'  ·  登机口 '+(d.gate||'—')+'  ·  航站楼 '+(d.terminal||'—')+(short?'':'  ·  座位 '+(d.seat||'—')+'  ·  '+(d.date||''));
    text(c,details,35,h-61,w-70,short?16:18,'#52686a',500);
    text(c,'纪念票 · NOT VALID FOR TRAVEL',35,h-32,short?w*.48:w*.4,18,'#324c4c',700);
    text(c,(aircraft?aircraft+' · ':'')+(short?'':d.memoNo||'JOURNEYKEEPS'),w-35,h-32,short?w*.46:760,16,'#718083',500,'right');
  }
  function lufthansa(c,d,t,w,h){
    fill(c,0,0,w,95,'#ffd22d');fill(c,0,0,78,h-73,'#ffd22d');
    backdrop(c,d,90,95,1225,h-168,.62);panel(c,d,286,111,970,344,.63);
    c.save();c.translate(43,370);c.rotate(-Math.PI/2);text(c,'Lufthansa',0,-18,420,38,'#243647',800,'center');c.restore();
    text(c,'Please observe gate changes at short notice',111,27,985,20,'#374d4b',500);
    text(c,'ECONOMY · BOARDING PASS',1347,30,407,25,'#243647');
    memoryCode(c,112,120,142,303);brand(c,t,305,124,845,31);name(c,d,305,181,892);
    fields(c,[['FROM',d.fromCode],['FLIGHT',d.flightNo],['DATE',d.date]],305,273,950,[44,41,33]);
    fields(c,[['TO',d.toCode],['SEAT',d.seat],['CLASS',d.cabin]],305,364,950,[44,43,29]);
    const x=1335;tear(c,x,h);name(c,d,x+28,121,403);route(c,d,x+28,209,400,30);
    fields(c,[['FLIGHT',d.flightNo],['DATE',d.date]],x+28,310,410,[32,27]);
    const sy=414;box(c,x+24,sy,415,128,'#d4ae24');fields(c,[['GATE',d.gate],['BOARDING',d.boarding],['SEAT',d.seat]],x+40,sy+16,392,[39,38,40]);
    text(c,'PASSENGER COPY / 纪念联',x+28,h-123,400,21,'#52615f');
  }
  function british(c,d,t,w,h){
    const sx=1315;backdrop(c,d,80,91,1215,h-180,.68);panel(c,d,211,106,1074,372,.66);
    brand(c,t,78,42,813,33);text(c,'BOARDING PASS',973,48,290,22);text(c,'PASSENGER COPY',sx+37,43,410,21);tear(c,sx,h);
    memoryCode(c,75,135,105,440);name(c,d,231,124,1038);rule(c,231,208,1035);
    text(c,d.flightNo,231,236,520,64);text(c,d.date,857,248,400,33);text(c,cities(d).join('  →  '),231,313,1038,34);
    rule(c,231,383,1038);fields(c,[['GATE',d.gate],['BOARD AT',d.boarding],['DEPARTS',d.departure],['SEAT',d.seat]],231,405,1060,[49,47,44,48]);
    name(c,d,sx+38,127,398);fields(c,[['FLIGHT',d.flightNo],['DATE',d.date]],sx+38,232,407,[31,26]);
    text(c,(d.fromCode||'ORG')+' → '+(d.toCode||'DST'),sx+38,330,400,37);
    fields(c,[['SEAT',d.seat],['DEPARTS',d.departure]],sx+38,421,411,[62,45]);text(c,d.cabin,sx+38,557,398,28);
  }
  function klm(c,d,t,w,h){
    backdrop(c,d,205,240,w-283,h-350,.64);panel(c,d,228,294,690,296,.64);panel(c,d,943,294,791,154,.66);
    text(c,'BOARDING PASS',79,39,1110,48);text(c,'KLM',w-78,44,400,39,'#273334',800,'right');
    fields(c,[['FLIGHT',d.flightNo],['START BOARDING',d.boarding],['GATE',d.gate],['CLASS',d.cabin],['SEAT',d.seat]],79,133,1650,[53,53,46,33,48]);
    memoryCode(c,81,276,118,313);text(c,'YOU ARE FLYING WITH  KLM ROYAL DUTCH AIRLINES',248,274,1410,26);
    name(c,d,248,326,630);field(c,'FROM',cities(d)[0],248,423,674,33);field(c,'TO',cities(d)[1],248,517,674,33);
    fields(c,[['DATE',d.date],['DEPARTURE',d.departure]],963,329,751,[32,38]);
    text(c,'MAKE SURE YOU BOARD BEFORE GATE CLOSURE · 纪念创作',80,h-110,1640,23);
  }
  function jal(c,d,t,w,h){
    fill(c,0,0,w,103,'#249b88');for(let y=14;y<100;y+=12)rule(c,0,y,w,'#b9e7da',1);
    const sx=1270;backdrop(c,d,27,103,sx-48,h-176,.63);panel(c,d,27,122,sx-48,303,.65);
    text(c,'Economy',w/2,14,1000,61,'#fff',600,'center');
    brand(c,t,34,131,752,37);tear(c,sx,h);
    fields(c,[['Flight',d.flightNo],['Date',d.date],['Class',d.cabin],['Gate',d.gate]],34,208,811,[42,28,26,42]);
    box(c,892,149,338,169);field(c,'SEAT / 座位',d.seat,922,177,277,75);
    fields(c,[['Boarding Time',d.boarding],['From',cities(d)[0]]],34,326,829,[43,34]);field(c,'To',cities(d)[1],892,326,338,31);
    box(c,sx+26,145,477,215);field(c,'Flight',d.flightNo,sx+49,168,417,57);field(c,'Seat',d.seat,sx+49,267,417,60);
    name(c,d,sx+37,402,434);text(c,'JAL',sx+38,h-157,440,52,'#303738',800);text(c,'Japan Airlines',sx+170,h-125,320,21);
  }
  function united(c,d,t,w,h){
    const sx=1320;backdrop(c,d,78,88,1516,h-177,.66);panel(c,d,78,103,1496,354,.63);
    brand(c,t,93,35,756,43,'#234c9f');text(c,'INTL',1250,38,300,44,INK,700,'right');
    name(c,d,94,123,1011);text(c,cities(d).join('  TO  '),94,215,1190,36);
    line(c,93,287,1589,287,true,'#53605f');line(c,93,452,1589,452,true,'#53605f');
    field(c,'FLIGHT',d.flightNo,94,307,286,27);text(c,(d.fromCode||'ORG')+'–'+(d.toCode||'DST'),94,371,320,43);
    field(c,'GATE',d.gate,433,308,282,63);field(c,'BOARD TIME',d.boarding,775,308,341,59);field(c,'SEAT',d.seat,1181,308,306,66);
    line(c,sx,23,sx,275,false,'#a9b4b6');field(c,'BOARDING GROUP',d.group,sx+36,130,247,49);
    memoryCode(c,1649,111,103,390);
    fields(c,[['DATE',d.date],['CLASS',d.cabin]],1338,504,402,[29,26]);
  }
  function delta(c,d,t,w,h){
    const sx=1327;fill(c,0,0,w,h-73,'#faf9f4');backdrop(c,d,43,88,sx-66,h-177,.65);panel(c,d,44,101,sx-68,357,.65);
    brand(c,t,61,35,687,45,'#172a45');text(c,'BOARDING PASS',754,41,538,28);text(c,'BOARDING PASS',sx+34,41,405,23);tear(c,sx,h);
    name(c,d,60,117,817);box(c,1065,131,220,219);field(c,'SEAT',d.seat,1090,151,170,67);text(c,d.cabin,1090,267,175,25);
    fields(c,[['FLIGHT',d.flightNo],['DATE',d.date]],60,244,430,[37,25]);
    field(c,'ORIGIN',cities(d)[0],525,244,453,33);field(c,'DESTINATION',cities(d)[1],525,344,453,33);
    field(c,'DEPARTS',d.departure,60,344,390,39);field(c,'BOARD TIME',d.boarding,1068,392,218,39);
    text(c,'DEPARTURE GATE   '+(d.gate||'—'),61,420,915,28);
    name(c,d,sx+34,113,404);box(c,sx+244,223,174,158);field(c,'SEAT',d.seat,sx+261,242,141,48);
    field(c,'FLIGHT',d.flightNo,sx+34,234,185,33);field(c,'ORIGIN',cities(d)[0],sx+34,413,400,30);field(c,'DESTINATION',cities(d)[1],sx+34,506,401,30);
  }
  function qantas(c,d,t,w,h){
    c.fillStyle='#c6263d';c.beginPath();c.moveTo(0,0);c.lineTo(146,0);c.bezierCurveTo(105,217,89,422,78,h-73);c.lineTo(0,h-73);c.closePath();c.fill();
    const sx=1260;backdrop(c,d,80,94,1170,h-183,.64);panel(c,d,171,128,sx-202,344,.64);
    brand(c,t,190,40,637,40);tear(c,sx,h);memoryCode(c,809,36,395,82,false);
    name(c,d,190,151,950);fields(c,[['FROM',cities(d)[0]],['TO',cities(d)[1]]],190,247,1011,[33,33]);
    fields(c,[['FLIGHT',d.flightNo],['DATE',d.date],['SEAT',d.seat]],190,315,1011,[34,29,45]);
    field(c,'GATE',d.gate,190,402,211,39);field(c,'BOARDING TIME',d.boarding,551,402,441,48);field(c,'CLASS',d.cabin,1003,402,205,26);
    name(c,d,sx+35,128,452);fields(c,[['FLIGHT',d.flightNo],['DATE',d.date]],sx+35,229,452,[31,26]);field(c,'SEAT',d.seat,sx+35,330,442,57);
    text(c,(d.fromCode||'ORG')+' → '+(d.toCode||'DST'),sx+35,440,444,35);memoryCode(c,sx+35,515,433,92,false);
  }
  function aircanada(c,d,t,w,h){
    const sx=1323;fill(c,0,0,w,40,'#bd4850');backdrop(c,d,80,41,1223,h-130,.67);panel(c,d,218,57,sx-260,410,.65);
    text(c,'AC',51,123,103,37,'#ad323a',800);
    name(c,d,235,72,999);tear(c,sx,h);text(c,'ZONE  '+(d.group||'—'),sx+35,68,408,32);
    text(c,'CLASS / CABINE   '+(d.cabin||'—'),235,168,986,24);fields(c,[['Flight / Vol',d.flightNo],['Date',d.date],['From / De',cities(d)[0]],['Destination',cities(d)[1]]],235,226,1042,[36,27,29,29]);
    rule(c,229,337,1068,INK,3);rule(c,229,451,1068,INK,3);
    fields(c,[['Boarding / Embarquement',d.boarding],['Gate / Porte',d.gate],['Seat / Place',d.seat]],235,357,1051,[46,46,46]);
    field(c,'Flight / Vol',d.flightNo,sx+35,175,409,45);field(c,'Destination',cities(d)[1],sx+35,273,409,34);field(c,'Seat / Place',d.seat,sx+35,383,409,57);
    brand(c,t,sx+35,h-169,409,29);text(c,'CARTE D’ACCÈS À BORD',sx+35,h-119,409,19);
  }
  function saudia(c,d,t,w,h){
    backdrop(c,d,72,133,1517,h-211,.64);panel(c,d,73,149,1514,224,.64);panel(c,d,73,h-201,1514,125,.69);
    name(c,d,89,37,1119);brand(c,t,1275,45,448,31);rule(c,74,133,1652,INK,2);
    text(c,(d.fromCode||'ORG')+'  →  '+(d.toCode||'DST'),89,174,855,72);fields(c,[['DEPARTURE',d.departure],['ARRIVAL','—']],89,278,778,[39,39]);
    fields(c,[['FLIGHT',d.flightNo],['DATE',d.date]],1001,185,568,[37,27]);field(c,'PASSENGER COPY / 纪念联',d.memoNo,1001,279,568,23);
    memoryCode(c,1635,161,97,355);
    const cols=[['FLIGHT',d.flightNo],['TERMINAL',d.terminal],['BOARDING',d.boarding],['GATE',d.gate],['ZONE',d.group],['SEAT',d.seat],['CLASS',d.cabin]];
    fields(c,cols,91,h-178,1598,[43,43,46,43,43,46,30]);
    const zw=1598/7;box(c,91+4*zw-7,h-158,zw-4,79,'#9daaa5');
  }
  function american(c,d,t,w,h){
    const blue='#9edbec',x=48,iw=w-96;
    backdrop(c,d,30,164,w-60,h-253,.59);panel(c,d,36,176,w-72,930,.34);
    for(let y=17;y<h-90;y+=34){line(c,12,y,w-12,y+100,false,'#e9f1ef');}
    text(c,'AMERICAN AIRLINES',x,49,iw,45);text(c,'BOARDING PASS',x,109,iw,40);
    fill(c,x,194,iw,115,d.photoStyle==='none'?blue:'rgba(158,219,236,.82)');name(c,d,x+14,213,iw-28);
    fill(c,x,347,iw,219,d.photoStyle==='none'?blue:'rgba(158,219,236,.82)');field(c,'FROM',cities(d)[0],x+17,367,iw-34,44);field(c,'TO',cities(d)[1],x+17,463,iw-34,44);
    text(c,'AMERICAN AIRLINES',x,601,iw,40);
    fill(c,x,673,iw,290,d.photoStyle==='none'?blue:'rgba(158,219,236,.82)');fields(c,[['FLIGHT',d.flightNo],['CLASS',d.cabin],['DATE',d.date]],x+14,695,iw-22,[35,25,27]);
    const sw=(iw-34)/3;['GATE','BOARDING TIME','SEAT'].forEach((s,i)=>{fill(c,x+12+i*sw,805,sw-8,139,d.photoStyle==='none'?'#f9fbf6':'rgba(249,251,246,.84)');field(c,s,[d.gate,d.boarding,d.seat][i],x+21+i*sw,824,sw-30,i===2?64:45);});
    fill(c,x,995,iw,100,d.photoStyle==='none'?blue:'rgba(158,219,236,.82)');text(c,'GROUP',x+19,1018,iw/2,30);text(c,d.group||'—',x+iw-34,1007,iw/2,52,INK,800,'right');
  }
  function thai(c,d,t,w,h){
    fill(c,0,0,w,210,'#b61588');text(c,'THAI',47,42,228,49,'#fff',800);text(c,'ECONOMY',320,41,w-354,51,'#fff',500);text(c,'Boarding Pass',320,110,w-354,46,'#fff',500);
    const x=47,iw=w-94;backdrop(c,d,28,210,w-56,h-283,.59);panel(c,d,35,232,w-70,760,.58);
    name(c,d,x,254,iw);field(c,'FROM / 出发',cities(d)[0],x,385,iw,50);field(c,'TO / 到达',cities(d)[1],x,497,iw,50);
    text(c,'THAI AIRWAYS INTL',x,610,iw,43);
    fields(c,[['FLIGHT',d.flightNo],['CLASS',d.cabin],['DATE',d.date]],x,701,iw,[40,29,29]);
    fields(c,[['GATE',d.gate],['BOARDING TIME',d.boarding],['SEAT',d.seat]],x,827,iw,[53,49,81]);
  }
  function ana(c,d,t,w,h){
    const x=48,iw=w-96;fill(c,0,0,w,h-73,'#fbfbf7');
    backdrop(c,d,28,186,w-56,h-259,.66);panel(c,d,36,247,w-72,1332,.55);
    text(c,'搭乗券（1）',w/2,59,iw,63,INK,700,'center');text(c,'Boarding Pass (First sector)',w/2,140,iw,31,INK,500,'center');
    field(c,'■ 出発日・便名  DATE / FLIGHT',d.date,x,286,iw,48);text(c,d.flightNo,x,381,iw,76);
    text(c,cities(d)[0],x,490,iw,40);text(c,'↓  '+cities(d)[1],x,550,iw,40);
    field(c,'■ 出発時刻  DEPARTURE TIME',d.departure,x,699,iw,96);
    field(c,'■ 搭乗口  GATE',d.gate,x,950,iw,96);
    field(c,'■ 座席  SEAT',d.seat,x,1209,iw*.58,103);text(c,d.cabin,x+iw*.58,1291,iw*.42,31);
    name(c,d,x,1469,iw);text(c,'SEQ '+(d.sequence||'—'),x+iw,1542,iw,22,INK,500,'right');
  }
  const renderers={LH:lufthansa,BA:british,KL:klm,NH:ana,JL:jal,AA:american,UA:united,DL:delta,QF:qantas,TG:thai,AC:aircanada,SV:saudia};
  function size(t){
    const r=t.reference||{},portrait=['portrait','receipt'].includes(t.layout?.format);
    const width=portrait?(t.code==='NH'?800:960):1800;
    const ratio=(Number(r.imageWidth)>0&&Number(r.imageHeight)>0)?r.imageWidth/r.imageHeight:Number(t.layout?.aspectRatio)||(portrait ? .66 : 2.44);
    return {width,height:Math.round(width/ratio)};
  }
  function draw(canvas,d,t){
    const s=size(t),c=canvas.getContext('2d'),scale=Math.min(canvas.width/s.width,canvas.height/s.height);
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);c.save();
    c.translate((canvas.width-s.width*scale)/2,(canvas.height-s.height*scale)/2);c.scale(scale,scale);fill(c,0,0,s.width,s.height,'#fff');
    (renderers[t.code]||klm)(c,d,t,s.width,s.height);footer(c,d,s.width,s.height);c.restore();
  }
  window.MemoInternationalRenderer={size,draw};
})();
