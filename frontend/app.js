let indo=false, basic=true
const t=(en,id)=>indo?id:en
const prompts=[
  [/\b(urgent|immediately|segera|mendesak|within 24 hours|secepatnya)\b/gi,'Time pressure','Desakan waktu'],
  [/\b(password|kata sandi|otp|verification code|kode verifikasi|pin)\b/gi,'Credentials or codes','Kata sandi atau kode'],
  [/\b(transfer|payment|invoice|bayar|pembayaran|rekening)\b/gi,'Money or billing','Uang atau tagihan'],
  [/\b(suspended|deactivated|locked|diblokir|dinonaktifkan)\b/gi,'Account threats','Ancaman terhadap akun']
]
const explanations=[
  [/Replies go/,'Different reply domain','Domain balasan berbeda','A help desk may use another provider. Confirm the address independently.','Layanan bantuan bisa memakai penyedia lain. Konfirmasi alamat lewat kanal resmi.'],
  [/Multiple From/,'Multiple senders','Beberapa pengirim','Check forwarding and message formatting.','Periksa penerusan dan format pesan.'],
  [/reported/,'Authentication issue','Masalah autentikasi','Forwarding can affect authentication. Verify the receiving gateway.','Penerusan bisa memengaruhi autentikasi. Periksa server penerima yang mencatat hasilnya.'],
  [/executable/,'Potentially active file','Lampiran berpotensi aktif','An extension alone cannot identify malware. Keep the attachment closed.','Ekstensi saja tidak membuktikan malware. Jangan buka lampiran.'],
  [/HTTP link/,'Unencrypted link','Tautan tanpa enkripsi','An older site may use HTTP. Navigate through a trusted address instead.','Situs lama bisa memakai HTTP. Gunakan alamat resmi yang kamu kenal.'],
  [/Numeric/,'Unusual host','Alamat tujuan tidak biasa','International domains can be legitimate. Compare the exact hostname.','Domain internasional bisa sah. Cocokkan nama host dengan sumber resmi.'],
  [/destination/,'Different link destination','Tujuan tautan berbeda','A tracking service may redirect links. Verify the final host.','Layanan pelacak bisa mengalihkan tautan. Periksa host tujuan.'],
  [/lookalike/,'Mixed alphabets','Campuran alfabet','Multilingual names can be valid. Check the spelling carefully.','Nama multibahasa bisa sah. Periksa ejaan dengan teliti.']
]
function panel(id,en,idn){
  const root=el(id)
  root.replaceChildren()
  block(root,'h3',t(en,idn))
  return root
}
function detail(root,title,body){
  const group=block(root,'details','')
  block(group,'summary',title)
  block(group,'code',body)
}
function preferences(){
  document.body?.classList.toggle('basic',basic)
  if(document.documentElement) document.documentElement.lang=indo?'id':'en'
  el('simple').className=basic?'selected':''
  el('advanced').className=basic?'':'selected'
  for(const [id,en,idn] of [
    ['language','ID','EN'],['simple','Simple','Ringkas'],['advanced','Analyst','Analis'],
    ['demo','Load sample','Contoh'],['upload','Open files','Buka file'],
    ['dropLabel','Drop up to 5 .eml or .msg files · 5 MiB each','Tarik hingga 5 file .eml atau .msg · Maks. 5 MiB per file'],
    ['pasteLabel','Paste raw email','Tempel sumber email'],['paste','Analyze text','Analisis teks'],
    ['clear','Clear session','Hapus sesi'],['copy','Copy IOCs','Salin IOC'],['print','Print / Save PDF','Cetak / Simpan PDF'],
    ['save','Export JSON','Ekspor JSON'],['sourceLabel','Raw source / MSG transport headers','Sumber asli / header transport MSG'],
    ['disclaimer','Rule score, capped at 100. Header claims can be forged. A low score does not guarantee safety.','Skor aturan maksimal 100. Header dapat dipalsukan. Skor rendah tidak menjamin keamanan.']
  ]) put(id,t(en,idn))
  const labels=[
    ['h1','Message inspector','Pemeriksa email'],['#risk h3','Risk factors','Faktor risiko'],['#journey h3','Message route','Rute pesan'],
    ['#body h3','Message preview','Pratinjau pesan'],['#body p','Text only · External images blocked','Teks saja · Gambar eksternal diblokir'],
    ['#network h3','IOC relationship graph','Grafik hubungan IOC'],['#network p','Choose a branch to inspect.','Pilih cabang untuk memeriksa detail.'],
    ['#artifacts h3','Links & attachments','Tautan dan lampiran'],['#compare h3','Compare reports','Bandingkan laporan'],
    ['#case h3','Investigation notes','Catatan investigasi'],['#inspector h3','Header inspector','Pemeriksa header']
  ]
  for(const [selector,en,idn] of labels){
    const node=document.querySelector?.(selector)
    if(node) node.textContent=t(en,idn)
  }
  document.querySelectorAll?.('aside a').forEach((a,i)=>{
    a.textContent='0'+(i+1)+'　'+t(['Overview','Findings','Message','IOC graph','Artifacts','Headers','Compare','Learn'][i],['Ringkasan','Temuan','Pesan','Grafik IOC','Artefak','Header','Perbandingan','Belajar'][i])
  })
  if(!window.snapshot) put('mode',t('Local Python server · MSG in browser','Server Python lokal · MSG di browser'))
  else put('mode',t('Analyzed in this browser. Your email stays on this device.','Analisis di browser. Email tetap di perangkat ini.'))
  el('filter').placeholder=t('Search names or values','Cari nama atau isi header')
  const learn=panel('learn','Learning center','Pusat belajar')
  detail(learn,t('Get an email file','Cara mendapatkan file email'),t('Gmail web: open the message → More (⋮) → Download message. Outlook web: open More actions → Save as or Download. In classic Outlook, use File → Save As → Outlook Message Format. Menu names vary.','Gmail web: buka pesan → Lainnya (⋮) → Download pesan. Outlook web: Tindakan lainnya → Simpan sebagai atau Unduh. Outlook klasik: File → Simpan sebagai → Outlook Message Format. Nama menu bisa berbeda.'))
  detail(learn,t('What is an IOC?','Apa itu IOC?'),t('An indicator of compromise is an observable clue such as a URL or file hash. Investigate its context before blocking it.','Indikator kompromi adalah petunjuk seperti URL atau hash file. Periksa konteksnya sebelum memblokir.'))
  detail(learn,t('How the score works','Cara kerja skor'),t('Low 0–24 · Moderate 25–59 · High 60–100. Reply domain +20, repeated From +20, SPF +15, DKIM +15, DMARC +25, executable extension +30, HTTP +10, numeric or internationalized host +15, misleading label +25, mixed alphabets +20.','Rendah 0–24 · Sedang 25–59 · Tinggi 60–100. Domain balasan +20, From berulang +20, SPF +15, DKIM +15, DMARC +25, ekstensi aktif +30, HTTP +10, host numerik atau internasional +15, teks tautan berbeda +25, campuran alfabet +20.'))
  detail(learn,t('Privacy & limits','Privasi dan batasan'),t('Five reports in memory. Clear before sharing your screen. JSON can include private message source. MSG support covers ordinary text, HTML and file attachments. QR scanning depends on browser support.','Lima laporan di memori. Hapus sesi sebelum berbagi layar. JSON dapat memuat sumber pesan pribadi. MSG mendukung teks biasa, HTML dan lampiran file. Pemindaian QR bergantung pada browser.'))
}
function investigate(d){
  const advice=panel('advice','What should I do?','Apa yang harus dilakukan?')
  block(advice,'p',d.score>=60?t('Pause. Leave links and files closed. Verify the request separately and report it to your security team.','Jangan buka tautan atau file. Konfirmasi lewat kanal lain dan laporkan ke tim keamanan.'):t('Check the sender and request independently. Never share passwords or verification codes by email.','Konfirmasi pengirim dan permintaan secara terpisah. Jangan bagikan kata sandi atau kode verifikasi lewat email.'))
  const steps=[
    t('Confirm the sender outside this email','Konfirmasi pengirim di luar email ini'),
    t('Check destinations and attachment types','Periksa tujuan tautan dan jenis lampiran'),
    t('Record your decision or escalate','Catat keputusan atau teruskan ke tim keamanan')
  ]
  d.reviewed??=[false,false,false]
  steps.forEach((step,i)=>{
    const line=block(advice,'label','')
    const check=block(line,'input','')
    check.type='checkbox'
    check.checked=d.reviewed[i]
    check.onchange=()=>{d.reviewed[i]=check.checked}
    line.append(document.createTextNode(' '+step))
  })
  if(d.format==='MSG') block(advice,'p',t('Partial Outlook view. RTF, embedded messages and missing transport data may limit findings.','Tampilan Outlook terbatas. RTF, pesan tersemat dan data transport yang hilang dapat membatasi temuan.'))
  const anatomy=panel('anatomy','Email anatomy','Anatomi email')
  for(const [key,value,tip] of [
    ['From',d.from.join(', '),t('Claimed sender. Check the address behind the display name.','Identitas yang diklaim. Periksa alamat di balik nama pengirim.')],
    ['Reply-To',d.reply_to.join(', '),t('Where a reply would go.','Alamat tujuan saat membalas.')],
    ['SPF',d.checks.spf,t('Sending server authorization for the envelope domain.','Izin server pengirim untuk domain amplop email.')],
    ['DKIM',d.checks.dkim,t('Reported signature validation for signed content.','Hasil pemeriksaan tanda tangan pada konten yang ditandatangani.')],
    ['DMARC',d.checks.dmarc,t('Alignment of the visible From domain with authenticated SPF or DKIM.','Keselarasan domain From dengan domain SPF atau DKIM yang lolos.')]
  ]) detail(anatomy,key+' · '+(value||t('Unknown','Tidak diketahui')),tip)
  const content=panel('content','Language cues','Petunjuk bahasa')
  const body=d.preview||''
  const found=[]
  for(const [regex,en,idn] of prompts){
    const match=(d.subject+' '+body).match(regex)
    if(match) found.push(t(en,idn)+' · '+[...new Set(match)].slice(0,5).join(', '))
  }
  block(content,'p',found.length?found.join(' / '):t('No matching phrases.','Tidak ada frasa yang cocok.'))
  block(content,'small',t('Context only. These signals do not change the score.','Sebagai konteks saja. Petunjuk ini tidak mengubah skor.'))
  if(found.length && body){
    const preview=el('preview')
    preview.replaceChildren()
    const pattern=new RegExp(prompts.map(([r])=>r.source).join('|'),'gi')
    let last=0,count=0
    for(const m of body.matchAll(pattern)){
      if(++count>150) break
      preview.append(document.createTextNode(body.slice(last,m.index)))
      block(preview,'mark',m[0])
      last=m.index+m[0].length
    }
    preview.append(document.createTextNode(body.slice(last)))
  }
  const urlinfo=panel('urlinfo','URL inspector','Pemeriksa URL')
  for(const raw of d.urls){
    try{
      const u=new URL(raw)
      detail(urlinfo,u.hostname,[u.protocol+' // '+u.host,t('Path','Jalur')+' · '+u.pathname,t('Query','Parameter')+' · '+u.search,t('Fragment','Fragmen')+' · '+u.hash,raw].join('\n'))
    }catch{block(urlinfo,'code',raw)}
  }
  if(!d.urls.length) block(urlinfo,'p',t('No HTTP links.','Tidak ada tautan HTTP.'))
  put('structure',d.structure?.join('\n')||'N/A')
  put('source',d.source||'N/A')
  el('notes').value=d.notes||''
  put('printedNotes',d.notes||'')
  const choices=recent.filter(x=>x.data!==d)
  el('other').replaceChildren(...choices.map((item,i)=>new Option(item.name+' · '+item.data.score,String(i))))
  el('other').hidden=!choices.length
  el('other').onchange=()=>{
    const second=choices[Number(el('other').value)||0]?.data
    const out=el('differences')
    out.replaceChildren()
    if(!second) return put('differences',t('Open a second message to compare.','Buka pesan kedua untuk membandingkan.'))
    for(const [key,a,b] of [['Subject',d.subject,second.subject],['From',d.from,second.from],['Reply-To',d.reply_to,second.reply_to],[t('Score','Skor'),d.score,second.score],['URL',d.urls,second.urls],['Files',d.attachments,second.attachments],['SPF / DKIM / DMARC',Object.values(d.checks),Object.values(second.checks)]]){
      block(out,'code',(String(a)===String(b)?'＝ ':'≠ ')+key+'\nA  '+String(a)+'\nB  '+String(b))
    }
  }
  el('other').onchange()
}

const el = id => document.getElementById(id)
const put = (id, value) => el(id).textContent = value
let report
function rows(id, entries) {
  el(id).replaceChildren()
  for (const [title, value, tone] of entries) {
    const row = document.createElement('div')
    row.className = 'row'
    const tag = document.createElement('span')
    tag.textContent = value
    tag.className = tone || ''
    row.append(document.createTextNode(title), tag)
    el(id).append(row)
  }
  if (!entries.length) put(id, 'None found')
}
function block(parent, tag, content) {
  const node = document.createElement(tag)
  node.textContent = content
  parent.append(node)
  return node
}

function headers(query='') {
  if(!report) return
  const raw = report.headers.map(([key,value])=>key+': '+value)
  put('headers',raw.filter(line=>line.toLowerCase().includes(query.toLowerCase())).join('\n') || 'No matching headers')
}

function evidence(data) {
  put('preview',data.preview || t('No readable text body','Tidak ada teks yang dapat dibaca'))
  el('filter').value=''
  headers()
  const list=el('findings')
  list.replaceChildren()
  for(const f of data.findings) {
    const entry=block(list,'details','')
    entry.open=f===data.findings[0]
    const rule=explanations.find(([rx])=>rx.test(f.reason))
    const title=indo&&rule?rule[2]+(f.reason.includes('reported')?' · '+f.reason.split(' ')[0]:''):f.reason
    const heading=block(entry,'summary','')
    block(heading,'b','+'+f.points)
    block(heading,'span',title)
    entry.ontoggle=()=>{
      if(entry.open && !printState && !window.matchMedia?.('print').matches){
        for(const item of list.children) if(item!==entry) item.open=false
      }
    }
    if(!basic) block(entry,'small',f.severity+' severity  /  Confidence: '+f.confidence)
    block(entry,'code',f.evidence)
    block(entry,'p',rule?t(rule[3],rule[4]):f.recommendation)
  }
  if(!data.findings.length) put('findings',t('No rules matched. Review manually.','Tidak ada aturan yang cocok. Periksa secara manual.'))
  const items=el('items')
  items.replaceChildren()
  for(const url of data.urls) block(items,'code',url)
  for(const file of data.files) {
    const entry=block(items,'section','')
    block(entry,'b',file.name)
    block(entry,'small',file.mime+' · '+(file.size===null?'Nested content':file.size+' bytes'))
    if(file.signature) block(entry,'code',file.signature.toUpperCase()+(file.mismatch?t(' · Extension differs',' · Ekstensi berbeda'):''))
    if(file.qrState&&file.qrState!=='n/a') block(entry,'code','QR · '+file.qrState+'\n'+file.qr.join('\n'))
    block(entry,'code','SHA-256  '+(file.sha256 || 'Unavailable'))
  }
  if(!data.files.length && !data.urls.length) put('items',t('No links or attachments','Tidak ada tautan atau lampiran'))
  const groups=[
    ['Sender',data.from],['Reply-To',data.reply_to],
    ['Hosts',Object.entries(data.links).map(([url,host])=>host+' → '+url)],
    ['Files',data.files.map(f=>f.name+' → '+(f.sha256 || 'No digest'))]
  ]
  const branches=el('branches')
  branches.replaceChildren()
  for(const [title,values] of groups){
    const button=block(branches,'button',title+' · '+values.length)
    button.onclick=()=>{
      for(const child of branches.children) child.className=''
      button.className='selected'
      el('edges').replaceChildren()
      for(const value of values) block(el('edges'),'code',value)
      if(!values.length) put('edges','None found')
    }
    if(title==='Sender') button.onclick()
  }
}
el('filter').oninput=()=>headers(el('filter').value)
el('theme').onclick=()=>{
  const light=document.body.classList.toggle('light')
  put('theme',light?'Dark mode':'Light mode')
}

function render(data, name) {
  activeName=name
  report = data
  const score = data.score
  const band = score >= 60 ? 2 : score >= 25 ? 1 : 0
  el('report').style.setProperty('--tone', ['var(--green)','var(--warning)','var(--warning)'][band])
  el('report').style.setProperty('--arc', score + '%')
  put('status', name)
  put('score',score)
  put('level',t(['LOW','MODERATE','HIGH'][band]+' RISK','RISIKO '+['RENDAH','SEDANG','TINGGI'][band]))
  put('subject',data.subject || '(No subject)')
  put('sender',t('From · ','Dari · ') + (data.from.join(', ') || t('Unknown','Tidak diketahui')))
  put('reply','Reply-To · ' + (data.reply_to.join(', ') || t('Not specified','Tidak dicantumkan')))
  el('reply').className=data.findings.some(f=>f.reason.startsWith('Replies go'))?'mismatch':''
  rows('checks', Object.entries(data.checks).map(([k,v])=>[k.toUpperCase(),v.toUpperCase(),v]))
  rows('route',data.hops.map((h,i)=>[h,'#'+(i+1)]))
  evidence(data)
  investigate(data)
  el('report').hidden=false
}
let request = 0
const recent = []
el("recent").onchange = () => {
  ++batchId
  ++request
  const item = recent[Number(el("recent").value)]
  if(item) render(item.data,item.name)
}
el("clear").onclick = () => {
  ++request
  ++batchId
  activeName=''
  recent.length = 0
  el('other').onchange=null
  el('other').replaceChildren()
  el('notes').value=el('raw').value=''
  el('pasteBox').open=false
  for(const id of ['batch','content','printedNotes','anatomy','advice','structure','source','differences','urlinfo']) put(id,'')
  report = null
  el("filter").value=""
  el("recent").replaceChildren()
  el("history").hidden = el("report").hidden = true
  for(const id of ["score","level","subject","sender","reply","checks","findings","route","items","headers","edges","branches","preview"]) put(id,"")
  put("status","Session cleared. Open an email or load the sample.")
}
async function load(file) {
  const current = ++request
  el('report').hidden=true
  put('status',t('Analyzing…','Menganalisis…'))
  try {
    if(file && (!/\.(eml|msg)$/i.test(file.name) || !file.size || file.size>5242880))
      throw Error(t('Choose a non-empty .eml or .msg file up to 5 MiB.','Pilih .eml atau .msg berisi data hingga 5 MiB.'))
    let result
    if(typeof inspectFile==='function' && (window.snapshot || /\.msg$/i.test(file?.name))){
      result=file ? await inspectFile(file) : {...window.snapshot.data}
    } else {
      const response = file ? await fetch('/analyze',{method:'POST',headers:{'Content-Type':'message/rfc822'},body:file}) : await fetch('/sample')
      if(!response.ok) throw Error('Unable to read this message. Check the email format.')
      result = await response.json()
      if(file && typeof parseParts==='function'){
        const parsed=await parseParts(file)
        result.source=parsed.source
        result.structure=parsed.structure
        for(const [i,item] of parsed.mail.attachments.entries()){
          const target=result.files[i]
          if(target&&target.name===(item.filename||'(unnamed)')) Object.assign(target,await inspectImage(item))
        }
      }
    }
    if(current!==request) return
    if(!result.headers || !result.files || !result.links)
      throw Error('Outdated server. Restart python3 -m backend.server and reload this page.')
    const name = file ? file.name : "Sample · demo.eml"
    recent.unshift({name,data:result})
    recent.splice(5)
    el("recent").replaceChildren(...recent.map((item,i)=>new Option(item.name+" · "+item.data.score+"/100",String(i))))
    el("history").hidden=false
    render(result,name)
  } catch(error) {
    if(current===request) put('status',!file && typeof inspectFile!=='function'
      ? 'Sample unavailable. Start python3 -m backend.server and open http://127.0.0.1:8765/ · '+error.message
      : error.message)
    return error.message
  }
}
let batchId=0
let activeName=''
function refresh(){
  preferences()
  if(report&&!el('report').hidden) render(report,activeName)
}
el('simple').onclick=()=>{basic=true;refresh()}
el('advanced').onclick=()=>{basic=false;refresh()}
el('language').onclick=()=>{indo=!indo;refresh()}
el('notes').oninput=()=>{
  if(report) report.notes=el('notes').value
  put('printedNotes',el('notes').value)
}
function indicators(){
  return [...new Set([...report.from,...report.reply_to,...report.urls,...Object.values(report.links),...report.files.map(f=>f.sha256)].filter(Boolean))].join('\n')
}
el('copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText(indicators())
    put('status',t('Copied indicators','IOC disalin'))
  }catch{put('status',t('Clipboard unavailable. Download IOC.txt.','Gunakan unduhan IOC.txt.'))}
}
el('ioc').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([indicators()],{type:'text/plain'}))
  link.download='PhishLens-IOC.txt'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
async function batch(files){
  if(!files.length) return
  const token=++batchId
  ++request
  put('batch','')
  if(files.length>5) return put('batch',t('Choose up to five messages.','Pilih maksimal lima pesan.'))
  const results=[]
  let last
  for(const file of files){
    const error=await load(file)
    if(token!==batchId) return
    if(!error) last=report
    results.push(file.name+' · '+(error||report.score+'/100'))
  }
  if(last&&el('report').hidden) render(last,recent[0].name)
  if(files.length>1) put('batch',results.join('\n'))
}
el('paste').onclick=()=>batch([new File([el('raw').value],'paste.eml')])
preferences()

el('upload').onclick=()=>el('file').click()
el('file').onchange=e=>{
  batch(Array.from(e.target.files))
  e.target.value=''
}
el('demo').onclick=()=>{++batchId;put('batch','');load()}
let printState
window.onbeforeprint=()=>{
  if(!report || printState) return
  headers()
  printState=Array.from(document.querySelectorAll('#findings details,#anatomy details,#urlinfo details'),node=>[node,node.open])
  for(const [node] of printState) node.open=true
}
el('print').onclick=()=>{
  headers()
  window.print()
}
window.onafterprint=()=>{
  for(const [node,open] of printState||[]) node.open=open
  printState=null
  if(report) headers(el('filter').value)
}
el('save').onclick=()=>{
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
  link.download='phishlens-report.json'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
if(!window.snapshot || typeof inspectFile==='function'){
  const drop=el('drop')
  if(!window.snapshot) put('mode','Local Python server · MSG in browser')
  drop.hidden=false
  drop.onclick=el('upload').onclick
  drop.ondragover=e=>{ e.preventDefault(); drop.className='over' }
  drop.ondragleave=()=>{ drop.className='' }
  drop.ondrop=e=>{
    e.preventDefault()
    drop.className=''
    const files=e.dataTransfer.files
    return batch(Array.from(files))
  }
  load()
} else {
  el('actions').hidden=true
  render(window.snapshot.data,window.snapshot.name)
  el('pasteBox').hidden=true
}
