(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const icons = {
    train:'<rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 10h14M12 3v7M8 18l-2 3m10-3 2 3"/><path d="M8 14h1m6 0h1"/>',
    plane:'<path d="m22 2-7 20-4-9-9-4L22 2ZM22 2 11 13"/>',
    'arrow-right':'<path d="M4 12h16m-6-6 6 6-6 6"/>',
    swap:'<path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>',
    bookmark:'<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
    shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z"/><path d="m8 12 3 3 5-6"/>',
    sparkle:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',
    expand:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
    route:'<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h10a4 4 0 0 1 0 8H7a3 3 0 0 0 0 6h10"/>',
    archive:'<rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v13h14V8M9 12h6"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .3c0 1.7-2.5 2-2.5 4M12 17h.01"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
    undo:'<path d="m8 3-5 5 5 5M3 8h10a6 6 0 0 1 0 12h-3"/>',
    shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3c2 0 3-2 4-4m4-4c1-2 2-4 4-4h3m-4-4 4 4-4 4"/>',
    pin:'<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>'
  };
  const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||icons.sparkle)+'</svg>';
  function paintIcons(scope=document) {scope.querySelectorAll('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon);});}
  paintIcons();
  document.querySelectorAll('[data-save]').forEach(btn=>btn.addEventListener('click',()=>$(btn.dataset.save==='air'?'btnAirAddToList':'btnAddToList').click()));
  document.querySelectorAll('[data-preview]').forEach(btn=>btn.addEventListener('click',()=>$(btn.dataset.preview+'Page').querySelector('.air-preview-card').scrollIntoView({behavior:'smooth',block:'start'})));
  ['rail','air'].forEach(m=>$(m+'Collection').addEventListener('click',event=>{const btn=event.target.closest('button');if(btn&&btn.textContent==='编辑'){requestAnimationFrame(()=>{const field=$(m==='rail'?'fromStation':'airFlightNo');field.focus({preventScroll:true});field.closest('section').scrollIntoView({behavior:'smooth',block:'start'});});}}));
  const api = mode => mode === 'air' ? window.MemoAir : window.MemoRail;
  let mode = 'rail', toastTimer, updateFrame, latestDeleteMode = 'rail', chosenRoute = null;
  const stationNames={北京南:'Beijing South',天津:'Tianjin',天津西:'Tianjin West',上海虹桥:'Shanghai Hongqiao',杭州东:'Hangzhou East',南京南:'Nanjing South',苏州:'Suzhou',青岛北:'Qingdao North',烟台:'Yantai',成都东:'Chengdu East',重庆北:'Chongqing North',重庆西:'Chongqing West',广州南:'Guangzhou South',深圳北:'Shenzhen North',西安北:'Xian North',郑州东:'Zhengzhou East',武汉:'Wuhan',长沙南:'Changsha South',昆明:'Kunming',大理:'Dali',厦门:'Xiamen',福州:'Fuzhou'};
  Object.keys(stationNames).forEach(name=>{const opt=document.createElement('option');opt.value=name;$('stationSuggestions').appendChild(opt);});
  function notify(message,undoMode) {
    $('toastMessage').textContent=message;$('toast').hidden=false;$('toastUndo').hidden=!undoMode;
    if(undoMode)latestDeleteMode=undoMode;
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('toast').hidden=true;},undoMode?7000:4000);
  }
  function celebrate() {
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    for(let i=0;i<18;i++){const p=document.createElement('i');p.className='confetti';p.style.setProperty('--confetti-color',['#7a9c6f','#dba779','#c2d1a2','#e8c27e'][i%4]);p.style.setProperty('--confetti-x',(Math.random()*360-180)+'px');p.style.setProperty('--confetti-y',(Math.random()*240-90)+'px');p.style.setProperty('--confetti-rotate',(Math.random()*600-300)+'deg');document.body.appendChild(p);setTimeout(()=>p.remove(),950);}
  }
  const railRoutes=[
    {from:'北京南',to:'天津',no:'C2241',time:'11:44',price:'54.5',theme:'cr400bfz',tag:'短途慢生活',story:'把周末留给海河。走过五大道的梧桐树，找一间小馆，尝尝这座城市的烟火气。'},
    {from:'杭州东',to:'南京南',no:'G7606',time:'09:26',price:'117.5',theme:'cr400afz',tag:'江南寻秋',story:'从西湖边的风，走进金陵的梧桐。一站一站，收集江南温柔的秋天。'},
    {from:'青岛北',to:'烟台',no:'D6033',time:'10:18',price:'61',theme:'crh2a',tag:'去海边吧',story:'带着对海的想念出发。沿着海岸向前，把咸咸的海风和橘色的日落装进口袋。'},
    {from:'成都东',to:'重庆北',no:'G8505',time:'10:32',price:'154',theme:'cr400bf',tag:'山城烟火',story:'从一碗盖碗茶，到一锅热腾腾的火锅。穿过山间，让这趟旅行有一点麻、有一点辣。'},
    {from:'昆明',to:'大理',no:'D8652',time:'09:08',price:'145',theme:'crh2g',tag:'有风的地方',story:'去苍山脚下，等一阵洱海的风。不赶路的时候，才看得见生活的模样。'},
    {from:'广州南',to:'深圳北',no:'G6207',time:'10:02',price:'74.5',theme:'cr400af',tag:'城市漫游',story:'从早茶的热气到海湾的晚风。给忙碌按下暂停，去隔壁城市，换一种日常。'}
  ];
  const airRoutes=[
    {from:'北京',fromCode:'PEK',to:'厦门',toCode:'XMN',no:'MF8102',airline:'xiamen',time:'09:30',tag:'海岛来信',story:'飞向海风吹过的街巷。在鼓浪屿的小路上，给未来的自己寄一张明信片。'},
    {from:'上海',fromCode:'SHA',to:'成都',toCode:'CTU',no:'3U8962',airline:'sichuan',time:'10:45',tag:'慢一点，刚刚好',story:'穿过云层，落地一座愿意慢下来的城市。喝茶、散步，看熊猫，再吃一顿火锅。'},
    {from:'广州',fromCode:'CAN',to:'昆明',toCode:'KMG',no:'CZ3409',airline:'southern',time:'08:30',tag:'向春天出发',story:'给自己买一束花，去见一座四季如春的城。云上的片刻，也是一段值得收藏的风景。'}
  ];
  function drawInspiration() {
    const routes=mode==='air'?airRoutes:railRoutes;
    const alternatives=routes.filter(route=>route!==chosenRoute);
    chosenRoute=alternatives[Math.floor(Math.random()*alternatives.length)];
    const r=chosenRoute;
    $('inspirationCard').innerHTML='<span class="inspiration-tag">'+r.tag+'</span><h2 class="inspiration-route"><span>'+r.from+'</span>'+icon(mode==='air'?'plane':'arrow-right')+'<span>'+r.to+'</span></h2><p class="inspiration-story">'+r.story+'</p><div class="inspiration-meta">'+r.no+' · '+r.time+' · A LITTLE ESCAPE</div>';
  }
  function openInspiration(){drawInspiration();$('inspirationDialog').showModal();}
  $('heroSurprise').addEventListener('click',openInspiration);
  document.querySelectorAll('[data-surprise]').forEach(btn=>btn.addEventListener('click',openInspiration));
  $('shuffleInspiration').addEventListener('click',drawInspiration);
  $('applyInspiration').addEventListener('click',()=>{
    const r=chosenRoute, engine=api(mode);engine.newDraft();
    if(mode==='rail')engine.setData({fromStation:r.from,toStation:r.to,fromPinyin:stationNames[r.from]||'',toPinyin:stationNames[r.to]||'',trainNo:r.no,time:r.time,price:r.price,trainTemplate:r.theme,ticketNo:'',coach:'03',seat:'12F',seatClass:'二等座'});
    else { const [h,min]=r.time.split(':').map(Number); const boarding=(h*60+min-40+1440)%1440; engine.setData({fromCity:r.from,fromCode:r.fromCode,toCity:r.to,toCode:r.toCode,flightNo:r.no,airline:r.airline,departure:r.time,boarding:String(Math.floor(boarding/60)).padStart(2,'0')+':'+String(boarding%60).padStart(2,'0')}); }
    $('inspirationDialog').close();goTo('studio');notify('灵感已填入，写下属于你的这段旅程。');refresh();
  });
  function goTo(section) {
    document.querySelectorAll('[data-nav]').forEach(btn=>btn.classList.toggle('active',btn.dataset.nav===section));
    const target=section==='templates'?$(mode==='air'?'aircraftTemplatesCard':'trainTemplatesCard'):section==='collection'?$(mode+'Collection'):document.querySelector('.workspace-bar');
    target.scrollIntoView({behavior:'smooth',block:'start'});
  }
  document.querySelectorAll('[data-nav]').forEach(btn=>btn.addEventListener('click',()=>goTo(btn.dataset.nav)));
  document.querySelector('.brand-lockup').addEventListener('click',e=>{e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});});
  document.querySelectorAll('.mode-btn').forEach(btn=>btn.addEventListener('click',()=>{
    mode=btn.dataset.mode;try{localStorage.setItem('railmemo.mode',mode);}catch(_){}
    document.querySelector('.skip-link').href=mode==='air'?'#airPage':'#railPage';
    document.querySelectorAll('[data-nav]').forEach(el=>el.classList.toggle('active',el.dataset.nav==='studio'));
    refresh();
  }));
  $('helpButton').addEventListener('click',()=>$('helpDialog').showModal());
  document.querySelectorAll('[data-close-dialog]').forEach(btn=>btn.addEventListener('click',()=>btn.closest('dialog').close()));
  document.querySelectorAll('dialog').forEach(dialog=>dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}));
  document.querySelectorAll('[data-zoom]').forEach(btn=>btn.addEventListener('click',async()=>{
    try{
      let canvas=$('ticket');
      if(btn.dataset.zoom==='air'){
        const engine=api('air'),snapshot=engine.getData();
        await engine.prepare([snapshot]);canvas=engine.renderToCanvas(snapshot);
      }
      $('zoomImage').src=canvas.toDataURL('image/png');$('zoomDialog').showModal();
    }catch(error){notify(error.message||'票面图片仍在准备中，请稍后再试。');}
  }));
  $('btnRailDownload').addEventListener('click',()=>api('rail').download());
  ['rail','air'].forEach(m=>{
    $(m+'NewDraft').addEventListener('click',()=>{api(m).newDraft();notify('已退出编辑，现在可以收藏为一段新旅程。');});
    $(m+'CollectionSearch').addEventListener('input',()=>filterCollection(m));
    $(m+'CollectionSort').addEventListener('change',refresh);
  });
  $('swapRail').addEventListener('click',()=>{const e=api('rail'),d=e.getData();e.setData({fromStation:d.toStation,toStation:d.fromStation,fromPinyin:d.toPinyin,toPinyin:d.fromPinyin});notify('已交换出发站与到达站。');});
  $('swapAir').addEventListener('click',()=>{const e=api('air'),d=e.getData();e.setData({fromCity:d.toCity,toCity:d.fromCity,fromCode:d.toCode,toCode:d.fromCode});notify('已交换出发与到达机场。');});
  ['fromStation','toStation'].forEach(id=>$(id).addEventListener('change',()=>{const name=$(id).value.trim();if(stationNames[name]) api('rail').setData({[id==='fromStation'?'fromPinyin':'toPinyin']:stationNames[name]});}));
  document.querySelectorAll('[data-paper]').forEach(btn=>btn.addEventListener('click',()=>{
    document.querySelector('.rail-preview-wrap').dataset.paper=btn.dataset.paper;
    document.querySelectorAll('[data-paper].paper-swatch').forEach(el=>{const active=el===btn;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));});
    try{localStorage.setItem('railmemo.paper',btn.dataset.paper);}catch(_){}
  }));
  document.querySelectorAll('[data-family]').forEach(btn=>btn.addEventListener('click',()=>{
    $('trainTemplateSearch').value=btn.dataset.family;$('trainTemplateSearch').dispatchEvent(new Event('input',{bubbles:true}));
    document.querySelectorAll('[data-family]').forEach(el=>{el.classList.toggle('active',el===btn);el.setAttribute('aria-pressed',String(el===btn));});
  }));
  $('trainTemplateSearch').addEventListener('input',()=>{
    const query=$('trainTemplateSearch').value.trim();$('trainTemplateList').classList.toggle('searching',!!query);$('moreTemplates').hidden=!!query;
    document.querySelectorAll('[data-family]').forEach(btn=>{const active=btn.dataset.family===query;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active));});
  });
  $('moreTemplates').addEventListener('click',()=>{const expanded=$('trainTemplateList').classList.toggle('expanded');$('moreTemplates').textContent=expanded?'收起车型':'展开全部车型';$('moreTemplates').setAttribute('aria-expanded',String(expanded));});
  function stat(iconName,number,label) {return '<div class="stat-box"><span class="stat-icon">'+icon(iconName)+'</span><div><strong>'+number+'</strong><small>'+label+'</small></div></div>';}
  function refresh() {
    let total=0;
    ['rail','air'].forEach(m=>{
      const e=api(m);if(!e)return;const tickets=e.getTickets(),data=e.getData();total+=tickets.length;
      $(m+'CollectionCount').textContent=tickets.length;
      $(m+'NewDraft').hidden=!$(m==='rail'?'btnAddToList':'btnAirAddToList').textContent.includes('保存修改');
      document.querySelector('[data-save='+m+']').textContent=$(m==='rail'?'btnAddToList':'btnAirAddToList').textContent;
      const places=new Set(tickets.flatMap(t=>m==='rail'?[t.fromStation,t.toStation]:[t.fromCity||t.fromCode,t.toCity||t.toCode]).filter(Boolean));
      const themes=new Set(tickets.map(t=>m==='rail'?t.trainTemplate:t.airline).filter(Boolean));
      const html=stat('bookmark',tickets.length,'张旅程纪念')+stat('pin',places.size,m==='rail'?'个沿途车站':'座抵达城市')+stat(m==='rail'?'train':'plane',themes.size,m==='rail'?'款列车已收藏':'家航司已收藏');
      if($(m+'Stats').innerHTML!==html)$(m+'Stats').innerHTML=html;
      $(m+'JourneyLine').textContent=m==='rail'?(data.fromStation||'起点')+' → '+(data.toStation||'远方')+' · '+(data.date||'留下一段旅程'):(data.fromCity||data.fromCode||'起点')+' → '+(data.toCity||data.toCode||'远方')+' · '+(data.date||'向云端出发');
      filterCollection(m);
      const wrap=$(m==='rail'?'ticketList':'airTicketList');
      wrap.querySelectorAll('.empty-title').forEach(el=>el.textContent='第一张纪念票，等你出发。');
      wrap.querySelectorAll('.empty-desc').forEach(el=>el.textContent='完成创作后点击“收藏”，让旅程在这里慢慢积累。');
      wrap.querySelectorAll('.ticket-item').forEach((item,i)=>{
        item.querySelectorAll('button').forEach(btn=>{if(btn.textContent==='↑'){btn.setAttribute('aria-label','前移这张纪念票');btn.disabled=i===0||$(m+'CollectionSort').value!=='manual';}if(btn.textContent==='↓'){btn.setAttribute('aria-label','后移这张纪念票');btn.disabled=i===tickets.length-1||$(m+'CollectionSort').value!=='manual';}});
      });
    });
    $('navCount').textContent=total;
    const selected=document.querySelector('.train-template-item.active');
    if(selected)$('railTemplateCaption').textContent=selected.querySelector('.train-template-name').textContent+' · '+selected.querySelector('.train-template-code').textContent;
    const d=api(mode).getData();$(mode==='air'?'airTicket':'ticket').setAttribute('aria-label',(mode==='air'?'航空':'铁路')+'纪念票：'+(d.fromStation||d.fromCity||'')+'至'+(d.toStation||d.toCity||'')+'，'+(d.trainNo||d.flightNo||'')+'，'+(d.date||''));
  }
  function filterCollection(m) {
    const e=api(m);if(!e)return;const list=e.getTickets(),query=$(m+'CollectionSearch').value.trim().toLowerCase(),sort=$(m+'CollectionSort').value;
    const ranked=list.map((t,i)=>({t,i}));if(sort!=='manual')ranked.sort((a,b)=>(String(a.t.date||'').localeCompare(String(b.t.date||'')))*(sort==='newest'?-1:1));
    const ranks=new Map(ranked.map((item,rank)=>[item.i,rank]));let visible=0;
    const wrap=$(m==='rail'?'ticketList':'airTicketList');
    wrap.querySelectorAll('.ticket-item').forEach((item,i)=>{const d=list[i]||{};const match=Object.values(d).join(' ').toLowerCase().includes(query);item.hidden=!match;item.style.order=ranks.get(i)||0;if(match)visible++;});
    $(m+'FilterEmpty').hidden=!(list.length&&!visible);
  }
  function undo(m) {if(api(m).undoDelete()){notify('已恢复刚刚删除的纪念票。');refresh();}else notify('暂时没有可以恢复的纪念票。');}
  $('toastUndo').addEventListener('click',()=>undo(latestDeleteMode));
  document.querySelectorAll('[data-undo]').forEach(btn=>btn.addEventListener('click',()=>undo(btn.dataset.undo)));
  function showFieldError(message, m) {
    if(!/^(请填写|车次格式|航班号格式|机场代码应|出发站与|出发机场与|票价必须|发车时间格式|时间格式)/.test(message)) return;
    const fields=m==='rail'?{'出发站':'fromStation','到达站':'toStation','日期':'date','车次':'trainNo','票价':'price','时间':'time'}:{'出发机场':'airFromCode','到达机场':'airToCode','机场代码':'airFromCode','日期':'airDate','航班号':'airFlightNo','时间':'airDeparture'};
    const match=Object.keys(fields).find(key=>message.includes(key));if(!match)return;
    const field=$(fields[match]);const tab=document.querySelector(m==='rail'?'.tab[data-tab="form"]':'.air-tab[data-air-tab="form"]');tab.click();
    field.setAttribute('aria-invalid','true');field.setAttribute('aria-describedby',field.id+'Error');
    let note=$(field.id+'Error');if(!note){note=document.createElement('small');note.id=field.id+'Error';note.className='input-error-note';field.after(note);}note.textContent=message;
    field.focus();field.scrollIntoView({behavior:'smooth',block:'center'});
  }
  document.querySelectorAll('.field-input').forEach(field=>field.addEventListener('input',()=>{field.removeAttribute('aria-invalid');field.removeAttribute('aria-describedby');const note=$(field.id+'Error');if(note)note.remove();}));
  document.addEventListener('memo:notice',e=>{
    const message=typeof e.detail==='string'?e.detail:e.detail.message;if(!message)return;
    showFieldError(message,e.detail.mode||mode);
    const deleted=/已删除/.test(message);notify(message,deleted?(e.detail.mode||mode):null);
    if(/已(加入|收藏)|已保存修改/.test(message))celebrate();
    if(/保存.*失败|存储空间|无法保存|无法.*保存/.test(message))$('saveIndicator').textContent='本地保存失败，请备份票夹';
  });
  document.addEventListener('memo:change',e=>{
    if(e.detail&&e.detail.mode)$(e.detail.mode+'NewDraft').hidden=!e.detail.editing;
    cancelAnimationFrame(updateFrame);updateFrame=requestAnimationFrame(refresh);
  });
  function downloadJSON(data,name){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
  document.querySelectorAll('[data-backup]').forEach(btn=>btn.addEventListener('click',()=>{
    const m=btn.dataset.backup,tickets=api(m).getTickets();if(!tickets.length){notify('先收藏一段旅程，再备份票夹吧。');return;}
    downloadJSON({app:'RailMemo',version:1,mode:m,tickets},'旅途拾光-'+(m==='air'?'飞行':'铁路')+'票夹-'+new Date().toISOString().slice(0,10)+'.json');notify('票夹备份已下载，可在此页面重新导入。');
  }));
  document.querySelectorAll('[data-restore]').forEach(btn=>btn.addEventListener('click',()=>$(btn.dataset.restore+'RestoreFile').click()));
  ['rail','air'].forEach(m=>$(m+'RestoreFile').addEventListener('change',async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      if(file.size>2*1024*1024)throw Error('文件较大，请选择 2 MB 以内的票夹备份。');
      const parsed=JSON.parse(await file.text());let tickets=parsed;
      if(parsed&&parsed.app==='RailMemo'){if(parsed.version!==1)throw Error('暂不支持这个备份版本。');if(parsed.mode!==m)throw Error('这份备份属于'+(parsed.mode==='rail'?'铁路':'航空')+'票夹，请切换对应模式。');tickets=parsed.tickets;}
      if(!Array.isArray(tickets)||!tickets.length)throw Error('备份中没有旅程数据。');
      $(m==='air'?'airJsonArea':'jsonArea').value=JSON.stringify(tickets);
      $(m==='air'?'btnAirApplyJSON':'btnApplyJSON').click();
      notify($(m==='air'?'airJsonHint':'jsonHint').textContent);refresh();
    }catch(error){notify('导入失败：'+error.message);}finally{e.target.value='';}
  }));
  // Tab groups work with mouse, arrow keys, Home and End.
  document.querySelectorAll('[role=tablist]').forEach(group=>{
    function syncTabs(){group.querySelectorAll('[role=tab]').forEach(tab=>{const active=tab.classList.contains('active');tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;});}
    group.addEventListener('click',syncTabs);
    group.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;const tabs=[...group.querySelectorAll('[role=tab]')];let i=tabs.indexOf(document.activeElement);if(i<0)return;e.preventDefault();i=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[i].click();tabs[i].focus();syncTabs();});
    syncTabs();
  });
  try{
    const paper=localStorage.getItem('railmemo.paper');if(['sage','sand','blue'].includes(paper))document.querySelector('.paper-swatch[data-paper='+paper+']').click();
    const savedMode=localStorage.getItem('railmemo.mode');if(savedMode==='air')$('modeAir').click();
  }catch(_){}
  refresh();
})();
