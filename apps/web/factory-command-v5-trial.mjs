import {startSceneParallax} from './scene-parallax.mjs';
import {mountDispatchTrial} from './factory-dispatch-trial.mjs';

startSceneParallax(document.getElementById('command-stage'));
const panel=document.getElementById('command-dispatch-trial');
if(panel)mountDispatchTrial(panel);
