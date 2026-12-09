import * as THREE from './vendor/three.module.min.js';

export function createEngineeringThree(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'low-power'});
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101c2b);
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,20);
  camera.position.z = 4;
  const artifact = new THREE.Group();
  artifact.rotation.order = 'XYZ';
  scene.add(artifact, new THREE.HemisphereLight(0xe9f7ff,0x344962,2));
  const key = new THREE.DirectionalLight(0xe9f7ff,2.4);
  key.position.set(-2,3,4);
  scene.add(key);

  function clear() {
    for (const object of [...artifact.children]) {
      artifact.remove(object);
      object.geometry.dispose();
      object.material.dispose();
    }
  }

  function load(mesh) {
    clear();
    if (!mesh) return;
    const positions = new Float32Array(mesh.vertices.length * 3);
    for (const [index, vertex] of mesh.vertices.entries()) {
      for (let axis=0;axis<3;axis++) {
        positions[index*3+axis]=(vertex[axis]-mesh.centre[axis])/mesh.scale;
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    if (mesh.kind.endsWith('TRIANGLES')) {
      geometry.computeVertexNormals();
      artifact.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
        color:0x8eb5cb, metalness:.25, roughness:.39, side:THREE.DoubleSide,
      })));
    } else {
      artifact.add(new THREE.Points(geometry,new THREE.PointsMaterial({color:0x6cdbef,size:3,sizeAttenuation:false})));
    }
  }

  function draw({yaw,pitch,zoom,width,height}) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,2));
    renderer.setSize(width,height,false);
    const span = 1.4 / Math.min(width,height);
    camera.left = -width*span/2;
    camera.right = width*span/2;
    camera.top = height*span/2;
    camera.bottom = -height*span/2;
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    artifact.rotation.set(pitch,-yaw,0);
    renderer.render(scene,camera);
  }

  return {load,draw,dispose(){clear();renderer.dispose();}};
}
