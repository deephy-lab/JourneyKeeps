const fs=require('node:fs'),path=require('node:path');
const {JSDOM,VirtualConsole}=require('jsdom');
const {createCanvas,Image}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'..','..');
function createApp(seed={}){
  const errors=[],console=new VirtualConsole();console.on('jsdomError',e=>errors.push(e));
  const dom=new JSDOM(fs.readFileSync(path.join(root,'index.html'),'utf8'),{url:'http://localhost:8765/index.html',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:console});
  const win=dom.window,native=new WeakMap(),contexts=new WeakMap(),draws=new WeakMap(),downloads=[],urls=new Map();let closed=false;
  const canvasFor=el=>{let c=native.get(el);if(!c){c=createCanvas(el.width,el.height);native.set(el,c);}if(c.width!==el.width)c.width=el.width;if(c.height!==el.height)c.height=el.height;return c;};
  win.HTMLCanvasElement.prototype.getContext=function(){const surface=canvasFor(this),c=surface.getContext('2d');if(!contexts.has(c))contexts.set(c,new Proxy(c,{get(target,key){
    if(key==='drawImage')return(source,...args)=>{const actual=source instanceof win.HTMLCanvasElement?canvasFor(source):source._native||source;return target.drawImage(actual,...args);};
    if(key==='clearRect')return(...args)=>{draws.set(surface,[]);return target.clearRect(...args);};
    if(key==='fillText')return(value,x,y,...args)=>{const list=draws.get(surface)||[];list.push({value:String(value),x,y,font:target.font,width:target.measureText(String(value)).width});draws.set(surface,list);return target.fillText(value,x,y,...args);};
    const value=target[key];return typeof value==='function'?value.bind(target):value;
  },set(target,key,value){target[key]=value;return true;}}));return contexts.get(c);};
  class LocalImage {
    constructor(){this._native=new Image();this._native.onload=()=>{if(closed)return;this.complete=true;if(this.onload)this.onload();this._load?.();};this._native.onerror=e=>{if(closed)return;this.complete=true;if(this.onerror)this.onerror(e);this._error?.(e);};this.complete=false;}
    get naturalWidth(){return this._native.width;}get naturalHeight(){return this._native.height;}get width(){return this._native.width;}get height(){return this._native.height;}
    get src(){return this._src;}set src(value){this._src=value;this.complete=false;const src=value.startsWith('data:')?value:path.join(root,value.replace(/^\.\//,''));try{this._native.src=src;}catch(e){if(this.onerror)this.onerror(e);}}
    addEventListener(type,fn){if(type==='load')this._load=fn;if(type==='error')this._error=fn;}
    removeEventListener(){}
  }
  win.Image=LocalImage;
  win.HTMLCanvasElement.prototype.toDataURL=function(){return canvasFor(this).toDataURL('image/png');};
  win.HTMLCanvasElement.prototype.toBlob=function(cb){cb(new Blob([canvasFor(this).toBuffer('image/png')],{type:'image/png'}));};
  win.URL.createObjectURL=b=>{const id='blob:test-'+urls.size;urls.set(id,b);return id;};win.URL.revokeObjectURL=id=>urls.delete(id);
  win.HTMLAnchorElement.prototype.click=function(){downloads.push({name:this.download,blob:urls.get(this.href)});};
  win.HTMLElement.prototype.scrollIntoView=function(){};win.scrollTo=function(){};
  win.HTMLDialogElement.prototype.showModal=function(){this.open=true;};win.HTMLDialogElement.prototype.close=function(){this.open=false;};
  win.matchMedia=()=>({matches:true,addEventListener(){}});win.print=function(){};
  Object.defineProperty(win.document,'fonts',{value:{ready:Promise.resolve()}});
  Object.entries(seed).forEach(([k,v])=>win.localStorage.setItem(k,v));
  for(const s of win.document.querySelectorAll('script[src]')){const src=s.getAttribute('src');if(src.startsWith('assets/'))win.eval(fs.readFileSync(path.join(root,src),'utf8')+'\n//# sourceURL='+src);}
  return {win,document:win.document,canvasFor,errors,downloads,textFor:el=>draws.get(canvasFor(el))||[],close:()=>{closed=true;win.close();},flush:()=>new Promise(r=>setTimeout(r,80)),snapshot(){win.dispatchEvent(new win.Event('beforeunload'));return Object.fromEntries(Object.keys(win.localStorage).map(k=>[k,win.localStorage.getItem(k)]));}};
}
module.exports={createApp,root};
