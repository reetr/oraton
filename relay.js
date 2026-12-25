// Keep Unity Relay alive while WebGL synchronously loads the map on the main thread.
// Only the binary Unity transport uses this worker. Lobby and auth use the browser.
(() => {
  if (!window.Worker) return;
  const Native = window.WebSocket;
  const workerUrl = new URL('relay-worker.js', document.baseURI);
  class RelaySocket extends EventTarget {
    constructor(url) {
      super();
      this.url=url;
      this.binaryType='arraybuffer';
      this.readyState=Native.CONNECTING;
      this.worker=new Worker(workerUrl);
      this.worker.onmessage=({data})=>{
        if (data instanceof ArrayBuffer) {
          this.dispatchEvent(new MessageEvent('message',{data}));
        } else if (data==='open') {
          this.readyState=Native.OPEN;
          this.dispatchEvent(new Event('open'));
        } else this.finish();
      };
      this.worker.onerror=()=>this.finish();
      this.worker.postMessage(url);
    }
    send(data) {
      const packet=new Uint8Array(data).buffer;
      this.worker.postMessage(packet,[packet]);
    }
    close() {
      if(this.readyState>=Native.CLOSING)return;
      this.readyState=Native.CLOSING;
      this.worker.postMessage(null);
      setTimeout(()=>this.finish(),1200);
    }
    finish(){
      if(this.readyState===Native.CLOSED)return;
      this.readyState=Native.CLOSED;
      this.worker.terminate();
      this.dispatchEvent(new Event('close'));
    }
  }
  window.WebSocket=new Proxy(Native,{construct(target,args){
    const url=new URL(args[0],document.baseURI);
    if(url.protocol==='wss:' && url.hostname.endsWith('.relay.lgp.unity3d.com')){
      try{return new RelaySocket(url.href)}catch(e){console.warn('Using main-thread relay')}
    }
    return Reflect.construct(target,args);
  }});
})();
