// Serve the same Unity archive from independently cacheable static pieces.
(() => {
  const request=window.fetch.bind(window);
  const parts=new Map([['data',3],['wasm',4]].map(([type,n])=>[new URL('Build/Browser.'+type+'.unityweb',document.baseURI).href,n]));
  window.fetch=async (input,options)=>{
    const resource=new URL(input instanceof Request ? input.url : input,document.baseURI);
    const query=resource.search;
    resource.search='';
    const url=resource.href;
    if(!parts.has(url))return request(input,options);
    const blocks=await Promise.all(Array.from({length:parts.get(url)},async(_,i)=>{
      const res=await request(url+'.'+i+query,options);
      if(!res.ok) throw Error('Game file unavailable '+res.status);
      return res.blob();
    }));
    const body=new Blob(blocks,{type:'application/octet-stream'});
    const result=new Response(body,{headers:{'Content-Length':String(body.size)}});
    Object.defineProperty(result,'url',{value:url+query});
    return result;
  };
})();
