import { vonMisesToRgba } from './lib/v28-fea-contour.mjs';
import {
  ArcRotateCamera, Color3, Color4, Engine, HemisphericLight,
  Mesh, Scene, StandardMaterial, Vector3, VertexData
} from './vendor/babylon-factory-9.38.1.mjs';

export function mountBabylonScreening(canvas, coordinates, field) {
  const engine = new Engine(canvas, true);
  try {
    const scene = new Scene(engine);
    scene.useRightHandedSystem = true;
    scene.clearColor = new Color4(0.025, 0.051, 0.078, 1);
    const camera = new ArcRotateCamera('review-camera', -Math.PI / 2, Math.PI / 2.5,
      1800, Vector3.Zero(), scene);
    camera.attachControl(canvas, true);
    const light = new HemisphericLight('review-light', Vector3.Up(), scene);
    light.intensity = 0.9;

    const geometry = new Mesh('V28 review tessellation', scene);
    const data = new VertexData();
    data.positions = coordinates;
    data.indices = Uint32Array.from({ length: coordinates.length / 3 }, (_, i) => i);
    data.normals = new Float32Array(coordinates.length);
    VertexData.ComputeNormals(data.positions, data.indices, data.normals);
    data.applyToMesh(geometry);
    geometry.rotation.x = -Math.PI / 2;
    const material = new StandardMaterial('review shell', scene);
    material.diffuseColor = new Color3(0.57, 0.67, 0.77);
    material.backFaceCulling = false;
    material.alpha = 0.23;
    geometry.material = material;

    const bounds = geometry.getBoundingInfo().boundingBox;
    geometry.computeWorldMatrix(true);
    camera.setTarget(bounds.centerWorld);
    camera.radius = Math.max(1, bounds.maximumWorld.subtract(bounds.minimumWorld).length()) * 1.25;
    camera.maxZ = camera.radius * 10;
    camera.wheelDeltaPercentage = 0.06;

    const max = Math.max(field.frame.peak_von_mises_mpa, field.fork.peak_von_mises_mpa);
    for (const part of [field.frame, field.fork]) {
      const mesh = new Mesh(part.component, scene);
      mesh.setVerticesData('position', part.nodes.flatMap(node => node.slice(0, 3)));
      mesh.setVerticesData('color', part.nodes.flatMap(node => vonMisesToRgba(node[3], 0, max)));
      mesh.setIndices(Uint32Array.from({ length: part.nodes.length }, (_, i) => i));
      mesh.rotation.x = geometry.rotation.x;
      const points = new StandardMaterial(part.component, scene);
      points.pointsCloud = true;
      points.pointSize = 5;
      points.disableLighting = true;
      points.emissiveColor = Color3.White();
      points.depthFunction = Engine.ALWAYS;
      points.disableDepthWrite = true;
      mesh.material = points;
      mesh.renderingGroupId = 1;
    }

    const observer = new ResizeObserver(() => engine.resize());
    observer.observe(canvas);
    engine.runRenderLoop(() => scene.render());
    return () => {
      observer.disconnect();
      engine.dispose();
    };
  } catch (error) {
    engine.dispose();
    throw error;
  }
}
