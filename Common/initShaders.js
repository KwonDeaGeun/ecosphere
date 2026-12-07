"use strict";

// HTML의 <script id="...">에 작성한 GLSL 코드를 컴파일하고 연결합니다.
function initShaders(gl, vertexId, fragmentId) {
  function compile(id, type) {
    const element = document.getElementById(id);
    if (!element) throw new Error(`Shader 요소 #${id}를 찾을 수 없습니다.`);

    const shader = gl.createShader(type);
    gl.shaderSource(shader, element.textContent);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(`${id} 컴파일 실패:\n${message}`);
    }
    return shader;
  }

  const vertex = compile(vertexId, gl.VERTEX_SHADER);
  const fragment = compile(fragmentId, gl.FRAGMENT_SHADER);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);

  // 연결 후에는 이미 컴파일된 개별 Shader를 정리할 수 있습니다.
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`Shader 프로그램 연결 실패:\n${message}`);
  }
  return program;
}
