/**
 * Procedural cinematic lighting for the conceptual factory.
 * Zero remote assets, textures, shaders, subscriptions and OT/network calls.
 * A warm key, cool fill and emissive overhead fixtures create spatial depth.
 * Visual fidelity is a preview; geometry is not survey/OEM CAD evidence.
 */
export function makeFactoryAtmosphere({THREE,scene,add,hemi,key}){
 scene.fog=new THREE.FogExp2(0x0b1e2d,.006);
 const fill=new THREE.DirectionalLight(0x69bfff,1.08);
 fill.position.set(9,12,-8);scene.add(fill);
 const lampMaterial=new THREE.MeshStandardMaterial({
  color:0xa9ffff,emissive:0x4acfd5,emissiveIntensity:1.5,
  metalness:.18,roughness:.38
 });
 const housingMaterial=new THREE.MeshStandardMaterial({
  color:0x2b4050,metalness:.65,roughness:.34
 });
 // Overhead fixtures track the existing schematic building footprint.
 // They are stylistic scene geometry, not specified facility installations.
 for(const x of [-8,-2,4,9])for(const z of [-4,0,4]){
  add(new THREE.BoxGeometry(1.9,.075,.36),housingMaterial,x,4.8,z);
  add(new THREE.BoxGeometry(1.65,.018,.26),lampMaterial,x,4.75,z);
 }
 // Physical-looking perimeter plate and safety datum; no assumed distances.
 const frameMaterial=new THREE.MeshStandardMaterial({
  color:0x5e8296,metalness:.68,roughness:.44
 });
 for(const x of [-12.05,12.05])
  add(new THREE.BoxGeometry(.08,.08,13.65),frameMaterial,x,-.12,0);
 for(const z of [-6.82,6.82])
  add(new THREE.BoxGeometry(24.15,.08,.08),frameMaterial,0,-.12,z);
 const modes=Object.freeze({
  studio:{background:0x0b2030,exposure:1.12,hemi:1.8,key:2.1,fill:1.08,glow:1.45},
  night:{background:0x04101b,exposure:.89,hemi:.72,key:1.17,fill:1.47,glow:2.2}
 });
 let active='studio';
 function setLighting(mode){
  active=mode==='night'?'night':'studio';
  const preset=modes[active];
  scene.background.set(preset.background);
  scene.fog.color.set(preset.background);
  hemi.intensity=preset.hemi;key.intensity=preset.key;fill.intensity=preset.fill;
  lampMaterial.emissiveIntensity=preset.glow;
  return {mode:active,exposure:preset.exposure};
 }
 setLighting('studio');
 return {setLighting,get mode(){return active}};
}
