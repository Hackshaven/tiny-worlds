// Render the sound through a pretend crossing and measure it, since nobody here can listen.
const {chromium}=require('playwright'),fs=require('fs'),R=require('path').join(__dirname,'../../public/wall/');
(async()=>{const b=await chromium.launch();const g=await b.newPage();g.on('pageerror',e=>console.log('ERR',e.message));await g.addScriptTag({content:fs.readFileSync(R+'sim.js','utf8')});await g.addScriptTag({content:fs.readFileSync(R+'sound.js','utf8')});
const out=await g.evaluate(async()=>{const L=48,sr=32000,ac=new OfflineAudioContext(2,sr*L,sr),st=Storm(ac,ac.destination);const rows=[],ws=[];
 const at=t=>{const calm=t>40,z=calm?1540:t*37.5;return{on:true,w:Sim.wind(z,0),ahead:Sim.wind(z+30,0),lean:Sim.wind(z,0)/42,wet:Sim.ss(40,700,z),swept:false,calm,t}};
 st.set(at(0));for(let t=.05;t<L;t+=.05){const k=t;ac.suspend(k).then(()=>{st.set(at(k));if(Math.abs(k-20)<.02)st.thunder(.4,.5);if(Math.abs(k-15)<.02)st.note(660,0,.5,.12);ac.resume()})}
 const b=await ac.startRendering(),l=b.getChannelData(0),r=b.getChannelData(1);let peak=0;for(const v of l)peak=Math.max(peak,Math.abs(v));
 for(let t=0;t<L;t+=2){let a=0,c=0,n=sr*.5,o=(t+.5)*sr|0;for(let i=0;i<n;i++){a+=l[o+i]**2;c+=r[o+i]**2}rows.push([t,Math.round(at(t+.75).w),+(10*Math.log10(a/n+1e-12)).toFixed(1),+(10*Math.log10(c/n+1e-12)).toFixed(1)])}
 const i16=new Int16Array(l.length*2);for(let i=0;i<l.length;i++){i16[i*2]=Math.max(-1,Math.min(1,l[i]))*32767;i16[i*2+1]=Math.max(-1,Math.min(1,r[i]))*32767}
 let s='';const u=new Uint8Array(i16.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return{peak,rows,b:btoa(s)}});
if(process.argv[2])fs.writeFileSync(process.argv[2],Buffer.from(out.b,'base64'));console.log('peak',out.peak);console.log(out.rows.map(r=>r.join(' ')).join(' | '));await b.close()})();
