import {validateNodalStressField} from './lib/v28-fea-contour.mjs';

// Private FreeCAD tessellation of the 52-solid EK75/FK75 master at 0.25 mm.
// Only digests ship. Neither selected file is sent to the server.
const REVIEW_MESHES = new Map([
  [24119100, 'b04baa1ed51a79c66e5cff183bad3fb771586f3d3d306d0921844fdab1745b29'],
  [24109236, '65b716ef966224e61dfd59ec9b0606637ded79d4c25199c32524a2a6cd3a00a0']
]);
const FIELD = 'f459c1591c597bef74928635290c84814bdd339eb55a24dc0081f6711d6ff791';

async function verify(bytes, expected) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join('');
  if (hex !== expected) throw Error('V28 file hash mismatch');
}

export async function readScreeningField(source) {
  const text = source.replace(/\r\n/g,'\n');
  await verify(new TextEncoder().encode(text), FIELD);
  const field = JSON.parse(text);
  for (const part of [field.frame, field.fork]) {
    if (!validateNodalStressField(part).valid) throw Error('Invalid screening field');
  }
  return field;
}

export function mountReview(THREE, scene, root) {
  const byId = id => document.getElementById(id);
  const input = byId('v28-input'), status = byId('v28-status');
  const hud = document.querySelector('.pt-hud-pill'), banner = document.querySelector('.banner');
  const original = hud.textContent, label = byId('gl').ariaLabel;
  const cards = document.querySelectorAll('#pt-inspector > section:not(#v28-review)');
  const reviewCanvas = byId('v28-babylon');
  const presets = document.querySelector('.pt-hud-bottom');
  let group;
  let disposeBabylon;
  function clear() {
    disposeBabylon?.();
    disposeBabylon = undefined;
    reviewCanvas.hidden = true;
    byId('gl').hidden = false;
    presets.hidden = false;
    if (group) {
      scene.remove(group);
      group.children.forEach(obj => { obj.geometry.dispose(); obj.material.dispose(); });
      group = null;
    }
    root.visible = true;
    hud.textContent = original;
    byId('gl').ariaLabel = label;
    banner.hidden = false;
    cards.forEach(card => card.hidden = false);
    byId('v28-reset').hidden = true;
    status.textContent = 'Synthetic view active.';
  }
  byId('v28-reset').onclick = clear;
  input.onchange = async () => {
    const files = Array.from(input.files);
    if (!files.length) return;
    clear();
    input.disabled = true;
    try {
      const mesh = files.find(f => REVIEW_MESHES.has(f.size));
      const data = files.find(f => /\.json$/i.test(f.name));
      if (!mesh || files.length !== (data ? 2 : 1) || data?.size > 200000) throw Error('Select the review mesh and optionally its field');
      const bytes = await mesh.arrayBuffer();
      await verify(bytes, REVIEW_MESHES.get(mesh.size));
      let field;
      if (data) {
        field = await readScreeningField(await data.text());
      }
      if (field) {
        const {mountBabylonScreening} = await import('./v28-review-babylon.mjs');
        byId('gl').hidden = true;
        presets.hidden = true;
        reviewCanvas.hidden = false;
        disposeBabylon = mountBabylonScreening(reviewCanvas, new Float32Array(bytes), field);
      } else {
        group = new THREE.Group();
        group.rotation.x = -Math.PI/2;
        group.scale.setScalar(0.001);
        group.position.y = 0.26;
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(bytes),3));
        geometry.computeVertexNormals();
        group.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
          color: 0x91acc4, side: THREE.DoubleSide, transparent: !!field, opacity: field ? 0.23 : 1
        })));
        scene.add(group);
      }
      let summary = 'V28 EK75 + FK75 Â· verified review mesh Â· tooling HOLD.';
      if (field) {
        const parts = [field.frame, field.fork];
        const max = Math.max(...parts.map(part => part.peak_von_mises_mpa));
        summary += parts.map(part => ' ' + part.component + ' peak ' +
          part.peak_von_mises_mpa.toFixed(2) + ' MPa.').join('');
        summary += ' Blue to red Â· 0â€“' + max.toFixed(2) +
          ' MPa. Sampled solid screening nodes through surfaces.';
      }
      root.visible = false;
      cards.forEach(card => card.hidden = true);
      banner.hidden = true;
      byId('v28-reset').hidden = false;
      status.textContent = summary;
      (field ? reviewCanvas : byId('gl')).ariaLabel = hud.textContent = field ? 'V28 Â· Solid screening only Â· HOLD' : 'V28 Â· CAD review Â· HOLD';
    } catch (err) {
      clear();
      status.textContent = 'HOLD Â· ' + err.message + '. Synthetic view active.';
    } finally {
      input.disabled = false;
      input.value = '';
    }
  };
}
