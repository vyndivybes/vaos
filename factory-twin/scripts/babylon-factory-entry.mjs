// Build with @babylonjs/core and @babylonjs/loaders at 9.38.1.
// Bundle this entry with esbuild --bundle --minify --format=esm --legal-comments=none
// to apps/web/vendor/babylon-factory-9.38.1.mjs. See the adjacent vendor license.
export { Engine } from '@babylonjs/core/Engines/engine.js';
export { Scene } from '@babylonjs/core/scene.js';
export { ArcRotateCamera } from '@babylonjs/core/Cameras/arcRotateCamera.js';
export { Vector3, Matrix } from '@babylonjs/core/Maths/math.vector.js';
export { Color3, Color4 } from '@babylonjs/core/Maths/math.color.js';
export { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight.js';
export { DirectionalLight } from '@babylonjs/core/Lights/directionalLight.js';
export { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator.js';
export { GlowLayer } from '@babylonjs/core/Layers/glowLayer.js';
export { Mesh } from '@babylonjs/core/Meshes/mesh.js';
export { CreateBox } from '@babylonjs/core/Meshes/Builders/boxBuilder.js';
export { CreateLineSystem } from '@babylonjs/core/Meshes/Builders/linesBuilder.js';
export { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial.js';
export { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial.js';
export { PointerEventTypes } from '@babylonjs/core/Events/pointerEvents.js';
export { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader.js';
export { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js';
export { TransformNode } from '@babylonjs/core/Meshes/transformNode.js';
import '@babylonjs/core/Rendering/depthRendererSceneComponent.js';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent.js';
import '@babylonjs/loaders/glTF/2.0/index.js';
import '@babylonjs/loaders/glTF/glTFFileLoader.js';
export { WebXRDefaultExperience } from '@babylonjs/core/XR/webXRDefaultExperience.js';
