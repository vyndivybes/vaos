import {resolveWorkspace,workspaceHash} from './v8-workspace-navigation.mjs';

export function factoryDestination(hash){
 if(hash==='#command-integrated-ops')return '/v8#tool/factory-ops';
 if(hash==='#command-product-clt')return '/v8#tool/vaea-clt';
 if(hash==='#ops-title')return '/v8#factory/6';
 const target=resolveWorkspace('/factory-command-v5.html'+hash);
 return '/v8'+(target?.hash||workspaceHash(target?.id)||'#factory/0');
}
if(typeof window!=='undefined')window.location.replace(factoryDestination(window.location.hash));
