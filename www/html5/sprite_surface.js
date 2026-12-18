import {NativeColorFilterRenderer} from './m72_sprite_filters.js';

// Adobe's clipped bitmap fills sample a different corner of the inverse pixel
// footprint. Correct the UV phase, leaving the source placement/quad intact.
// Only unit, orientation-preserving backing-pixel transforms have been audited;
// scaled, skewed, reflected and legacy raster groups retain their existing path.
function nativeBitmapPhase(fill, matrix, rotation, width, height, sw, sh, ratio, flipX, flipY) {
  if (![0x41,0x43].includes(fill) || flipX || flipY) return null;
  const cos=Math.cos(rotation),sin=Math.sin(rotation);
  const a=(matrix?.[0]??cos)*width/sw*ratio,b=(matrix?.[1]??sin)*width/sw*ratio;
  const c=(matrix?.[2]??-sin)*height/sh*ratio,d=(matrix?.[3]??cos)*height/sh*ratio;
  const det=a*d-b*c;
  if (![a,b,c,d,det].every(Number.isFinite) || det<=0
    || Math.abs(a*a+b*b-1)>=.0001 || Math.abs(c*c+d*d-1)>=.0001 || Math.abs(a*c+b*d)>=.0001) return null;
  const A=d/det,B=-b/det,C=-c/det,D=a/det;
  const x=Math.min(0,A,C)-(A+C)/2+.5,y=Math.min(0,B,D)-(B+D)/2+.5;
  return {x:Math.abs(x)<1e-10?0:x,y:Math.abs(y)<1e-10?0:y};
}

/** A small textured-quad renderer; it has no game or collision logic.
 * Both backends draw the same source rectangles, pivots, opacity and rotation.
 * WebGL is preferred; Canvas2D is a supported fallback when GL is unavailable.
 */
export function rendererPreference(storage) {
  try { return (storage ?? globalThis.localStorage)?.getItem('bb-renderer') === 'canvas' ? 'canvas' : 'auto'; }
  catch { return 'auto'; }
}

export function saveRendererPreference(value, storage) {
  if (!['auto', 'canvas'].includes(value)) throw new Error('Chế độ đồ họa không hợp lệ.');
  try { (storage ?? globalThis.localStorage)?.setItem('bb-renderer', value); }
  catch { throw new Error('Trình duyệt chưa cho lưu cài đặt đồ họa.'); }
}

export class SpriteSurface {
  constructor(canvas, {forceCanvas = false, onContextLost = () => {}, maxTextureBytes = 384*1024*1024} = {}) {
    this.canvas = canvas;
    this.width = 1; this.height = 1; this.drawCalls = 0; this.textureBytes = 0;
    this.maxTextureBytes=maxTextureBytes;
    this.distanceTiles=new Map();this.distanceBytes=0;
    this.textureFrames=new Map(); this.textureFrame=0; this.textureEvictions=0;
    this.textures = new Map(); this.lost = false; this.fallbackReason = forceCanvas ? 'user-compatibility' : null;
    this.uploadStats={count:0,bytes:0,totalMs:0,maxMs:0,warmCount:0,warmBytes:0,warmMs:0};
    this.overlayStats={passes:0,copiedPixels:0,allocatedBytes:0,allocations:0,gpuReadbacks:0};
    this.transform = {scale: 1, x: 0, y: 0};
    this.vertexData = new Float32Array(24); this.cornerData = new Float32Array(16);
    this.cornerOrder = [0, 1, 2, 0, 2, 3];
    this.bufferAllocations = 0; this.vertexUpdates = 0;
    this.requestedAttributes = {alpha: false, antialias: false, depth: false, stencil: false,
      premultipliedAlpha: true, preserveDrawingBuffer: false,
      powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false};
    try { this.gl = !forceCanvas && canvas.getContext('webgl', this.requestedAttributes); }
    catch { this.gl = null; this.fallbackReason = 'webgl-creation-failed'; }
    if (this.gl) {
      try { this.initializeGL(); }
      catch {
        // A canvas cannot change context type after acquiring WebGL. Replace
        // only this still-unbound drawing node before BattleInput attaches.
        try { this.gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* Fall back even if the driver is lost. */ }
        const replacement = canvas.cloneNode(false); canvas.replaceWith(replacement);
        this.canvas = canvas = replacement; this.gl = null;
        this.fallbackReason = 'webgl-initialization-failed';
      }
    }
    if (this.gl) {
      this.backend = 'WebGL'; this.readDriverInfo();
      canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault(); this.lost = true; this.colorFilters?.dispose({lost: true}); onContextLost();
      });
      canvas.addEventListener('webglcontextrestored', () => {
        try {
          this.textures.clear(); this.textureFrames.clear(); this.textureBytes = 0; this.initializeGL();
          this.lost = false; this.restoreError = null; this.readDriverInfo();
          this.resize(this.width, this.height, this.pixelRatio || 1);
        } catch {
          // Keep the DOM/settings usable if this driver cannot restore. The
          // compatibility selector reconnects on a fresh Canvas2D surface.
          this.lost = true; this.restoreError = 'webgl-restoration-failed';
          onContextLost({reason: this.restoreError});
        }
      });
    } else {
      this.backend = 'Canvas2D';
      this.fallbackReason ||= 'webgl-unavailable';
      this.context = canvas.getContext('2d', {alpha: false});
      if (!this.context) throw new Error('Trình duyệt không tạo được bề mặt hiển thị trận.');
      this.driver = {acceleration: 'browser-managed', renderer: null, vendor: null};
    }
  }

  readDriverInfo() {
    const gl = this.gl;
    let vendor = null, renderer = null;
    try {
      const extension = gl.getExtension('WEBGL_debug_renderer_info');
      if (extension) {
        vendor = gl.getParameter(extension.UNMASKED_VENDOR_WEBGL);
        renderer = gl.getParameter(extension.UNMASKED_RENDERER_WEBGL);
      }
    } catch { /* Privacy settings may hide the driver. Rendering still works. */ }
    const software = /swiftshader|llvmpipe|softpipe|lavapipe|swrast|software|basic render driver/i.test(renderer || '');
    this.driver = {vendor, renderer, acceleration: software ? 'software-reported'
      : renderer ? 'gpu-reported' : 'unknown'};
    this.contextAttributes = gl.getContextAttributes();
  }

  snapshot() {
    return {backend: this.backend, preference: this.fallbackReason === 'user-compatibility' ? 'canvas' : 'auto',
      fallbackReason: this.fallbackReason, contextLost: this.lost, ...this.driver,
      restoreError: this.restoreError || null,
      requestedAttributes: {...this.requestedAttributes}, contextAttributes: this.contextAttributes || null,
      maxTextureSize: this.maxTextureSize || null, textureBytes: this.textureBytes, maxTextureBytes:this.maxTextureBytes, textureEvictions:this.textureEvictions,
      uploads:{...this.uploadStats},prewarm:this.prewarmResult?{...this.prewarmResult}:null,
      drawCalls: this.drawCalls, vertexUpdates: this.vertexUpdates, bufferAllocations: this.bufferAllocations,
      colorFilter: this.colorFilters?.snapshot() || {backend: this.backend, passes: 0, framePasses: 0,
        failures: 0, lastError: null, gpuReadbacks: 0, canvasPixelReads: 0, cacheHits: 0,
        cacheEntries: 0, targetBytes: 0}};
  }

  withTransform(x, y, scale, draw) {
    const old = this.transform;
    this.transform = {scale: old.scale * scale,
      x: old.x + old.scale * x * (1 - scale), y: old.y + old.scale * y * (1 - scale)};
    try { return draw(); } finally { this.transform = old; }
  }

  withColorMatrix(matrix, draw, {alpha = 1, key = '',convolution=null} = {}) {
    if (this.groupCapture) throw new Error('Nested native color filters are not supported');
    const commands = []; this.groupCapture = commands;
    try { draw(); } finally { this.groupCapture = null; }
    this.colorFilters ??= new NativeColorFilterRenderer(this);
    return this.colorFilters.render(commands, matrix, {alpha, key,convolution});
  }

  initializeGL() {
    const gl = this.gl;
    const shader = (type, source) => {
      const value = gl.createShader(type); gl.shaderSource(value, source); gl.compileShader(value);
      if (!gl.getShaderParameter(value, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(value));
      return value;
    };
    const vertex = shader(gl.VERTEX_SHADER, `
      attribute vec2 a_position; attribute vec2 a_uv;
      uniform vec2 u_view; varying vec2 v_uv;
      void main() { gl_Position = vec4(a_position.x / u_view.x * 2.0 - 1.0,
        1.0 - a_position.y / u_view.y * 2.0, 0.0, 1.0); v_uv = a_uv; }
    `);
    const fragment = shader(gl.FRAGMENT_SHADER, `
      precision mediump float; varying vec2 v_uv;
      uniform sampler2D u_image; uniform float u_alpha;
      uniform bool u_overlay; uniform sampler2D u_backing; uniform vec4 u_backingRect;
      void main() {
        vec4 src=texture2D(u_image,v_uv)*u_alpha;
        if(!u_overlay){gl_FragColor=src;return;}
        vec4 dst=texture2D(u_backing,(gl_FragCoord.xy-u_backingRect.xy)/u_backingRect.zw);
        vec3 cs=src.a>0.0?src.rgb/src.a:vec3(0.0);
        vec3 cd=dst.a>0.0?dst.rgb/dst.a:vec3(0.0);
        vec3 mixed=mix(2.0*cs*cd,1.0-2.0*(1.0-cs)*(1.0-cd),step(vec3(0.5),cd));
        gl_FragColor=vec4(src.rgb*(1.0-dst.a)+dst.rgb*(1.0-src.a)+mixed*src.a*dst.a,
          src.a+dst.a*(1.0-src.a));
      }
    `);
    const program = gl.createProgram(); gl.attachShader(program, vertex); gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.deleteShader(vertex); gl.deleteShader(fragment);
    this.program = program; gl.useProgram(program);
    this.vertexBuffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.vertexData.byteLength, gl.STREAM_DRAW); this.bufferAllocations += 1;
    const position = gl.getAttribLocation(program, 'a_position');
    const uv = gl.getAttribLocation(program, 'a_uv');
    this.positionAttribute = position; this.uvAttribute = uv;
    gl.enableVertexAttribArray(position); gl.enableVertexAttribArray(uv);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 16, 0);
    gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, 16, 8);
    this.viewUniform = gl.getUniformLocation(program, 'u_view');
    this.alphaUniform = gl.getUniformLocation(program, 'u_alpha');
    this.overlayUniform=gl.getUniformLocation(program,'u_overlay');
    this.backingRectUniform=gl.getUniformLocation(program,'u_backingRect');
    gl.uniform1i(gl.getUniformLocation(program,'u_backing'),1);
    // Keep the second active sampler complete even on ordinary sprite draws.
    gl.activeTexture(gl.TEXTURE1);const backing=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,backing);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    this.overlayBacking={texture:backing,width:1,height:1,format:gl.RGBA};this.overlayStats.allocatedBytes=4;this.overlayStats.allocations++;
    this.overlayBackings=new Map([[gl.RGBA,this.overlayBacking]]);
    this.maximumTextureSize=gl.getParameter(gl.MAX_TEXTURE_SIZE);gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(gl.getUniformLocation(program, 'u_image'), 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.clearColor(0.035, 0.055, 0.07, 1);
    this.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  }

  resize(width, height, pixelRatio = Math.min(devicePixelRatio || 1, 2)) {
    this.width = Math.max(1, width); this.height = Math.max(1, height); this.pixelRatio = pixelRatio;
    const w = Math.round(this.width * pixelRatio), h = Math.round(this.height * pixelRatio);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w; this.canvas.height = h;
    }
    if (this.gl) {
      this.gl.viewport(0, 0, w, h);
      this.gl.uniform2f(this.viewUniform, this.width, this.height);
    } else this.context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  }

  clear() {
    this.drawCalls = 0; this.vertexUpdates = 0;
    this.colorFilters?.beginFrame();
    if (this.lost) return;
    if (this.gl) {
      this.textureFrame++;
      if(this.textureBytes>this.maxTextureBytes)this.trimTextures(0);
      this.gl.clear(this.gl.COLOR_BUFFER_BIT);
    }
    else {
      this.context.globalAlpha = 1; this.context.globalCompositeOperation = 'source-over';
      this.context.fillStyle = '#090e12'; this.context.fillRect(0, 0, this.width, this.height);
    }
  }

  // The decoded store remains authoritative. Keep the two most recent draw
  // frames even if the visible working set briefly exceeds the soft budget.
  trimTextures(extra) {
    for(const [image,frame] of this.textureFrames){
      if(this.textureBytes+extra<=this.maxTextureBytes)break;
      if(frame>=0&&frame>=this.textureFrame-1)continue;
      this.releaseTexture(image);this.textureEvictions++;
    }
  }

  // Upload only the visible frame of a large, cold atlas. Keep one
  // neighbouring texel for the original linear sampler.
  atlasRegion(source,{sx,sy,w,h},{distance=false}={}){
    if(!this.gl||this.lost||![sx,sy,w,h].every(Number.isInteger)||w<=0||h<=0)return null;
    if(!distance&&(this.textures.has(source)
        ||typeof ImageBitmap!=='function'||!(source instanceof ImageBitmap)))return null;
    const width=source.naturalWidth||source.width,height=source.naturalHeight||source.height;
    const limit=distance?524288:Math.min(524288,Math.floor(width*height/16));
    if(width*height<2097152||w*h>limit||sx<0||sy<0||sx+w>width||sy+h>height)return null;
    for(const [canvas,tile] of this.distanceTiles){
      if(tile.source===source&&tile.x===sx&&tile.y===sy&&tile.w===w&&tile.h===h){
        this.distanceTiles.delete(canvas);this.distanceTiles.set(canvas,tile);return tile;
      }
    }
    const x=Math.max(sx-1,0),y=Math.max(sy-1,0);
    const cw=Math.min(sx+w+1,width)-x,ch=Math.min(sy+h+1,height)-y,bytes=cw*ch*4;
    const image=this.canvas.ownerDocument?.createElement('canvas');
    if(!image)return null;
    image.width=cw;image.height=ch;
    const context=image.getContext('2d',{willReadFrequently:true});
    if(!context)return null;
    context.imageSmoothingEnabled=false;
    context.drawImage(source,x,y,cw,ch,0,0,cw,ch);
    while(this.distanceTiles.size>=48||this.distanceBytes+bytes>8*1024*1024)
      this.releaseTexture(this.distanceTiles.keys().next().value);
    const tile={image,source,x:sx,y:sy,w,h,sx:sx-x,sy:sy-y,bytes};
    this.distanceTiles.set(image,tile);this.distanceBytes+=bytes;return tile;
  }

  texture(image, {warm=false}={}) {
    let value = this.textures.get(image);
    if (value) {
      if(!warm&&this.textureFrames.get(image)!==this.textureFrame){
        this.textureFrames.delete(image);this.textureFrames.set(image,this.textureFrame);
      }
      return value;
    }
    const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height;
    if (width > this.maxTextureSize || height > this.maxTextureSize) {
      throw new Error(`Ảnh ${width}×${height} vượt giới hạn texture của trình duyệt.`);
    }
    const gl = this.gl, begun=performance.now();
    if(this.textureBytes+width*height*4>this.maxTextureBytes)this.trimTextures(width*height*4);
    value = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, value);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    this.textureFrames.set(image,warm?-1:this.textureFrame);
    this.textures.set(image, value); this.textureBytes += width * height * 4;
    const elapsed=performance.now()-begun,bytes=width*height*4,s=this.uploadStats;
    s.count++;s.bytes+=bytes;s.totalMs+=elapsed;s.maxMs=Math.max(s.maxMs,elapsed);
    if(warm){s.warmCount++;s.warmBytes+=bytes;s.warmMs+=elapsed;}
    return value;
  }

  async prepareTextures(urls,images,{current=()=>true,progress=()=>{},
    maxBytes=Math.min(this.maxTextureBytes,256*1024*1024),batchMs=4}={}) {
    // Only already verified/decoded pages belonging to this roster/map. This
    // creates no new downloads, image copies, or unbounded atlas-page cache.
    const begun=performance.now(),result={count:0,bytes:0,skipped:0,cancelled:false,elapsedMs:0};
    if(!this.gl||this.lost){this.prewarmResult=result;return result;}
    let bytes=this.textureBytes;
    const queue=[];
    for(const url of new Set(urls||[])){
      const image=images.get(url);if(!image)continue;
      const size=(image.naturalWidth||image.width)*(image.naturalHeight||image.height)*4;
      if(this.textures.has(image))continue;
      if(bytes+size>maxBytes||(size>=16000000&&/_distance_\d+\.png$/i.test(url))){result.skipped++;continue;}
      bytes+=size;queue.push({url,image,size});
    }
    let index=0;progress({stage:'graphics',completed:0,total:queue.length});
    const nextFrame=()=>new Promise(resolve=>{
      let frame,timer;const done=()=>{cancelAnimationFrame(frame);clearTimeout(timer);resolve();};
      frame=requestAnimationFrame(done);timer=setTimeout(done,50);
    });
    while(index<queue.length){
      await nextFrame();
      if(!current()||this.lost){result.cancelled=true;break;}
      const batch=performance.now();
      do{
        const item=queue[index++];
        if(images.get(item.url)!==item.image){result.skipped++;continue;}
        this.texture(item.image,{warm:true});result.count++;result.bytes+=item.size;
      }while(index<queue.length&&performance.now()-batch<batchMs);
      this.gl.flush();progress({stage:'graphics',completed:index,total:queue.length});
    }
    result.elapsedMs=performance.now()-begun;
    if(current())this.prewarmResult=result;
    return result;
  }

  draw(image, {sx = 0, sy = 0, sw, sh, x, y, width = sw, height = sh,
    rotation = 0, alpha = 1, flipX = false, flipY = false, additive = false, matrix = null, bitmapSmoothing,invert=false,overlay=false,nativeBitmapFill}) {
    if (!image || !sw || !sh || !width || !height || alpha <= 0 || this.lost) return;
    x = x * this.transform.scale + this.transform.x; y = y * this.transform.scale + this.transform.y;
    width *= this.transform.scale; height *= this.transform.scale;
    const phase=nativeBitmapPhase(nativeBitmapFill,matrix,rotation,width,height,sw,sh,this.pixelRatio||1,flipX,flipY);
    if(phase){sx+=phase.x;sy+=phase.y;}
    const options = {sx, sy, sw, sh, x, y, width, height, rotation, alpha, flipX, flipY, additive, matrix,
      ...(bitmapSmoothing===false?{bitmapSmoothing:false}:{}),...(invert?{invert:true}:{}),...(overlay?{overlay:true}:{})};
    if (this.groupCapture) { this.groupCapture.push({image, options}); return; }
    this.drawTransformed(image, options);
  }

  drawTransformed(image, {sx, sy, sw, sh, x, y, width, height,
    rotation, alpha, flipX, flipY, additive, matrix, bitmapSmoothing,invert=false,overlay=false}) {
    this.drawCalls += 1;
    if (!this.gl) {
      const c = this.context; c.save(); c.globalAlpha = alpha;
      if(bitmapSmoothing===false)c.imageSmoothingEnabled=false;
      c.globalCompositeOperation = overlay?'overlay':invert?'difference':additive ? 'lighter' : 'source-over';
      c.translate(x, y);
      if (matrix) c.transform(...matrix, 0, 0); else c.rotate(rotation);
      c.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      c.drawImage(image, sx, sy, sw, sh, -width / 2, -height / 2, width, height); c.restore();
      return;
    }
    const gl = this.gl, iw = image.naturalWidth || image.width, ih = image.naturalHeight || image.height;
    const cos = Math.cos(rotation), sin = Math.sin(rotation);
    const a = matrix?.[0] ?? cos, b = matrix?.[1] ?? sin;
    const c = matrix?.[2] ?? -sin, d = matrix?.[3] ?? cos;
    const u0 = (sx + (flipX ? sw : 0)) / iw, v0 = (sy + (flipY ? sh : 0)) / ih;
    const u1 = (sx + (flipX ? 0 : sw)) / iw, v1 = (sy + (flipY ? 0 : sh)) / ih;
    const corners = this.cornerData, vertices = this.vertexData;
    for (let i = 0; i < 4; i++) {
      const right = i === 1 || i === 2, bottom = i >= 2;
      const dx = (right ? width : -width) / 2, dy = (bottom ? height : -height) / 2, offset = i * 4;
      corners[offset] = x + dx * a + dy * c; corners[offset + 1] = y + dx * b + dy * d;
      corners[offset + 2] = right ? u1 : u0; corners[offset + 3] = bottom ? v1 : v0;
    }
    for (let i = 0; i < 6; i++) {
      const source = this.cornerOrder[i] * 4, target = i * 4;
      for (let j = 0; j < 4; j++) vertices[target + j] = corners[source + j];
    }
    const backing=overlay?this.captureOverlayDestination(corners):null;
    if(overlay&&!backing)return;
    gl.bindTexture(gl.TEXTURE_2D, this.texture(image));
    // These quads are submitted immediately (there is no deferred GL batch).
    // Restore LINEAR after the native nearest draw so a shared texture's next
    // inherited consumer cannot accidentally retain this frame's filter.
    const nearest=bitmapSmoothing===false;
    if(nearest){
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    }
    try{
      gl.uniform1i(this.overlayUniform,overlay?1:0);
      if(overlay){gl.uniform4f(this.backingRectUniform,...backing);gl.blendFunc(gl.ONE,gl.ZERO);}
      else if(invert)gl.blendFuncSeparate(gl.ONE_MINUS_DST_COLOR,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      else gl.blendFunc(gl.ONE, additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(this.alphaUniform, alpha);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, vertices); this.vertexUpdates += 1;
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }finally{
      if(overlay){gl.uniform1i(this.overlayUniform,0);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);}
      if(nearest){
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      }
    }
  }

  captureOverlayDestination(corners) {
    const gl=this.gl,viewport=gl.getParameter(gl.VIEWPORT),view=gl.getUniform(this.program,this.viewUniform);
    let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
    for(let i=0;i<4;i++){const x=corners[i*4],y=corners[i*4+1];minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
    // Read the active logical view: filter captures use a different FBO/view.
    const scaleX=viewport[2]/view[0],scaleY=viewport[3]/view[1];
    const left=Math.max(0,Math.floor(minX*scaleX)-1),right=Math.min(viewport[2],Math.ceil(maxX*scaleX)+1);
    const bottom=Math.max(0,Math.floor((view[1]-maxY)*scaleY)-1),top=Math.min(viewport[3],Math.ceil((view[1]-minY)*scaleY)+1);
    const width=right-left,height=top-bottom;if(width<=0||height<=0)return null;
    // The alpha:false default buffer is RGB. WebGL rejects an RGB→RGBA
    // copyTexSubImage2D; filtered groups use an RGBA attachment instead.
    const format=gl.getParameter(gl.FRAMEBUFFER_BINDING)===null?gl.RGB:gl.RGBA;
    let backing=this.overlayBackings.get(format);
    if(!backing){backing={texture:gl.createTexture(),width:0,height:0,format};this.overlayBackings.set(format,backing);}
    this.overlayBacking=backing;
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,backing.texture);
    try{
      if(backing.width===0){
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      }
      if(width>backing.width||height>backing.height){
        const w=Math.max(backing.width,Math.ceil(width/32)*32),h=Math.max(backing.height,Math.ceil(height/32)*32);
        if(w>this.maximumTextureSize||h>this.maximumTextureSize)throw Error('Overlay backing exceeds driver texture size');
        gl.texImage2D(gl.TEXTURE_2D,0,format,w,h,0,format,gl.UNSIGNED_BYTE,null);
        this.overlayStats.allocatedBytes+=(w*h-backing.width*backing.height)*4;this.overlayStats.allocations++;
        backing.width=w;backing.height=h;
      }
      // GPU-to-GPU copy of the affected rectangle; no readPixels/readback.
      gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,viewport[0]+left,viewport[1]+bottom,width,height);
      this.overlayStats.passes++;this.overlayStats.copiedPixels+=width*height;
      return [viewport[0]+left,viewport[1]+bottom,backing.width,backing.height];
    }finally{gl.activeTexture(gl.TEXTURE0);}
  }

  dispose() {
    this.colorFilters?.dispose();
    this.distanceTiles.clear();this.distanceBytes=0;
    if (!this.gl) return;
    for(const backing of this.overlayBackings?.values()||[])this.gl.deleteTexture(backing.texture);
    this.overlayBackings?.clear();this.overlayBacking=null;this.overlayStats.allocatedBytes=0;
    for (const texture of this.textures.values()) this.gl.deleteTexture(texture);
    this.textures.clear(); this.textureFrames.clear(); this.textureBytes = 0;
  }

  releaseTexture(image) {
    const tile=this.distanceTiles.get(image);
    if(tile){
      this.distanceTiles.delete(image);this.distanceBytes-=tile.bytes;
    }else{
      for(const [canvas,region] of this.distanceTiles)if(region.source===image)this.releaseTexture(canvas);
    }
    const texture = this.textures.get(image);
    if (!texture || !this.gl) return;
    this.gl.deleteTexture(texture); this.textures.delete(image); this.textureFrames.delete(image);
    this.textureBytes = Math.max(0, this.textureBytes
      - (image.naturalWidth || image.width) * (image.naturalHeight || image.height) * 4);
  }
}
