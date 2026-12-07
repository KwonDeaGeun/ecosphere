"use strict";

// WebGL 1.0 컨텍스트를 만드는 최소 유틸리티입니다.
const WebGLUtils = {
  setupWebGL(canvas) {
    const gl = canvas.getContext("webgl", {
      antialias: true, // 구체 가장자리의 계단 현상을 줄입니다.
      alpha: false,     // Canvas의 투명도를 사용하지 않습니다.
      depth: true       // 앞/뒤 표면을 구분하는 깊이 버퍼를 만듭니다.
    });

    if (!gl) {
      throw new Error("WebGL을 사용할 수 없습니다. 브라우저의 그래픽 설정을 확인하세요.");
    }
    return gl;
  }
};
