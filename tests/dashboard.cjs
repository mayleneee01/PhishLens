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
const ctx = {TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,ReadableStream,atob,btoa,crypto:require("node:crypto").webcrypto, document:{getElementById:id=>ids[id],createElement:tag=>tag==='a'?(anchor=element()):element(),createTextNode:String},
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
  ids.clear.onclick()
  assert.equal(ids.recent.children.length,0)
  assert.equal(ids.subject.textContent,'')
  await live.load({name:'bad.txt',size:1})
  assert.match(ids.status.textContent,/Choose/)
  console.log('Dashboard simulation passed')
})().catch(e=>{console.error(e);process.exitCode=1})
