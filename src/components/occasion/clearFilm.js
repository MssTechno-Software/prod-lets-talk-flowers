// =====================================================
// CLEAR FILM — plays a film of people on a see-through ground (ColourStory).
//
// No single transparent video format works in every browser, so the film is an ordinary silent H.264
// file with the picture in its upper half and the transparency, as grey, in its lower half. A few lines
// of WebGL put the two together on a canvas. After the last frame it goes back to `loop` seconds,
// where the film was made to repeat softly.
// =====================================================

const VERTEX = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAGMENT =
  // high precision: with less, phones cannot tell neighbouring rows of the film apart
  '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec2 v;uniform sampler2D f;void main(){vec3 c=texture2D(f,vec2(v.x,min(v.y*.5,.499))).rgb;float a=texture2D(f,vec2(v.x,clamp(v.y*.5+.5,.501,1.))).g;a=clamp((a-.03)/.94,0.,1.);gl_FragColor=vec4(c*a,a);}';

function program(gl) {
  const made = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  return gl.getProgramParameter(made, gl.LINK_STATUS) ? made : null;
}

export class ClearFilm {
  constructor(canvas, video, { loop, onFail }) {
    Object.assign(this, { canvas, video, loop, onFail, playing: false, closed: false, last: -1 });
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    const made = gl && program(gl);
    if (!made) {
      this.fail();
      return;
    }
    this.gl = gl;
    gl.useProgram(made);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(made, 'p');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [name, value] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    this.lost = () => this.fail();
    this.broken = () => this.fail();
    this.waits = () => !this.playing && !this.failed && video.readyState > 1 && this.draw(); // the frame it stands on
    canvas.addEventListener('webglcontextlost', this.lost);
    video.addEventListener('error', this.broken);
    video.addEventListener('loadeddata', this.waits);
    video.addEventListener('seeked', this.waits);
    this.waits();
  }

  /** The page shows a still picture instead. */
  fail() {
    if (this.closed || this.failed) return;
    this.failed = true;
    this.stop();
    this.onFail?.();
  }

  play() {
    if (this.playing || this.failed || this.closed) return;
    this.playing = true;
    // `AbortError` only means that it was paused again before it had started
    this.video.play().catch((error) => error.name !== 'AbortError' && this.fail());
    this.tick();
  }

  stop() {
    this.playing = false;
    cancelAnimationFrame(this.next);
    this.video.pause();
  }

  rewind() {
    this.stop();
    if (this.video.currentTime) this.video.currentTime = 0;
    this.last = -1;
  }

  /** Straight to the quiet ending, for visitors who scrolled past the scene. */
  finish() {
    if (!this.failed && this.video.readyState && this.video.currentTime < this.loop) this.video.currentTime = this.loop;
  }

  tick = () => {
    if (!this.playing) return;
    this.next = requestAnimationFrame(this.tick);
    const { video } = this;
    if (video.ended) {
      video.currentTime = this.loop;
      video.play().catch(() => {});
      return;
    }
    if (video.readyState < 2 || video.seeking || video.currentTime === this.last) return;
    this.last = video.currentTime;
    this.draw();
  };

  draw() {
    const { gl, canvas, video } = this;
    if (canvas.width !== video.videoWidth) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight / 2;
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  close() {
    this.stop();
    this.closed = true;
    this.canvas.removeEventListener('webglcontextlost', this.lost);
    this.video.removeEventListener('error', this.broken);
    this.video.removeEventListener('loadeddata', this.waits);
    this.video.removeEventListener('seeked', this.waits);
  }
}
