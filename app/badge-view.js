'use strict';
// A viewer for the user's installed BC7 badge textures. Keep them in memory
// only, in the launcher window. Neither the catalog nor profile receives them.
const BadgeView=(()=>{
  let ready,renderer;
  function createRenderer(){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=128;
    const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false});
    const ext=gl?.getExtension('EXT_texture_compression_bptc');
    if(!ext)return null;
    const program=gl.createProgram();
    function shader(type,src){
      const s=gl.createShader(type);
      gl.shaderSource(s,'#version 300 es\n'+src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Badge display unavailable');
      gl.attachShader(program,s);gl.deleteShader(s);
    }
    shader(gl.VERTEX_SHADER,`out vec2 uv;
      void main(){
        vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
        uv=vec2(p.x,1.-p.y);
        gl_Position=vec4(p*2.-1.,0.,1.);
      }`);
    shader(gl.FRAGMENT_SHADER,`precision highp float;in vec2 uv;out vec4 color;
      uniform sampler2D icon;
      void main(){color=texture(icon,uv);}`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
    gl.useProgram(program);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    return (node,bytes)=>{
      if(!bytes.some(Boolean)||gl.isContextLost())return;
      gl.compressedTexImage2D(gl.TEXTURE_2D,0,ext.COMPRESSED_RGBA_BPTC_UNORM_EXT,128,128,0,bytes);
      gl.drawArrays(gl.TRIANGLES,0,3);
      if(gl.getError()!==gl.NO_ERROR)return;
      const view=document.createElement('canvas');
      view.width=view.height=128;
      view.getContext('2d').drawImage(canvas,0,0);
      view.className='badge-emblem local-texture';
      view.dataset.level=node.dataset.level;
      view.setAttribute('aria-hidden','true');
      node.replaceWith(view);
    };
  }
  async function display(){
    if(!document.querySelector('svg[data-mark]'))return;
    try{
      if(renderer===undefined)renderer=createRenderer();
      if(!renderer)return;
      const bytes=await (ready??=api('badge-view',undefined,true));
      if(bytes.length!==64*16384)return;
      for(const node of document.querySelectorAll('svg[data-mark]')){
        const at=Number(node.dataset.mark)*16384;
        renderer(node,bytes.subarray(at,at+16384));
      }
    }catch{ /* The vector fallback stays visible when no game is installed. */ }
  }
  new MutationObserver(changes=>{
    if(changes.some(c=>Array.from(c.addedNodes).some(el=>el.matches?.('svg[data-mark]')||el.querySelector?.('svg[data-mark]'))))display();
  }).observe(document.body,{childList:true,subtree:true});
  return {reset(){ready=null;}};
})();
