import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { makeRack } from "./model";

export function mountRack(canvas: HTMLCanvasElement, preview = false) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(23, 1, 10, 4500);
  const { body, sides } = makeRack();
  scene.add(body);
  const key = new T.DirectionalLight(0xfff8ef, 2.15);
  key.position.set(440, 930, 650);
  key.target.position.y = 235;
  Object.assign(key.shadow.camera, { left: -370, right: 370, top: 370, bottom: -370, far: 1800 });
  const resolution = preview ? 1024 : 2048;
  key.shadow.mapSize.set(resolution, resolution);
  key.shadow.normalBias = 0.65;
  key.castShadow = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  body.traverse(child => {
    if (child instanceof T.Mesh && !child.material.transparent) {
      child.castShadow = child.receiveShadow = true;
    }
  });
  const rim = new T.DirectionalLight(0xdcd6ff, 1.8);
  rim.position.set(-4, 4, -5);
  scene.add(key, key.target, rim, new T.HemisphereLight(0xfffaff, 0xb9accd, 1.75));

  const controls = new OrbitControls(camera, preview ? null : canvas);
  controls.target.set(0, 269, 0);
  camera.position.set(775, 718, 1430);
  controls.enableZoom = false;
  controls.screenSpacePanning = true;
  controls.saveState();
  const draw = () => renderer.render(scene, camera);
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = 23 / Math.min(1, camera.aspect / 0.82);
    camera.updateProjectionMatrix();
    draw();
  }
  controls.update();
  controls.addEventListener("change", draw);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  return {
    panels(visible: boolean) {
      sides.visible = visible;
      renderer.shadowMap.needsUpdate = true;
      draw();
    },
    zoom(factor: number) {
      camera.zoom = T.MathUtils.clamp(camera.zoom * factor, 0.75, 3);
      camera.updateProjectionMatrix();
      draw();
    },
    rotate(horizontal: number, vertical: number) {
      const offset = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      offset.theta += horizontal;
      offset.phi = T.MathUtils.clamp(offset.phi + vertical, 0.001, Math.PI - 0.001);
      camera.position.setFromSpherical(offset).add(controls.target);
      controls.update();
    },
    reset() {
      controls.reset();
      draw();
    },
    dispose() {
      observer.disconnect();
      if (!preview) controls.dispose();
      body.traverse(child => {
        if (child instanceof T.Mesh) {
          child.geometry.dispose();
          child.material.map?.dispose();
          child.material.dispose();
        }
      });
      key.shadow.dispose();
      renderer.dispose();
    },
  };
}
