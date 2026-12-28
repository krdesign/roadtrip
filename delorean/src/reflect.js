// Riflesso planare: la scena vista da una camera specchiata sull'asfalto (y = 0), a metà risoluzione.
import * as THREE from 'three';

export function createMirror() {
  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType });
  const uniforms = { uMirror: { value: target.texture }, uMirrorMatrix: { value: new THREE.Matrix4() } };
  const virtual = new THREE.PerspectiveCamera();
  const eye = new THREE.Vector3(), ahead = new THREE.Vector3();

  return {
    uniforms,
    resize(w, h) { target.setSize(Math.max(2, Math.round(w / 2)), Math.max(2, Math.round(h / 2))); },
    render(renderer, scene, camera, road) {
      camera.updateMatrixWorld();
      eye.setFromMatrixPosition(camera.matrixWorld);
      camera.getWorldDirection(ahead).add(eye);
      virtual.position.set(eye.x, -eye.y, eye.z);
      virtual.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      virtual.up.y *= -1;
      virtual.lookAt(ahead.x, -ahead.y, ahead.z);
      virtual.updateMatrixWorld();
      virtual.projectionMatrix.copy(camera.projectionMatrix);
      virtual.projectionMatrix.elements[9] *= -1;       // anche lo spostamento verticale dell'inquadratura si specchia
      uniforms.uMirrorMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
        .multiply(virtual.projectionMatrix).multiply(virtual.matrixWorldInverse);

      const shadows = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;            // le ombre sono già calcolate
      road.visible = false;                             // la strada non si riflette in se stessa
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, virtual);
      renderer.setRenderTarget(null);
      road.visible = true;
      renderer.shadowMap.autoUpdate = shadows;
    },
  };
}
