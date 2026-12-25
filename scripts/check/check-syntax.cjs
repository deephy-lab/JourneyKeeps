const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.resolve(__dirname,'..','..','assets','js');
for(const name of fs.readdirSync(dir).filter(n=>n.endsWith('.js'))){new vm.Script(fs.readFileSync(path.join(dir,name),'utf8'),{filename:name});console.log('Syntax OK: '+name);}
