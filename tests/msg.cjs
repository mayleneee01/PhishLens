// Synthetic CFB with a directory, FAT, mini FAT and Unicode subject/body.
module.exports=function message(){
  const buf=Buffer.alloc(512*5)
  const word=(i,v)=>buf.writeUInt32LE(v>>>0,i)
  buf.write('d0cf11e0a1b11ae1',0,'hex')
  buf.writeUInt16LE(3,26)
  buf.writeUInt16LE(0xfffe,28)
  buf.writeUInt16LE(9,30)
  buf.writeUInt16LE(6,32)
  word(44,1);word(48,1);word(56,4096);word(60,2);word(64,1);word(68,-2)
  buf.fill(255,76,1024)
  word(76,0)
  word(512,-3)
  for(let i=1;i<4;i++) word(512+i*4,-2)
  function entry(id,name,type,start,len,right,child){
    const base=1024+id*128
    buf.write(name,base,64,'utf16le')
    buf.writeUInt16LE((name.length+1)*2,base+64)
    buf[base+66]=type
    buf[base+67]=1
    word(base+68,-1);word(base+72,right);word(base+76,child)
    word(base+116,start);word(base+120,len)
  }
  entry(0,'Root Entry',5,3,128,-1,1)
  entry(1,'__substg1.0_0037001F',2,0,12,2,-1)
  entry(2,'__substg1.0_1000001F',2,1,22,-1,-1)
  word(1536,-2);word(1540,-2)
  buf.write('Ticket',2048,64,'utf16le')
  buf.write('Urgent test',2112,64,'utf16le')
  return Object.assign(new Blob([buf]),{name:'test.msg'})
}
