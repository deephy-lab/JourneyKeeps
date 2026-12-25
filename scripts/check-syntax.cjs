const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
for(const name of fs.readdirSync('assets/js').filter(n=>n.endsWith('.js'))){new vm.Script(fs.readFileSync(path.join('assets/js',name),'utf8'),{filename:name});console.log('Syntax OK: '+name);}
