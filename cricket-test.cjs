const {chromium}=require('playwright-core');
(async()=>{
const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:960,height:540},hasTouch:true})
p.on('pageerror',e=>console.error(e.message))
p.setDefaultTimeout(6000)
await p.goto(require('url').pathToFileURL(require('path').resolve('Play.html')).href)
const cd=await p.context().newCDPSession(p)
const touch=(type,points)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:points})
await p.touchscreen.tap(310,301);await p.touchscreen.tap(355,348)
for(let i=0;i<14;i++){
const state=await p.evaluate(()=>mode)
if(state==='end')break
if(state==='next')await p.keyboard.press('Enter')
await p.waitForFunction(()=>mode==='live')
const [kind,line,s]=await p.evaluate(()=>[ballInfo.kind,ballInfo.line,speed])
if(i===1)await p.screenshot({path:'cricket.png'})
if(i%2===0){
await touch('touchStart',[{x:480,y:384}])
await touch('touchMove',[{x:480+line*110,y:270}])}
await p.waitForFunction(()=>mode==='replay'||age>runup+speed-.061)
if(i%2===0)await touch('touchEnd',[])
else await p.keyboard.press(['ArrowLeft','Space','ArrowRight'][line+1])
await p.waitForFunction(()=>mode==='replay')
console.log(kind,s.toFixed(2),await p.evaluate(()=>[msg,runs,stage+1]))
await p.waitForFunction(()=>mode!=='replay')
}
}finally{await b.close()}
})()
