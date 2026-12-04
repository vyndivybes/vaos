import {mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {INDUSTRIAL_LIBRARY} from '../../apps/web/factory-twin-industrial-library.mjs';
import {createIndustrialGeometry,createIndustrialGlb} from '../../apps/web/factory-twin-industrial-glb.mjs';
const root=new URL('../assets/industrial/',import.meta.url);await mkdir(root,{recursive:true});const geometry=createIndustrialGeometry();
for(const asset of Object.values(INDUSTRIAL_LIBRARY.assets)){const glb=createIndustrialGlb(asset,INDUSTRIAL_LIBRARY.materials,geometry);await writeFile(new URL(asset.id.toLowerCase()+'.glb',root),glb.bytes);console.log(asset.id,glb.bytes.length,createHash('sha256').update(glb.bytes).digest('hex'));}
