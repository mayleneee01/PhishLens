async function inspectImage(item){
  const bytes=new Uint8Array(item.content.buffer||item.content)
  const prefix=Array.from(bytes.slice(0,8),v=>v.toString(16).padStart(2,'0')).join('')
  const types={'89504e470d0a1a0a':'png','ffd8ff':'jpeg','25504446':'pdf','504b0304':'zip','4d5a':'exe','47494638':'gif'}
  const signature=Object.entries(types).find(([key])=>prefix.startsWith(key))?.[1]||''
  const ext=item.filename?.split('.').pop().toLowerCase()
  const allowed={jpeg:['jpg','jpeg','jfif'],zip:['zip','docx','pptx','xlsx','jar','odt','apk','docm','xlsm'],exe:['exe','dll','scr','sys']}
  const mismatch=Boolean(signature&&ext&&!(allowed[signature]||[signature]).includes(ext))
  const result={signature,mismatch,qr:[],qrState:'n/a'}
  if(!['jpeg','png','gif'].includes(signature)) return result
  result.qrState='unsupported'
  if(!globalThis.BarcodeDetector || bytes.length>2097152) {
    if(bytes.length>2097152) result.qrState='size limit'
    return result
  }
  let image
  try {
    const reader=new BarcodeDetector({formats:['qr_code']})
    image=await createImageBitmap(new Blob([item.content]))
    result.qr=(await reader.detect(image)).map(code=>code.rawValue)
    result.qrState=result.qr.length?'detected':'none detected'
  }catch{ result.qrState='unavailable' }
  finally{ image?.close() }
  return result
}

async function parseParts(file) {
  const parser=new PhishMIME.default()
  const bytes=await file.arrayBuffer()
  const msg=/\.msg$/i.test(file.name||'') ? readMsg(bytes) : null
  const mail=await parser.parse(msg ? (msg.transport||'Subject: Outlook message')+'\r\n\r\n' : bytes)
  const structure=[]
  function walk(node,path){
    structure.push(path+'  '+(node.contentType.parsed?.value||'text/plain'))
    node.childNodes.forEach((child,i)=>walk(child,path+'.'+(i+1)))
  }
  if(msg){
    mail.subject=msg.subject||mail.subject
    if(!mail.from && msg.from) {
      mail.from={address:msg.from}
      mail.headers.push({key:'from',originalKey:'From',value:msg.from})
    }
    mail.attachments=msg.attachments
    mail.text=msg.body
    mail.html=msg.html
    structure.push('Outlook MSG',...msg.attachments.map((a,i)=>'  '+(i+1)+'  '+a.mimeType))
  } else walk(parser.root,'1')
  return {mail,structure,source:msg?msg.transport:new TextDecoder().decode(bytes),format:msg?'MSG':'EML'}
}
async function inspectFile(file) {
  const {mail,structure,source,format} = await parseParts(file)
  const headers = mail.headers.map(h=>[h.originalKey,h.value])
  const values = key => mail.headers.filter(h=>h.key===key).map(h=>h.value)
  if(!headers.length || !mail.headers.some(h=>['from','to','date','subject','message-id','received','mime-version','content-type'].includes(h.key)))
    throw Error('No recognizable email headers. Choose an RFC 822 message.')
  const from = values('from'), reply_to = values('reply-to')
  const domain = address => (address?.address || '').split('@')[1]?.toLowerCase() || ''
  const sender = domain(mail.from), reply = domain(mail.replyTo?.[0])
  const auth = values('authentication-results')[0] || ''
  const checks = {}, findings = [], files = [], mismatches = []
  function flag(points,reason,evidence,recommendation,confidence='High'){
    if(evidence) findings.push({points,reason,evidence,recommendation,confidence,severity:points>=20?'High':'Medium'})
  }
  if(sender && reply && sender!==reply)
    flag(20,'Replies go to a different domain',sender+' → '+reply,'Confirm the reply address independently.')
  if(from.length>1) flag(20,'Multiple From headers',from.join(' / '),'Inspect all sender fields.')
  for(const [method,weight] of Object.entries({spf:15,dkim:15,dmarc:25})){
    const result=auth.match(new RegExp('\\b'+method+'\\s*=\\s*([a-z]+)','i'))?.[1].toLowerCase() || 'unknown'
    checks[method]=result
    if(['fail','softfail'].includes(result))
      flag(weight,method.toUpperCase()+' reported '+result,auth,'Verify the reporting gateway.','Reported')
  }
  for(const item of mail.attachments){
    const bytes=item.content
    const digest=await crypto.subtle.digest('SHA-256',bytes)
    files.push({...await inspectImage(item),name:item.filename || '(unnamed)',mime:item.mimeType,size:bytes.byteLength,
      sha256:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')})
  }
  const attachments=files.map(f=>f.name)
  flag(30,'Potentially executable attachment',attachments.filter(n=>/\.(exe|scr|js|vbs|bat|cmd|ps1|lnk|iso|docm|xlsm)$/i.test(n)).join(', '),'Keep files closed and review their hashes.','Medium')
  const links=Object.create(null)
  const domains=new Set([sender,reply])
  function add(raw,label=''){
    if(!/^https?:\/\//i.test(raw)) return
    let target
    try { target=new URL(raw) } catch { return }
    links[raw]=target.hostname
    domains.add(raw.split('/')[2].split('@').pop().split(':')[0].toLowerCase())
    if(!/^(?:https?:\/\/)?[^\s/]+\.[^\s/]+(?:\/\S*)?$/i.test(label)) return
    try {
      const shown=new URL(label.includes('://')?label:'https://'+label)
      if(shown.hostname!==target.hostname) mismatches.push(shown.hostname+' → '+target.hostname)
    } catch { /* A non-URL label has no comparable hostname. */ }
  }
  for(const match of (mail.text||'').matchAll(/https?:\/\/[^\s<>"']+/gi)) add(match[0])
  const texts=[mail.text?.trim()]
  if(mail.html){
    // Template contents stay inert. Never attach email markup to the document.
    const template=document.createElement('template')
    template.innerHTML=mail.html
    const tree=template.content
    tree.querySelectorAll('script,style,noscript').forEach(n=>n.remove())
    tree.querySelectorAll('a[href]').forEach(n=>add(n.getAttribute('href').trim(),n.textContent.trim()))
    tree.querySelectorAll('br,p,div,li,tr').forEach(n=>n.before('\n'))
    texts.push(tree.textContent.trim())
  }
  for(const item of files) for(const code of item.qr) add(code)
  const urls=Object.keys(links), hosts=[...new Set(Object.values(links))]
  if(urls.length>2000) throw Error('More than 2,000 links. Use the Python analyzer for this message.')
  flag(10,'Unencrypted HTTP link',urls.filter(u=>/^http:/i.test(u)).join(', '),'Avoid opening unfamiliar links.')
  flag(15,'Numeric or internationalized link host',hosts.filter(h=>h.includes('xn--')||/^[\d.]+$/.test(h)).join(', '),'Confirm the expected host.')
  flag(25,'Link text and destination differ',mismatches.join(', '),'Check for approved redirect services.')
  const mixed=[...domains].filter(d=>d.split('.').some(l=>/[a-z]/.test(l)&&/[аеорсхуіјкмтвαορχ]/.test(l)))
  flag(20,'Possible mixed-script lookalike',mixed.join(', '),'Compare spelling with a verified domain.','Medium')
  return {source,structure,format,subject:mail.subject||'',headers,from,reply_to,checks,files,attachments,links,urls,mismatches,
    preview:[...new Set(texts.filter(Boolean))].join('\n\n'),hops:values('received').reverse(),findings,
    score:Math.min(100,findings.reduce((sum,f)=>sum+f.points,0))}
}
