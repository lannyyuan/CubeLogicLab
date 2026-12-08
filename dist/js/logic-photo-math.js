(function(){'use strict';
  function project(q,u,v) {
    const [a,b,c,d]=q, dx1=b.x-c.x, dx2=d.x-c.x, dx3=a.x-b.x+c.x-d.x,
      dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y;
    const det=dx1*dy2-dx2*dy1;
    if(Math.abs(det)<1e-6) throw Error('角点退化，请重新标记');
    const g=(dx3*dy2-dx2*dy3)/det,h=(dx1*dy3-dx3*dy1)/det,
      z=g*u+h*v+1;
    if(Math.abs(z)<1e-6) throw Error('角点顺序错误');
    return {x:((b.x-a.x+g*b.x)*u+(d.x-a.x+h*d.x)*v+a.x)/z,
            y:((b.y-a.y+g*b.y)*u+(d.y-a.y+h*d.y)*v+a.y)/z};
  }
  function validQuad(q) {
    if(q.length!==4)return false;
    const cross=q.map((p,i)=>{let b=q[(i+1)%4],c=q[(i+2)%4];return(b.x-p.x)*(c.y-b.y)-(b.y-p.y)*(c.x-b.x)});
    return cross.every(x=>x>20)||cross.every(x=>x< -20);
  }
  function sample(ctx,q) {
    if(!validQuad(q))throw Error('四点需依次形成凸四边形');
    let out=[];
    for(let r=0;r<3;r++)for(let c=0;c<3;c++){
      let channels=[[],[],[]];
      for(let dy of [-.14,-.07,0,.07,.14])for(let dx of [-.14,-.07,0,.07,.14]){
        let p=project(q,(c+.5+dx)/3,(r+.5+dy)/3);
        let pix=ctx.getImageData(Math.max(0,Math.min(ctx.canvas.width-1,Math.round(p.x))),Math.max(0,Math.min(ctx.canvas.height-1,Math.round(p.y))),1,1).data;
        for(let i=0;i<3;i++)channels[i].push(pix[i]);
      }
      out.push(channels.map(x=>x.sort((a,b)=>a-b)[12]));
    }
    return out;
  }
  window.CubeLogicPhotoMath={project,validQuad,sample};
})();
