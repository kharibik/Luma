// Run with Node.js. Uses a synthetic video element and no network.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const java=fs.readFileSync(path.join(__dirname,'../app/src/webview/java/io/luma/glass/Segments.java'),'utf8');
const program=java.split('"""')[1].replace('%s','"example_id1"').replace('%s','[[12.5,20.2],[32.1,43.6]]');
class Video{currentTime=14;duration=90;paused=false;seeking=false}
let listener,ad=false;
const env={window:{},HTMLVideoElement:Video,URL,location:{pathname:'/watch',href:'https://m.youtube.com/watch?v=example_id1'},document:{
    addEventListener:(evt,cb)=>{assert.equal(evt,'timeupdate');listener=cb},
    removeEventListener:(evt,cb)=>{if(listener===cb)listener=null},
    querySelector:()=>ad?{}:null
}};
vm.runInNewContext(program,env);
const v=new Video();
listener({target:v});assert.equal(v.currentTime,20.2);
v.currentTime=21;listener({target:v});assert.equal(v.currentTime,21);
v.currentTime=36;ad=true;listener({target:v});assert.equal(v.currentTime,36);
ad=false;v.paused=true;listener({target:v});assert.equal(v.currentTime,36);
v.paused=false;listener({target:v});assert.equal(v.currentTime,43.6);
env.location.href='https://m.youtube.com/watch?v=example_id2';
v.currentTime=14;listener({target:v});assert.equal(v.currentTime,14);
env.window.__lumaStopSkip();assert.equal(listener,null);
console.log('PASS 7 playback checks');

