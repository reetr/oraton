let socket, ping, lastSend=0;
onmessage=({data})=>{
  if(typeof data==='string'){
    const url=new URL(data);
    if(socket || url.protocol!=='wss:' || !url.hostname.endsWith('.relay.lgp.unity3d.com'))return;
    socket=new WebSocket(url);
    socket.binaryType='arraybuffer';
    socket.onopen=()=>postMessage('open');
    socket.onmessage=({data})=>postMessage(data,[data]);
    socket.onclose=()=>{postMessage('closed');self.close()};
    return;
  }
  if(data===null){socket.close();return}
  if(socket.readyState!==WebSocket.OPEN)return;
  const p=new Uint8Array(data);
  // Unity Transport RelayMessagePing: 4-byte header, 16-byte allocation ID, sequence 1.
  // Use only this connection's outbound Ping or Relay header, never game data.
  if(!ping && p.length>=22 && p[0]===0xda && p[1]===0x72 && p[2]===0 && (p[3]===2 || p[3]===10)){
    ping=p.slice(0,22);
    ping[3]=2;ping[20]=1;ping[21]=0;
  }
  socket.send(data);lastSend=performance.now();
};
setInterval(()=>{
  const idle=performance.now()-lastSend;
  if(ping && socket.readyState===WebSocket.OPEN && idle>2200 && idle<45000)socket.send(ping);
},2000);
