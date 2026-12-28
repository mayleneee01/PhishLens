const fs = require('node:fs')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const html = fs.readFileSync('demo.html','utf8')
const script = html.split('<script>')[1].split('</script>')[0]
const element = () => ({
  children:[],style:{setProperty(){}}, append(...nodes){this.children.push(...nodes)}, click(){this.clicked=true},
  replaceChildren(...items){this.children=items}
})
const ids = Object.fromEntries([...html.matchAll(/id="(.*?)"/g)].map(m=>[m[1],element()]))
let anchor
const ctx = {File:require("node:buffer").File,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,ReadableStream,atob,btoa,crypto:require("node:crypto").webcrypto, document:{getElementById:id=>ids[id],createElement:tag=>tag==='a'?(anchor=element()):element(),createTextNode:String},
  window:{}, Option:class {},URL,Blob,setTimeout:fn=>fn() }
vm.runInNewContext(script,ctx)
assert.equal(ids.score.textContent,70)
assert.equal(ids.drop.hidden,false)
const sample = ctx.window.snapshot.data
const live=ctx
;(async()=>{
  const parse = async name=>ctx.inspectFile(new Blob([fs.readFileSync("samples/"+name)]))
  await assert.rejects(ctx.inspectFile(new Blob(["not a mail"])),/headers/)
  await live.load({name:"large.eml",size:5242881})
  assert.match(ids.status.textContent,/5 MiB/)
  const parsed=await parse("demo.eml")
  assert.equal(parsed.score,70)
  assert.equal(parsed.files[0].sha256,sample.files[0].sha256)
  if(fs.existsSync("samples/phishing-100.eml")) assert.equal((await parse("phishing-100.eml")).score,100)
  const file=Object.assign(new Blob([fs.readFileSync("samples/demo.eml")]),{name:"local.eml"})
  await ids.drop.ondrop({preventDefault(){},dataTransfer:{files:[file]}})
  assert.equal(ids.status.textContent,"local.eml")
  for(let i=0;i<6;i++) await live.load(file)
  assert.equal(ids.recent.children.length,5)
  ids.branches.children[2].onclick()
  assert.ok(ids.edges.children[0].textContent.includes('help.example.net'))
  ids.filter.value='received:'
  ids.filter.oninput()
  assert.ok(!ids.headers.textContent.includes('Subject:'))
  assert.ok(ids.headers.textContent.includes('Received:'))
  ids.save.onclick()
  assert.ok(anchor.clicked)
  assert.equal(anchor.download,'phishlens-report.json')
  ids.ioc.onclick()
  assert.equal(anchor.download,'PhishLens-IOC.txt')
  ids.upload.onclick()
  assert.equal(ids.file.clicked,true)
  const classes=new Set()
  ctx.document.body={classList:{toggle(name,force=!classes.has(name)){
    if(force) classes.add(name)
    else classes.delete(name)
    return force
  }}}
  ids.theme.onclick()
  assert.ok(classes.has('light'))
  ids.theme.onclick()
  assert.ok(!classes.has('light'))
  const findings=ids.findings.children
  assert.equal(findings.length,4)
  findings[1].open=true
  findings[1].ontoggle()
  assert.equal(findings[0].open,false)
  ctx.document.querySelectorAll=selector=>selector.startsWith('#findings')?findings:[]
  ctx.window.print=()=>{
    ctx.window.onbeforeprint()
    assert.ok(findings.every(f=>f.open))
    ctx.window.onafterprint()
  }
  ids.print.onclick()
  assert.equal(findings[0].open,false)
  ids.simple.onclick()
  assert.ok(classes.has('basic'))
  for(const [,key] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids[key])
  const msg=require('./msg.cjs')()
  const result=await live.inspectFile(msg)
  assert.equal(result.subject,'Ticket')
  assert.equal(result.preview,'Urgent test')
  await assert.rejects(live.inspectFile(Object.assign(new Blob(['bad']),{name:'invalid.msg'})))
  const check=await live.inspectImage({filename:'a.txt',content:new Uint8Array([37,80,68,70])})
  assert.equal(check.mismatch,true)
  await live.batch([file,msg])
  assert.match(ids.batch.textContent,/test.msg/)
  assert.ok(ids.differences.children.length>=5)
  ids.notes.value='Review pending'
  ids.notes.oninput()
  ids.language.onclick()
  assert.equal(ids.simple.textContent,'Ringkas')
  ids.advanced.onclick()
  assert.equal(ids.notes.value,'Review pending')
  ids.language.onclick()
  ids.raw.value='Subject: Pasted sample\nFrom: info@example.org\n\nHello'
  await ids.paste.onclick()
  assert.equal(ids.subject.textContent,'Pasted sample')
  ids.clear.onclick()
  assert.equal(ids.recent.children.length,0)
  assert.equal(ids.subject.textContent,'')
  await live.load({name:'bad.txt',size:1})
  assert.match(ids.status.textContent,/Choose/)
  console.log('Dashboard simulation passed')
})().catch(e=>{console.error(e);process.exitCode=1})

async function testPythonPage() {
  const localHTML = fs.readFileSync('frontend/index.html','utf8')
  const local = Object.fromEntries([...localHTML.matchAll(/id="(.*?)"/g)].map(m=>[m[1],element()]))
  const calls = []
  const server = {
    window:{}, document:{...ctx.document,getElementById:id=>local[id]},
    Option:ctx.Option,
    fetch:async (url,options)=>{
      calls.push([url,options?.body])
      return {ok:true,json:async()=>sample}
    }
  }
  vm.runInNewContext(fs.readFileSync('frontend/app.js','utf8'),server)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(local.report.hidden,false)
  assert.equal(local.score.textContent,70)
  assert.equal(local.drop.hidden,false)
  assert.match(local.mode.textContent,/Python/)
  const file = {name:'test.eml',size:100}
  await local.drop.ondrop({preventDefault(){},dataTransfer:{files:[file]}})
  assert.deepEqual(calls,[['/sample',undefined],['/analyze',file]])
  assert.equal(local.status.textContent,file.name)
  console.log('Python frontend simulation passed')
}
testPythonPage().catch(e=>{console.error(e);process.exitCode=1})
