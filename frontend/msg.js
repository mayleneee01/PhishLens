// Bounded reader for ordinary Outlook MSG compound files (MS-CFB / MS-OXMSG).
function readMsg(buffer) {
  const data=new Uint8Array(buffer), view=new DataView(buffer)
  const invalid=()=>{throw Error('Unsupported or damaged Outlook MSG. Export as .eml instead.')}
  const u32=i=>view.getUint32(i,true)
  if(data.length<512 || u32(0)!==0xe011cfd0 || u32(4)!==0xe11ab1a1) invalid()
  const size=2**view.getUint16(30,true)
  if(![512,4096].includes(size)||u32(44)>109||u32(56)!==4096||view.getUint16(32,true)!==6) invalid()
  const sector=id=>{
    const start=(id+1)*size
    if(start+size>data.length) invalid()
    return data.subarray(start,start+size)
  }
  const words=bytes=>new Uint32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
  const fat=[]
  for(let i=0;i<u32(44);i++) fat.push(...words(sector(u32(76+4*i))))
  let budget=buffer.byteLength*4
  function chain(id,table,chunk,length) {
    if(length===0) return new Uint8Array()
    const parts=[],seen=new Set()
    let total=0
    while(id!==0xfffffffe) {
      if(seen.has(id)||id>=table.length) invalid()
      seen.add(id)
      const part=chunk(id)
      if(!part.length || (budget-=part.length)<0) invalid()
      total+=part.length
      parts.push(part)
      id=table[id]
    }
    if(length>total) invalid()
    const result=new Uint8Array(total)
    let offset=0
    for(const part of parts){result.set(part,offset);offset+=part.length}
    return result.subarray(0,length)
  }
  const dir=chain(u32(48),fat,sector)
  const utf=new TextDecoder('utf-16le')
  const nodes=[]
  for(let i=0;i<dir.length;i+=128){
    const meta=words(dir.subarray(i,i+128))
    nodes.push({name:utf.decode(dir.subarray(i,i+64)).split('\0')[0].toLowerCase(),
      type:dir[i+66],left:meta[17],right:meta[18],child:meta[19],start:meta[29],len:meta[30]})
  }
  const root=nodes[0]
  if(root?.type!==5) invalid()
  const mini=chain(root.start,fat,sector,root.len)
  const miniFat=words(chain(u32(60),fat,sector,u32(64)*size))
  const seen=new Set()
  function properties(parent) {
    const props=new Map(), stack=[parent.child]
    while(stack.length){
      const id=stack.pop()
      if(id===0xffffffff) continue
      if(seen.has(id)||!nodes[id]) invalid()
      seen.add(id)
      const n=nodes[id]
      stack.push(n.left,n.right)
      props.set(n.name,n)
    }
    return props
  }
  function value(props,tag){
    const n=props.get('__substg1.0_'+tag)
    if(!n||n.type!==2) return null
    return n.len<4096 ? chain(n.start,miniFat,id=>mini.subarray(id*64,id*64+64),n.len)
      : chain(n.start,fat,sector,n.len)
  }
  function text(props,tag){
    const wide=value(props,tag+'001f')
    return (wide?utf.decode(wide):new TextDecoder('windows-1252').decode(value(props,tag+'001e')||new Uint8Array())).replace(/\0+$/,'')
  }
  const props=properties(root), attachments=[]
  for(const [key,node] of props){
    if(!key.startsWith('__attach_version1.0_')) continue
    const fields=properties(node), content=value(fields,'37010102')
    if(!content) invalid()
    attachments.push({filename:text(fields,'3707')||text(fields,'3704'),mimeType:text(fields,'370e')||'application/octet-stream',content})
  }
  const transport=text(props,'007d'), subject=text(props,'0037'), body=text(props,'1000')
  const html=value(props,'10130102')
  if(!transport&&!subject&&!body&&!html) invalid()
  const from=text(props,'5d01')||text(props,'0c1f')
  return {transport,subject,body,from,attachments,html:html?new TextDecoder().decode(html):''}
}
