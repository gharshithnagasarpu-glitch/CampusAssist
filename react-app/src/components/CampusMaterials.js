import { Color, ShaderMaterial } from 'three';

export function textureCampusStone(material, strength) {
  material.onBeforeCompile = shader => {
    shader.uniforms.stoneGrain = { value: strength };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 campusLocal;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        campusLocal = (instanceMatrix * vec4(transformed, 1.0)).xyz;
      `);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 campusLocal;
        uniform float stoneGrain;

        float grit(vec3 cell) {
          return fract(sin(dot(cell, vec3(17.381, 43.731, 59.127))) * 32829.227);
        }
      `)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 stonePoint = campusLocal * 39.0;
        float footprint = length(fwidth(stonePoint));
        float speckle = grit(floor(stonePoint)) - 0.5;
        float grain = speckle * (1.0 - smoothstep(0.75, 2.0, footprint));
        float sediment = sin(campusLocal.y * 43.0 + sin(campusLocal.x * 2.1) * 0.9);
        diffuseColor.rgb *= 1.0 + stoneGrain * (grain + sediment * 0.23);
      `);
  };
  return material;
}

export function makeCourtyardWater() {
  return new ShaderMaterial({
    uniforms: {
      flow: { value: 0 },
      shallow: { value: new Color(0x326764) },
      sky: { value: new Color(0xb7d8bf) },
      sunlight: { value: new Color(0xeac598) },
    },
    vertexShader: /* glsl */ `
      varying vec2 poolUv;
      varying vec3 surfacePosition;

      void main() {
        poolUv = uv;
        surfacePosition = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 poolUv;
      varying vec3 surfacePosition;
      uniform float flow;
      uniform vec3 shallow;
      uniform vec3 sky;
      uniform vec3 sunlight;

      void main() {
        float a = poolUv.x * 49.0 + poolUv.y * 11.0 - flow;
        float b = poolUv.y * 38.0 - poolUv.x * 12.0 + flow * 0.7;
        vec3 normal = normalize(vec3(0.049 * sin(a), 1.0, 0.085 * cos(b)));
        vec3 view = normalize(cameraPosition - surfacePosition);
        float fresnel = pow(1.0 - max(dot(view, normal), 0.0), 2.6);
        float shimmer = pow(0.5 + 0.5 * sin(a + sin(b) * 0.8), 7.0);
        vec3 color = mix(shallow, sky, 0.10 + 0.59 * fresnel);
        color = mix(color, sunlight, shimmer * (0.04 + 0.27 * fresnel));
        float edge = min(min(poolUv.x, 1.0 - poolUv.x), min(poolUv.y, 1.0 - poolUv.y));
        color *= 0.78 + 0.22 * smoothstep(0.0, 0.10, edge);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
