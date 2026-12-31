import {
  AdditiveBlending, BufferGeometry, Float32BufferAttribute, PerspectiveCamera,
  Points, Scene, ShaderMaterial, WebGLRenderer,
} from 'three';

// A shallow cloud of sunlit dust becomes fireflies outside the library.
// The camera moves through it independently of the painted backgrounds.
export function mountCampusScene(container, progress) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, powerPreference: 'low-power' });
  if (!gl) return;
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true });
  renderer.setClearColor(0, 0);
  container.append(canvas);
  const scene = new Scene();
  const camera = new PerspectiveCamera(48, 1, 0.15, 25);
  const positions = [];
  const seeds = [];
  for (let i = 0; i < 230; i++) {
    positions.push((Math.random() - 0.5) * 20, (Math.random() - 0.5) * 11, -Math.random() * 12);
    seeds.push(Math.random());
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('seed', new Float32BufferAttribute(seeds, 1));
  const uniforms = { seconds: { value: 0 }, dusk: { value: 0 }, density: { value: 1 } };
  const material = new ShaderMaterial({
    uniforms,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform float seconds, dusk, density;
      attribute float seed;
      varying float glint;
      void main() {
        vec3 p = position;
        float t = seconds * (0.26 + seed * 0.35) + seed * 63.;
        p.x += sin(t) * 0.38;
        p.y += cos(t * 1.6) * (0.17 + dusk * 0.23);
        vec4 view = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * view;
        float depth = -view.z;
        gl_PointSize = clamp((25. + 58. * seed) * density / depth, 2., 34.);
        glint = smoothstep(1.5, 4., depth) * (1. - smoothstep(9., 17., depth))
          * (0.4 + 0.6 * pow(0.5 + 0.5 * sin(2. * t), 3.));
      }`,
    fragmentShader: /* glsl */ `
      uniform float dusk;
      varying float glint;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.;
        float halo = exp(-5. * d * d) * 0.25;
        float core = 1. - smoothstep(0.04, 0.26, d);
        vec3 tint = mix(vec3(1., .86, .6), vec3(1., .93, .48), dusk);
        gl_FragColor = vec4(tint, (core + halo) * glint * (0.48 + 0.46 * dusk));
      }`,
  });
  scene.add(new Points(geometry, material));
  const resize = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = container;
    if (!clientWidth || !clientHeight) return;
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    const ratio = Math.min(window.devicePixelRatio, 3840 / clientWidth, 2160 / clientHeight, 2);
    uniforms.density.value = ratio;
    renderer.setPixelRatio(ratio);
    renderer.setSize(clientWidth, clientHeight, false);
  });
  resize.observe(container);
  let previousTime = 0;
  function draw(time) {
    if (time - previousTime < 32) return;
    previousTime = time;
    const position = progress.current;
    uniforms.dusk.value = Math.min(1, Math.max(0, position * 6 - 4.5));
    uniforms.seconds.value = time / 1000;
    camera.position.set(1.5 * Math.sin(position * Math.PI), position * 0.7, 6 - position * 4);
    renderer.render(scene, camera);
  }
  const visibility = new IntersectionObserver(([entry]) => {
    renderer.setAnimationLoop(entry.isIntersecting ? draw : null);
  });
  visibility.observe(container);
  return () => {
    visibility.disconnect();
    resize.disconnect();
    renderer.setAnimationLoop(null);
    geometry.dispose();
    material.dispose();
    renderer.dispose();
    canvas.remove();
  };
}
